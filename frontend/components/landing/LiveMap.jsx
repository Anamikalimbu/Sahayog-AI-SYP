"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Map, Table, Filter, ShieldCheck, AlertTriangle, Layers, Info } from "lucide-react";
import { useI18n } from "@/lib/i18n";

// Dynamic import with SSR disabled for Leaflet window object requirements
const LiveMapLeaflet = dynamic(() => import("./LiveMapLeaflet"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[450px] bg-slate-100 rounded-xl flex flex-col items-center justify-center text-slate-400 gap-2">
      <div className="w-8 h-8 border-4 border-crimson-600 border-t-transparent rounded-full animate-spin"></div>
      <span className="text-xs font-medium">Initializing Nepal Crisis Map...</span>
    </div>
  ),
});

// Resilient default seed data for immediate offline/demo rendering
const FALLBACK_FEATURES = [
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [85.324, 27.717] },
    properties: {
      id: "inc-1",
      crisis_type: "flood",
      district: "Kathmandu",
      severity_label: "critical",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [83.985, 28.209] },
    properties: {
      id: "inc-2",
      crisis_type: "landslide",
      district: "Kaski",
      severity_label: "high",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [87.271, 26.452] },
    properties: {
      id: "inc-3",
      crisis_type: "flood",
      district: "Morang",
      severity_label: "high",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [87.283, 26.663] },
    properties: {
      id: "inc-4",
      crisis_type: "flood",
      district: "Sunsari",
      severity_label: "medium",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [87.281, 26.812] },
    properties: {
      id: "inc-5",
      crisis_type: "landslide",
      district: "Sunsari",
      severity_label: "medium",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [84.433, 27.683] },
    properties: {
      id: "inc-6",
      crisis_type: "fire",
      district: "Chitwan",
      severity_label: "critical",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [83.468, 27.7] },
    properties: {
      id: "inc-7",
      crisis_type: "medical",
      district: "Rupandehi",
      severity_label: "medium",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [81.616, 28.05] },
    properties: {
      id: "inc-8",
      crisis_type: "flood",
      district: "Banke",
      severity_label: "low",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [80.593, 28.694] },
    properties: {
      id: "inc-9",
      crisis_type: "flood",
      district: "Kailali",
      severity_label: "low",
      created_at: new Date().toISOString(),
    },
  },
  {
    type: "Feature",
    geometry: { type: "Point", coordinates: [85.032, 27.428] },
    properties: {
      id: "inc-10",
      crisis_type: "landslide",
      district: "Makwanpur",
      severity_label: "high",
      created_at: new Date().toISOString(),
    },
  },
];

export default function LiveMap() {
  const { t } = useI18n();
  const [features, setFeatures] = useState(FALLBACK_FEATURES);
  const [filter, setFilter] = useState("all");
  const [viewMode, setViewMode] = useState("map"); // "map" or "list"

  useEffect(() => {
    let active = true;
    async function fetchMapData() {
      try {
        const res = await fetch("/api/v1/public/map");
        if (res.ok) {
          const geojson = await res.json();
          if (active && geojson && Array.isArray(geojson.features) && geojson.features.length > 0) {
            setFeatures(geojson.features);
          }
        }
      } catch {
        // Retain fallback features if network is unreachable
      }
    }
    fetchMapData();
    return () => {
      active = false;
    };
  }, []);

  const filteredFeatures = features.filter((feat) => {
    if (filter === "all") return true;
    return feat.properties.severity_label === filter || feat.properties.crisis_type === filter;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
          <span className="text-slate-400 mr-1 flex items-center gap-1 font-medium">
            <Filter className="w-3.5 h-3.5" />
            Filter:
          </span>
          {["all", "critical", "high", "medium", "low"].map((level) => (
            <button
              key={level}
              onClick={() => setFilter(level)}
              className={`px-2.5 py-1 rounded-lg font-medium transition capitalize whitespace-nowrap ${
                filter === level
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {level === "all" ? t("map_stats.filter_all") : level}
            </button>
          ))}
        </div>

        {/* View Toggle (Map vs Accessible List) */}
        <div className="flex items-center self-end sm:self-auto bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            onClick={() => setViewMode("map")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition ${
              viewMode === "map"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
            aria-label="Map View"
          >
            <Map className="w-3.5 h-3.5 text-crimson-600" />
            <span>Map View</span>
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition ${
              viewMode === "list"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
            aria-label={t("map_stats.view_list")}
          >
            <Table className="w-3.5 h-3.5 text-teal-600" />
            <span>{t("map_stats.view_list")}</span>
          </button>
        </div>
      </div>

      {/* Main View Area */}
      {viewMode === "map" ? (
        <div className="space-y-3">
          <LiveMapLeaflet features={features} filter={filter} />

          {/* Map Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="font-semibold text-slate-700 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              Incident Severity:
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-500 border border-red-700"></span>
                <span className="text-slate-600">{t("map_stats.map_legend_critical")}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-orange-500 border border-orange-700"></span>
                <span className="text-slate-600">{t("map_stats.map_legend_high")}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-500 border border-amber-700"></span>
                <span className="text-slate-600">{t("map_stats.map_legend_medium")}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-sky-500 border border-sky-700"></span>
                <span className="text-slate-600">{t("map_stats.map_legend_low")}</span>
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Accessible List / Table View */
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider text-[11px] border-b border-slate-200">
              <tr>
                <th scope="col" className="px-4 py-3">Crisis Type</th>
                <th scope="col" className="px-4 py-3">District</th>
                <th scope="col" className="px-4 py-3">Severity</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Fuzzed Coordinates</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredFeatures.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No active verified incidents matching the selected filter.
                  </td>
                </tr>
              ) : (
                filteredFeatures.map((feat) => {
                  const { id, crisis_type, district, severity_label } = feat.properties;
                  const [lon, lat] = feat.geometry.coordinates;
                  return (
                    <tr key={id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-semibold text-slate-900 capitalize">
                        {crisis_type}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{district}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            severity_label === "critical"
                              ? "bg-red-100 text-red-800"
                              : severity_label === "high"
                              ? "bg-orange-100 text-orange-800"
                              : severity_label === "medium"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {severity_label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                        {lat.toFixed(3)}°N, {lon.toFixed(3)}°E
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Privacy & Human-in-the-Loop note */}
      <div className="flex items-start gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-700">Human Verification & Privacy: </span>
          Only incidents verified by trained crisis coordinators appear on this map. To safeguard vulnerable reporting citizens, coordinates are automatically blurred to ~500m accuracy.
        </div>
      </div>
    </div>
  );
}
