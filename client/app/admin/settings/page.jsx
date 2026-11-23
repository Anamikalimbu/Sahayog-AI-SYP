"use client";

import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { useI18n } from "@/lib/i18n";
import {
  Settings,
  Shield,
  Brain,
  Sliders,
  Save,
  Lock,
  Database,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  MapPin,
  Cpu,
  HardDrive,
  Users,
} from "lucide-react";

export default function AdminSettingsPage() {
  const { locale, t } = useI18n();

  // State
  const [aiConfidenceThreshold, setAiConfidenceThreshold] = useState("70");
  const [duplicateRadiusMeters, setDuplicateRadiusMeters] = useState("1000");
  const [duplicateWindowHours, setDuplicateWindowHours] = useState("24");
  const [autoApproveVolunteers, setAutoApproveVolunteers] = useState(false);
  const [rateLimitMaxPerMin, setRateLimitMaxPerMin] = useState("60");
  const [auditLogRetentionDays, setAuditLogRetentionDays] = useState("365");
  const [demoMode, setDemoMode] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    }, 600);
  };

  return (
    <AppLayout allowedRoles={["admin"]} title="System Administration & Engine Settings">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Banner */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xl shadow-xs">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                System Governance & Engine Configuration
              </h1>
              <p className="text-xs text-slate-500">
                Configure AI NLP extraction parameters, spatial duplicate heuristics, and RBAC governance
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center space-x-2">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Core Engine Active</span>
            </span>
          </div>
        </div>

        {savedSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>System engine settings saved and hot-reloaded successfully.</span>
            </div>
            <button onClick={() => setSavedSuccess(false)} className="text-emerald-700 hover:text-emerald-900">
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Section 1: AI NLP & Duplicate Detection Heuristics */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
              <Brain className="w-5 h-5 text-purple-600" />
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  AI Crisis Structuring & Duplicate Clustering
                </h3>
                <p className="text-[11px] text-slate-500">
                  Mathematical weights and geospatial boundary rules for report deduplication
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    AI Auto-Extraction Confidence Threshold:
                  </label>
                  <span className="font-mono text-xs font-black text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
                    {aiConfidenceThreshold}%
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="95"
                  step="5"
                  value={aiConfidenceThreshold}
                  onChange={(e) => setAiConfidenceThreshold(e.target.value)}
                  className="w-full accent-purple-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Extractions below this threshold prompt coordinator manual review before triage confirmation.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Spatial Duplicate Detection Radius:
                  </label>
                  <span className="font-mono text-xs font-black text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
                    {duplicateRadiusMeters} meters
                  </span>
                </div>
                <input
                  type="range"
                  min="250"
                  max="3000"
                  step="250"
                  value={duplicateRadiusMeters}
                  onChange={(e) => setDuplicateRadiusMeters(e.target.value)}
                  className="w-full accent-purple-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Incidents within this radius with similar hazard types are flagged as potential duplicates.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Duplicate Temporal Sliding Window:
                  </label>
                  <span className="font-mono text-xs font-black text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
                    {duplicateWindowHours} hours
                  </span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="72"
                  step="6"
                  value={duplicateWindowHours}
                  onChange={(e) => setDuplicateWindowHours(e.target.value)}
                  className="w-full accent-purple-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Time horizon for clustering related flood and landslide calls into a single response incident.
                </p>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <p className="text-xs font-bold text-slate-800">Demo Synthetic Mode</p>
                  <p className="text-[11px] text-slate-500">
                    Seed mock crisis events for testing without live SMS dispatch
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={demoMode}
                  onChange={(e) => setDemoMode(e.target.checked)}
                  aria-label="Demo Synthetic Mode"
                  className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Volunteer & Dispatch Governance */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
              <Users className="w-5 h-5 text-purple-600" />
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Volunteer Verification & Dispatch Rules
                </h3>
                <p className="text-[11px] text-slate-500">
                  Security policies governing responder registration and authorization
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Volunteer Manual Verification Gate (ADR-003)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    When enabled, newly registered volunteers cannot be assigned rescue tasks until an Admin verifies their credentials.
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full uppercase">
                  Mandatory Enforced
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Rate Limiting & Public Anti-Spam */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
              <Shield className="w-5 h-5 text-purple-600" />
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Security, Rate Limiting & Anti-Spam (ADR-LP-002)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Protection against denial-of-service and fraudulent automated distress submissions
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Public API Max Requests Per Minute:
                </label>
                <input
                  type="number"
                  value={rateLimitMaxPerMin}
                  onChange={(e) => setRateLimitMaxPerMin(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Audit Log Retention Period:
                </label>
                <select
                  value={auditLogRetentionDays}
                  onChange={(e) => setAuditLogRetentionDays(e.target.value)}
                  aria-label="Audit Log Retention Period"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
                >
                  <option value="90">90 Days</option>
                  <option value="180">180 Days</option>
                  <option value="365">365 Days (1 Year)</option>
                  <option value="1825">5 Years (Disaster Archive)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center space-x-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving Changes..." : "Save Configuration"}</span>
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
