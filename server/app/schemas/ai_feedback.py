import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, ConfigDict, model_validator


class AIFeedbackCreate(BaseModel):
    crisis_type_verdict: str = Field(default="correct", description="Verdict: correct, wrong, or corrected")
    crisis_type_corrected: Optional[str] = None

    people_affected_verdict: str = Field(default="correct", description="Verdict: correct, wrong, or corrected")
    people_affected_corrected: Optional[int] = None

    needs_verdict: str = Field(default="correct", description="Verdict: correct, wrong, or corrected")
    needs_corrected: Optional[List[str]] = None

    vulnerable_groups_verdict: str = Field(default="correct", description="Verdict: correct, wrong, or corrected")
    vulnerable_groups_corrected: Optional[List[str]] = None

    notes: Optional[str] = None

    @model_validator(mode="before")
    @classmethod
    def parse_nested_payload(cls, data: Any) -> Any:
        if not isinstance(data, dict):
            return data
        parsed = dict(data)

        # Support nested structure like {"crisis_type": {"verdict": "corrected", "corrected_value": "flood"}}
        for field in ["crisis_type", "people_affected", "needs", "vulnerable_groups"]:
            if field in parsed and isinstance(parsed[field], dict):
                sub = parsed[field]
                verdict = sub.get("verdict", "correct")
                corrected_val = sub.get("corrected_value")
                parsed[f"{field}_verdict"] = verdict
                if corrected_val is not None:
                    parsed[f"{field}_corrected"] = corrected_val

        return parsed


class AIFeedbackOut(BaseModel):
    id: uuid.UUID
    incident_id: uuid.UUID
    coordinator_id: Optional[uuid.UUID] = None
    crisis_type_verdict: str
    crisis_type_corrected: Optional[str] = None
    people_affected_verdict: str
    people_affected_corrected: Optional[int] = None
    needs_verdict: str
    needs_corrected: Optional[List[str]] = None
    vulnerable_groups_verdict: str
    vulnerable_groups_corrected: Optional[List[str]] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FieldAccuracyStat(BaseModel):
    total: int
    correct: int
    wrong: int
    accuracy_percent: float


class AIAccuracyOut(BaseModel):
    total_feedback_count: int
    overall_accuracy_percent: float
    fields: Dict[str, FieldAccuracyStat]
