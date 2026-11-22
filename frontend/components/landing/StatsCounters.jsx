"use client";

import React, { useState, useEffect } from "react";
import { Activity, CheckCircle2, Package, RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function StatsCounters() {
  const { t } = useI18n();
  const [stats, setStats] = useState({
    active_incidents: 25,
    resolved_today: 8,
    resources_available: 142,
    updated_at: new Date().toISOString(),
    demo_mode: true,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function fetchStats() {
      try {
        const res = await fetch("/api/v1/public/stats");
        if (res.ok) {
          const data = await res.json();
          if (mounted && data) {
            setStats(data);
          }
        }
      } catch {
        // Keep resilient fallback defaults if network or backend is offline
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // 30s auto-refresh
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const cards = [
    {
      id: "active",
      label: t("map_stats.active_incidents"),
      value: stats.active_incidents,
      icon: Activity,
      color: "text-crimson-600 bg-crimson-50 border-crimson-200",
      accent: "text-crimson-600",
      badge: "LIVE",
    },
    {
      id: "resolved",
      label: t("map_stats.resolved_today"),
      value: stats.resolved_today,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50 border-emerald-200",
      accent: "text-emerald-600",
      badge: "24H",
    },
    {
      id: "resources",
      label: t("map_stats.resources_available"),
      value: stats.resources_available,
      icon: Package,
      color: "text-teal-600 bg-teal-50 border-teal-200",
      accent: "text-teal-600",
      badge: "READY",
    },
  ];

  return (
    <div className="w-full space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {card.label}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${card.color}`}>
                  {card.badge}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <div className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${card.accent}`}>
                  {loading ? "..." : card.value}
                </div>
                <div className={`p-2.5 rounded-xl border ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 px-1 gap-2">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>
            {t("map_stats.last_updated")}: {new Date(stats.updated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
        <div className="text-slate-400 italic">
          * {t("map_stats.demo_notice")}
        </div>
      </div>
    </div>
  );
}
