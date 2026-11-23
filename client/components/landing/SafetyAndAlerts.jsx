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
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-100 text-red-800 border border-red-200 uppercase">
          <ShieldAlert className="w-3 h-3" />
          <span>Critical</span>
        </span>
      );
    }
    if (l === "warning") {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200 uppercase">
          <AlertTriangle className="w-3 h-3" />
          <span>Warning</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-200 uppercase">
        <Info className="w-3 h-3" />
        <span>Info</span>
      </span>
    );
  };

  const checkedCount = Object.values(checkedTips).filter(Boolean).length;

  return (
    <section
      id="safety-alerts"
      className="py-14 sm:py-20 bg-white border-b border-slate-200"
      aria-labelledby="safety-alerts-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id="safety-alerts-heading" className="sr-only">
          Safety Tips & Recent Alerts
        </h2>

        {/* Two Columns Grid matching wireframe */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
          {/* LEFT COLUMN: Safety Tips Checklist */}
          <div className="bg-slate-50/70 rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700 border border-teal-200/60 shadow-2xs">
                    <CheckSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                      {t("landing.safety_title")}
                    </h3>
                    <span className="text-xs text-slate-500 font-medium block">
                      Interactive preparedness checklist
                    </span>
                  </div>
                </div>

                {checkedCount > 0 && (
                  <button
                    type="button"
                    onClick={clearChecked}
                    className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-slate-800 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {/* Hazard Filter Tabs */}
              <div className="flex flex-wrap gap-1.5 mb-5 pb-3 border-b border-slate-200/80">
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
                        ? "bg-slate-900 text-white shadow-xs"
                        : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200"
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
                    <div key={n} className="h-14 bg-slate-200/60 rounded-2xl animate-pulse" />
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
                            ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                            : "bg-white border-slate-200 hover:border-slate-300 text-slate-800 shadow-2xs"
                        }`}
                      >
                        <div className="shrink-0 mt-0.5">
                          {isChecked ? (
                            <CheckSquare className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Square className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                          )}
                        </div>
                        <div className="text-xs sm:text-xs font-medium leading-relaxed">
                          <span className={isChecked ? "line-through text-slate-500 font-normal" : "font-semibold"}>
                            {locale === "ne" ? tip.text_ne : tip.text_en}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
              <span>{t("landing.safety_checklist_hint")}</span>
              <span className="font-bold text-slate-700 font-mono">
                {checkedCount}/{tips.length} Done
              </span>
            </div>
          </div>

          {/* RIGHT COLUMN: Recent Alerts */}
          <div className="bg-slate-50/70 rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60 shadow-2xs">
                    <BellRing className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                      {t("landing.alerts_title")}
                    </h3>
                    <span className="text-xs text-slate-500 font-medium block">
                      Live hazard advisories across Nepal
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAlertsModalOpen(true)}
                  className="inline-flex items-center space-x-1 text-xs font-bold text-brand-600 hover:text-brand-700 transition"
                >
                  <span>{t("landing.alerts_view_all")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Alerts List */}
              {loadingAlerts ? (
                <div className="space-y-3 py-4">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-20 bg-slate-200/60 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : alerts.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  {t("landing.alerts_empty")}
                </div>
              ) : (
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {alerts.slice(0, 3).map((alert) => (
                    <div
                      key={alert.id}
                      className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:border-slate-300 transition space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          {getLevelBadge(alert.level)}
                          {alert.district && (
                            <span className="inline-flex items-center space-x-1 text-xs font-bold text-slate-700">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              <span>{alert.district} District</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {alert.created_at ? new Date(alert.created_at).toLocaleDateString() : ""}
                        </span>
                      </div>

                      <h4 className="text-sm font-extrabold text-slate-900">
                        {locale === "ne" ? alert.title_ne || alert.title : alert.title}
                      </h4>

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {locale === "ne" ? alert.body_ne || alert.body : alert.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
              <span>National Disaster Risk Reduction & Management Authority Feed</span>
              <button
                type="button"
                onClick={() => setAlertsModalOpen(true)}
                className="font-bold text-brand-600 hover:text-brand-700"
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
