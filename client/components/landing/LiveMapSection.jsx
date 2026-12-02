"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import {
  Activity,
  CheckCircle2,
  Boxes,
  Clock,
  RefreshCw,
  List,
  Map as MapIcon,
  AlertTriangle,
  Info,
} from "lucide-react";
import { FALLBACK_STATS, FALLBACK_MAP_FEATURES } from "@/lib/fallbackData";
import { PriorityBadge } from "@/components/ui/Badge";

// Dynamically import Leaflet with ssr: false
const PublicLeafletMap = dynamic(() => import("./PublicLeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[440px] rounded-3xl bg-slate-100 flex items-center justify-center border border-slate-200 animate-pulse text-xs text-slate-500 font-semibold">
      Loading interactive crisis map...
    </div>
  ),
});

// Animated count-up component respecting prefers-reduced-motion
function CountUp({ target = 0 }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    // Check for prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setCount(target);
      return;
    }

    let start = 0;
    const duration = 1000;
    const stepTime = 20;
    const steps = duration / stepTime;
    const increment = (target - start) / steps;

    const timer = setInterval(() => {
      start += increment;
      if ((increment > 0 && start >= target) || (increment < 0 && start <= target)) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.round(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [target]);

  return <span>{count}</span>;
}

export default function LiveMapSection() {
  const { locale, t } = useI18n();
  const [stats, setStats] = useState(null);
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [viewMode, setViewMode] = useState("map"); // "map" or "list"
  const [lastRefreshed, setLastRefreshed] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Concurrent fetch of stats and map GeoJSON
      const [statsRes, mapRes] = await Promise.allSettled([
        api.get("/public/stats"),
        api.get("/public/map"),
      ]);

      if (statsRes.status === "fulfilled" && statsRes.value) {
        setStats(statsRes.value);
        setUsingFallback(false);
      } else {
        setStats(FALLBACK_STATS);
        setUsingFallback(true);
      }

      if (mapRes.status === "fulfilled" && mapRes.value?.features) {
        setFeatures(mapRes.value.features);
      } else {
        setFeatures(FALLBACK_MAP_FEATURES);
        setUsingFallback(true);
      }

      setLastRefreshed(new Date());
    } catch (err) {
      console.warn("Public API error, falling back to local dataset:", err);
      setStats(FALLBACK_STATS);
      setFeatures(FALLBACK_MAP_FEATURES);
      setUsingFallback(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // 60-second auto refresh per specification
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  const activeCount = stats?.active_incidents ?? FALLBACK_STATS.active_incidents;
  const resolvedCount = stats?.resolved_today ?? FALLBACK_STATS.resolved_today;
  const resourcesCount = stats?.resources_available ?? FALLBACK_STATS.resources_available;
  const isDemoMode = stats?.demo_mode ?? true;

  return (
    <section
      id="map"
      className="py-14 sm:py-20 bg-slate-50/60 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800"
      aria-labelledby="live-map-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading + Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-10 gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-lg bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold uppercase tracking-wider mb-2">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
              <span>Real-Time Situational Awareness</span>
            </div>
            <h2
              id="live-map-heading"
              className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight"
            >
              {t("landing.map_title")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
              {t("landing.map_subtitle")}
            </p>
          </div>

          {/* Controls: List View Toggle & Refresh */}
          <div className="flex items-center space-x-2.5 shrink-0">
            {/* View As List / Map Toggle */}
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5 text-xs font-bold shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode("map")}
                aria-pressed={viewMode === "map"}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 min-h-[44px] rounded-lg transition ${
                  viewMode === "map"
                    ? "bg-brand-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>{t("landing.map_map_view")}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 min-h-[44px] rounded-lg transition ${
                  viewMode === "list"
                    ? "bg-brand-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>{t("landing.map_list_view")}</span>
              </button>
            </div>

            {/* Manual Refresh Button */}
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              title="Refresh crisis telemetry"
              className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-brand-600 dark:text-brand-400" : ""}`} />
            </button>
          </div>
        </div>

        {/* Offline / Cached fallback notice */}
        {usingFallback && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center space-x-2.5 text-xs text-amber-900 dark:text-amber-200 font-semibold">
            <Info className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>Showing saved offline telemetry data. Live connectivity will resume automatically.</span>
          </div>
        )}

        {/* Main Grid: Map (8 cols) & Stat Cards (4 cols) matching wireframe */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Map Column (8 cols) */}
          <div className="lg:col-span-8">
            {viewMode === "map" ? (
              <PublicLeafletMap features={features} height="460px" />
            ) : (
              /* Accessible List View alternative */
              <div
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm max-h-[460px] overflow-y-auto space-y-3"
                role="region"
                aria-label="Active verified incidents list"
              >
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                  Verified Active Incidents ({features.length})
                </div>
                {features.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                    No active verified incidents reported.
                  </p>
                ) : (
                  features.map((f, i) => (
                    <div
                      key={f.properties.id || i}
                      className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-200 dark:hover:border-slate-700 transition flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-extrabold text-slate-900 dark:text-slate-100 uppercase">
                            {f.properties.crisis_type}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {f.properties.district} District
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {f.properties.id} • Coords: ~{f.geometry.coordinates[1].toFixed(2)}°N, ~{f.geometry.coordinates[0].toFixed(2)}°E
                        </span>
                      </div>
                      <PriorityBadge priority={f.properties.severity_label} size="sm" />
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* 3 Stat KPI Cards (4 cols) matching wireframe right stack */}
          <div className="lg:col-span-4 space-y-4">
            {/* Stat 1: Active Incidents */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-3xl sm:text-4xl font-black text-slate-950 dark:text-white font-mono tracking-tight">
                  <CountUp target={activeCount} />
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
                  {t("landing.stats_active")}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-800 shadow-2xs">
                <Activity className="w-6 h-6" />
              </div>
            </div>

            {/* Stat 2: Resolved Today */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-3xl sm:text-4xl font-black text-slate-950 dark:text-white font-mono tracking-tight">
                  <CountUp target={resolvedCount} />
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
                  {t("landing.stats_resolved")}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800 shadow-2xs">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            {/* Stat 3: Resources Available */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-3xl sm:text-4xl font-black text-slate-950 dark:text-white font-mono tracking-tight">
                  <CountUp target={resourcesCount} />
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
                  {t("landing.stats_resources")}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800 shadow-2xs">
                <Boxes className="w-6 h-6" />
              </div>
            </div>

            {/* Metadata Footer Card with demo mode badge */}
            <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center space-x-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>
                  {lastRefreshed
                    ? `${t("landing.stats_last_updated")}: ${lastRefreshed.toLocaleTimeString()}`
                    : "Connecting..."}
                </span>
              </div>
              {isDemoMode && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase tracking-wide">
                  {t("landing.stats_simulated_badge")}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
