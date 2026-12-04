"use client";

import React, { useState, useEffect, useCallback } from "react";
import AppLayout from "@/components/AppLayout";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import { getAlertSourceLabel } from "@/lib/alertSource";
import {
  Bell,
  Waves,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert,
  Info,
  MapPin,
  Calendar,
  ChevronDown,
  ChevronUp,
  Loader2,
  Code2,
} from "lucide-react";

const STATUS_TABS = ["draft", "published", "rejected", "all"];

export default function AdminAlertsPage() {
  const { locale, t } = useI18n();
  const [alerts, setAlerts] = useState([]);
  const [activeTab, setActiveTab] = useState("draft");
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [banner, setBanner] = useState(null);
  const [expandedRawIds, setExpandedRawIds] = useState({});
  const [editingAlert, setEditingAlert] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    title_ne: "",
    body: "",
    body_ne: "",
  });
  const [rejectingAlert, setRejectingAlert] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/admin/alerts");
      const list = Array.isArray(res) ? res : res?.data || [];
      setAlerts(list);
    } catch (err) {
      setBanner({
        type: "error",
        text: err?.message || t("ui.toast_error"),
      });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const handleSimulateIngest = async () => {
    try {
      setSimulating(true);
      setBanner(null);
      const res = await api.post("/admin/alerts/ingest");
      const created = res?.created_count ?? 0;
      const skipped = res?.skipped_duplicates ?? 0;
      setBanner({
        type: "success",
        text: t("admin_alerts.ingest_result", { created, skipped }),
      });
      setActiveTab("draft");
      await fetchAlerts();
    } catch (err) {
      setBanner({
        type: "error",
        text: err?.message || t("ui.toast_error"),
      });
    } finally {
      setSimulating(false);
    }
  };

  const openApproveEditor = (alert) => {
    setRejectingAlert(null);
    setEditingAlert(alert);
    setEditForm({
      title: alert.title || "",
      title_ne: alert.title_ne || "",
      body: alert.body || "",
      body_ne: alert.body_ne || "",
    });
  };

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!editingAlert) return;
    try {
      setSubmittingId(editingAlert.id);
      await api.post(`/admin/alerts/${editingAlert.id}/approve`, editForm);
      setBanner({ type: "success", text: t("admin_alerts.approved_toast") });
      setEditingAlert(null);
      await fetchAlerts();
    } catch (err) {
      setBanner({ type: "error", text: err?.message || t("ui.toast_error") });
    } finally {
      setSubmittingId(null);
    }
  };

  const openRejectPrompt = (alert) => {
    setEditingAlert(null);
    setRejectingAlert(alert);
    setRejectReason("");
    setRejectError("");
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectingAlert) return;
    if (rejectReason.trim().length < 3) {
      setRejectError(t("admin_alerts.reason_required"));
      return;
    }
    try {
      setSubmittingId(rejectingAlert.id);
      await api.post(`/admin/alerts/${rejectingAlert.id}/reject`, {
        reason: rejectReason.trim(),
      });
      setBanner({ type: "success", text: t("admin_alerts.rejected_toast") });
      setRejectingAlert(null);
      setRejectReason("");
      await fetchAlerts();
    } catch (err) {
      setBanner({ type: "error", text: err?.message || t("ui.toast_error") });
    } finally {
      setSubmittingId(null);
    }
  };

  const toggleRaw = (id) => {
    setExpandedRawIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatRawJson = (raw) => {
    if (!raw) return "{}";
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return String(raw);
    }
  };

  const counts = {
    draft: alerts.filter((a) => a.status === "draft").length,
    published: alerts.filter((a) => a.status === "published").length,
    rejected: alerts.filter((a) => a.status === "rejected").length,
    all: alerts.length,
  };

  const visibleAlerts =
    activeTab === "all"
      ? alerts
      : alerts.filter((a) => a.status === activeTab);

  const renderLevelBadge = (level) => {
    if (level === "critical") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Critical</span>
        </span>
      );
    }
    if (level === "warning") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Warning</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
        <Info className="w-3.5 h-3.5" />
        <span>Info</span>
      </span>
    );
  };

  const renderStatusBadge = (alertStatus) => {
    if (alertStatus === "published") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 uppercase">
          {t("admin_alerts.tab_published")}
        </span>
      );
    }
    if (alertStatus === "rejected") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 uppercase">
          {t("admin_alerts.tab_rejected")}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase">
        Draft
      </span>
    );
  };

  return (
    <AppLayout allowedRoles={["admin"]} title={t("admin_alerts.title")}>
      <div className="space-y-6">
        {/* Header Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-brand text-white flex items-center justify-center shrink-0 shadow-xs">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {t("admin_alerts.title")}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
                {t("admin_alerts.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchAlerts}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{t("admin_alerts.refresh_btn")}</span>
            </button>

            <button
              type="button"
              onClick={handleSimulateIngest}
              disabled={simulating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-brand hover:bg-gradient-brand-strong text-white shadow-xs transition disabled:opacity-50"
            >
              {simulating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Waves className="w-4 h-4" />
              )}
              <span>
                {simulating ? t("admin_alerts.simulating") : t("admin_alerts.simulate_btn")}
              </span>
            </button>
          </div>
        </div>

        {/* Status Banner */}
        {banner && (
          <div
            role="status"
            className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
              banner.type === "error"
                ? "bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
                : "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss"
              className="text-current font-black px-1.5 py-0.5 rounded hover:bg-slate-900/10 dark:hover:bg-white/10"
            >
              &times;
            </button>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          {STATUS_TABS.map((tabKey) => {
            const label = t(`admin_alerts.tab_${tabKey}`);
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  active
                    ? "bg-brand-600 text-white shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {counts[tabKey]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Alerts List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-36 bg-slate-200/70 dark:bg-slate-800/70 rounded-2xl animate-pulse"
              />
            ))}
          </div>
        ) : visibleAlerts.length === 0 ? (
          <div className="p-10 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-sm">
            {activeTab === "draft"
              ? t("admin_alerts.empty_drafts")
              : t("admin_alerts.empty_filtered")}
          </div>
        ) : (
          <div className="space-y-4">
            {visibleAlerts.map((alert) => {
              const rawOpen = Boolean(expandedRawIds[alert.id]);
              return (
                <div
                  key={alert.id}
                  className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
                >
                  {/* Top Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {renderLevelBadge(alert.level)}
                      {renderStatusBadge(alert.status)}
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {t("alerts.source_prefix")}: {getAlertSourceLabel(alert.source, locale)}
                      </span>
                      {alert.district && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                          <span>{alert.district}</span>
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {alert.created_at ? new Date(alert.created_at).toLocaleString() : ""}
                      </span>
                    </span>
                  </div>

                  {/* Bilingual Title & Body Preview */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        EN
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {alert.body}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        NE (नेपाली)
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        {alert.title_ne || "—"}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {alert.body_ne || "—"}
                      </p>
                    </div>
                  </div>

                  {/* Rejection Reason */}
                  {alert.status === "rejected" && alert.reject_reason && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                      <span className="font-bold">{t("admin_alerts.reject_reason_label")}: </span>
                      <span>{alert.reject_reason}</span>
                    </div>
                  )}

                  {/* Raw Data Panel & Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div>
                      {alert.raw_data && (
                        <button
                          type="button"
                          onClick={() => toggleRaw(alert.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>
                            {rawOpen ? t("admin_alerts.hide_raw") : t("admin_alerts.view_raw")}
                          </span>
                          {rawOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {alert.status === "draft" && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openRejectPrompt(alert)}
                          disabled={submittingId === alert.id}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 transition disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>{t("admin_alerts.reject_btn")}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openApproveEditor(alert)}
                          disabled={submittingId === alert.id}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-success text-white shadow-xs hover:opacity-95 transition disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t("admin_alerts.approve_btn")}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {rawOpen && alert.raw_data && (
                    <pre className="p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 text-[11px] overflow-x-auto border border-slate-800">
                      {formatRawJson(alert.raw_data)}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Approve & Edit Modal */}
        {editingAlert && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="approve-alert-title"
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleConfirmApprove}
              className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <h2
                  id="approve-alert-title"
                  className="text-base font-black text-slate-900 dark:text-slate-100"
                >
                  {t("admin_alerts.edit_before_publish")}
                </h2>
              </div>

              <div className="p-6 overflow-y-auto space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t("admin_alerts.title_en")}
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t("admin_alerts.title_ne")}
                  </label>
                  <input
                    type="text"
                    value={editForm.title_ne}
                    onChange={(e) => setEditForm({ ...editForm, title_ne: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t("admin_alerts.body_en")}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={editForm.body}
                    onChange={(e) => setEditForm({ ...editForm, body: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t("admin_alerts.body_ne")}
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.body_ne}
                    onChange={(e) => setEditForm({ ...editForm, body_ne: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingAlert(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition"
                >
                  {t("admin_alerts.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submittingId === editingAlert.id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-success text-white shadow-xs transition disabled:opacity-50"
                >
                  {submittingId === editingAlert.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>{t("admin_alerts.confirm_publish")}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Reject Reason Modal */}
        {rejectingAlert && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-alert-title"
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <form
              onSubmit={handleConfirmReject}
              className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                <h2
                  id="reject-alert-title"
                  className="text-base font-black text-slate-900 dark:text-slate-100"
                >
                  {t("admin_alerts.reject_heading")}
                </h2>
              </div>

              <div className="p-6 space-y-3">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {rejectingAlert.title}
                </p>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => {
                    setRejectReason(e.target.value);
                    if (rejectError) setRejectError("");
                  }}
                  placeholder={t("admin_alerts.reject_placeholder")}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                {rejectError && (
                  <p className="text-xs font-bold text-red-600 dark:text-red-400">
                    {rejectError}
                  </p>
                )}
              </div>

              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectingAlert(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition"
                >
                  {t("admin_alerts.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submittingId === rejectingAlert.id}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-danger text-white shadow-xs transition disabled:opacity-50"
                >
                  {submittingId === rejectingAlert.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>{t("admin_alerts.confirm_reject")}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
