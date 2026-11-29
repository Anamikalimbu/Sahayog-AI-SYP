"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import IncidentTimeline from "@/components/IncidentTimeline";
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  ArrowLeft,
  Shield,
  Brain,
  Layers,
  Save,
  Send,
  Loader2,
  Users,
  Navigation,
  FileText,
  Package,
  Phone,
  Calendar,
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

export default function IncidentDetailTriagePage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const [incident, setIncident] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingNotes, setSavingNotes] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);
  const [coordinatorNotes, setCoordinatorNotes] = useState("");
  const [overridePriority, setOverridePriority] = useState("");
  const [overrideCrisisType, setOverrideCrisisType] = useState("");
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchTimeline = async () => {
    try {
      const res = await api.get(`/incidents/${id}/timeline`);
      const events = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setTimelineEvents(events);
    } catch (err) {
      console.error("Failed to load timeline:", err);
    }
  };

  const fetchIncident = async () => {
    try {
      setLoading(true);
      const [res, recRes, timelineRes] = await Promise.all([
        api.get(`/incidents/${id}`),
        api.get(`/incidents/${id}/recommendations`).catch(() => null),
        api.get(`/incidents/${id}/timeline`).catch(() => []),
      ]);
      const data = res.data || res;
      setIncident(data);
      setRecommendations(recRes?.data || recRes || null);
      const timelineData = Array.isArray(timelineRes?.data)
        ? timelineRes.data
        : Array.isArray(timelineRes)
        ? timelineRes
        : [];
      setTimelineEvents(timelineData);
      setCoordinatorNotes(data.coordinator_notes || "");
      setOverridePriority(data.priority_label || "high");
      setOverrideCrisisType(data.crisis_type || "flood");
    } catch (err) {
      console.error("Failed to load incident detail:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleReprocessAI = async () => {
    try {
      setReprocessing(true);
      const res = await api.post(`/incidents/${id}/reprocess-ai`);
      const updated = res.data || res;
      setIncident(updated);
      await fetchTimeline();
      showToast("AI extraction & scoring re-processed successfully!");
    } catch (err) {
      alert("Failed to re-process AI: " + (err.response?.data?.detail || err.message));
    } finally {
      setReprocessing(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchIncident();
    }
  }, [id]);

  const handleVerify = async () => {
    try {
      const res = await api.post(`/incidents/${id}/verify`);
      const updated = res.data || res;
      setIncident(updated);
      await fetchTimeline();
      showToast("Incident officially verified!");
    } catch (err) {
      alert("Failed to verify: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleReject = async () => {
    if (!confirm("Are you sure you want to reject this incident as a false alarm or duplicate?"))
      return;
    try {
      const res = await api.post(`/incidents/${id}/reject`);
      const updated = res.data || res;
      setIncident(updated);
      await fetchTimeline();
      showToast("Incident marked as rejected.");
    } catch (err) {
      alert("Failed to reject: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleSaveTriageNotes = async (e) => {
    e.preventDefault();
    try {
      setSavingNotes(true);
      const res = await api.patch(`/incidents/${id}`, {
        coordinator_notes: coordinatorNotes,
        priority_label: overridePriority,
        crisis_type: overrideCrisisType,
      });
      const updated = res.data || res;
      setIncident(updated);
      await fetchTimeline();
      showToast("Coordinator triage notes & overrides saved.");
    } catch (err) {
      alert("Failed to save: " + (err.response?.data?.detail || err.message));
    } finally {
      setSavingNotes(false);
    }
  };

  if (loading) {
    return (
      <AppLayout allowedRoles={["coordinator", "admin"]} title="Incident Triage Inspector">
        <div className="p-16 text-center text-slate-400">
          <Loader2 className="w-10 h-10 animate-spin mx-auto mb-3 text-brand-500" />
          <p className="text-base font-semibold text-slate-700">Loading incident data & AI extraction...</p>
        </div>
      </AppLayout>
    );
  }

  if (!incident) {
    return (
      <AppLayout allowedRoles={["coordinator", "admin"]} title="Incident Not Found">
        <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
          <AlertTriangle className="w-12 h-12 mx-auto mb-2 text-red-500" />
          <p className="text-lg font-bold text-slate-800">Incident Not Found</p>
          <Link
            href="/coordinator/incidents"
            className="inline-block mt-4 px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold"
          >
            Return to Incidents Registry
          </Link>
        </div>
      </AppLayout>
    );
  }

  const isCritical = incident.priority_label === "critical";
  const isHigh = incident.priority_label === "high";

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title={`Triage: ${incident.public_id}`}>
      <div className="space-y-6">
        {/* Top Navigation & Status Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            href="/coordinator"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Command Dashboard</span>
          </Link>

          <div className="flex items-center space-x-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                incident.verification_state === "verified"
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                  : incident.verification_state === "needs_review"
                  ? "bg-amber-100 text-amber-800 border border-amber-300 animate-pulse"
                  : incident.verification_state === "rejected"
                  ? "bg-red-100 text-red-800 border border-red-300"
                  : "bg-slate-100 text-slate-700 border border-slate-300"
              }`}
            >
              {incident.verification_state}
            </span>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                isCritical
                  ? "bg-red-600 text-white"
                  : isHigh
                  ? "bg-amber-600 text-white"
                  : "bg-blue-600 text-white"
              }`}
            >
              Priority: {incident.priority_label} ({Math.round(incident.priority_score)})
            </span>
          </div>
        </div>

        {/* Toast */}
        {toastMessage && (
          <div className="p-3 bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md flex items-center justify-between">
            <span>{toastMessage}</span>
            <button onClick={() => setToastMessage(null)} className="text-white font-bold ml-2">
              ×
            </button>
          </div>
        )}

        {/* Duplicate Archive Warning Banner */}
        {incident.duplicate_of_id && (
          <div className="p-4 bg-purple-50 border border-purple-200 rounded-2xl flex items-center justify-between text-xs text-purple-900 shadow-sm">
            <div className="flex items-center space-x-2.5">
              <Shield className="w-4 h-4 text-purple-600 shrink-0" />
              <span>
                <strong>Archived Duplicate:</strong> This incident has been merged into a primary operational incident by the coordination team.
              </span>
            </div>
            <Link
              href={`/coordinator/incidents/${incident.duplicate_of_id}`}
              className="font-bold text-purple-700 underline hover:text-purple-900 shrink-0 ml-2"
            >
              Inspect Primary Report →
            </Link>
          </div>
        )}

        {/* Incident Summary Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2.5">
              <span className="font-mono text-base font-bold text-slate-800">
                {incident.public_id}
              </span>
              <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg uppercase">
                {incident.crisis_type}
              </span>
            </div>

            <div className="text-xs text-slate-400 flex items-center space-x-3">
              <span className="flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{new Date(incident.created_at).toLocaleString()}</span>
              </span>
              {incident.contact_phone && (
                <span className="flex items-center space-x-1 text-slate-600 font-medium">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{incident.contact_phone}</span>
                </span>
              )}
            </div>
          </div>

          <h2 className="text-xl font-bold text-slate-900 leading-snug">
            {incident.title}
          </h2>

          <p className="text-xs text-slate-500 flex items-center space-x-1">
            <MapPin className="w-4 h-4 text-red-500 shrink-0" />
            <span className="font-semibold text-slate-800">{incident.district}:</span>
            <span>{incident.location_text}</span>
            <span className="text-slate-400 font-mono pl-1">
              ({incident.latitude.toFixed(4)}, {incident.longitude.toFixed(4)})
            </span>
          </p>
        </div>

        {/* 2-Column Inspection Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Cols: Report Comparison & AI Explainability */}
          <div className="lg:col-span-2 space-y-6">
            {/* Raw vs Normalized Text */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <FileText className="w-4 h-4 text-brand-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  Citizen Report & Normalization
                </h3>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Original Citizen Submission
                  </span>
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800 leading-relaxed font-sans">
                    {incident.raw_text}
                  </div>
                </div>

                {incident.normalized_text && (
                  <div>
                    <span className="text-xs font-bold text-brand-600 uppercase tracking-wider block mb-1">
                      AI Normalized Structured Summary
                    </span>
                    <div className="p-4 bg-brand-50/30 rounded-xl border border-brand-100 text-xs text-brand-900 leading-relaxed font-sans">
                      {incident.normalized_text}
                    </div>
                  </div>
                )}

                {/* Attached Evidence Photos */}
                {incident.media && incident.media.length > 0 && (
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                      Attached Photos & Evidence ({incident.media.length})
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
                            className="block group rounded-xl overflow-hidden border border-slate-200 bg-slate-100 hover:opacity-90 transition"
                          >
                            <img
                              src={fileSrc}
                              alt="Incident evidence"
                              className="w-full h-32 object-cover group-hover:scale-105 transition duration-200"
                            />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Explainable AI Scoring Breakdown */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center space-x-2">
                  <Brain className="w-4 h-4 text-amber-500" />
                  <h3 className="font-bold text-sm text-slate-900">
                    Explainable AI Priority Factors
                  </h3>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    disabled={reprocessing}
                    onClick={handleReprocessAI}
                    className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold hover:bg-amber-100 transition flex items-center space-x-1 disabled:opacity-50"
                  >
                    {reprocessing ? (
                      <Loader2 className="w-3 h-3 animate-spin text-amber-600" />
                    ) : (
                      <Brain className="w-3 h-3 text-amber-600" />
                    )}
                    <span>{reprocessing ? "Reprocessing..." : "Re-run AI Analysis"}</span>
                  </button>
                  <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    Confidence: {incident.ai_confidence ? Math.round(incident.ai_confidence * 100) : 88}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    People Affected
                  </span>
                  <span className="text-xl font-black text-slate-800 mt-0.5 block">
                    {incident.people_affected || 0}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Immediate Needs
                  </span>
                  <span className="text-xl font-black text-brand-600 mt-0.5 block">
                    {(incident.immediate_needs || []).length}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Vulnerable Groups
                  </span>
                  <span className="text-xl font-black text-purple-600 mt-0.5 block">
                    {(incident.vulnerable_groups || []).length}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Calculated Score
                  </span>
                  <span className="text-xl font-black text-red-600 mt-0.5 block">
                    {Math.round(incident.priority_score)}
                  </span>
                </div>
              </div>

              {incident.priority_factors && (
                <div className="space-y-2.5 pt-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                    Factor Contribution Breakdown:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {Object.entries(incident.priority_factors).map(([k, v]) => {
                      const isObj = typeof v === "object" && v !== null;
                      const contrib = isObj ? v.contribution : v;
                      const weight = isObj ? v.weight : 20;
                      const explanation = isObj ? v.explanation : "";
                      const percent = Math.min(100, Math.round((contrib / weight) * 100));

                      return (
                        <div key={k} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                          <div className="flex justify-between items-center font-semibold">
                            <span className="capitalize text-slate-800">{k.replace(/_/g, " ")}</span>
                            <span className="font-mono text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                              +{contrib} / {weight} pts
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-brand-500 h-full rounded-full transition-all"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          {explanation && (
                            <p className="text-[11px] text-slate-500 leading-tight">
                              {explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Location Map */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <span className="font-bold text-sm text-slate-800 flex items-center space-x-1.5">
                  <MapPin className="w-4 h-4 text-red-600" />
                  <span>Incident Locus Location</span>
                </span>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${incident.latitude},${incident.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Open in Google Maps</span>
                </a>
              </div>

              <div className="h-64 w-full relative z-0">
                <MapContainer
                  center={[incident.latitude, incident.longitude]}
                  zoom={14}
                  scrollWheelZoom={false}
                  style={{ height: "100%", width: "100%" }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker position={[incident.latitude, incident.longitude]}>
                    <Popup>
                      <div className="text-xs font-sans">
                        <p className="font-bold text-slate-800">{incident.title}</p>
                        <p className="text-slate-500">{incident.location_text}</p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>

            {/* AI Dispatch & Responder Recommendations */}
            {recommendations && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4 text-brand-600" />
                    <h3 className="font-bold text-sm text-slate-900">
                      AI Recommended Responders & Field Units
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                    Rule-Based Ranking
                  </span>
                </div>

                <div className="space-y-3">
                  {(!recommendations.recommended_volunteers || recommendations.recommended_volunteers.length === 0) ? (
                    <div className="p-4 bg-slate-50 rounded-xl text-center text-xs text-slate-400">
                      No standby approved volunteers found in this operational zone.
                    </div>
                  ) : (
                    recommendations.recommended_volunteers.slice(0, 3).map((v) => (
                      <div
                        key={v.volunteer_id}
                        className="p-3.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl text-xs space-y-2 transition"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-900 text-sm">{v.name}</span>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-mono font-bold text-[10px] rounded">
                              Match: {Math.round(v.match_score)}%
                            </span>
                          </div>
                          <span className="font-mono text-slate-500 text-[11px]">
                            {v.distance_km} km away
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-snug">
                          {v.recommendation_rationale}
                        </p>

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex flex-wrap gap-1">
                            {(v.skills || []).slice(0, 3).map((sk) => (
                              <span key={sk} className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] text-slate-600">
                                {sk}
                              </span>
                            ))}
                          </div>
                          <Link
                            href={`/coordinator/tasks?incident_id=${id}&volunteer_id=${v.volunteer_id}`}
                            className="px-3 py-1 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-lg text-xs transition"
                          >
                            Dispatch Directive →
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {recommendations.recommended_resources && recommendations.recommended_resources.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <span className="text-xs font-bold text-slate-700 block">
                      Recommended Staging Pool Resources:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {recommendations.recommended_resources.slice(0, 4).map((r) => (
                        <div key={r.resource_id} className="p-2.5 bg-purple-50/50 border border-purple-100 rounded-xl text-xs space-y-1">
                          <div className="flex justify-between font-semibold">
                            <span className="text-purple-900 line-clamp-1">{r.name}</span>
                            <span className="text-purple-700 font-mono font-bold">
                              x{r.suggested_dispatch_quantity}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 line-clamp-1">
                            {r.location_name} ({r.available_quantity} {r.unit} avail)
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right 1 Col: Human-In-The-Loop Triage Actions & Notes */}
          <div className="space-y-6">
            {/* Verification Action Box */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                <Shield className="w-4 h-4 text-brand-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  Human-In-The-Loop Decision
                </h3>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                As per national disaster guidelines, automated AI never dispatches units directly. A human coordinator must verify the situation.
              </p>

              <div className="space-y-2 pt-1">
                <button
                  onClick={handleVerify}
                  disabled={incident.verification_state === "verified"}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
                    incident.verification_state === "verified"
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {incident.verification_state === "verified"
                      ? "Verified & Confirmed"
                      : "Approve & Mark Verified"}
                  </span>
                </button>

                <button
                  onClick={handleReject}
                  disabled={incident.verification_state === "rejected"}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center space-x-2 ${
                    incident.verification_state === "rejected"
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                      : "bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
                  }`}
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject (False Alarm / Duplicate)</span>
                </button>
              </div>

              {/* Direct Task Dispatch Button */}
              <div className="pt-3 border-t border-slate-100">
                <Link
                  href="/coordinator/tasks"
                  className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center space-x-2"
                >
                  <Package className="w-4 h-4" />
                  <span>Dispatch Volunteer Mission →</span>
                </Link>
              </div>
            </div>

            {/* Coordinator Notes & Manual Overrides Form */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-3">
                Triage Notes & Overrides
              </h3>

              <form onSubmit={handleSaveTriageNotes} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Coordinator Internal Remarks
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Enter verification notes, police dispatch call notes, or instructions..."
                    value={coordinatorNotes}
                    onChange={(e) => setCoordinatorNotes(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Override Urgency
                    </label>
                    <select
                      value={overridePriority}
                      onChange={(e) => setOverridePriority(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Crisis Type
                    </label>
                    <select
                      value={overrideCrisisType}
                      onChange={(e) => setOverrideCrisisType(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="flood">Flood</option>
                      <option value="landslide">Landslide</option>
                      <option value="earthquake">Earthquake</option>
                      <option value="medical">Medical</option>
                      <option value="fire">Fire</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingNotes}
                  className="w-full mt-2 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5"
                >
                  {savingNotes ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Notes & Overrides</span>
                </button>
              </form>
            </div>

            {/* Incident Chronological Timeline */}
            <IncidentTimeline events={timelineEvents} simplified={false} />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
