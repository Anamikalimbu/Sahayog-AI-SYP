import io
import uuid
import pytest
from httpx import AsyncClient


async def get_token_for(client: AsyncClient, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


def make_dummy_jpeg_with_exif() -> bytes:
    """Creates a minimal valid JPEG byte stream with an APP1 EXIF segment (containing GPS marker)."""
    soi = b"\xff\xd8"
    # APP1 segment with Exif\0\0 and dummy GPS metadata
    exif_payload = b"Exif\x00\x00GPS_DATA_LAT_26_8378_LON_87_1592"
    app1_marker = b"\xff\xe1"
    app1_len = (len(exif_payload) + 2).to_bytes(2, "big")
    app1_segment = app1_marker + app1_len + exif_payload
    # Dummy DQT, SOF0, SOS, and EOI
    body = b"\xff\xdb\x00\x04\x00\x00\xff\xc0\x00\x0b\x08\x00\x01\x00\x01\x01\x01\x11\x00\xff\xda\x00\x08\x01\x01\x00\x00\x3f\x00\xff\xd9"
    return soi + app1_segment + body


@pytest.mark.asyncio
async def test_upload_unauthenticated(client: AsyncClient):
    """Unauthenticated upload requests must be rejected with 401."""
    jpeg_data = make_dummy_jpeg_with_exif()
    files = {"file": ("test.jpg", io.BytesIO(jpeg_data), "image/jpeg")}
    res = await client.post("/api/v1/uploads", files=files)
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_upload_bad_type(client: AsyncClient):
    """Uploading non-image files or unsupported extensions must return 400."""
    token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")
    headers = {"Authorization": f"Bearer {token}"}

    # Text file
    files = {"file": ("malicious.txt", io.BytesIO(b"malicious script or text"), "text/plain")}
    res = await client.post("/api/v1/uploads", files=files, headers=headers)
    assert res.status_code == 400
    assert "Invalid file type" in res.json()["detail"]

    # PDF file
    files_pdf = {"file": ("document.pdf", io.BytesIO(b"%PDF-1.4 dummy"), "application/pdf")}
    res_pdf = await client.post("/api/v1/uploads", files=files_pdf, headers=headers)
    assert res_pdf.status_code == 400


@pytest.mark.asyncio
async def test_upload_too_large(client: AsyncClient):
    """Uploading files exceeding 5 MB must return 400."""
    token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")
    headers = {"Authorization": f"Bearer {token}"}

    # 5 MB + 1 KB dummy payload
    oversized_data = b"0" * (5 * 1024 * 1024 + 1024)
    files = {"file": ("huge.jpg", io.BytesIO(oversized_data), "image/jpeg")}
    res = await client.post("/api/v1/uploads", files=files, headers=headers)
    assert res.status_code in [400, 413]
    assert "5 MB" in res.json()["detail"]


@pytest.mark.asyncio
async def test_upload_valid_image_and_exif_strip(client: AsyncClient):
    """Valid image upload succeeds, randomizes filename, strips EXIF GPS, and is retrievable."""
    token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")
    headers = {"Authorization": f"Bearer {token}"}

    jpeg_data = make_dummy_jpeg_with_exif()
    assert b"GPS_DATA_LAT" in jpeg_data

    files = {"file": ("incident_photo.jpg", io.BytesIO(jpeg_data), "image/jpeg")}
    res = await client.post("/api/v1/uploads", files=files, headers=headers)
    assert res.status_code == 201

    data = res.json()
    assert "url" in data
    assert "file_path" in data
    assert data["url"].startswith("/uploads/")
    assert data["filename"].endswith(".jpg")
    assert data["mime_type"] == "image/jpeg"

    # Verify that the served file has EXIF stripped (no GPS_DATA_LAT)
    static_res = await client.get(data["url"])
    assert static_res.status_code == 200
    served_bytes = static_res.content
    assert b"GPS_DATA_LAT" not in served_bytes


@pytest.mark.asyncio
async def test_incident_with_media_urls(client: AsyncClient):
    """Incidents created with media_urls store IncidentMedia and return media in details and track."""
    citizen_token = await get_token_for(client, "citizen@sahayog.test", "Citizen123!")
    headers = {"Authorization": f"Bearer {citizen_token}"}

    # 1. Upload an image
    jpeg_data = make_dummy_jpeg_with_exif()
    upload_res = await client.post(
        "/api/v1/uploads",
        files={"file": ("flood.jpg", io.BytesIO(jpeg_data), "image/jpeg")},
        headers=headers,
    )
    assert upload_res.status_code == 201
    media_url = upload_res.json()["url"]

    # 2. Create incident with media_urls
    client_uuid = str(uuid.uuid4())
    payload = {
        "description": "Rising floodwaters with attached photo evidence.",
        "crisis_type": "flood",
        "location_text": "Barahakshetra Ward 4, Sunsari",
        "district": "Sunsari",
        "client_uuid": client_uuid,
        "media_urls": [media_url],
    }
    inc_res = await client.post("/api/v1/incidents", json=payload, headers=headers)
    assert inc_res.status_code == 201
    inc_data = inc_res.json()
    assert len(inc_data["media"]) == 1
    assert inc_data["media"][0]["file_path"] == media_url

    # 3. Verify coordinator / detail endpoint returns media
    detail_res = await client.get(f"/api/v1/incidents/{inc_data['id']}", headers=headers)
    assert detail_res.status_code == 200
    detail_data = detail_res.json()
    assert len(detail_data["media"]) == 1
    assert detail_data["media"][0]["file_path"] == media_url

    # 4. Verify public tracking endpoint returns media
    track_res = await client.get(f"/api/v1/incidents/track/{inc_data['public_id']}")
    assert track_res.status_code == 200
    track_data = track_res.json()
    assert len(track_data["media"]) == 1
    assert track_data["media"][0]["file_path"] == media_url
