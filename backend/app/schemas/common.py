import re
from typing import Any, Dict, Optional, Annotated
from pydantic import BaseModel, Field, BeforeValidator

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


def validate_email_address(v: Any) -> str:
    if not isinstance(v, str):
        raise ValueError("Email must be a valid string")
    s = v.strip().lower()
    if not EMAIL_REGEX.match(s):
        raise ValueError("Value is not a valid email address format")
    return s


AppEmailStr = Annotated[str, BeforeValidator(validate_email_address)]


class ErrorDetail(BaseModel):
    code: str = Field(..., description="Machine-readable error code")
    message: str = Field(..., description="Human-readable translatable error message")
    fields: Optional[Dict[str, Any]] = Field(default=None, description="Field-specific validation error details")


class ErrorResponse(BaseModel):
    error: ErrorDetail


class MessageResponse(BaseModel):
    message: str
    details: Optional[Dict[str, Any]] = None
