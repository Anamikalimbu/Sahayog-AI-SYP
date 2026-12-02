"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useI18n } from "@/lib/i18n";
import { api } from "@/lib/api";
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
  Plus,
  Trash2,
  Edit2,
  X,
  Check,
  Loader2,
} from "lucide-react";

export default function AdminSettingsPage() {
  const { locale, t } = useI18n();

  // Settings State
  const [aiConfidenceThreshold, setAiConfidenceThreshold] = useState("70");
  const [duplicateRadiusMeters, setDuplicateRadiusMeters] = useState("1000");
  const [duplicateWindowHours, setDuplicateWindowHours] = useState("24");
  const [autoApproveVolunteers, setAutoApproveVolunteers] = useState(false);
  const [rateLimitMaxPerMin, setRateLimitMaxPerMin] = useState("60");
  const [auditLogRetentionDays, setAuditLogRetentionDays] = useState("365");
  const [demoMode, setDemoMode] = useState(true);

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState("");

  // Resource Types state
  const [resourceTypes, setResourceTypes] = useState([]);
  const [newTypeName, setNewTypeName] = useState("");
  const [newTypeDesc, setNewTypeDesc] = useState("");
  const [addingType, setAddingType] = useState(false);
  const [editingTypeId, setEditingTypeId] = useState(null);
  const [editingTypeName, setEditingTypeName] = useState("");
  const [editingTypeDesc, setEditingTypeDesc] = useState("");
  const [rtError, setRtError] = useState("");
  const [rtSuccess, setRtSuccess] = useState("");

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await api.get("/admin/settings");
      if (data) {
        const conf =
          data.ai_confidence_threshold <= 1.0
            ? Math.round(data.ai_confidence_threshold * 100)
            : Math.round(data.ai_confidence_threshold);
        setAiConfidenceThreshold(conf.toString());
        setDuplicateRadiusMeters(Math.round(data.duplicate_radius_meters).toString());
        setDuplicateWindowHours(data.duplicate_window_hours.toString());
        setAutoApproveVolunteers(Boolean(data.auto_approve_volunteers));
        setRateLimitMaxPerMin(data.rate_limit_max_per_min.toString());
        setAuditLogRetentionDays(data.audit_log_retention_days.toString());
        setDemoMode(Boolean(data.demo_mode));
      }
    } catch (err) {
      setError(err.message || "Failed to load system settings from server.");
    } finally {
      setLoading(false);
    }
  };

  const fetchResourceTypes = async () => {
    try {
      const types = await api.get("/admin/resource-types");
      setResourceTypes(types || []);
    } catch (err) {
      // Fallback: silently ignore if fresh database without seed
    }
  };

  useEffect(() => {
    fetchSettings();
    fetchResourceTypes();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSavedSuccess(false);

    const payload = {
      ai_confidence_threshold: parseFloat(aiConfidenceThreshold) / 100.0,
      duplicate_radius_meters: parseFloat(duplicateRadiusMeters),
      duplicate_window_hours: parseInt(duplicateWindowHours, 10),
      auto_approve_volunteers: Boolean(autoApproveVolunteers),
      rate_limit_max_per_min: parseInt(rateLimitMaxPerMin, 10),
      audit_log_retention_days: parseInt(auditLogRetentionDays, 10),
      demo_mode: Boolean(demoMode),
    };

    try {
      await api.put("/admin/settings", payload);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err) {
      setError(err.message || "Failed to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Resource Type Handlers
  const handleCreateResourceType = async (e) => {
    e.preventDefault();
    if (!newTypeName.trim()) return;
    setRtError("");
    setRtSuccess("");
    try {
      await api.post("/admin/resource-types", {
        name: newTypeName.trim(),
        description: newTypeDesc.trim() || undefined,
      });
      setNewTypeName("");
      setNewTypeDesc("");
      setAddingType(false);
      setRtSuccess("Resource type created successfully.");
      await fetchResourceTypes();
      setTimeout(() => setRtSuccess(""), 3500);
    } catch (err) {
      setRtError(err.message || "Failed to create resource type.");
    }
  };

  const handleUpdateResourceType = async (id) => {
    if (!editingTypeName.trim()) return;
    setRtError("");
    try {
      await api.put(`/admin/resource-types/${id}`, {
        name: editingTypeName.trim(),
        description: editingTypeDesc.trim() || undefined,
      });
      setEditingTypeId(null);
      setRtSuccess("Resource type updated successfully.");
      await fetchResourceTypes();
      setTimeout(() => setRtSuccess(""), 3500);
    } catch (err) {
      setRtError(err.message || "Failed to update resource type.");
    }
  };

  const handleDeactivateResourceType = async (id, name) => {
    if (!confirm(`Are you sure you want to deactivate resource type '${name}'?`)) return;
    setRtError("");
    try {
      await api.delete(`/admin/resource-types/${id}`);
      setRtSuccess(`Resource type '${name}' deactivated.`);
      await fetchResourceTypes();
      setTimeout(() => setRtSuccess(""), 3500);
    } catch (err) {
      setRtError(err.message || "Failed to deactivate resource type.");
    }
  };

  return (
    <AppLayout allowedRoles={["admin"]} title="System Administration & Engine Settings">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 flex items-center justify-center font-bold text-xl shadow-xs">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                System Governance & Engine Configuration
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure AI NLP extraction parameters, spatial duplicate heuristics, and RBAC governance
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center space-x-2">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-full text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Core Engine Active</span>
            </span>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 rounded-2xl text-xs font-bold flex items-center justify-between shadow-2xs">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError("")} className="text-red-700 dark:text-red-300 hover:text-red-900 font-bold">
              ×
            </button>
          </div>
        )}

        {savedSuccess && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-2xl text-xs font-bold flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>System engine settings saved and hot-reloaded successfully.</span>
            </div>
            <button onClick={() => setSavedSuccess(false)} className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-900">
              ×
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-800">
            <Loader2 className="w-8 h-8 text-brand-600 dark:text-brand-400 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Loading system settings...</p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {/* Section 1: AI NLP & Duplicate Detection Heuristics */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
              <div className="flex items-center space-x-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Brain className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    AI Crisis Structuring & Duplicate Clustering
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Mathematical weights and geospatial boundary rules for report deduplication
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      AI Auto-Extraction Confidence Threshold:
                    </label>
                    <span className="font-mono text-xs font-black text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/70 px-2 py-0.5 rounded">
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
                    className="w-full accent-brand-600"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    Extractions below this threshold prompt coordinator manual review before triage confirmation.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Spatial Duplicate Detection Radius:
                    </label>
                    <span className="font-mono text-xs font-black text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/70 px-2 py-0.5 rounded">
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
                    className="w-full accent-brand-600"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    Incidents within this radius with similar hazard types are flagged as potential duplicates.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Duplicate Temporal Sliding Window:
                    </label>
                    <span className="font-mono text-xs font-black text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/70 px-2 py-0.5 rounded">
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
                    className="w-full accent-brand-600"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    Time horizon for clustering related flood and landslide calls into a single response incident.
                  </p>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Demo Synthetic Mode</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Seed mock crisis events for testing without live SMS dispatch
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={demoMode}
                    onChange={(e) => setDemoMode(e.target.checked)}
                    aria-label="Demo Synthetic Mode"
                    className="w-4 h-4 accent-brand-600 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Volunteer & Dispatch Governance */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
              <div className="flex items-center space-x-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Users className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Volunteer Verification & Dispatch Rules
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Security policies governing responder registration and authorization
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Auto-Approve Registered Volunteers
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      When checked, new volunteer signups are approved immediately. When unchecked (recommended), volunteers require administrator credential review before task dispatch.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoApproveVolunteers}
                    onChange={(e) => setAutoApproveVolunteers(e.target.checked)}
                    aria-label="Auto-Approve Registered Volunteers"
                    className="w-4 h-4 accent-brand-600 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Rate Limiting & Public Anti-Spam */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
              <div className="flex items-center space-x-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Shield className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                    Security, Rate Limiting & Anti-Spam (ADR-LP-002)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Protection against denial-of-service and fraudulent automated distress submissions
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Public API Max Requests Per Minute:
                  </label>
                  <input
                    type="number"
                    value={rateLimitMaxPerMin}
                    onChange={(e) => setRateLimitMaxPerMin(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Audit Log Retention Period:
                  </label>
                  <select
                    value={auditLogRetentionDays}
                    onChange={(e) => setAuditLogRetentionDays(e.target.value)}
                    aria-label="Audit Log Retention Period"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100"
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
                className="inline-flex items-center space-x-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? "Saving Changes..." : "Save Configuration"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Section 4: Resource Types Governance (Admin CRUD) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center space-x-2.5">
              <HardDrive className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Resource Types & Allowed Categories
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Allowed values in resource allocation and inventory management forms
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAddingType(!addingType)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900 font-bold text-xs rounded-xl transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addingType ? "Cancel" : "Add Resource Type"}</span>
            </button>
          </div>

          {rtError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs font-semibold">
              {rtError}
            </div>
          )}

          {rtSuccess && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-semibold">
              {rtSuccess}
            </div>
          )}

          {/* Add Form */}
          {addingType && (
            <form onSubmit={handleCreateResourceType} className="p-4 bg-brand-50/50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 rounded-xl space-y-3">
              <h4 className="text-xs font-bold text-brand-900 dark:text-brand-200">Create New Resource Type</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Type Name (e.g., fuel, blankets)"
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <input
                  type="text"
                  placeholder="Description (Optional)"
                  value={newTypeDesc}
                  onChange={(e) => setNewTypeDesc(e.target.value)}
                  className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition"
                >
                  Create Type
                </button>
              </div>
            </form>
          )}

          {/* List of Resource Types */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden">
            {resourceTypes.length === 0 ? (
              <p className="p-4 text-xs text-slate-400 dark:text-slate-500 text-center">No resource types defined yet.</p>
            ) : (
              resourceTypes.map((rt) => (
                <div key={rt.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition text-xs">
                  {editingTypeId === rt.id ? (
                    <div className="flex-1 flex items-center space-x-2">
                      <input
                        type="text"
                        value={editingTypeName}
                        onChange={(e) => setEditingTypeName(e.target.value)}
                        className="bg-white dark:bg-slate-950 border border-brand-300 dark:border-brand-700 rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 w-1/3"
                      />
                      <input
                        type="text"
                        value={editingTypeDesc}
                        onChange={(e) => setEditingTypeDesc(e.target.value)}
                        placeholder="Description"
                        className="bg-white dark:bg-slate-950 border border-brand-300 dark:border-brand-700 rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 flex-1"
                      />
                      <button
                        onClick={() => handleUpdateResourceType(rt.id)}
                        className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                        title="Save"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingTypeId(null)}
                        className="p-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 dark:text-slate-100 uppercase font-mono">{rt.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              rt.is_active
                                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            {rt.is_active ? "Active" : "Deactivated"}
                          </span>
                        </div>
                        {rt.description && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{rt.description}</p>}
                      </div>

                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => {
                            setEditingTypeId(rt.id);
                            setEditingTypeName(rt.name);
                            setEditingTypeDesc(rt.description || "");
                          }}
                          className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-950/60 transition"
                          title="Rename / Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {rt.is_active && (
                          <button
                            onClick={() => handleDeactivateResourceType(rt.id, rt.name)}
                            className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                            title="Deactivate"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
