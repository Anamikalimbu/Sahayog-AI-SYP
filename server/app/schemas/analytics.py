from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel


class AnalyticsDateRangeOut(BaseModel):
    from_date: datetime
    to_date: datetime
    district: Optional[str] = None


class DurationStatsOut(BaseModel):
    avg_hours: Optional[float] = None
    median_hours: Optional[float] = None
    sample_size: int = 0


class DistrictCountItem(BaseModel):
    district: str
    count: int


class VolunteerWorkloadItem(BaseModel):
    volunteer_id: str
    name: str
    open_tasks: int
    completed_tasks: int
    total_tasks: int


class DailyTrendPoint(BaseModel):
    date: str
    count: int


class AnalyticsSummaryOut(BaseModel):
    date_range: AnalyticsDateRangeOut
    total_reports: int
    resolution_rate: float
    duplicates_merged_count: int
    active_volunteers: int
    by_status: Dict[str, int]
    by_crisis_type: Dict[str, int]
    by_district: List[DistrictCountItem]
    by_severity: Dict[str, int]
    time_to_assign: DurationStatsOut
    time_to_verify: Optional[DurationStatsOut] = None
    time_to_resolve: Optional[DurationStatsOut] = None
    unavailable_metrics: List[str] = []
    open_tasks_per_volunteer: List[VolunteerWorkloadItem]
    reports_per_day: List[DailyTrendPoint]
