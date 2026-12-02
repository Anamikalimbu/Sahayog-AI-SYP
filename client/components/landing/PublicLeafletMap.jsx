"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { useI18n } from "@/lib/i18n";
import { MAP_SEVERITY_TOKENS } from "@/lib/theme";
import "leaflet/dist/leaflet.css";

// Severity markers styled with both distinct geometric shapes AND colors
const createSeverityIcon = (severity) => {
  const sev = (severity || "").toLowerCase();

  let shapeClass = "rounded-full"; // circle for medium
  let bgColor = MAP_SEVERITY_TOKENS.medium.bgClass;
  let label = "MED";

  if (sev === "critical") {
    shapeClass = "rounded-none rotate-45 border-2 border-white"; // diamond/triangle for critical
    bgColor = MAP_SEVERITY_TOKENS.critical.bgClass;
    label = "CRIT";
  } else if (sev === "high") {
    shapeClass = "rounded-sm border-2 border-white"; // square for high
    bgColor = MAP_SEVERITY_TOKENS.high.bgClass;
    label = "HIGH";
  } else if (sev === "low") {
    shapeClass = "rounded-full border-2 border-white";
    bgColor = MAP_SEVERITY_TOKENS.low.bgClass;
    label = "LOW";
  }

  const html = `
    <div class="relative flex items-center justify-center cursor-pointer group" style="width: 32px; height: 32px;">
      <div class="w-7 h-7 ${bgColor} ${shapeClass} shadow-md flex items-center justify-center text-[10px] font-black text-white transform transition-transform group-hover:scale-125">
        <span class="${sev === 'critical' ? '-rotate-45' : ''}">${label}</span>
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "custom-crisis-pin",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
};

export default function PublicLeafletMap({ features = [], height = "440px" }) {
  const { locale, t } = useI18n();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const clusterGroupRef = useRef(null);
  const [scrollEnabled, setScrollEnabled] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Initialize Map if not already created
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [28.0, 84.5], // Center of Nepal
        zoom: 7,
        scrollWheelZoom: false,
        attributionControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      mapInstanceRef.current = map;

      // Enable scroll wheel zoom only when user clicks/focuses the map
      map.on("focus", () => {
        map.scrollWheelZoom.enable();
        setScrollEnabled(true);
      });
      map.on("click", () => {
        map.scrollWheelZoom.enable();
        setScrollEnabled(true);
      });
      map.on("mouseout", () => {
        map.scrollWheelZoom.disable();
        setScrollEnabled(false);
      });
    }

    const map = mapInstanceRef.current;

    // Dynamically load leaflet.markercluster on client
    let clusterGroup;
    try {
      require("leaflet.markercluster");
      clusterGroup = L.markerClusterGroup({
        maxClusterRadius: 40,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
      });
    } catch {
      // Fallback to standard layer group if cluster library fails to load
      clusterGroup = L.layerGroup();
    }

    if (clusterGroupRef.current) {
      map.removeLayer(clusterGroupRef.current);
    }

    const bounds = [];

    // Add incident markers
    features.forEach((feature) => {
      const [lon, lat] = feature.geometry.coordinates;
      const props = feature.properties;
      bounds.push([lat, lon]);

      const icon = createSeverityIcon(props.severity_label);
      const marker = L.marker([lat, lon], { icon });

      const relativeTime = props.created_at
        ? new Date(props.created_at).toLocaleDateString(locale === "ne" ? "ne-NP" : "en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "Recent";

      const sevKey = (props.severity_label || "medium").toLowerCase();
      const sevColor = MAP_SEVERITY_TOKENS[sevKey]?.cssColor || MAP_SEVERITY_TOKENS.medium.cssColor;
      const popupHtml = `
        <div style="font-family: inherit; font-size: 12px; padding: 4px; min-width: 180px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
            <span style="font-weight: 800; text-transform: uppercase; font-size: 10px; padding: 2px 6px; border-radius: 4px; background: rgb(var(--surface-raised)); color: rgb(var(--text-primary));">
              ${props.crisis_type}
            </span>
            <span style="font-weight: 800; font-size: 10px; color: ${sevColor}; text-transform: uppercase;">
              ${props.severity_label}
            </span>
          </div>
          <div style="font-weight: 700; font-size: 13px; color: rgb(var(--text-primary)); margin-bottom: 2px;">
            ${props.district} District
          </div>
          <div style="color: rgb(var(--text-muted)); font-size: 11px; margin-bottom: 6px;">
            Reported: ${relativeTime}
          </div>
          <div style="border-top: 1px solid rgb(var(--surface-border)); padding-top: 4px; font-size: 10px; color: rgb(var(--text-muted)); font-style: italic;">
            Coordinates rounded to ~500m to preserve reporting privacy.
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      clusterGroup.addLayer(marker);
    });

    map.addLayer(clusterGroup);
    clusterGroupRef.current = clusterGroup;

    // Fit map view to bounds if features exist
    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }

    return () => {
      // Clean up layer group
    };
  }, [features, locale]);

  return (
    <div className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm bg-slate-100 dark:bg-slate-900">
      <div
        ref={mapContainerRef}
        style={{ height }}
        className="w-full z-10 focus:outline-none"
        tabIndex={0}
        aria-label="Interactive map of verified incidents across Nepal"
      />

      {/* Map Legend Overlay */}
      <div className="absolute bottom-3 left-3 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs p-2.5 sm:p-3 rounded-2xl shadow-md border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 pointer-events-auto">
        <div className="font-extrabold text-[11px] text-slate-900 dark:text-white mb-1.5 uppercase tracking-wider">
          {locale === "ne" ? "विपद् संकेत" : "Incident Severity Legend"}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-[11px]">
          <div className="flex items-center space-x-1">
            <span className="w-3.5 h-3.5 bg-red-600 rounded-none rotate-45 inline-block shrink-0 shadow-xs" />
            <span className="font-bold text-red-700 dark:text-red-400">{t("landing.map_legend_critical")}</span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="w-3.5 h-3.5 bg-amber-600 rounded-xs inline-block shrink-0 shadow-xs" />
            <span className="font-bold text-amber-700 dark:text-amber-400">{t("landing.map_legend_high")}</span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="w-3.5 h-3.5 bg-brand-600 rounded-full inline-block shrink-0 shadow-xs" />
            <span className="font-bold text-brand-700 dark:text-brand-400">{t("landing.map_legend_medium")}</span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="w-3.5 h-3.5 bg-emerald-600 rounded-full inline-block shrink-0 shadow-xs" />
            <span className="font-bold text-emerald-700 dark:text-emerald-400">{t("landing.map_legend_low")}</span>
          </div>
        </div>
        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
          {t("landing.map_legend_privacy")}
        </div>
      </div>

      {/* Scroll wheel helper badge */}
      {!scrollEnabled && (
        <div className="absolute top-3 right-3 z-20 bg-slate-900/70 text-white text-[10px] px-2.5 py-1 rounded-lg backdrop-blur-xs pointer-events-none hidden sm:block">
          Click map to enable zoom
        </div>
      )}
    </div>
  );
}
