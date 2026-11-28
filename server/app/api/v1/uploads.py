import os
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel

from app.core.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/uploads", tags=["Uploads"])

UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


class UploadResponse(BaseModel):
    url: str
    file_path: str
    filename: str
    mime_type: str
    size: int


def strip_exif_gps(data: bytes, ext: str) -> bytes:
    """
    Strips EXIF metadata (specifically GPS coordinates and camera metadata)
    from JPEG, PNG, and WebP images directly at the byte/container level.
    """
    ext = ext.lower()
    if ext in {".jpg", ".jpeg"}:
        # JPEG: Remove APP1 segment (0xFFE1) containing Exif
        if len(data) >= 4 and data[:2] == b"\xff\xd8":
            out = bytearray(b"\xff\xd8")
            idx = 2
            while idx < len(data):
                if data[idx] != 0xFF:
                    out.extend(data[idx:])
                    break
                marker = data[idx : idx + 2]
                idx += 2
                # Standalone markers with no length payload
                if marker in (b"\xff\xd8", b"\xff\xd9", b"\xff\x00") or (
                    0xFFD0 <= (marker[0] << 8 | marker[1]) <= 0xFFD7
                ):
                    out.extend(marker)
                    continue
                # Start of Scan (SOS): image data follows until end
                if marker == b"\xff\xda":
                    out.extend(marker)
                    out.extend(data[idx:])
                    break
                if idx + 2 > len(data):
                    break
                seg_len = int.from_bytes(data[idx : idx + 2], "big")
                if idx + seg_len > len(data):
                    out.extend(marker)
                    out.extend(data[idx:])
                    break
                payload = data[idx + 2 : idx + seg_len]
                # APP1 marker (0xFFE1) with Exif prefix contains GPS and device metadata
                if marker == b"\xff\xe1" and payload.startswith(b"Exif\x00\x00"):
                    idx += seg_len
                    continue
                out.extend(marker)
                out.extend(data[idx : idx + seg_len])
                idx += seg_len
            return bytes(out)

    elif ext == ".png":
        # PNG: Strip eXIf chunk
        if data.startswith(b"\x89PNG\r\n\x1a\n"):
            out = bytearray(data[:8])
            idx = 8
            while idx + 8 <= len(data):
                chunk_len = int.from_bytes(data[idx : idx + 4], "big")
                chunk_type = data[idx + 4 : idx + 8]
                total_len = 12 + chunk_len
                if idx + total_len > len(data):
                    out.extend(data[idx:])
                    break
                if chunk_type == b"eXIf":
                    idx += total_len
                    continue
                out.extend(data[idx : idx + total_len])
                idx += total_len
            return bytes(out)

    elif ext == ".webp":
        # WebP: Strip EXIF chunk in RIFF container
        if data.startswith(b"RIFF") and len(data) > 12 and data[8:12] == b"WEBP":
            out = bytearray(data[:12])
            idx = 12
            while idx + 8 <= len(data):
                fourcc = data[idx : idx + 4]
                chunk_len = int.from_bytes(data[idx + 4 : idx + 8], "little")
                padded_len = chunk_len + (chunk_len % 2)
                total_len = 8 + padded_len
                if idx + total_len > len(data):
                    out.extend(data[idx:])
                    break
                if fourcc == b"EXIF":
                    idx += total_len
                    continue
                out.extend(data[idx : idx + total_len])
                idx += total_len
            riff_len = len(out) - 8
            out[4:8] = riff_len.to_bytes(4, "little")
            return bytes(out)

    return data


@router.post("", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """
    Secure file upload endpoint.
    - Validates file type (JPG, PNG, WebP)
    - Validates maximum file size (5 MB)
    - Strips EXIF metadata / GPS tags to preserve citizen & volunteer privacy
    - Randomizes stored filename under server/uploads/
    """
    filename = file.filename or "upload.jpg"
    ext = os.path.splitext(filename)[1].lower()

    if ext not in ALLOWED_EXTENSIONS or file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only JPG, PNG, and WebP images are allowed.",
        )

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File size exceeds maximum allowed size of 5 MB.",
        )

    # Process and sanitize image metadata
    cleaned_content = strip_exif_gps(content, ext)

    # Generate secure random filename
    unique_filename = f"{uuid.uuid4().hex}{ext}"
    dest_path = UPLOAD_DIR / unique_filename

    dest_path.write_bytes(cleaned_content)

    url_path = f"/uploads/{unique_filename}"
    return UploadResponse(
        url=url_path,
        file_path=url_path,
        filename=unique_filename,
        mime_type=file.content_type or "image/jpeg",
        size=len(cleaned_content),
    )
