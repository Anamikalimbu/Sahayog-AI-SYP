import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional, Tuple
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
from jose import jwt, JWTError

from app.core.config import settings

# Argon2id password hasher with secure defaults
ph = PasswordHasher(
    time_cost=2,
    memory_cost=65536,  # 64 MB
    parallelism=2,
    hash_len=32,
    salt_len=16,
)

# Pre-computed dummy hash to run on unknown user login to eliminate timing attacks
DUMMY_PASSWORD = "DummyPassword123!SafeTiming"
DUMMY_HASH = ph.hash(DUMMY_PASSWORD)

# Top common passwords list (sample of highest risk passwords from NIST/SecLists)
TOP_COMMON_PASSWORDS = {
    "123456", "password", "12345678", "qwerty", "123456789", "12345", "1234", "111111",
    "1234567", "dragon", "123123", "baseball", "football", "welcome", "monkey", "charlie",
    "aa123456", "letmein", "master", "shadow", "superman", "starwars", "password123",
    "iloveyou", "princess", "sunshine", "trustno1", "password1", "killer", "matrix",
    "freedom", "testing123", "nepal123", "kathmandu", "sahayog123", "admin123", "password!",
    "computer", "internet", "secret", "default", "changeme", "qwertyuiop", "1234567890"
}


def hash_password(password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return ph.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> Tuple[bool, bool]:
    """
    Verify plaintext password against Argon2id hash.
    Returns (is_valid, needs_rehash).
    """
    try:
        is_valid = ph.verify(hashed_password, plain_password)
        needs_rehash = ph.check_needs_rehash(hashed_password)
        return is_valid, needs_rehash
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False, False


def run_dummy_hash() -> None:
    """Execute a dummy password verification to guarantee uniform execution time."""
    try:
        ph.verify(DUMMY_HASH, "wrong-password-input")
    except Exception:
        pass


def validate_password_policy(password: str, email: str = "", name: str = "") -> Optional[str]:
    """
    Validates password against security policy:
    - Minimum 10 characters
    - Must not contain user's email or name
    - Must not be in top common passwords
    Returns error message if invalid, or None if valid.
    """
    if len(password) < 10:
        return "Password must be at least 10 characters long."
    
    lowered = password.lower()
    
    if email:
        email_prefix = email.split("@")[0].lower()
        if len(email_prefix) >= 3 and email_prefix in lowered:
            return "Password must not contain parts of your email address."
            
    if name:
        parts = [p.strip().lower() for p in name.split() if len(p.strip()) >= 3]
        for part in parts:
            if part in lowered:
                return "Password must not contain parts of your full name."
                
    COMMON_BASE_PATTERNS = {"123456", "12345678", "qwerty", "letmein", "changeme", "admin123"}
    for pattern in COMMON_BASE_PATTERNS:
        if pattern in lowered:
            return "This password contains a common easily-guessed phrase. Please choose a more unique password."

    # Reject passwords starting with 'password' followed by simple numbers/symbols (e.g. password123, password12345)
    if lowered.startswith("password") and (len(lowered) <= 15 or lowered[8:].isdigit()):
        return "This password is too common and easily guessed. Please choose a more unique password."

    if lowered in TOP_COMMON_PASSWORDS:
        return "This password is too common and easily guessed. Please choose a more unique password."

    return None


def generate_secure_token(nbytes: int = 32) -> str:
    """Generate cryptographically secure URL-safe random string."""
    return secrets.token_urlsafe(nbytes)


def hash_token(raw_token: str) -> str:
    """Hash opaque token with SHA-256 for persistent database lookup."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(
    user_id: str,
    role: str,
    token_version: int,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Create short-lived JWT access token."""
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    payload = {
        "sub": str(user_id),
        "role": role,
        "token_version": token_version,
        "type": "access",
        "jti": secrets.token_hex(16),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> Dict[str, Any]:
    """Decode and validate JWT access token."""
    return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.ALGORITHM])


def generate_csrf_token() -> str:
    """Generate CSRF protection token."""
    return secrets.token_hex(32)


def verify_csrf_token(cookie_csrf: str, header_csrf: str) -> bool:
    """Double-submit cookie CSRF validation using constant-time comparison."""
    if not cookie_csrf or not header_csrf:
        return False
    return hmac.compare_digest(cookie_csrf, header_csrf)
