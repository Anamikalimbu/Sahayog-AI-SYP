import logging
import uuid
from typing import Optional
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db.session import AsyncSessionLocal
from app.models.incident import Incident, AIStatusEnum, VerificationStateEnum
from app.services.ai.client import get_llm_client
from app.services.scoring import compute_priority_score
from app.core.config import settings

logger = logging.getLogger(__name__)


async def process_incident_ai(incident_id: uuid.UUID) -> Optional[Incident]:
    """Background pipeline that parses raw incident text, extracts structured entities,
    computes explainable priority factors, and flags low-confidence reports for human triage.
    """
    client = get_llm_client()

    async with AsyncSessionLocal() as db:
        try:
            stmt = select(Incident).options(selectinload(Incident.media)).where(Incident.id == incident_id)
            res = await db.execute(stmt)
            incident = res.scalar_one_or_none()

            if not incident:
                logger.warning(f"AI Pipeline: Incident {incident_id} not found.")
                return None

            incident.ai_status = AIStatusEnum.PROCESSING.value
            await db.commit()

            # Execute NLP entity extraction
            extracted = client.extract_crisis_data(incident.raw_text)

            # Store extraction results
            incident.ai_extraction = extracted
            incident.ai_confidence = extracted.get("confidence_score", 0.82)
            incident.ai_status = AIStatusEnum.DONE.value

            if extracted.get("normalized_summary"):
                incident.normalized_text = extracted["normalized_summary"]

            # Merge detected crisis type if current is unclassified or 'other'
            if (incident.crisis_type == "other" or not incident.crisis_type) and extracted.get("crisis_type"):
                incident.crisis_type = extracted["crisis_type"]

            # Set people affected if not provided by citizen reporter
            if incident.people_affected is None and extracted.get("people_affected"):
                incident.people_affected = extracted["people_affected"]

            # Merge immediate needs & vulnerable groups (set union)
            if extracted.get("immediate_needs"):
                combined_needs = list(dict.fromkeys(incident.immediate_needs + extracted["immediate_needs"]))
                incident.immediate_needs = combined_needs

            if extracted.get("vulnerable_groups"):
                combined_vuln = list(dict.fromkeys(incident.vulnerable_groups + extracted["vulnerable_groups"]))
                incident.vulnerable_groups = combined_vuln

            # Low confidence triggers human-in-the-loop review state
            from app.models.settings import get_system_setting
            conf_threshold = await get_system_setting(db, "ai_confidence_threshold", default=settings.AI_CONFIDENCE_THRESHOLD)
            if incident.ai_confidence < conf_threshold:
                incident.verification_state = VerificationStateEnum.NEEDS_REVIEW.value

            # Recalculate priority score & explainable factors
            new_score, new_label, new_factors = compute_priority_score(
                crisis_type=incident.crisis_type,
                people_affected=incident.people_affected,
                immediate_needs=incident.immediate_needs,
                vulnerable_groups=incident.vulnerable_groups,
                verification_state=incident.verification_state,
                ai_confidence=incident.ai_confidence
            )
            incident.priority_score = new_score
            incident.priority_label = new_label
            incident.priority_factors = new_factors

            from app.services.audit import log_audit_event
            await log_audit_event(
                db=db,
                action="ai_structured",
                entity_type="incident",
                entity_id=incident.id,
                actor_id=None,
                after={
                    "ai_confidence": incident.ai_confidence,
                    "crisis_type": incident.crisis_type,
                    "priority_score": new_score
                }
            )

            await db.commit()
            await db.refresh(incident)
            logger.info(f"AI Pipeline completed for incident {incident.public_id} (Score: {new_score}, Conf: {incident.ai_confidence})")
            return incident

        except Exception as e:
            logger.error(f"AI Pipeline error processing incident {incident_id}: {e}", exc_info=True)
            try:
                incident.ai_status = AIStatusEnum.FAILED.value
                await db.commit()
            except Exception:
                pass
            return None
