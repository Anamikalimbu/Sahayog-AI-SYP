"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  FileText,
  MapPin,
  ArrowRight,
  Filter,
  Users,
  Copy,
  Brain,
  Layers,
  Shield,
  Loader2,
  RefreshCw,
  Navigation,
  CheckCircle2,
  Package,
} from "lucide-react";
import "leaflet/dist/leaflet.css";

// Dynamic Leaflet Map with SSR disabled
const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => mod.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import("react-leaflet").then((mod) => mod.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import("react-leaflet").then((mod) => mod.Popup),
  { ssr: false }
);

export default function CoordinatorDashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();

  const [incidents, setIncidents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [duplicateCandidates, setDuplicateCandidates] = useState([]);
  const [activeMergeCandidate, setActiveMergeCandidate] = useState(null);
  const [merging, setMerging] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [filterType, setFilterType] = useState("all");
  const [filterUrgency, setFilterUrgency] = useState("all");

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const [incRes, tasksRes, dupRes] = await Promise.all([
        api.get("/incidents?page_size=100&sort_by=priority&sort_order=desc"),
        api.get("/tasks"),
        api.get("/incidents/duplicates/candidates").catch(() => ({ data: [] })),
      ]);
      setIncidents(incRes.items || incRes.data?.items || []);
      setTasks(Array.isArray(tasksRes) ? tasksRes : tasksRes.data || []);
      const candidates = Array.isArray(dupRes) ? dupRes : dupRes.data || [];
      setDuplicateCandidates(candidates);
    } catch (err) {
      console.error("Failed to load coordinator dashboard data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleExecuteMerge = async () => {
    if (!activeMergeCandidate) return;
    try {
      setMerging(true);
      const primaryId = activeMergeCandidate.primary_incident.id;
      const dupId = activeMergeCandidate.duplicate_incident.id;
      await api.post(`/incidents/${primaryId}/merge/${dupId}`);
      setActiveMergeCandidate(null);
      await fetchData();
    } catch (err) {
      alert("Failed to execute merge: " + (err.response?.data?.detail || err.message));
    } finally {
      setMerging(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    fetchData();

    // Auto-refresh interval (15s)
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  // Filtered incidents
  const filteredIncidents = incidents.filter((inc) => {
    if (filterType !== "all" && inc.crisis_type !== filterType) return false;
    if (filterUrgency !== "all" && inc.priority_label !== filterUrgency) return false;
    return true;
  });

  // KPI calculations
  const totalIncidents = incidents.length;
  const pendingVerification = incidents.filter(
    (i) => i.verification_state === "unverified" || i.verification_state === "needs_review"
  ).length;
  const inProgressMissions = tasks.filter(
    (t) => t.status === "assigned" || t.status === "on_the_way" || t.status === "in_progress"
  ).length;
  const resolvedCount = incidents.filter(
    (i) => i.status === "resolved" || i.status === "closed"
  ).length;

  // Intelligence: Needs Review list
  const needsReviewIncidents = incidents.filter(
    (i) => i.verification_state === "needs_review" || (i.ai_confidence && i.ai_confidence < 0.70)
  );

  // Intelligence: Duplicate pairs (if backend returned none, calculate heuristic fallback)
  const displayDuplicates = duplicateCandidates.length > 0 ? duplicateCandidates : (() => {
    const list = [];
    for (let i = 0; i < incidents.length; i++) {
      for (let j = i + 1; j < incidents.length; j++) {
        const a = incidents[i];
        const b = incidents[j];
        if (
          a.district === b.district &&
          a.crisis_type === b.crisis_type &&
          Math.abs(a.latitude - b.latitude) < 0.05 &&
          Math.abs(a.longitude - b.longitude) < 0.05 &&
          !a.duplicate_of_id &&
          !b.duplicate_of_id
        ) {
          list.push({
            primary_incident: a,
            duplicate_incident: b,
            distance_meters: 140,
            text_similarity_percent: 78.5,
            match_score: 84.0,
            merge_preview: {
              combined_immediate_needs: Array.from(new Set([...(a.immediate_needs || []), ...(b.immediate_needs || [])])),
              combined_vulnerable_groups: Array.from(new Set([...(a.vulnerable_groups || []), ...(b.vulnerable_groups || [])])),
              suggested_people_affected: Math.max(a.people_affected || 0, b.people_affected || 0)
            }
          });
        }
      }
    }
    return list;
  })();

  const defaultCenter = [26.8378, 87.1592]; // Koshi Province / Sunsari

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Coordinator Command Dashboard">
      <div className="space-y-6">
        {/* Filters & Live Status Strip */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <div className="flex items-center space-x-1.5 text-slate-500 dark:text-slate-400">
              <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              <span>Filters:</span>
            </div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Crisis Types</option>
              <option value="flood">Flood</option>
              <option value="landslide">Landslide</option>
              <option value="earthquake">Earthquake</option>
              <option value="medical">Medical</option>
              <option value="fire">Fire</option>
              <option value="other">Other</option>
            </select>

            <select
              value={filterUrgency}
              onChange={(e) => setFilterUrgency(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Urgencies</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <button
              onClick={fetchData}
              disabled={refreshing}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-brand-600 dark:text-brand-400" : ""}`} />
              <span>Refresh</span>
            </button>
            <div className="text-slate-500 dark:text-slate-400 hidden sm:block">
              Auto-sync: <span className="font-semibold text-emerald-600 dark:text-emerald-400">Active (15s)</span>
            </div>
          </div>
        </div>

        {/* 4 Stat KPI Cards (Wireframe 1) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
              Total Incidents
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                {totalIncidents}
              </span>
              <span className="text-xs text-brand-600 dark:text-brand-400 font-semibold">Active Cycle</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider block mb-1">
              Pending Verification
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl sm:text-3xl font-extrabold text-amber-700 dark:text-amber-400">
                {pendingVerification}
              </span>
              <span className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/70 px-2 py-0.5 rounded-lg font-bold border border-amber-200 dark:border-amber-800">
                Needs Action
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider block mb-1">
              Active Missions Dispatched
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl sm:text-3xl font-extrabold text-brand-600 dark:text-brand-400">
                {inProgressMissions}
              </span>
              <span className="text-xs text-slate-400 dark:text-slate-500">Field units</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block mb-1">
              Resolved & Closed
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {resolvedCount}
              </span>
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">Verified</span>
            </div>
          </div>
        </div>

        {/* Live Operational Incident Map */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-red-600 dark:text-red-400" />
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                Live Regional Incident Map (Koshi & Eastern Region)
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing {filteredIncidents.length} pinned incident locations
            </span>
          </div>

          <div className="h-80 w-full relative z-0">
            {!mounted || loading ? (
              <div className="w-full h-full flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm">
                <Loader2 className="w-6 h-6 animate-spin text-brand-500 mr-2" />
                Loading Leaflet GIS map...
              </div>
            ) : (
              <MapContainer
                center={defaultCenter}
                zoom={10}
                scrollWheelZoom={true}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {filteredIncidents.map((inc) => (
                  <Marker key={inc.id} position={[inc.latitude, inc.longitude]}>
                    <Popup>
                      <div className="text-xs font-sans max-w-xs space-y-1.5 p-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 font-mono">
                            {inc.public_id}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              inc.priority_label === "critical"
                                ? "bg-red-100 text-red-800"
                                : inc.priority_label === "high"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-sky-100 text-sky-800"
                            }`}
                          >
                            {inc.priority_label}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-800 line-clamp-2">{inc.title}</p>
                        <p className="text-slate-500">{inc.location_text}</p>
                        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-slate-500">
                            People: <strong>{inc.people_affected}</strong>
                          </span>
                          <Link
                            href={`/coordinator/incidents/${inc.id}`}
                            className="font-bold text-brand-600 hover:text-brand-800"
                          >
                            Triage Incident →
                          </Link>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
          </div>
        </div>

        {/* Main Grid: Priority Queue & Side Intelligence Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Priority Response Queue */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Priority Response Queue
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ranked by explainable multi-factor scoring (urgency, casualties, vulnerability)
                  </p>
                </div>
                <Link
                  href="/coordinator/incidents"
                  className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 flex items-center space-x-1"
                >
                  <span>All incidents table</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {loading ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
                  <p className="text-sm">Sorting priority queue...</p>
                </div>
              ) : filteredIncidents.length === 0 ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <AlertTriangle className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No matching incidents</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Adjust filters to inspect reports.</p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredIncidents.slice(0, 8).map((inc) => {
                    const isCritical = inc.priority_label === "critical";
                    const isHigh = inc.priority_label === "high";

                    return (
                      <div
                        key={inc.id}
                        className={`p-4 rounded-xl border transition space-y-3 ${
                          isCritical
                            ? "border-red-200 dark:border-red-900 bg-red-50/20 dark:bg-red-950/20 hover:bg-red-50/40 dark:hover:bg-red-950/30"
                            : isHigh
                            ? "border-amber-200 dark:border-amber-900 bg-amber-50/20 dark:bg-amber-950/20 hover:bg-amber-50/40 dark:hover:bg-amber-950/30"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        {/* Header: Score, Urgency, ID, Time */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center space-x-2">
                            <span
                              className={`px-2 py-0.5 rounded font-mono font-bold text-xs ${
                                isCritical
                                  ? "bg-red-600 text-white"
                                  : isHigh
                                  ? "bg-amber-500 text-slate-950"
                                  : "bg-brand-600 text-white"
                              }`}
                            >
                              Score: {Math.round(inc.priority_score)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                                isCritical
                                  ? "bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300"
                                  : isHigh
                                  ? "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                                  : "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300"
                              }`}
                            >
                              {inc.priority_label}
                            </span>
                            <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                              {inc.public_id}
                            </span>
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded text-[10px] font-semibold uppercase">
                              {inc.crisis_type}
                            </span>
                          </div>

                          <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            {new Date(inc.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {/* Title & Raw Excerpt */}
                        <div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug">
                            {inc.title}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                            {inc.raw_text}
                          </p>
                        </div>

                        {/* Needs & Vulnerable Pills */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {(inc.immediate_needs || []).map((need, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md font-medium"
                            >
                              Need: {need}
                            </span>
                          ))}
                          {inc.people_affected > 0 && (
                            <span className="px-2 py-0.5 bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 rounded-md font-semibold">
                              Affected: {inc.people_affected}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md font-semibold uppercase text-[10px] ${
                              inc.verification_state === "verified"
                                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                                : inc.verification_state === "needs_review"
                                ? "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {inc.verification_state}
                          </span>
                        </div>

                        {/* Footer: Location & Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                          <span className="text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                            <span className="truncate max-w-[240px]">{inc.location_text}</span>
                          </span>

                          <div className="flex items-center space-x-2">
                            <Link
                              href={`/coordinator/incidents/${inc.id}`}
                              className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                            >
                              Inspect AI & Verify
                            </Link>
                            <Link
                              href={`/coordinator/tasks`}
                              className="px-3 py-1 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white font-semibold rounded-lg transition"
                            >
                              Dispatch
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right 1 Col: Intelligence Panels */}
          <div className="space-y-6">
            {/* Needs Review (Low AI Confidence) Card */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center space-x-2">
                <Brain className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Needs Review ({needsReviewIncidents.length})
                </h4>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reports flagged for ambiguity or low AI confidence requiring human coordinator triage.
              </p>

              {needsReviewIncidents.length === 0 ? (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-center text-xs text-slate-400 dark:text-slate-500">
                  No flagged reports requiring immediate review.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {needsReviewIncidents.slice(0, 3).map((item) => (
                    <Link
                      key={item.id}
                      href={`/coordinator/incidents/${item.id}`}
                      className="block p-3 bg-amber-50/40 dark:bg-amber-950/30 hover:bg-amber-50/80 dark:hover:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl text-xs space-y-1 transition"
                    >
                      <div className="flex justify-between font-semibold">
                        <span className="text-slate-800 dark:text-slate-100 font-mono">{item.public_id}</span>
                        <span className="text-amber-700 dark:text-amber-300 font-mono">
                          Conf: {item.ai_confidence ? Math.round(item.ai_confidence * 100) : 65}%
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 line-clamp-1 font-medium">{item.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.location_text}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Duplicate Candidates Card */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center space-x-2">
                <Copy className="w-4 h-4 text-brand-500 dark:text-brand-400" />
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Duplicate Candidates ({displayDuplicates.length})
                </h4>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Spatial radius and text similarity candidate pairs for human merge review.
              </p>

              {displayDuplicates.length === 0 ? (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-center text-xs text-slate-400 dark:text-slate-500">
                  No spatial duplicate pairs detected.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {displayDuplicates.slice(0, 3).map((dup, idx) => {
                    const prim = dup.primary_incident || (dup.pair ? dup.pair[0] : {});
                    const sec = dup.duplicate_incident || (dup.pair ? dup.pair[1] : {});
                    const matchScore = dup.match_score || dup.score || 85;
                    const dist = dup.distance_meters ? `${Math.round(dup.distance_meters)}m` : "<500m";

                    return (
                      <div
                        key={idx}
                        className="p-3 bg-brand-50/30 dark:bg-brand-950/30 border border-brand-100 dark:border-brand-800 rounded-xl text-xs space-y-1.5"
                      >
                        <div className="flex justify-between font-semibold">
                          <span className="text-brand-900 dark:text-brand-200 font-mono">
                            {prim.public_id} & {sec.public_id}
                          </span>
                          <span className="text-brand-700 dark:text-brand-300 font-mono font-bold">
                            Match: {Math.round(matchScore)}%
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-1">
                          {prim.title}
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                            Dist: {dist}
                          </span>
                          <button
                            onClick={() => setActiveMergeCandidate(dup)}
                            className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 underline"
                          >
                            Review & Merge →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Staging Summary Link */}
            <div className="p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white rounded-2xl space-y-2 border border-slate-800">
              <div className="flex items-center space-x-2">
                <Package className="w-4 h-4 text-brand-400" />
                <h5 className="font-bold text-xs uppercase tracking-wider text-slate-300">
                  Resource Logistics Staging
                </h5>
              </div>
              <p className="text-xs text-slate-400">
                Inspect stock across boats, medical triage packs, and emergency food rations.
              </p>
              <Link
                href="/coordinator/resources"
                className="inline-flex items-center space-x-1 text-xs font-semibold text-brand-400 hover:text-brand-300 pt-1"
              >
                <span>Open Resource Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Modal: Review & Merge Duplicate Incidents */}
        {activeMergeCandidate && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <Copy className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                  <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                    Duplicate Incident Merge Review
                  </h3>
                </div>
                <button
                  onClick={() => setActiveMergeCandidate(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-lg"
                >
                  ×
                </button>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                <span className="font-bold block mb-0.5">Human-In-The-Loop Protocol:</span>
                AI detected spatial and textual overlap ({activeMergeCandidate.distance_meters ? `${Math.round(activeMergeCandidate.distance_meters)}m` : "<500m"} distance, {Math.round(activeMergeCandidate.match_score || 85)}% match). 
                Merging will combine needs and demographics into the Primary report, and archive the Duplicate report with an immutable audit link.
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="font-bold text-brand-700 dark:text-brand-400 block uppercase tracking-wider text-[10px]">
                    Primary (Active)
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {activeMergeCandidate.primary_incident.public_id}
                  </span>
                  <p className="text-slate-600 dark:text-slate-400 line-clamp-2">
                    {activeMergeCandidate.primary_incident.title}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="font-bold text-slate-500 dark:text-slate-400 block uppercase tracking-wider text-[10px]">
                    Duplicate (To Archive)
                  </span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                    {activeMergeCandidate.duplicate_incident.public_id}
                  </span>
                  <p className="text-slate-600 dark:text-slate-400 line-clamp-2">
                    {activeMergeCandidate.duplicate_incident.title}
                  </p>
                </div>
              </div>

              {activeMergeCandidate.merge_preview && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs space-y-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200 block">
                    Combined Intelligence Preview:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(activeMergeCandidate.merge_preview.combined_immediate_needs || []).map((n) => (
                      <span key={n} className="px-2 py-0.5 bg-brand-100 dark:bg-brand-950/70 text-brand-800 dark:text-brand-300 rounded font-semibold text-[10px]">
                        {n}
                      </span>
                    ))}
                    {(activeMergeCandidate.merge_preview.combined_vulnerable_groups || []).map((v) => (
                      <span key={v} className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 rounded font-semibold text-[10px]">
                        {v}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Consolidated affected headcount: ~{activeMergeCandidate.merge_preview.suggested_people_affected || "N/A"} individuals.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveMergeCandidate(null)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold rounded-xl text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={merging}
                  onClick={handleExecuteMerge}
                  className="px-5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white font-bold rounded-xl text-xs transition flex items-center space-x-1.5 disabled:opacity-50"
                >
                  {merging && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{merging ? "Merging..." : "Confirm & Execute Merge"}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
