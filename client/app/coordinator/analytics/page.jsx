"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import {
  ReportsTrendChart,
  CategoryBarChart,
  StatusStackedChart,
} from "@/components/analytics/AnalyticsCharts";
import VolunteerWorkloadTable from "@/components/analytics/VolunteerWorkloadTable";
import {
  BarChart3,
  Download,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  Users,
  AlertTriangle,
  Filter,
} from "lucide-react";

const RANGE_PRESETS = [
  { key: "7d", days: 7, labelKey: "analytics.preset_7d" },
  { key: "30d", days: 30, labelKey: "analytics.preset_30d" },
  { key: "90d", days: 90, labelKey: "analytics.preset_90d" },
];

const DEFAULT_DISTRICTS = [
  "Sunsari",
  "Morang",
  "Jhapa",
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
  "Sindhupalchok",
  "Chitwan",
  "Kaski",
  "Kailali",
  "Dhankuta",
];

const STATUS_KEYS = [
  "reported",
  "verified",
  "assigned",
  "in_progress",
  "resolved",
  "rejected",
  "closed",
];

const CRISIS_KEYS = ["flood", "landslide", "earthquake", "fire", "medical", "other"];
const SEVERITY_KEYS = ["critical", "high", "medium", "low"];

function computeDateWindow(rangeKey) {
  const preset = RANGE_PRESETS.find((p) => p.key === rangeKey) || RANGE_PRESETS[1];
  const to = new Date();
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - preset.days);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function escapeCsv(val) {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading analytics">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-32 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse border border-slate-200 dark:border-slate-800"
          />
        ))}
      </div>
      <div className="h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse border border-slate-200 dark:border-slate-800" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse border border-slate-200 dark:border-slate-800" />
        <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse border border-slate-200 dark:border-slate-800" />
      </div>
    </div>
  );
}

function AnalyticsDashboardInner() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlRange = searchParams.get("range");
  const rangeKey = RANGE_PRESETS.some((p) => p.key === urlRange) ? urlRange : "30d";
  const selectedDistrict = searchParams.get("district") || "";

  const [data, setData] = useState(null);
  const [knownDistricts, setKnownDistricts] = useState(DEFAULT_DISTRICTS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const updateUrlFilters = (nextRange, nextDistrict) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", nextRange);
    if (nextDistrict) {
      params.set("district", nextDistrict);
    } else {
      params.delete("district");
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const fetchSummary = useCallback(
    async (isInitial = false) => {
      try {
        if (isInitial) setLoading(true);
        setRefreshing(true);
        setError(null);
        const { from, to } = computeDateWindow(rangeKey);
        const qs = new URLSearchParams({ from, to });
        if (selectedDistrict) {
          qs.set("district", selectedDistrict);
        }
        const res = await api.get(`/analytics/summary?${qs.toString()}`);
        const payload = res?.data || res;
        setData(payload);

        if (Array.isArray(payload?.by_district) && payload.by_district.length > 0) {
          setKnownDistricts((prev) => {
            const merged = new Set([...prev, ...payload.by_district.map((d) => d.district)]);
            return Array.from(merged).sort();
          });
        }
      } catch (err) {
        setError(err?.message || t("analytics.error_desc"));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [rangeKey, selectedDistrict, t]
  );

  useEffect(() => {
    fetchSummary(data === null);
  }, [fetchSummary]); // eslint-disable-line react-hooks/exhaustive-deps

  const statusItems = useMemo(() => {
    const map = data?.by_status || {};
    return STATUS_KEYS.map((key) => ({
      key,
      label: t(`analytics.status_${key}`),
      count: Number(map[key] || 0),
    }));
  }, [data, t]);

  const crisisItems = useMemo(() => {
    const map = data?.by_crisis_type || {};
    return CRISIS_KEYS.map((key) => ({
      key,
      label: t(`analytics.crisis_${key}`),
      count: Number(map[key] || 0),
    }));
  }, [data, t]);

  const severityItems = useMemo(() => {
    const map = data?.by_severity || {};
    return SEVERITY_KEYS.map((key) => ({
      key,
      label: t(`analytics.sev_${key}`),
      count: Number(map[key] || 0),
    }));
  }, [data, t]);

  const districtItems = useMemo(() => {
    const list = Array.isArray(data?.by_district) ? data.by_district : [];
    return list.map((item) => ({
      key: item.district,
      label: item.district,
      count: Number(item.count || 0),
    }));
  }, [data]);

  const handleExportSummaryCsv = () => {
    if (!data) return;
    const rows = [
      ["Section", "Metric / Category", "Value", "Extra"],
      ["KPI", t("analytics.kpi_total_reports"), data.total_reports, `Duplicates merged: ${data.duplicates_merged_count}`],
      ["KPI", t("analytics.kpi_resolution_rate"), `${data.resolution_rate}%`, ""],
      [
        "KPI",
        t("analytics.kpi_avg_resolve"),
        t("analytics.kpi_not_available"),
        t("analytics.kpi_resolve_missing_note"),
      ],
      [
        "KPI",
        "Time to Assign (Avg / Median Hours)",
        data.time_to_assign?.avg_hours ?? "N/A",
        `Median: ${data.time_to_assign?.median_hours ?? "N/A"} (n=${data.time_to_assign?.sample_size ?? 0})`,
      ],
      ["KPI", t("analytics.kpi_active_volunteers"), data.active_volunteers, ""],
      [],
      ["Status Breakdown", "Status", "Count", ""],
      ...statusItems.map((s) => ["Status Breakdown", s.label, s.count, ""]),
      [],
      ["Crisis Types", "Crisis Type", "Count", ""],
      ...crisisItems.map((c) => ["Crisis Types", c.label, c.count, ""]),
      [],
      ["Severity", "Severity", "Count", ""],
      ...severityItems.map((s) => ["Severity", s.label, s.count, ""]),
      [],
      ["Top Districts", "District", "Count", ""],
      ...districtItems.map((d) => ["Top Districts", d.label, d.count, ""]),
      [],
      ["Daily Trend", "Date", "Reports", ""],
      ...(data.reports_per_day || []).map((pt) => ["Daily Trend", pt.date, pt.count, ""]),
      [],
      ["Volunteer Workload", "Volunteer", "Open Tasks", "Completed / Total"],
      ...(data.open_tasks_per_volunteer || []).map((v) => [
        "Volunteer Workload",
        v.name,
        v.open_tasks,
        `${v.completed_tasks} / ${v.total_tasks}`,
      ]),
    ];

    const csvText = rows.map((line) => line.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob(["\ufeff" + csvText], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slugDist = selectedDistrict ? selectedDistrict.toLowerCase() : "all";
    link.href = url;
    link.download = `sahayog_analytics_${rangeKey}_${slugDist}.csv`;
    document.body.appendChild(link);
    link.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header & URL Filter Controls */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {t("analytics.page_title")}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {t("analytics.page_subtitle")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fetchSummary(false)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>{t("analytics.refresh")}</span>
            </button>

            <button
              type="button"
              onClick={handleExportSummaryCsv}
              disabled={!data || loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white shadow-xs transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t("analytics.export_csv")}</span>
            </button>
          </div>
        </div>

        {/* Date presets + District selector */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("analytics.filter_range")}>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mr-1">
              {t("analytics.filter_range")}:
            </span>
            {RANGE_PRESETS.map((preset) => {
              const active = rangeKey === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => updateUrlFilters(preset.key, selectedDistrict)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? "bg-brand-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {t(preset.labelKey)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <label htmlFor="analytics-district-select" className="font-bold text-slate-600 dark:text-slate-300">
              {t("analytics.filter_district")}:
            </label>
            <select
              id="analytics-district-select"
              value={selectedDistrict}
              onChange={(e) => updateUrlFilters(rangeKey, e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">{t("analytics.all_districts")}</option>
              {knownDistricts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Loading / Error / Content */}
      {loading ? (
        <AnalyticsSkeleton />
      ) : error ? (
        <div
          role="alert"
          className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3"
        >
          <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            {t("analytics.error_title")}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {error}
          </p>
          <button
            type="button"
            onClick={() => fetchSummary(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-600 text-white hover:bg-brand-700 transition"
          >
            {t("analytics.retry")}
          </button>
        </div>
      ) : (
        <>
          {/* Top Row: 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* 1. Total Reports */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t("analytics.kpi_total_reports")}
                </span>
                <span className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
                  <FileSpreadsheet className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
                {data?.total_reports ?? 0}
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t("analytics.kpi_total_sub", { merged: data?.duplicates_merged_count ?? 0 })}
              </p>
            </div>

            {/* 2. Resolution Rate */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t("analytics.kpi_resolution_rate")}
                </span>
                <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
                {data?.resolution_rate ?? 0}%
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t("analytics.kpi_resolution_sub")}
              </p>
            </div>

            {/* 3. Avg Time to Resolve (transparent N/A + assign latency) */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t("analytics.kpi_avg_resolve")}
                </span>
                <span className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
                {t("analytics.kpi_not_available")}
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t("analytics.kpi_resolve_missing_note")}
              </p>
              {data?.time_to_assign?.avg_hours != null && (
                <p className="text-[11px] font-bold text-brand-700 dark:text-brand-300">
                  {t("analytics.kpi_avg_assign_note", { hours: data.time_to_assign.avg_hours })} •{" "}
                  {t("analytics.kpi_median_assign_note", {
                    hours: data.time_to_assign.median_hours ?? data.time_to_assign.avg_hours,
                    count: data.time_to_assign.sample_size ?? 0,
                  })}
                </p>
              )}
            </div>

            {/* 4. Active Volunteers */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {t("analytics.kpi_active_volunteers")}
                </span>
                <span className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
                {data?.active_volunteers ?? 0}
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t("analytics.kpi_volunteers_sub")}
              </p>
            </div>
          </div>

          {data?.total_reports === 0 && (
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-center space-y-1">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {t("analytics.empty_title")}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t("analytics.empty_desc")}
              </p>
            </div>
          )}

          {/* Trend Line Chart */}
          <ReportsTrendChart
            title={t("analytics.chart_trend_title")}
            data={data?.reports_per_day || []}
            xLabel={t("analytics.axis_date")}
            yLabel={t("analytics.axis_reports")}
          />

          {/* Categorical Breakdown Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CategoryBarChart
              title={t("analytics.chart_crisis_title")}
              items={crisisItems}
              axisLabel={t("analytics.axis_category")}
              countLabel={t("analytics.axis_count")}
            />

            <CategoryBarChart
              title={t("analytics.chart_district_title")}
              items={districtItems}
              axisLabel={t("analytics.filter_district")}
              countLabel={t("analytics.axis_count")}
            />

            <StatusStackedChart
              title={t("analytics.chart_status_title")}
              items={statusItems}
              axisLabel={t("analytics.axis_category")}
              countLabel={t("analytics.axis_count")}
            />

            <CategoryBarChart
              title={t("analytics.chart_severity_title")}
              items={severityItems}
              axisLabel={t("analytics.axis_category")}
              countLabel={t("analytics.axis_count")}
              useSeverityPalette={true}
            />
          </div>

          {/* Sortable Volunteer Workload Table */}
          <VolunteerWorkloadTable rows={data?.open_tasks_per_volunteer || []} />
        </>
      )}
    </div>
  );
}

export default function CoordinatorAnalyticsPage() {
  const { t } = useI18n();
  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title={t("analytics.page_title")}>
      <Suspense fallback={<AnalyticsSkeleton />}>
        <AnalyticsDashboardInner />
      </Suspense>
    </AppLayout>
  );
}
