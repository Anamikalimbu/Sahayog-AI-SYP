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
          bg: "bg-blue-500",
          ring: "ring-blue-100",
          badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
          defaultLabel: t("timeline.reported") || "Incident reported",
        };
      case "ai_structured":
        return {
          icon: Brain,
          bg: "bg-amber-500",
          ring: "ring-amber-100",
          badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
          defaultLabel: t("timeline.ai_structured") || "AI structured crisis details",
        };
      case "edited":
        return {
          icon: Edit3,
          bg: "bg-slate-600",
          ring: "ring-slate-100",
          badgeColor: "bg-slate-50 text-slate-700 border-slate-200",
          defaultLabel: t("timeline.edited") || "Incident details updated",
        };
      case "verified":
        return {
          icon: CheckCircle2,
          bg: "bg-emerald-600",
          ring: "ring-emerald-100",
          badgeColor: "bg-emerald-50 text-emerald-800 border-emerald-200",
          defaultLabel: t("timeline.verified") || "Incident verified",
        };
      case "rejected":
        return {
          icon: XCircle,
          bg: "bg-red-600",
          ring: "ring-red-100",
          badgeColor: "bg-red-50 text-red-700 border-red-200",
          defaultLabel: t("timeline.rejected") || "Incident rejected",
        };
      case "duplicate_merged":
        return {
          icon: Layers,
          bg: "bg-purple-600",
          ring: "ring-purple-100",
          badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
          defaultLabel: t("timeline.duplicate_merged") || "Duplicate report merged",
        };
      case "task_assigned":
        return {
          icon: Package,
          bg: "bg-indigo-600",
          ring: "ring-indigo-100",
          badgeColor: "bg-indigo-50 text-indigo-700 border-indigo-200",
          defaultLabel: t("timeline.task_assigned") || "Task assigned",
        };
      case "task_accepted":
        return {
          icon: CheckCircle2,
          bg: "bg-cyan-600",
          ring: "ring-cyan-100",
          badgeColor: "bg-cyan-50 text-cyan-700 border-cyan-200",
          defaultLabel: t("timeline.task_accepted") || "Task accepted",
        };
      case "task_in_progress":
        return {
          icon: Clock,
          bg: "bg-amber-600",
          ring: "ring-amber-100",
          badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
          defaultLabel: t("timeline.task_in_progress") || "Task in progress",
        };
      case "task_completed":
        return {
          icon: CheckCheck,
          bg: "bg-teal-600",
          ring: "ring-teal-100",
          badgeColor: "bg-teal-50 text-teal-800 border-teal-200",
          defaultLabel: t("timeline.task_completed") || "Task completed",
        };
      case "task_confirmed":
        return {
          icon: ShieldCheck,
          bg: "bg-emerald-600",
          ring: "ring-emerald-100",
          badgeColor: "bg-emerald-50 text-emerald-800 border-emerald-200",
          defaultLabel: t("timeline.task_confirmed") || "Task confirmed",
        };
      case "task_cancelled":
        return {
          icon: Ban,
          bg: "bg-slate-500",
          ring: "ring-slate-100",
          badgeColor: "bg-slate-50 text-slate-700 border-slate-200",
          defaultLabel: "Task cancelled",
        };
      case "task_rejected":
        return {
          icon: AlertTriangle,
          bg: "bg-rose-500",
          ring: "ring-rose-100",
          badgeColor: "bg-rose-50 text-rose-700 border-rose-200",
          defaultLabel: "Task declined",
        };
      default:
        return {
          icon: Clock,
          bg: "bg-slate-500",
          ring: "ring-slate-100",
          badgeColor: "bg-slate-50 text-slate-700 border-slate-200",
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
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
      <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
        <Clock className="w-4 h-4 text-brand-600" />
        <h3 className="font-bold text-sm text-slate-900">{displayTitle}</h3>
        <span className="text-[11px] font-mono text-slate-400 ml-auto">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </div>

      {events.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-4">
          {t("timeline.empty") || "No timeline events recorded yet."}
        </p>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
          {events.map((ev, idx) => {
            const config = getEventConfig(ev.event_type);
            const Icon = config.icon;
            const roleLabel = getRoleLabel(ev.actor_role);

            return (
              <div key={ev.id || idx} className="relative group">
                {/* Node icon circle */}
                <div
                  className={`absolute -left-6 top-0 w-6 h-6 rounded-full ${config.bg} text-white flex items-center justify-center text-xs ring-4 ring-white shadow-sm transition group-hover:scale-110`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>

                <div className="bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-xl p-3.5 transition space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-bold text-xs text-slate-900">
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

                  <div className="flex items-center space-x-1 text-[11px] text-slate-400">
                    <Calendar className="w-3 h-3 flex-shrink-0" />
                    <span>{formatTimestamp(ev.timestamp)}</span>
                  </div>

                  {ev.details && typeof ev.details === "object" && ev.details.notes && (
                    <p className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200 mt-1">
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
