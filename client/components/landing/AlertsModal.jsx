"use client";

import React, { useState, useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import AlertMetaBadges from "@/components/alerts/AlertMetaBadges";
import {
  BellRing,
  AlertTriangle,
  Info,
  ShieldAlert,
  X,
  Search,
  MapPin,
  Calendar,
} from "lucide-react";

export default function AlertsModal({ isOpen, onClose, alerts = [] }) {
  const { locale, t } = useI18n();
  const [districtFilter, setDistrictFilter] = useState("");
  const modalRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredAlerts = alerts.filter((a) => {
    if (!districtFilter.trim()) return true;
    return (a.district || "").toLowerCase().includes(districtFilter.toLowerCase().trim());
  });

  const getLevelBadge = (level) => {
    const l = (level || "").toLowerCase();
    if (l === "critical") {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 uppercase">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Critical</span>
        </span>
      );
    }
    if (l === "warning") {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Warning</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 uppercase">
        <Info className="w-3.5 h-3.5" />
        <span>Info</span>
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-alerts-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]"
      >
        {/* Modal Header */}
        <div className="bg-slate-900 dark:bg-slate-950 text-white p-5 sm:p-6 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-brand-600 rounded-2xl shadow-sm text-white">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h3 id="all-alerts-title" className="text-lg font-black tracking-tight">
                {t("landing.alerts_title")}
              </h3>
              <p className="text-xs text-slate-400">
                Official civil protection bulletins and localized hazard warnings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close alerts dialog"
            className="p-2 text-slate-400 hover:text-white rounded-xl transition hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Input */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              placeholder="Filter by district (e.g. Sunsari, Sindhupalchok, Morang)..."
              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        {/* Alerts List */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5">
          {filteredAlerts.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-xs font-semibold">
              No alerts found for &quot;{districtFilter}&quot;.
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-shadow hover:shadow-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    {getLevelBadge(alert.level)}
                    {alert.district && (
                      <span className="inline-flex items-center space-x-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        <span>{alert.district} District</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {alert.created_at ? new Date(alert.created_at).toLocaleDateString() : ""}
                  </span>
                </div>

                <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {locale === "ne" ? alert.title_ne || alert.title : alert.title}
                </h4>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {locale === "ne" ? alert.body_ne || alert.body : alert.body}
                </p>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <AlertMetaBadges alert={alert} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-brand-600 text-white hover:bg-brand-700 dark:hover:bg-brand-500 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
