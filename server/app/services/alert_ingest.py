import asyncio
import json
import logging
import uuid
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, settings as default_settings
from app.models.public import Alert
from app.models.user import RoleEnum, User
from app.services.audit import log_audit_event
from app.services.notifications.dispatcher import dispatch_notification

logger = logging.getLogger(__name__)

DEFAULT_MOCK_DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "mock_flood_readings.json"


@dataclass
class RawReading:
    """Normalized hazard telemetry reading produced by a HazardSource adapter."""

    external_id: str
    river_name: str
    district: str
    water_level: float
    timestamp: str
    source: str = "mock"
    warning_level: Optional[float] = None
    danger_level: Optional[float] = None
    river_name_ne: Optional[str] = None
    district_ne: Optional[str] = None
    station_id: Optional[str] = None
    unit: str = "m"
    trend: Optional[str] = None
    raw_payload: Dict[str, Any] = field(default_factory=dict)


@dataclass
class IngestSummary:
    """Result summary returned by ingest_hazard_alerts."""

    created_count: int = 0
    skipped_duplicates: int = 0
    below_threshold: int = 0
    errors: List[str] = field(default_factory=list)
    created_ids: List[uuid.UUID] = field(default_factory=list)


class HazardSource(ABC):
    """Pluggable interface for external or mock hazard data sources."""

    source_name: str = "unknown"

    @abstractmethod
    async def fetch(self) -> List[RawReading]:
        """Fetch raw readings from the hazard feed."""
        raise NotImplementedError


class MockFloodSource(HazardSource):
    """Mock flood telemetry adapter reading from a local JSON feed or in-memory records."""

    source_name = "mock"

    def __init__(
        self,
        records: Optional[Sequence[Dict[str, Any]]] = None,
        data_path: Optional[Path] = None,
    ) -> None:
        self._records = list(records) if records is not None else None
        self._data_path = data_path or DEFAULT_MOCK_DATA_PATH

    async def fetch(self) -> List[RawReading]:
        if self._records is not None:
            payload = self._records
        else:
            raw_text = self._data_path.read_text(encoding="utf-8")
            payload = json.loads(raw_text)

        readings: List[RawReading] = []
        for item in payload:
            readings.append(
                RawReading(
                    external_id=str(item["external_id"]),
                    river_name=str(item["river_name"]),
                    river_name_ne=item.get("river_name_ne"),
                    district=str(item["district"]),
                    district_ne=item.get("district_ne"),
                    water_level=float(item["water_level"]),
                    warning_level=(
                        float(item["warning_level"])
                        if item.get("warning_level") is not None
                        else None
                    ),
                    danger_level=(
                        float(item["danger_level"])
                        if item.get("danger_level") is not None
                        else None
                    ),
                    timestamp=str(item["timestamp"]),
                    source=str(item.get("source") or self.source_name),
                    station_id=item.get("station_id"),
                    unit=str(item.get("unit") or "m"),
                    trend=item.get("trend"),
                    raw_payload=dict(item),
                )
            )
        return readings


class BipadSource(HazardSource):
    """Stub adapter for Nepal's BIPAD Portal hazard API (real integration pending)."""

    source_name = "bipad"

    def __init__(self, base_url: Optional[str] = None, api_key: Optional[str] = None) -> None:
        self.base_url = base_url
        self.api_key = api_key

    async def fetch(self) -> List[RawReading]:
        # TODO: Implement real BIPAD Portal API integration (httpx GET to BIPAD alert/realtime endpoints,
        # map BIPAD hazard schema to RawReading with deterministic external_id like f"bipad-{id}").
        raise NotImplementedError(
            "BipadSource.fetch() is a stub; integrate real BIPAD Portal endpoints before enabling."
        )


class DhmSource(HazardSource):
    """Stub adapter for Nepal Department of Hydrology & Meteorology (DHM) telemetry."""

    source_name = "dhm"

    def __init__(self, base_url: Optional[str] = None, api_key: Optional[str] = None) -> None:
        self.base_url = base_url
        self.api_key = api_key

    async def fetch(self) -> List[RawReading]:
        # TODO: Implement real DHM hydrology station feed adapter (httpx GET to DHM river-watch endpoints,
        # normalize water level & station warning/danger thresholds into RawReading).
        raise NotImplementedError(
            "DhmSource.fetch() is a stub; integrate real DHM hydrology station feeds before enabling."
        )


def resolve_thresholds(
    reading: RawReading,
    cfg: Settings = default_settings,
) -> Tuple[float, float]:
    """Compute effective (warning_level, danger_level) using reading metadata and Settings."""
    base_warning = (
        reading.warning_level
        if reading.warning_level is not None
        else cfg.ALERT_FLOOD_WARNING_DEFAULT_M
    )
    base_danger = (
        reading.danger_level
        if reading.danger_level is not None
        else cfg.ALERT_FLOOD_DANGER_DEFAULT_M
    )
    return (
        base_warning * cfg.ALERT_WARNING_RATIO,
        base_danger * cfg.ALERT_DANGER_RATIO,
    )


def evaluate_reading(
    reading: RawReading,
    cfg: Settings = default_settings,
) -> Optional[str]:
    """Evaluate a reading against configured thresholds -> 'critical', 'warning', or None."""
    warning_level, danger_level = resolve_thresholds(reading, cfg)
    if reading.water_level > danger_level:
        return "critical"
    if reading.water_level > warning_level:
        return "warning"
    return None


def render_alert_content(
    reading: RawReading,
    level: str,
    cfg: Settings = default_settings,
) -> Tuple[str, str, str, str]:
    """Generate bilingual (EN + NE) title and body strings from a hazard reading template."""
    warning_level, danger_level = resolve_thresholds(reading, cfg)
    river_ne = reading.river_name_ne or reading.river_name
    district_ne = reading.district_ne or reading.district

    if level == "critical":
        title = f"CRITICAL Flood Alert: {reading.river_name} ({reading.district})"
        title_ne = f"गम्भीर बाढी चेतावनी: {river_ne} ({district_ne})"
        action_en = "Move immediately to higher ground and follow local evacuation orders."
        action_ne = "तुरुन्तै सुरक्षित उच्च स्थानमा सर्नुहोस् र स्थानीय उद्धार निर्देशन पालना गर्नुहोस्।"
    else:
        title = f"Flood Warning: {reading.river_name} ({reading.district})"
        title_ne = f"बाढी सतर्कता: {river_ne} ({district_ne})"
        action_en = "Stay away from riverbanks and keep emergency supplies ready."
        action_ne = "नदी किनारबाट टाढा रहनुहोस् र आपतकालीन सामग्री तयार राख्नुहोस्।"

    trend_en = f" Trend: {reading.trend}." if reading.trend else ""
    body = (
        f"Water level at {reading.river_name} ({reading.district}) reached "
        f"{reading.water_level:.2f} {reading.unit}, exceeding the "
        f"{'danger' if level == 'critical' else 'warning'} threshold "
        f"(warning: {warning_level:.2f} {reading.unit}, danger: {danger_level:.2f} {reading.unit}) "
        f"as of {reading.timestamp}.{trend_en} {action_en}"
    )
    body_ne = (
        f"{district_ne} स्थित {river_ne} को जलसतह {reading.water_level:.2f} {reading.unit} पुगेको छ, "
        f"जुन {'खतरा' if level == 'critical' else 'सतर्कता'} तहभन्दा माथि हो "
        f"(सतर्कता: {warning_level:.2f} {reading.unit}, खतरा: {danger_level:.2f} {reading.unit}, "
        f"समय: {reading.timestamp})। {action_ne}"
    )
    return title, title_ne, body, body_ne


async def _fetch_source_safe(
    source: HazardSource,
    timeout_seconds: float,
) -> Tuple[List[RawReading], Optional[str]]:
    """Fetch readings with timeout and isolated exception handling."""
    try:
        readings = await asyncio.wait_for(source.fetch(), timeout=timeout_seconds)
        return readings, None
    except asyncio.TimeoutError:
        msg = f"Hazard source '{source.source_name}' timed out after {timeout_seconds}s"
        logger.warning(msg)
        return [], msg
    except Exception as exc:
        msg = f"Hazard source '{source.source_name}' failed: {exc}"
        logger.exception("Error fetching hazard source '%s'", source.source_name)
        return [], msg


async def ingest_hazard_alerts(
    db: AsyncSession,
    sources: Optional[Sequence[HazardSource]] = None,
    cfg: Settings = default_settings,
    actor_id: Optional[uuid.UUID] = None,
    notify_admins: bool = True,
) -> IngestSummary:
    """Poll configured hazard sources and insert draft alerts for admin verification.

    NEVER publishes alerts automatically: every created row has status='draft'.
    """
    active_sources = list(sources) if sources is not None else [MockFloodSource()]
    summary = IngestSummary()
    all_readings: List[RawReading] = []

    for src in active_sources:
        readings, err = await _fetch_source_safe(src, cfg.ALERT_INGEST_TIMEOUT_SECONDS)
        if err:
            summary.errors.append(err)
            continue
        all_readings.extend(readings)

    candidate_ids = [r.external_id for r in all_readings if r.external_id]
    existing_ids: set[str] = set()
    if candidate_ids:
        res = await db.execute(
            select(Alert.external_id).where(Alert.external_id.in_(candidate_ids))
        )
        existing_ids = {row[0] for row in res.all() if row[0]}

    seen_in_batch: set[str] = set()
    now_utc = datetime.now(timezone.utc)

    for reading in all_readings:
        level = evaluate_reading(reading, cfg)
        if level is None:
            summary.below_threshold += 1
            continue

        if reading.external_id in existing_ids or reading.external_id in seen_in_batch:
            summary.skipped_duplicates += 1
            continue

        seen_in_batch.add(reading.external_id)
        title, title_ne, body, body_ne = render_alert_content(reading, level, cfg)
        raw_payload = reading.raw_payload or {
            "external_id": reading.external_id,
            "river_name": reading.river_name,
            "district": reading.district,
            "water_level": reading.water_level,
            "warning_level": reading.warning_level,
            "danger_level": reading.danger_level,
            "timestamp": reading.timestamp,
            "source": reading.source,
        }

        draft = Alert(
            level=level,
            title=title,
            title_ne=title_ne,
            body=body,
            body_ne=body_ne,
            district=reading.district,
            expires_at=now_utc + timedelta(hours=24),
            status="draft",  # Enforce human-in-the-loop: NEVER auto-publish
            source=reading.source,
            external_id=reading.external_id,
            raw_data=json.dumps(raw_payload, ensure_ascii=False),
        )
        db.add(draft)
        await db.flush()
        summary.created_count += 1
        summary.created_ids.append(draft.id)

    if summary.created_count > 0:
        await log_audit_event(
            db,
            action="alert.ingest_drafts",
            entity_type="alert",
            actor_id=actor_id,
            after={
                "created_count": summary.created_count,
                "created_ids": [str(cid) for cid in summary.created_ids],
                "skipped_duplicates": summary.skipped_duplicates,
            },
        )
        if notify_admins:
            admins_res = await db.execute(
                select(User).where(
                    User.role == RoleEnum.ADMIN,
                    User.is_active.is_(True),
                )
            )
            admins = admins_res.scalars().all()
            for admin_user in admins:
                await dispatch_notification(
                    db,
                    user_id=admin_user.id,
                    type="alert_draft_pending",
                    title="New hazard alert draft pending review",
                    body=(
                        f"{summary.created_count} automated hazard alert draft(s) created "
                        "and awaiting admin approval."
                    ),
                    link="/admin/alerts",
                )

    return summary
