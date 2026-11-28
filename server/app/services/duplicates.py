import math
import re
import uuid
from typing import List, Dict, Any, Optional, Set
from sqlalchemy import select, or_, and_
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.incident import Incident, IncidentStatusEnum
from app.services.scoring import compute_priority_score
from app.services.audit import log_audit_event


def haversine_distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance between two GPS points in meters."""
    R = 6371000.0  # Earth's radius in meters
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)

    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * (math.sin(dlambda / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c


def _get_char_ngrams(s: str, n: int = 3) -> Set[str]:
    clean = re.sub(r'\s+', ' ', s.lower().strip())
    if len(clean) < n:
        return {clean}
    return {clean[i:i + n] for i in range(len(clean) - n + 1)}


def compute_text_similarity(text1: str, text2: str) -> float:
    """Compute combined word-level and character 3-gram Jaccard similarity."""
    if not text1 or not text2:
        return 0.0

    # 1. Word Jaccard
    tokens1 = set(re.findall(r'\w+', text1.lower()))
    tokens2 = set(re.findall(r'\w+', text2.lower()))
    word_jaccard = len(tokens1 & tokens2) / max(1, len(tokens1 | tokens2))

    # 2. 3-gram Jaccard (handles typos and Nepali agglutination)
    ngrams1 = _get_char_ngrams(text1, 3)
    ngrams2 = _get_char_ngrams(text2, 3)
    ngram_jaccard = len(ngrams1 & ngrams2) / max(1, len(ngrams1 | ngrams2))

    return round((0.4 * word_jaccard) + (0.6 * ngram_jaccard), 3)


async def find_duplicate_candidates(
    db: AsyncSession,
    target_incident_id: Optional[uuid.UUID] = None,
    distance_threshold_m: Optional[float] = None,
    similarity_threshold: float = 0.45,
    window_hours: Optional[int] = None,
) -> List[Dict[str, Any]]:
    """Scan active incidents to detect potential duplicate candidate pairs.
    
    Pairs are flagged when spatial proximity and text/crisis overlap indicate
    multiple citizens reporting the same localized crisis event.
    """
    from app.models.settings import get_system_setting
    if distance_threshold_m is None:
        distance_threshold_m = await get_system_setting(db, "duplicate_radius_meters", default=1000.0)
    if window_hours is None:
        window_hours = await get_system_setting(db, "duplicate_window_hours", default=24)
    stmt = (
        select(Incident)
        .options(selectinload(Incident.media))
        .where(
            Incident.is_draft == False,
            Incident.duplicate_of_id.is_(None),
            Incident.status.notin_([IncidentStatusEnum.CLOSED.value, IncidentStatusEnum.REJECTED.value])
        )
    )
    result = await db.execute(stmt)
    all_incidents = result.scalars().all()

    candidates: List[Dict[str, Any]] = []

    if target_incident_id:
        target = next((inc for inc in all_incidents if inc.id == target_incident_id), None)
        if not target:
            return []
        comparison_list = [target]
    else:
        comparison_list = all_incidents

    seen_pairs = set()

    for i, inc_a in enumerate(comparison_list):
        for inc_b in all_incidents:
            if inc_a.id == inc_b.id:
                continue

            pair_key = tuple(sorted([str(inc_a.id), str(inc_b.id)]))
            if pair_key in seen_pairs:
                continue
            seen_pairs.add(pair_key)

            # Check district compatibility
            if inc_a.district.lower() != inc_b.district.lower():
                continue

            # Compute Haversine distance
            dist_m = haversine_distance_meters(
                inc_a.latitude, inc_a.longitude,
                inc_b.latitude, inc_b.longitude
            )
            if dist_m > distance_threshold_m:
                continue

            # Check temporal sliding window (hours)
            if inc_a.created_at and inc_b.created_at and window_hours:
                time_diff_hours = abs((inc_a.created_at - inc_b.created_at).total_seconds()) / 3600.0
                if time_diff_hours > window_hours:
                    continue

            # Check crisis type match
            type_match = (
                inc_a.crisis_type.lower() == inc_b.crisis_type.lower()
                or inc_a.crisis_type.lower() == "other"
                or inc_b.crisis_type.lower() == "other"
            )
            if not type_match:
                continue

            # Compute text similarity
            text_sim = compute_text_similarity(inc_a.raw_text, inc_b.raw_text)

            # Combined matching confidence score (0-100)
            spatial_score = max(0.0, 100.0 - (dist_m / (distance_threshold_m / 100.0)))
            text_score = text_sim * 100.0
            combined_match_score = round((0.4 * spatial_score) + (0.6 * text_score), 1)

            if combined_match_score >= (similarity_threshold * 100.0):
                # Pick earlier or higher priority as primary
                if inc_a.priority_score >= inc_b.priority_score:
                    primary, secondary = inc_a, inc_b
                else:
                    primary, secondary = inc_b, inc_a

                # Union of immediate needs & vulnerable groups for preview
                combined_needs = list(set(primary.immediate_needs + secondary.immediate_needs))
                combined_vuln = list(set(primary.vulnerable_groups + secondary.vulnerable_groups))
                combined_affected = max(primary.people_affected or 0, secondary.people_affected or 0)

                candidates.append({
                    "primary_incident": {
                        "id": str(primary.id),
                        "public_id": primary.public_id,
                        "title": primary.title,
                        "crisis_type": primary.crisis_type,
                        "district": primary.district,
                        "priority_score": primary.priority_score,
                        "status": primary.status,
                    },
                    "duplicate_incident": {
                        "id": str(secondary.id),
                        "public_id": secondary.public_id,
                        "title": secondary.title,
                        "crisis_type": secondary.crisis_type,
                        "district": secondary.district,
                        "priority_score": secondary.priority_score,
                        "status": secondary.status,
                    },
                    "distance_meters": round(dist_m, 1),
                    "text_similarity_percent": round(text_sim * 100.0, 1),
                    "match_score": combined_match_score,
                    "merge_preview": {
                        "combined_immediate_needs": combined_needs,
                        "combined_vulnerable_groups": combined_vuln,
                        "suggested_people_affected": combined_affected,
                    }
                })

    candidates.sort(key=lambda x: x["match_score"], reverse=True)
    return candidates


async def merge_incidents(
    db: AsyncSession,
    primary_id: uuid.UUID,
    duplicate_id: uuid.UUID,
    coordinator_user_id: uuid.UUID
) -> Incident:
    """Execute coordinator-guided incident merge.
    
    Consolidates needs, vulnerable demographics, media, and affected headcount
    into the primary incident while archiving the duplicate with an immutable link.
    """
    if primary_id == duplicate_id:
        raise ValueError("Cannot merge an incident into itself.")

    primary_res = await db.execute(
        select(Incident).options(selectinload(Incident.media)).where(Incident.id == primary_id)
    )
    primary = primary_res.scalar_one_or_none()
    if not primary:
        raise ValueError(f"Primary incident {primary_id} not found.")

    dup_res = await db.execute(
        select(Incident).options(selectinload(Incident.media)).where(Incident.id == duplicate_id)
    )
    duplicate = dup_res.scalar_one_or_none()
    if not duplicate:
        raise ValueError(f"Duplicate incident {duplicate_id} not found.")

    before_primary_dict = {
        "priority_score": primary.priority_score,
        "people_affected": primary.people_affected,
        "immediate_needs": list(primary.immediate_needs),
        "vulnerable_groups": list(primary.vulnerable_groups)
    }

    # 1. Consolidate needs & groups
    all_needs = list(dict.fromkeys(primary.immediate_needs + duplicate.immediate_needs))
    all_vuln = list(dict.fromkeys(primary.vulnerable_groups + duplicate.vulnerable_groups))
    primary.immediate_needs = all_needs
    primary.vulnerable_groups = all_vuln

    # 2. Consolidate people affected
    p_primary = primary.people_affected or 0
    p_dup = duplicate.people_affected or 0
    primary.people_affected = max(p_primary, p_dup)

    # 3. Transfer media associations
    for media_item in duplicate.media:
        media_item.incident_id = primary.id

    # 4. Mark duplicate as closed and linked
    duplicate.status = IncidentStatusEnum.CLOSED.value
    duplicate.duplicate_of_id = primary.id
    duplicate_note = f"[Merged into {primary.public_id} by coordinator]"
    duplicate.coordinator_notes = (
        f"{duplicate.coordinator_notes}\n{duplicate_note}".strip()
        if duplicate.coordinator_notes else duplicate_note
    )

    # 5. Recompute primary priority score
    new_score, new_label, new_factors = compute_priority_score(
        crisis_type=primary.crisis_type,
        people_affected=primary.people_affected,
        immediate_needs=primary.immediate_needs,
        vulnerable_groups=primary.vulnerable_groups,
        verification_state=primary.verification_state,
        ai_confidence=primary.ai_confidence
    )
    primary.priority_score = new_score
    primary.priority_label = new_label
    primary.priority_factors = new_factors

    primary_note = f"[Merged report {duplicate.public_id} into this incident]"
    primary.coordinator_notes = (
        f"{primary.coordinator_notes}\n{primary_note}".strip()
        if primary.coordinator_notes else primary_note
    )

    # 6. Audit logging
    await log_audit_event(
        db=db,
        action="incident_merged",
        entity_type="incident",
        entity_id=primary.id,
        actor_id=coordinator_user_id,
        before=before_primary_dict,
        after={
            "merged_duplicate_id": str(duplicate.id),
            "duplicate_public_id": duplicate.public_id,
            "new_priority_score": new_score,
            "new_people_affected": primary.people_affected,
            "immediate_needs": primary.immediate_needs
        }
    )

    await db.commit()
    await db.refresh(primary)
    return primary
