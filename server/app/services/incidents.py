import math
from typing import List, Optional, Tuple, Dict, Any
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.incident import Incident
from app.services.scoring import compute_priority_score


async def generate_public_id(db: AsyncSession) -> str:
    """Generate sequential human-friendly incident ID in SG-xxxx format."""
    query = select(func.count(Incident.id))
    result = await db.execute(query)
    count = result.scalar_one() or 0

    candidate_number = count + 1
    while True:
        candidate_id = f"SG-{candidate_number:04d}"
        exists_query = select(Incident.id).where(Incident.public_id == candidate_id)
        exists_res = await db.execute(exists_query)
        if not exists_res.scalar_one_or_none():
            return candidate_id
        candidate_number += 1


def compute_preliminary_score(
    crisis_type: str,
    people_affected: Optional[int],
    immediate_needs: List[str],
    vulnerable_groups: List[str]
) -> Tuple[float, str, Dict[str, Any]]:
    """Compute deterministic initial priority score before full AI processing."""
    return compute_priority_score(
        crisis_type=crisis_type,
        people_affected=people_affected,
        immediate_needs=immediate_needs,
        vulnerable_groups=vulnerable_groups,
        verification_state="unverified",
        ai_confidence=0.82,
        hours_elapsed=0.0
    )

