"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import {
  BarChart3,
  Download,
  FileText,
  AlertTriangle,
  Users,
  CheckCircle2,
  Package,
  Activity,
  Layers,
  Clock,
  MapPin,
  Shield,
  Loader2,
  RefreshCw,
  TrendingUp,
  Brain,
  Filter,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { getChartCategoryColor } from "@/lib/theme";

export default function CoordinatorAnalyticsPage() {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [aiAccuracy, setAiAccuracy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const fetchAnalytics = async () => {
    try {
      setRefreshing(true);
      const [res, accRes] = await Promise.all([
        api.get("/analytics/overview"),
        api.get("/analytics/ai-accuracy").catch(() => null),
      ]);
      setData(res.data || res);
      setAiAccuracy(accRes?.data || accRes || null);
    } catch (err) {
      console.error("Failed to load analytics overview:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleExportCSV = async () => {
    try {
      setDownloadingCsv(true);
      const token = localStorage.getItem("sahayog_token");
      const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
      const resp = await fetch(`${baseURL}/analytics/export/csv`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!resp.ok) {
        throw new Error("CSV generation failed");
      }
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sahayog_crisis_sitrep_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert("Failed to export CSV: " + err.message);
    } finally {
      setDownloadingCsv(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      setDownloadingPdf(true);
      const token = localStorage.getItem("sahayog_token");
      const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
      const params = new URLSearchParams();
      if (selectedDistrict && selectedDistrict !== "all") {
        params.append("district", selectedDistrict);
      }
      if (fromDate) {
        params.append("from", fromDate);
      }
      if (toDate) {
        params.append("to", toDate);
      }
      const qs = params.toString() ? `?${params.toString()}` : "";
      const resp = await fetch(`${baseURL}/analytics/sitrep.pdf${qs}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!resp.ok) {
        throw new Error("PDF SitRep generation failed");
      }
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sahayog_crisis_sitrep_${new Date().toISOString().split("T")[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert("Failed to export PDF: " + err.message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading) {
    return (
      <AppLayout allowedRoles={["coordinator", "admin"]} title="Situation Intelligence Room">
        <div className="flex flex-col items-center justify-center py-24 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500 font-medium">Aggregating provincial crisis data...</p>
        </div>
      </AppLayout>
    );
  }

  const inc = data?.incidents || {};
  const crisisDist = data?.by_crisis_type || {};
  const priorityDist = data?.by_priority_label || {};
  const districtDist = data?.by_district || {};
  const tasks = data?.tasks || {};
  const volunteers = data?.volunteers || {};
  const resources = data?.resources_by_category || {};
  const velocity = data?.operational_velocity || {};

  const totalCrisisCount = Object.values(crisisDist).reduce((a, b) => a + b, 0) || 1;
  const totalPriorityCount = Object.values(priorityDist).reduce((a, b) => a + b, 0) || 1;

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Crisis Intelligence & Situation Room">
      <div className="space-y-6">
        {/* Header & Export Action */}
        <div className="flex flex-col gap-4 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                <span>Provincial Crisis Intelligence Overview</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Real-time situation report across Koshi Province & national disaster coordination zones.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={fetchAnalytics}
                disabled={refreshing}
                className="p-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition"
                title="Refresh Analytics"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-brand-600 dark:text-brand-400" : ""}`} />
              </button>
            </div>
          </div>

          {/* SitRep Filters & Export Controls */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <Filter className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span className="font-semibold text-slate-600 dark:text-slate-300">{t("sitrep.filter_district")}:</span>
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="bg-transparent border-none text-slate-800 dark:text-slate-100 text-xs font-medium focus:ring-0 focus:outline-none cursor-pointer"
                >
                  <option value="">{t("sitrep.all_districts")}</option>
                  <option value="Sunsari">Sunsari</option>
                  <option value="Morang">Morang</option>
                  <option value="Jhapa">Jhapa</option>
                  <option value="Kathmandu">Kathmandu</option>
                  <option value="Lalitpur">Lalitpur</option>
                  <option value="Bhaktapur">Bhaktapur</option>
                  <option value="Kaski">Kaski</option>
                  <option value="Dhankuta">Dhankuta</option>
                </select>
              </div>

              <div className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{t("sitrep.from_date")}:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="bg-transparent border-none text-slate-800 dark:text-slate-100 text-xs font-medium focus:ring-0 focus:outline-none"
                />
              </div>

              <div className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{t("sitrep.to_date")}:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="bg-transparent border-none text-slate-800 dark:text-slate-100 text-xs font-medium focus:ring-0 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleExportPDF}
                disabled={downloadingPdf}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-2 disabled:opacity-50"
              >
                {downloadingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                <span>{downloadingPdf ? t("sitrep.downloading_pdf") : t("sitrep.download_pdf")}</span>
              </button>

              <button
                onClick={handleExportCSV}
                disabled={downloadingCsv}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-2 disabled:opacity-50"
              >
                {downloadingCsv ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{downloadingCsv ? t("sitrep.exporting_csv") : t("sitrep.export_csv")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 5 KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Total Reports
            </span>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-2xl font-black text-slate-900 dark:text-slate-100">{inc.total || 0}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">events</span>
            </div>
            <span className="text-[11px] text-brand-600 dark:text-brand-400 font-semibold block pt-0.5">
              {inc.needs_review || 0} in review
            </span>
          </div>

          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Verified Incidents
            </span>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{inc.verified || 0}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                ({Math.round(((inc.verified || 0) / Math.max(1, inc.total || 1)) * 100)}%)
              </span>
            </div>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold block pt-0.5">
              Official triage confirmed
            </span>
          </div>

          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Active Missions
            </span>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-2xl font-black text-amber-600 dark:text-amber-400">{tasks.active_missions || 0}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">deployed</span>
            </div>
            <span className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold block pt-0.5">
              {tasks.completed_missions || 0} completed
            </span>
          </div>

          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              People Affected
            </span>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-2xl font-black text-brand-600 dark:text-brand-400">{inc.estimated_people_affected || 0}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">citizens</span>
            </div>
            <span className="text-[11px] text-brand-700 dark:text-brand-300 font-semibold block pt-0.5">
              Aggregated headcount
            </span>
          </div>

          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Volunteer Force
            </span>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-2xl font-black text-sky-600 dark:text-sky-400">{volunteers.total_registered || 0}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">registered</span>
            </div>
            <span className="text-[11px] text-sky-700 dark:text-sky-300 font-semibold block pt-0.5">
              {volunteers.deployment_rate_percent || 0}% active deployment
            </span>
          </div>
        </div>

        {/* AI Extraction Accuracy Intelligence Card */}
        {aiAccuracy && (
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center space-x-2">
                <Brain className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <h3 className="font-bold text-xs text-slate-900 dark:text-slate-100">
                  {t("ai_explain.accuracy_title") || "AI Extraction Accuracy"}
                </h3>
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  ({aiAccuracy.total_feedback_count} {t("ai_explain.accuracy_feedbacks") || "Coordinator Audits"})
                </span>
              </div>

              <div className="flex items-center space-x-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {t("ai_explain.accuracy_overall") || "Overall Accuracy"}:
                </span>
                <span className="text-sm font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
                  {aiAccuracy.overall_accuracy_percent}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {aiAccuracy.fields &&
                Object.entries(aiAccuracy.fields).map(([fieldName, stat]) => {
                  const labelMap = {
                    crisis_type: t("ai_explain.field_crisis_type") || "Crisis Category",
                    people_affected: t("ai_explain.field_people_affected") || "People Affected",
                    needs: t("ai_explain.field_needs") || "Immediate Needs",
                    vulnerable_groups: t("ai_explain.field_vulnerable_groups") || "Vulnerable Demographics",
                  };
                  return (
                    <div
                      key={fieldName}
                      className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                          {labelMap[fieldName] || fieldName}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs">
                          {stat.accuracy_percent}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-1 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${stat.accuracy_percent}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400 dark:text-slate-500 pt-0.5">
                        <span>{stat.correct} correct</span>
                        {stat.wrong > 0 && <span className="text-red-500 dark:text-red-400 font-medium">{stat.wrong} wrong</span>}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* 2-Column Main Intelligence Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Crisis Distribution & Urgency Spread */}
          <div className="space-y-6">
            {/* Crisis Type Breakdown */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-red-500 dark:text-red-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Crisis Breakdown by Disaster Type
                  </h3>
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                  {totalCrisisCount} events
                </span>
              </div>

              <div className="space-y-3">
                {Object.entries(crisisDist).map(([type, count], idx) => {
                  const pct = Math.round((count / totalCrisisCount) * 100);
                  const barColor = getChartCategoryColor(idx).bgClass;

                  return (
                    <div key={type} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="capitalize text-slate-800 dark:text-slate-200">{type}</span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Urgency & Priority Tiers */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Incident Priority Distribution
                  </h3>
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                  AI + Coordinator Weighted
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: "critical", bg: "bg-red-50 dark:bg-red-950/60", border: "border-red-200 dark:border-red-800", text: "text-red-700 dark:text-red-300" },
                  { label: "high", bg: "bg-crisis-high/10 dark:bg-crisis-high/20", border: "border-crisis-high/30", text: "text-crisis-high" },
                  { label: "medium", bg: "bg-amber-50 dark:bg-amber-950/60", border: "border-amber-200 dark:border-amber-800", text: "text-amber-800 dark:text-amber-300" },
                  { label: "low", bg: "bg-emerald-50 dark:bg-emerald-950/60", border: "border-emerald-200 dark:border-emerald-800", text: "text-emerald-700 dark:text-emerald-300" },
                ].map((tier) => {
                  const count = priorityDist[tier.label] || 0;
                  const pct = Math.round((count / totalPriorityCount) * 100);

                  return (
                    <div
                      key={tier.label}
                      className={`p-3 rounded-xl border ${tier.bg} ${tier.border} text-center space-y-0.5`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        {tier.label}
                      </span>
                      <span className={`text-xl font-black ${tier.text} block`}>
                        {count}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono block">
                        {pct}% of queue
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Operational Velocity & Latency */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white p-5 rounded-2xl shadow-sm space-y-3 border border-slate-800">
              <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
                <Clock className="w-4 h-4 text-brand-400" />
                <h3 className="font-bold text-sm text-white">
                  Operational Response Velocity
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[11px]">Avg Dispatch Latency:</span>
                  <div className="text-xl font-black text-brand-400">
                    {velocity.avg_dispatch_minutes || 18.5} <span className="text-xs font-normal text-slate-400">mins</span>
                  </div>
                  <p className="text-[10px] text-slate-400">From citizen submission to volunteer directive</p>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 text-[11px]">Avg Mission Resolution:</span>
                  <div className="text-xl font-black text-emerald-400">
                    {velocity.avg_resolution_hours || 3.2} <span className="text-xs font-normal text-slate-400">hrs</span>
                  </div>
                  <p className="text-[10px] text-slate-400">From volunteer acceptance to confirmed closure</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Districts & Resource Stock Burnout */}
          <div className="space-y-6">
            {/* Top Districts */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Geographic Epicenter Distribution
                  </h3>
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">Top Districts</span>
              </div>

              <div className="space-y-2.5">
                {Object.entries(districtDist).map(([dist, count]) => {
                  const pct = Math.round((count / totalCrisisCount) * 100);
                  return (
                    <div key={dist} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-800 dark:text-slate-200 flex items-center space-x-1">
                          <MapPin className="w-3 h-3 text-red-500 dark:text-red-400" />
                          <span>{dist}</span>
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono">
                          {count} incidents ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-brand-600 dark:bg-brand-500 h-full rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Resource Stockpile Capacity & Burnout */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Package className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Emergency Stockpile Capacity & Burnout
                  </h3>
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">Provincial Pools</span>
              </div>

              <div className="space-y-3">
                {Object.entries(resources).map(([cat, stock]) => {
                  const util = stock.utilization_percent || 0;
                  const isHighBurnout = util > 65;

                  return (
                    <div key={cat} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                      <div className="flex justify-between font-semibold">
                        <span className="capitalize text-slate-800 dark:text-slate-200">{cat}</span>
                        <span className={`font-mono ${isHighBurnout ? "text-red-600 dark:text-red-400 font-bold" : "text-slate-600 dark:text-slate-300"}`}>
                          {stock.allocated} / {stock.total_stock} allocated ({util}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isHighBurnout ? "bg-red-500" : "bg-brand-500"
                          }`}
                          style={{ width: `${util}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Remaining buffer: {stock.available}</span>
                        {isHighBurnout && (
                          <span className="text-red-600 dark:text-red-400 font-semibold">Replenishment Alert</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
