"use client";

import React, { useState, useEffect, useCallback } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { getAlertSourceLabel } from "@/lib/alertSource";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonCard } from "@/components/ui/Skeleton";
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
  Code2,
} from "lucide-react";

function notifySidebarDraftCount(count) {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(
      new CustomEvent("sahayog_pending_alerts_updated", { detail: { count } })
    );
  } catch {}
}

export default function AdminPendingAlertsPage() {
  const { locale, t } = useI18n();
  const { toast } = useToast();

  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [expandedRawIds, setExpandedRawIds] = useState({});

  // Approve modal state
  const [approveTarget, setApproveTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    title_ne: "",
    body: "",
    body_ne: "",
  });

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  const fetchDrafts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/admin/alerts?status=draft");
      const list = Array.isArray(res) ? res : res?.data || [];
      setDrafts(list);
      notifySidebarDraftCount(list.length);
    } catch (err) {
      setError(err?.message || t("admin_alerts.error_desc"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchDrafts();
  }, [fetchDrafts]);

  const handleSimulateIngest = async () => {
    try {
      setSimulating(true);
      const res = await api.post("/admin/alerts/ingest");
      const created = res?.created ?? res?.created_count ?? 0;
      const skipped = res?.skipped ?? res?.skipped_duplicates ?? 0;
      toast.success(t("admin_alerts.ingest_toast", { created, skipped }));
      await fetchDrafts();
    } catch (err) {
      toast.error(err?.message || t("ui.toast_error"));
    } finally {
      setSimulating(false);
    }
  };

  const openApproveModal = (alert) => {
    setRejectTarget(null);
    setApproveTarget(alert);
    setEditForm({
      title: alert.title || "",
      title_ne: alert.title_ne || "",
      body: alert.body || "",
      body_ne: alert.body_ne || "",
    });
  };

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    try {
      setSubmitting(true);
      await api.post(`/admin/alerts/${approveTarget.id}/approve`, editForm);
      toast.success(t("admin_alerts.approved_toast"));
      setApproveTarget(null);
      await fetchDrafts();
    } catch (err) {
      toast.error(err?.message || t("ui.toast_error"));
    } finally {
      setSubmitting(false);
    }
  };

  const openRejectModal = (alert) => {
    setApproveTarget(null);
    setRejectTarget(alert);
    setRejectReason("");
    setRejectError("");
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      setRejectError(t("admin_alerts.reason_required"));
      return;
    }
    try {
      setSubmitting(true);
      await api.post(`/admin/alerts/${rejectTarget.id}/reject`, {
        reason: rejectReason.trim(),
      });
      toast.success(t("admin_alerts.rejected_toast"));
      setRejectTarget(null);
      setRejectReason("");
      await fetchDrafts();
    } catch (err) {
      toast.error(err?.message || t("ui.toast_error"));
    } finally {
      setSubmitting(false);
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

  const renderSeverityBadge = (level) => {
    const normalized = String(level || "info").toLowerCase();
    if (normalized === "critical") {
      return (
        <Badge variant="danger" className="gap-1 font-extrabold uppercase">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{t("admin_alerts.sev_critical")}</span>
        </Badge>
      );
    }
    if (normalized === "warning") {
      return (
        <Badge variant="warning" className="gap-1 font-extrabold uppercase">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{t("admin_alerts.sev_warning")}</span>
        </Badge>
      );
    }
    return (
      <Badge variant="brand" className="gap-1 font-extrabold uppercase">
        <Info className="w-3.5 h-3.5" />
        <span>{t("admin_alerts.sev_info")}</span>
      </Badge>
    );
  };

  return (
    <AppLayout allowedRoles={["admin"]} title={t("admin_alerts.pending_title")}>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-brand text-white flex items-center justify-center shrink-0 shadow-xs">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  {t("admin_alerts.pending_title")}
                </h1>
                {!loading && !error && (
                  <Badge variant="warning" className="font-extrabold">
                    {drafts.length}
                  </Badge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
                {t("admin_alerts.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchDrafts}
              disabled={loading}
              className="gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{t("admin_alerts.refresh_btn")}</span>
            </Button>

            <Button
              variant="brand"
              size="sm"
              loading={simulating}
              onClick={handleSimulateIngest}
              className="gap-2"
            >
              {!simulating && <Waves className="w-4 h-4" />}
              <span>
                {simulating ? t("admin_alerts.simulating") : t("admin_alerts.simulate_btn")}
              </span>
            </Button>
          </div>
        </div>

        {/* Content: Loading / Error / Empty / Draft Cards */}
        {loading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading pending alerts">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 text-center space-y-3 shadow-xs"
          >
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/70 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              {t("admin_alerts.error_title")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              {error}
            </p>
            <div>
              <Button variant="brand" size="sm" onClick={fetchDrafts}>
                {t("admin_alerts.retry")}
              </Button>
            </div>
          </div>
        ) : drafts.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={t("admin_alerts.no_pending")}
            description={t("admin_alerts.empty_drafts")}
            actionLabel={t("admin_alerts.simulate_btn")}
            onAction={handleSimulateIngest}
          />
        ) : (
          <div className="space-y-4">
            {drafts.map((alert) => {
              const rawOpen = Boolean(expandedRawIds[alert.id]);
              return (
                <article
                  key={alert.id}
                  className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
                >
                  {/* Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {renderSeverityBadge(alert.level)}

                      <Badge variant="neutral" className="font-bold">
                        {t("alerts.source_prefix")}: {getAlertSourceLabel(alert.source, locale)}
                      </Badge>

                      {alert.district && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                          <span>{alert.district}</span>
                        </span>
                      )}
                    </div>

                    <time
                      dateTime={alert.created_at || undefined}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {alert.created_at ? new Date(alert.created_at).toLocaleString() : ""}
                      </span>
                    </time>
                  </div>

                  {/* Bilingual Preview */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        EN
                      </span>
                      <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {alert.body}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        NE (नेपाली)
                      </span>
                      <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        {alert.title_ne || "—"}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {alert.body_ne || "—"}
                      </p>
                    </div>
                  </div>

                  {/* Raw Reading Toggle + Approve / Reject Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div>
                      <button
                        type="button"
                        aria-expanded={rawOpen}
                        onClick={() => toggleRaw(alert.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>
                          {rawOpen ? t("admin_alerts.hide_raw") : t("admin_alerts.raw_reading")}
                        </span>
                        {rawOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => openRejectModal(alert)}
                        className="gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>{t("admin_alerts.reject_btn")}</span>
                      </Button>

                      <button
                        type="button"
                        onClick={() => openApproveModal(alert)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t("admin_alerts.approve_action")}</span>
                      </button>
                    </div>
                  </div>

                  {rawOpen && (
                    <pre className="p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 text-slate-100 text-[11px] overflow-x-auto border border-slate-800">
                      {formatRawJson(alert.raw_data)}
                    </pre>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Approve Modal (editable EN + NE title and body) */}
        <Modal
          isOpen={Boolean(approveTarget)}
          onClose={() => setApproveTarget(null)}
          title={t("admin_alerts.edit_before_publish")}
          maxWidth="max-w-2xl"
        >
          <form onSubmit={handleConfirmApprove} className="space-y-4">
            <div>
              <label
                htmlFor="pending-approve-title-en"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                {t("admin_alerts.title_en")}
              </label>
              <input
                id="pending-approve-title-en"
                type="text"
                required
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label
                htmlFor="pending-approve-title-ne"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                {t("admin_alerts.title_ne")}
              </label>
              <input
                id="pending-approve-title-ne"
                type="text"
                value={editForm.title_ne}
                onChange={(e) => setEditForm({ ...editForm, title_ne: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label
                htmlFor="pending-approve-body-en"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                {t("admin_alerts.body_en")}
              </label>
              <textarea
                id="pending-approve-body-en"
                rows={3}
                required
                value={editForm.body}
                onChange={(e) => setEditForm({ ...editForm, body: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label
                htmlFor="pending-approve-body-ne"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                {t("admin_alerts.body_ne")}
              </label>
              <textarea
                id="pending-approve-body-ne"
                rows={3}
                value={editForm.body_ne}
                onChange={(e) => setEditForm({ ...editForm, body_ne: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="pt-2 flex flex-wrap justify-end gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setApproveTarget(null)}
              >
                {t("admin_alerts.cancel")}
              </Button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{t("admin_alerts.confirm_publish")}</span>
              </button>
            </div>
          </form>
        </Modal>

        {/* Reject Modal (reason required) */}
        <Modal
          isOpen={Boolean(rejectTarget)}
          onClose={() => setRejectTarget(null)}
          title={t("admin_alerts.reject_heading")}
          maxWidth="max-w-lg"
        >
          <form onSubmit={handleConfirmReject} className="space-y-4">
            {rejectTarget && (
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {locale === "ne" ? rejectTarget.title_ne || rejectTarget.title : rejectTarget.title}
              </p>
            )}

            <div>
              <label
                htmlFor="pending-reject-reason"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                {t("admin_alerts.reject_reason_label")}
              </label>
              <textarea
                id="pending-reject-reason"
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError("");
                }}
                placeholder={t("admin_alerts.reject_placeholder")}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              {rejectError && (
                <p className="mt-1 text-xs font-bold text-red-600 dark:text-red-400">
                  {rejectError}
                </p>
              )}
            </div>

            <div className="pt-2 flex flex-wrap justify-end gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setRejectTarget(null)}
              >
                {t("admin_alerts.cancel")}
              </Button>
              <Button
                type="submit"
                variant="danger"
                size="sm"
                loading={submitting}
              >
                {t("admin_alerts.confirm_reject")}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppLayout>
  );
}
