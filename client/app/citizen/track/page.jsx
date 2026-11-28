"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AppLayout from "@/components/AppLayout";
import { api } from "@/lib/api";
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleTrack = async (idToSearch) => {
    const target = idToSearch || searchId;
    if (!target.trim()) return;

    setLoading(true);
    setError("");
    setIncident(null);

    try {
      const data = await api.get(`/incidents/track/${encodeURIComponent(target.trim())}`);
      setIncident(data);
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
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-1">
            Track Incident Progress
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Enter your human-friendly report ID (e.g. <span className="font-mono font-semibold">SG-0001</span>) to view real-time coordination updates.
          </p>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Enter Report ID (e.g. SG-0001)"
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-sm transition disabled:opacity-70"
            >
              {loading ? "Searching..." : "Track"}
            </button>
          </form>
        </div>

        {error && (
          <div className="p-5 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start space-x-3">
            <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Tracking ID Not Found</p>
              <p className="mt-0.5">{error}</p>
              <p className="text-[11px] text-red-600 mt-2">
                Tip: Try searching demo report <button onClick={() => { setSearchId("SG-0001"); handleTrack("SG-0001"); }} className="underline font-bold font-mono">SG-0001</button>.
              </p>
            </div>
          </div>
        )}

        {/* Results Card & Timeline */}
        {incident && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-6 p-6 sm:p-8">
            {/* Header info */}
            <div className="border-b border-slate-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2.5 py-0.5 rounded-lg">
                    {incident.public_id}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      incident.priority_label === "critical"
                        ? "bg-red-100 text-red-700"
                        : incident.priority_label === "high"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {incident.priority_label} Priority
                  </span>
                  <span className="text-xs text-slate-400">
                    Score: {incident.priority_score.toFixed(0)}/100
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-2">
                  {incident.title}
                </h3>
                <div className="flex items-center space-x-2 text-xs text-slate-500 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  <span>{incident.location_text} ({incident.district})</span>
                </div>
              </div>

              <div className="text-right sm:text-right">
                <span className="text-[11px] text-slate-400 block">Current Status</span>
                <span className="inline-block mt-0.5 px-3 py-1 bg-emerald-100 text-emerald-800 font-bold text-xs rounded-full uppercase">
                  {incident.status}
                </span>
              </div>
            </div>

            {/* Description Card */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                Original Report Text
              </span>
              <p className="text-slate-800 mt-1 leading-relaxed font-sans">
                {incident.raw_text}
              </p>
            </div>

            {/* Attached Photos */}
            {incident.media && incident.media.length > 0 && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block mb-2">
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
                        className="block group rounded-xl overflow-hidden border border-slate-200 bg-white hover:opacity-90 transition"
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

            {/* 5-Step Timeline */}
            <div className="pt-2">
              <h4 className="font-bold text-sm text-slate-900 mb-6">
                Verification & Response Timeline
              </h4>

              <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {/* Stage 1: Submitted */}
                <div className="relative">
                  <span className="absolute -left-6 top-0 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                    ✓
                  </span>
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">Incident Reported & Queued</h5>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Logged via {incident.source.toUpperCase()} with client tracking UUID.
                    </p>
                    <span className="text-[10px] text-slate-400 block mt-1">
                      {new Date(incident.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Stage 2: AI Structuring */}
                <div className="relative">
                  <span className="absolute -left-6 top-0 w-5 h-5 rounded-full bg-brand-600 text-white flex items-center justify-center text-[10px] font-bold ring-4 ring-white">
                    ✓
                  </span>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h5 className="font-bold text-xs text-slate-900">AI Extraction & Urgency Scoring</h5>
                      <span className="px-1.5 py-0.2 bg-brand-50 text-brand-700 text-[10px] font-semibold rounded">
                        Confidence: {(incident.ai_confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Multilingual NLP classified as <span className="font-semibold text-slate-700">{incident.crisis_type}</span>. Priority calculated as <span className="font-semibold text-slate-700">{incident.priority_score}/100</span>.
                    </p>
                  </div>
                </div>

                {/* Stage 3: Verification */}
                <div className="relative">
                  <span
                    className={`absolute -left-6 top-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-4 ring-white ${
                      incident.verification_state === "verified"
                        ? "bg-emerald-500 text-white"
                        : "bg-amber-400 text-white animate-pulse"
                    }`}
                  >
                    {incident.verification_state === "verified" ? "✓" : "3"}
                  </span>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h5 className="font-bold text-xs text-slate-900">Coordinator Verification</h5>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          incident.verification_state === "verified"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {incident.verification_state}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {incident.verification_state === "verified"
                        ? "Verified by Koshi Disaster Response HQ. Coordinates and casualty metrics confirmed."
                        : "Under review by regional emergency coordinator."}
                    </p>
                    {incident.coordinator_notes && (
                      <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200 mt-2 font-mono">
                        Note: {incident.coordinator_notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Stage 4: Assignment */}
                <div className="relative">
                  <span
                    className={`absolute -left-6 top-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-4 ring-white ${
                      incident.status === "assigned" || incident.status === "in_progress" || incident.status === "resolved"
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {incident.status === "assigned" || incident.status === "in_progress" || incident.status === "resolved" ? "✓" : "4"}
                  </span>
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">Field Responder Task Assignment</h5>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Matching nearest approved volunteers and staging relief supplies.
                    </p>
                  </div>
                </div>

                {/* Stage 5: Resolution */}
                <div className="relative">
                  <span
                    className={`absolute -left-6 top-0 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-4 ring-white ${
                      incident.status === "resolved"
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {incident.status === "resolved" ? "✓" : "5"}
                  </span>
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">Completion & Relief Confirmation</h5>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {incident.status === "resolved"
                        ? "Task completed with field photo evidence and confirmed by response coordinator."
                        : "Field actions in progress."}
                    </p>
                  </div>
                </div>
              </div>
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
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <TrackStatusContent />
    </Suspense>
  );
}
