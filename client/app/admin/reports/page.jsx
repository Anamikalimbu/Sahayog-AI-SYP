"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import {
  AlertTriangle,
  Search,
  Filter,
  Download,
  CheckCircle2,
  Clock,
  ShieldAlert,
  MapPin,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  FileText,
  User,
  ArrowUpDown,
  Layers,
  Activity,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";

const DISTRICTS = [
  "All",
  "Sunsari",
  "Morang",
  "Jhapa",
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
  "Sindhupalchok",
  "Kaski",
  "Chitwan",
];

const STATUSES = ["All", "submitted", "verified", "dispatched", "resolved", "rejected"];
const CRISIS_TYPES = ["All", "flood", "landslide", "earthquake", "fire", "medical", "other"];

export default function AdminIncidentReportsPage() {
  const { locale, t } = useI18n();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [districtFilter, setDistrictFilter] = useState("All");
  const [downloading, setDownloading] = useState(false);

  const fetchIncidents = async () => {
    try {
      setRefreshing(true);
      const res = await api.get("/incidents?limit=100");
      const list = Array.isArray(res) ? res : res?.items || res?.data || [];
      setIncidents(list);
    } catch (err) {
      console.error("Failed to load admin incidents:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  // Filtered incidents
  const filtered = incidents.filter((inc) => {
    const q = search.toLowerCase();
    const matchesSearch =
      (inc.public_id && inc.public_id.toLowerCase().includes(q)) ||
      (inc.description && inc.description.toLowerCase().includes(q)) ||
      (inc.district && inc.district.toLowerCase().includes(q)) ||
      (inc.reporter_name && inc.reporter_name.toLowerCase().includes(q));

    const matchesStatus =
      statusFilter === "All" ||
      (inc.status && inc.status.toLowerCase() === statusFilter.toLowerCase());

    const matchesType =
      typeFilter === "All" ||
      (inc.crisis_type && inc.crisis_type.toLowerCase() === typeFilter.toLowerCase());

    const matchesDistrict =
      districtFilter === "All" ||
      (inc.district && inc.district.toLowerCase() === districtFilter.toLowerCase());

    return matchesSearch && matchesStatus && matchesType && matchesDistrict;
  });

  // Export CSV handler
  const handleExportCSV = () => {
    setDownloading(true);
    try {
      const headers = [
        "Incident ID",
        "Crisis Type",
        "Status",
        "Severity",
        "Priority Score",
        "District",
        "Created At",
        "Reporter Phone",
      ];
      const rows = filtered.map((i) => [
        i.public_id || i.id,
        i.crisis_type || "unspecified",
        i.status || "submitted",
        i.severity || i.severity_label || "medium",
        i.priority_score ? Number(i.priority_score).toFixed(2) : "N/A",
        i.district || "Nepal",
        i.created_at || new Date().toISOString(),
        i.contact_phone || "Confidential",
      ]);

      const csvContent =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((e) => e.map((val) => `"${val}"`).join(","))].join("\n");

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute(
        "download",
        `sahayog_master_incident_report_${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setDownloading(false);
    }
  };

  const totalCount = incidents.length;
  const criticalCount = incidents.filter(
    (i) => i.severity === "critical" || Number(i.priority_score) >= 0.75
  ).length;
  const verifiedCount = incidents.filter((i) => i.status === "verified").length;
  const resolvedCount = incidents.filter((i) => i.status === "resolved").length;

  return (
    <AppLayout allowedRoles={["admin"]} title="Master Incident Reports Oversight">
      <div className="space-y-6">
        {/* Top Header & Actions */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 flex items-center justify-center font-bold text-xl shadow-xs">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                Master Crisis Incident Ledger
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Administrative oversight, compliance tracking, and crisis registry across all 77 districts
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              onClick={fetchIncidents}
              disabled={refreshing}
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={handleExportCSV}
              disabled={downloading || filtered.length === 0}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV ({filtered.length})</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Total Reports
            </span>
            <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">{totalCount}</p>
          </div>

          <div className="p-4 bg-red-50/20 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-2xl shadow-2xs">
            <span className="text-[11px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">
              Critical Urgency
            </span>
            <p className="text-2xl font-black text-red-600 dark:text-red-400 mt-1">{criticalCount}</p>
          </div>

          <div className="p-4 bg-brand-50/20 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-900 rounded-2xl shadow-2xs">
            <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
              Verified by Command
            </span>
            <p className="text-2xl font-black text-brand-600 dark:text-brand-400 mt-1">{verifiedCount}</p>
          </div>

          <div className="p-4 bg-emerald-50/20 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-2xl shadow-2xs">
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
              Resolved & Closed
            </span>
            <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">{resolvedCount}</p>
          </div>
        </div>

        {/* Search & Multi-Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID (SG-xxxx), reporter, district..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by verification status"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition capitalize"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === "All" ? "All Statuses" : s.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filter by crisis category"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition capitalize"
              >
                {CRISIS_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t === "All" ? "All Crisis Types" : t.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                aria-label="Filter by district"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d === "All" ? "All Districts" : d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Master Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="inline-block animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full mb-3" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Loading master incident repository...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No incident reports match your criteria</p>
              <p className="text-xs text-slate-400 dark:text-slate-500">Clear filters or try searching for another reference ID.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Tracking ID</th>
                    <th className="py-3 px-4">Crisis Type</th>
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">AI Priority</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {filtered.map((item) => {
                    const isCrit =
                      item.severity === "critical" || Number(item.priority_score) >= 0.75;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-slate-100">
                          {item.public_id || item.id}
                        </td>
                        <td className="py-3 px-4 capitalize font-semibold">
                          {item.crisis_type || "Unspecified"}
                        </td>
                        <td className="py-3 px-4">{item.district || "Nepal"}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              item.status === "verified"
                                ? "bg-brand-100 dark:bg-brand-950/70 text-brand-800 dark:text-brand-300"
                                : item.status === "resolved"
                                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                                : item.status === "dispatched"
                                ? "bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300"
                                : "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                            }`}
                          >
                            {item.status || "submitted"}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold">
                          <span
                            className={`inline-block px-2 py-0.5 rounded ${
                              isCrit
                                ? "bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {item.priority_score
                              ? Number(item.priority_score).toFixed(2)
                              : "0.50"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-400 dark:text-slate-500">
                          {item.created_at
                            ? new Date(item.created_at).toLocaleDateString()
                            : "Recent"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            href={`/coordinator/incidents/${item.id}`}
                            className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 dark:hover:bg-brand-950/60 hover:text-brand-700 dark:hover:text-brand-300 text-slate-700 dark:text-slate-200 font-bold rounded-lg transition"
                          >
                            <span>Inspect</span>
                            <ChevronRight className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
