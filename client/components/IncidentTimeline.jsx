"use client";

import React from "react";
import {
  FileText,
  Brain,
  Edit3,
  CheckCircle2,
  XCircle,
  Layers,
  Package,
  Clock,
  CheckCheck,
  ShieldCheck,
  AlertTriangle,
  Ban,
  Calendar,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function IncidentTimeline({ events = [], simplified = false, title = null }) {
  const { t, locale } = useI18n();

  const getEventConfig = (type) => {
    switch (type) {
      case "reported":
        return {
          icon: FileText,
          bg: "bg-sky-600",
          ring: "ring-sky-100 dark:ring-sky-900",
          badgeColor: "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
          defaultLabel: t("timeline.reported") || "Incident reported",
        };
      case "ai_structured":
        return {
          icon: Brain,
          bg: "bg-amber-500",
          ring: "ring-amber-100 dark:ring-amber-900",
          badgeColor: "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
          defaultLabel: t("timeline.ai_structured") || "AI structured crisis details",
        };
      case "edited":
        return {
          icon: Edit3,
          bg: "bg-slate-600",
          ring: "ring-slate-100 dark:ring-slate-800",
          badgeColor: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
          defaultLabel: t("timeline.edited") || "Incident details updated",
        };
      case "verified":
        return {
          icon: CheckCircle2,
          bg: "bg-emerald-600",
          ring: "ring-emerald-100 dark:ring-emerald-900",
          badgeColor: "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
          defaultLabel: t("timeline.verified") || "Incident verified",
        };
      case "rejected":
        return {
          icon: XCircle,
          bg: "bg-red-600",
          ring: "ring-red-100 dark:ring-red-900",
          badgeColor: "bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800",
          defaultLabel: t("timeline.rejected") || "Incident rejected",
        };
      case "duplicate_merged":
        return {
          icon: Layers,
          bg: "bg-brand-600",
          ring: "ring-brand-100 dark:ring-brand-900",
          badgeColor: "bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800",
          defaultLabel: t("timeline.duplicate_merged") || "Duplicate report merged",
        };
      case "task_assigned":
        return {
          icon: Package,
          bg: "bg-brand-600",
          ring: "ring-brand-100 dark:ring-brand-900",
          badgeColor: "bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800",
          defaultLabel: t("timeline.task_assigned") || "Task assigned",
        };
      case "task_accepted":
        return {
          icon: CheckCircle2,
          bg: "bg-sky-600",
          ring: "ring-sky-100 dark:ring-sky-900",
          badgeColor: "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
          defaultLabel: t("timeline.task_accepted") || "Task accepted",
        };
      case "task_in_progress":
        return {
          icon: Clock,
          bg: "bg-amber-600",
          ring: "ring-amber-100 dark:ring-amber-900",
          badgeColor: "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
          defaultLabel: t("timeline.task_in_progress") || "Task in progress",
        };
      case "task_completed":
        return {
          icon: CheckCheck,
          bg: "bg-emerald-600",
          ring: "ring-emerald-100 dark:ring-emerald-900",
          badgeColor: "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
          defaultLabel: t("timeline.task_completed") || "Task completed",
        };
      case "task_confirmed":
        return {
          icon: ShieldCheck,
          bg: "bg-emerald-600",
          ring: "ring-emerald-100 dark:ring-emerald-900",
          badgeColor: "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
          defaultLabel: t("timeline.task_confirmed") || "Task confirmed",
        };
      case "task_cancelled":
        return {
          icon: Ban,
          bg: "bg-slate-500",
          ring: "ring-slate-100 dark:ring-slate-800",
          badgeColor: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
          defaultLabel: "Task cancelled",
        };
      case "task_rejected":
        return {
          icon: AlertTriangle,
          bg: "bg-red-600",
          ring: "ring-red-100 dark:ring-red-900",
          badgeColor: "bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800",
          defaultLabel: "Task declined",
        };
      default:
        return {
          icon: Clock,
          bg: "bg-slate-500",
          ring: "ring-slate-100 dark:ring-slate-800",
          badgeColor: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
          defaultLabel: "Update logged",
        };
    }
  };

  const getRoleLabel = (role) => {
    if (!role) return "";
    switch (role.toLowerCase()) {
      case "coordinator":
        return t("timeline.role_coordinator") || "Coordinator";
      case "volunteer":
        return t("timeline.role_volunteer") || "Volunteer";
      case "admin":
        return t("timeline.role_admin") || "Admin";
      case "citizen":
        return t("timeline.role_citizen") || "Citizen";
      case "system":
        return t("timeline.role_system") || "System / AI";
      default:
        return role;
    }
  };

  const formatTimestamp = (iso) => {
    try {
      const date = new Date(iso);
      return date.toLocaleString(locale === "ne" ? "ne-NP" : "en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const displayTitle = title || (simplified ? (t("timeline.simplified_title") || "Response Timeline") : (t("timeline.title") || "Incident Timeline"));

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <Clock className="w-4 h-4 text-brand-600 dark:text-brand-400" />
        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{displayTitle}</h3>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 ml-auto">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </div>

      {events.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
          {t("timeline.empty") || "No timeline events recorded yet."}
        </p>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
          {events.map((ev, idx) => {
            const config = getEventConfig(ev.event_type);
            const Icon = config.icon;
            const roleLabel = getRoleLabel(ev.actor_role);

            return (
              <div key={ev.id || idx} className="relative group">
                {/* Node icon circle */}
                <div
                  className={`absolute -left-6 top-0 w-6 h-6 rounded-full ${config.bg} text-white flex items-center justify-center text-xs ring-4 ring-white dark:ring-slate-900 shadow-sm transition group-hover:scale-110`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 transition space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-xs text-slate-900 dark:text-slate-100">
                      {ev.label || config.defaultLabel}
                    </span>

                    {!simplified && ev.actor_role && (
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${config.badgeColor}`}
                      >
                        {roleLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <Calendar className="w-3 h-3 flex-shrink-0" />
                    <span>{formatTimestamp(ev.timestamp)}</span>
                  </div>

                  {ev.details && typeof ev.details === "object" && ev.details.notes && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700 mt-1">
                      {ev.details.notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
