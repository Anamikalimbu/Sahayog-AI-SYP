"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AppLayout from "@/components/AppLayout";
import { api } from "@/lib/api";
import IncidentTimeline from "@/components/IncidentTimeline";
import { PriorityBadge } from "@/components/ui/Badge";
import {
  Search,
  CheckCircle,
  Clock,
  AlertTriangle,
  MapPin,
  ShieldCheck,
  Brain,
  Package,
  Layers,
  ArrowRight,
} from "lucide-react";

function TrackStatusContent() {
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id") || "";

  const [searchId, setSearchId] = useState(queryId);
  const [incident, setIncident] = useState(null);
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleTrack = async (idToSearch) => {
    const target = idToSearch || searchId;
    if (!target.trim()) return;

    setLoading(true);
    setError("");
    setIncident(null);
    setTimelineEvents([]);

    try {
      const data = await api.get(`/incidents/track/${encodeURIComponent(target.trim())}`);
      setIncident(data);
      try {
        const timelineRes = await api.get(
          `/incidents/${encodeURIComponent(data.public_id)}/timeline?tracking_code=${encodeURIComponent(data.public_id)}`
        );
        const events = Array.isArray(timelineRes?.data)
          ? timelineRes.data
          : Array.isArray(timelineRes)
          ? timelineRes
          : [];
        setTimelineEvents(events);
      } catch (tErr) {
        console.warn("Failed to fetch incident timeline:", tErr);
      }
    } catch (err) {
      setError(err.message || `No incident found matching tracking ID '${target}'.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (queryId) {
      setSearchId(queryId);
      handleTrack(queryId);
    }
  }, [queryId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleTrack();
  };

  return (
    <AppLayout allowedRoles={["citizen", "volunteer", "coordinator", "admin"]} title="Track Report Status">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Search Banner */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
            Track Incident Progress
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Enter your human-friendly report ID (e.g. <span className="font-mono font-semibold">SG-0001</span>) to view real-time coordination updates.
          </p>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Enter Report ID (e.g. SG-0001)"
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-sm transition disabled:opacity-70"
            >
              {loading ? "Searching..." : "Track"}
            </button>
          </form>
        </div>

        {error && (
          <div className="p-5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-2xl text-xs text-red-700 dark:text-red-300 flex items-start space-x-3">
            <AlertTriangle className="w-4 h-4 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Tracking ID Not Found</p>
              <p className="mt-0.5">{error}</p>
              <p className="text-[11px] text-red-600 dark:text-red-400 mt-2">
                Tip: Try searching demo report <button onClick={() => { setSearchId("SG-0001"); handleTrack("SG-0001"); }} className="underline font-bold font-mono">SG-0001</button>.
              </p>
            </div>
          </div>
        )}

        {/* Results Card & Timeline */}
        {incident && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden space-y-6 p-6 sm:p-8">
            {/* Header info */}
            <div className="border-b border-slate-100 dark:border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800 px-2.5 py-0.5 rounded-lg">
                    {incident.public_id}
                  </span>
                  <PriorityBadge priority={incident.priority_label} size="sm" />
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    Score: {incident.priority_score.toFixed(0)}/100
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-2">
                  {incident.title}
                </h3>
                <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                  <span>{incident.location_text} ({incident.district})</span>
                </div>
              </div>

              <div className="text-right sm:text-right">
                <span className="text-[11px] text-slate-400 dark:text-slate-500 block">Current Status</span>
                <span className="inline-block mt-0.5 px-3 py-1 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-bold text-xs rounded-full uppercase">
                  {incident.status}
                </span>
              </div>
            </div>

            {/* Description Card */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <span className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                Original Report Text
              </span>
              <p className="text-slate-800 dark:text-slate-200 mt-1 leading-relaxed font-sans">
                {incident.raw_text}
              </p>
            </div>

            {/* Attached Photos */}
            {incident.media && incident.media.length > 0 && (
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                <span className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider text-[10px] block mb-2">
                  Attached Photos ({incident.media.length})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {incident.media.map((m) => {
                    const fileSrc = m.file_path.startsWith("http")
                      ? m.file_path
                      : `${process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace("/api/v1", "") : "http://localhost:8000"}${m.file_path.startsWith("/") ? "" : "/"}${m.file_path}`;
                    return (
                      <a
                        key={m.id}
                        href={fileSrc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:opacity-90 transition"
                      >
                        <img
                          src={fileSrc}
                          alt="Report photo"
                          className="w-full h-28 object-cover group-hover:scale-105 transition duration-200"
                        />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dynamic Incident Timeline (Simplified for Citizen Public View) */}
            <div className="pt-2">
              <IncidentTimeline events={timelineEvents} simplified={true} />
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default function TrackStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <TrackStatusContent />
    </Suspense>
  );
}
