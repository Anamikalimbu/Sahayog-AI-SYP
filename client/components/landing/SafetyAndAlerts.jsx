"use client";

import React, { useState, useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import {
  CheckSquare,
  Square,
  ShieldAlert,
  AlertTriangle,
  Info,
  BellRing,
  ArrowRight,
  RotateCcw,
  MapPin,
  Waves,
  Mountain,
  Activity,
} from "lucide-react";
import AlertsModal from "./AlertsModal";
import AlertMetaBadges from "@/components/alerts/AlertMetaBadges";
import { FALLBACK_SAFETY_TIPS, FALLBACK_ALERTS } from "@/lib/fallbackData";

export default function SafetyAndAlerts() {
  const { locale, t } = useI18n();

  // Safety Tips State
  const [tips, setTips] = useState([]);
  const [selectedHazard, setSelectedHazard] = useState("all");
  const [checkedTips, setCheckedTips] = useState({});
  const [loadingTips, setLoadingTips] = useState(true);

  // Alerts State
  const [alerts, setAlerts] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);

  // Load checked tips from localStorage safely
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sahayog_checked_tips");
      if (saved) {
        setCheckedTips(JSON.parse(saved));
      }
    } catch (e) {
      // Local storage unavailable, continue without it
    }
  }, []);

  const toggleTip = (id) => {
    setCheckedTips((prev) => {
      const updated = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem("sahayog_checked_tips", JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  const clearChecked = () => {
    setCheckedTips({});
    try {
      localStorage.removeItem("sahayog_checked_tips");
    } catch (e) {}
  };

  // Fetch Tips
  useEffect(() => {
    const fetchTips = async () => {
      try {
        setLoadingTips(true);
        const query = selectedHazard !== "all" ? `?hazard=${selectedHazard}` : "";
        const res = await api.get(`/public/safety-tips${query}`);
        if (Array.isArray(res) && res.length > 0) {
          setTips(res);
        } else {
          setTips(FALLBACK_SAFETY_TIPS);
        }
      } catch (err) {
        setTips(FALLBACK_SAFETY_TIPS);
      } finally {
        setLoadingTips(false);
      }
    };

    fetchTips();
  }, [selectedHazard]);

  // Fetch Alerts
  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        setLoadingAlerts(true);
        const res = await api.get("/public/alerts?limit=5");
        if (Array.isArray(res) && res.length > 0) {
          setAlerts(res);
        } else {
          setAlerts(FALLBACK_ALERTS);
        }
      } catch (err) {
        setAlerts(FALLBACK_ALERTS);
      } finally {
        setLoadingAlerts(false);
      }
    };

    fetchAlerts();
  }, []);

  const getLevelBadge = (level) => {
    const l = (level || "").toLowerCase();
    if (l === "critical") {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 uppercase">
          <ShieldAlert className="w-3 h-3" />
          <span>Critical</span>
        </span>
      );
    }
    if (l === "warning") {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase">
          <AlertTriangle className="w-3 h-3" />
          <span>Warning</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 uppercase">
        <Info className="w-3 h-3" />
        <span>Info</span>
      </span>
    );
  };

  const checkedCount = Object.values(checkedTips).filter(Boolean).length;

  return (
    <section
      id="safety-alerts"
      className="py-14 sm:py-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800"
      aria-labelledby="safety-alerts-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id="safety-alerts-heading" className="sr-only">
          Safety Tips & Recent Alerts
        </h2>

        {/* Two Columns Grid matching wireframe */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
          {/* LEFT COLUMN: Safety Tips Checklist */}
          <div className="bg-slate-50/70 dark:bg-slate-800/50 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800 shadow-2xs">
                    <CheckSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                      {t("landing.safety_title")}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">
                      Interactive preparedness checklist
                    </span>
                  </div>
                </div>

                {checkedCount > 0 && (
                  <button
                    type="button"
                    onClick={clearChecked}
                    className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {/* Hazard Filter Tabs */}
              <div className="flex flex-wrap gap-1.5 mb-5 pb-3 border-b border-slate-200/80 dark:border-slate-700">
                {[
                  { id: "all", label: t("landing.safety_filter_all"), icon: null },
                  { id: "flood", label: t("landing.safety_filter_flood"), icon: <Waves className="w-3 h-3" /> },
                  { id: "landslide", label: t("landing.safety_filter_landslide"), icon: <Mountain className="w-3 h-3" /> },
                  { id: "earthquake", label: t("landing.safety_filter_earthquake"), icon: <Activity className="w-3 h-3" /> },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedHazard(tab.id)}
                    className={`inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      selectedHazard === tab.id
                        ? "bg-brand-600 text-white shadow-xs"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Tips Checklist */}
              {loadingTips ? (
                <div className="space-y-3 py-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-14 bg-slate-200/60 dark:bg-slate-700/60 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {tips.map((tip) => {
                    const isChecked = !!checkedTips[tip.id];
                    return (
                      <div
                        key={tip.id}
                        onClick={() => toggleTip(tip.id)}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3 select-none ${
                          isChecked
                            ? "bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-800 dark:text-slate-200 shadow-2xs"
                        }`}
                      >
                        <div className="shrink-0 mt-0.5">
                          {isChecked ? (
                            <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Square className="w-5 h-5 text-slate-300 dark:text-slate-600 hover:text-slate-400" />
                          )}
                        </div>
                        <div className="text-xs sm:text-xs font-medium leading-relaxed">
                          <span className={isChecked ? "line-through text-slate-500 dark:text-slate-400 font-normal" : "font-semibold"}>
                            {locale === "ne" ? tip.text_ne : tip.text_en}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{t("landing.safety_checklist_hint")}</span>
              <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                {checkedCount}/{tips.length} Done
              </span>
            </div>
          </div>

          {/* RIGHT COLUMN: Recent Alerts */}
          <div className="bg-slate-50/70 dark:bg-slate-800/50 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800 shadow-2xs">
                    <BellRing className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                      {t("landing.alerts_title")}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">
                      Live hazard advisories across Nepal
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAlertsModalOpen(true)}
                  className="inline-flex items-center space-x-1 text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
                >
                  <span>{t("landing.alerts_view_all")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Alerts List */}
              {loadingAlerts ? (
                <div className="space-y-3 py-4">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-20 bg-slate-200/60 dark:bg-slate-700/60 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : alerts.length === 0 ? (
                <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-xs">
                  {t("landing.alerts_empty")}
                </div>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {alerts.slice(0, 3).map((alert) => (
                    <div
                      key={alert.id}
                      className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 transition space-y-1.5"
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

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {locale === "ne" ? alert.body_ne || alert.body : alert.body}
                      </p>

                      <div className="pt-1.5">
                        <AlertMetaBadges alert={alert} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>National Disaster Risk Reduction & Management Authority Feed</span>
              <button
                type="button"
                onClick={() => setAlertsModalOpen(true)}
                className="font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
              >
                All Bulletins ({alerts.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      <AlertsModal
        isOpen={alertsModalOpen}
        onClose={() => setAlertsModalOpen(false)}
        alerts={alerts}
      />
    </section>
  );
}
