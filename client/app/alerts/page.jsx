"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import {
  BellRing,
  ArrowLeft,
  Search,
  MapPin,
  ShieldAlert,
  AlertTriangle,
  Info,
  Calendar,
} from "lucide-react";
import { FALLBACK_ALERTS } from "@/lib/fallbackData";
import AlertMetaBadges from "@/components/alerts/AlertMetaBadges";

export default function AlertsPage() {
  const { locale, t } = useI18n();
  const [alerts, setAlerts] = useState([]);
  const [districtFilter, setDistrictFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        setLoading(true);
        const res = await api.get("/public/alerts?limit=50");
        if (Array.isArray(res) && res.length > 0) {
          setAlerts(res);
        } else {
          setAlerts(FALLBACK_ALERTS);
        }
      } catch (err) {
        setAlerts(FALLBACK_ALERTS);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
  }, []);

  const filteredAlerts = alerts.filter((a) => {
    const matchesDistrict =
      !districtFilter.trim() ||
      (a.district || "").toLowerCase().includes(districtFilter.toLowerCase().trim());
    const matchesLevel =
      levelFilter === "all" ||
      (a.level || "").toLowerCase() === levelFilter.toLowerCase();
    return matchesDistrict && matchesLevel;
  });

  const getLevelBadge = (level) => {
    const l = (level || "").toLowerCase();
    if (l === "critical") {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 uppercase">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Critical Alert</span>
        </span>
      );
    }
    if (l === "warning") {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Warning Watch</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 uppercase">
        <Info className="w-3.5 h-3.5" />
        <span>Advisory</span>
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-surface text-slate-800 dark:text-slate-200">
      {/* Top Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-4 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Sahayog AI Home</span>
          </Link>

          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
            Civil Protection & Hazard Warnings
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
            <BellRing className="w-3.5 h-3.5" />
            <span>Public Civil Advisories</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-950 dark:text-slate-100 tracking-tight">
            Active Hazard Bulletins across Nepal
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time disaster risk bulletins published by regional emergency coordination desks.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              placeholder="Search by district name..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            {["all", "critical", "warning", "info"].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition ${
                  levelFilter === lvl
                    ? "bg-brand-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Alerts Grid */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 bg-slate-200/60 dark:bg-slate-800/60 rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 text-xs">
            No active alerts matching your search criteria.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2.5">
                    {getLevelBadge(alert.level)}
                    {alert.district && (
                      <span className="inline-flex items-center space-x-1 text-xs font-extrabold text-slate-800 dark:text-slate-200">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        <span>{alert.district} District</span>
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {alert.created_at ? new Date(alert.created_at).toLocaleString() : ""}
                    </span>
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100">
                  {locale === "ne" ? alert.title_ne || alert.title : alert.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {locale === "ne" ? alert.body_ne || alert.body : alert.body}
                </p>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <AlertMetaBadges alert={alert} />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
