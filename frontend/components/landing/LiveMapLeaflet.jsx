"use client";

import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from "react-leaflet";
import { ShieldCheck, AlertCircle, MapPin, Eye } from "lucide-react";

export default function LiveMapLeaflet({ features, filter, selectedId, onSelectIncident }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="w-full h-[450px] bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
        <span className="text-sm">Loading map viewport...</span>
      </div>
    );
  }

  // Filter features
  const filteredFeatures = features.filter((feat) => {
    if (filter === "all") return true;
    return feat.properties.severity_label === filter || feat.properties.crisis_type === filter;
  });

  const getMarkerStyle = (severity) => {
    switch (severity) {
      case "critical":
        return {
          pathOptions: { color: "#991b1b", fillColor: "#ef4444", fillOpacity: 0.85, weight: 2 },
          radius: 10,
        };
      case "high":
        return {
          pathOptions: { color: "#c2410c", fillColor: "#f97316", fillOpacity: 0.85, weight: 2 },
          radius: 9,
        };
      case "medium":
        return {
          pathOptions: { color: "#b45309", fillColor: "#f59e0b", fillOpacity: 0.85, weight: 2 },
          radius: 8,
        };
      default:
        return {
          pathOptions: { color: "#0369a1", fillColor: "#38bdf8", fillOpacity: 0.85, weight: 2 },
          radius: 7,
        };
    }
  };

  return (
    <div className="relative w-full h-[450px] rounded-xl overflow-hidden border border-slate-200 shadow-inner z-0">
      <MapContainer
        center={[28.3949, 84.124]}
        zoom={7}
        minZoom={6}
        maxZoom={14}
        scrollWheelZoom={false}
        className="w-full h-full"
        style={{ background: "#f8fafc" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {filteredFeatures.map((feat) => {
          const [lon, lat] = feat.geometry.coordinates;
          const { id, crisis_type, district, severity_label, created_at } = feat.properties;
          const style = getMarkerStyle(severity_label);

          return (
            <CircleMarker
              key={id}
              center={[lat, lon]}
              pathOptions={style.pathOptions}
              radius={style.radius}
              eventHandlers={{
                click: () => onSelectIncident && onSelectIncident(feat),
              }}
            >
              <Tooltip direction="top" offset={[0, -5]} opacity={0.95}>
                <span className="font-semibold capitalize">{crisis_type}</span> ({district})
              </Tooltip>
              <Popup className="sahayog-popup">
                <div className="p-1 max-w-[220px] text-xs">
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200">
                    <span className="font-bold text-slate-900 capitalize text-sm">
                      {crisis_type}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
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
                  </div>

                  <div className="mt-2 space-y-1 text-slate-600">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-medium text-slate-800">{district} District</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Verified Incident</span>
                    </div>
                  </div>

                  <div className="mt-2 pt-1.5 border-t border-slate-100 text-[10px] text-slate-400 italic">
                    Coordinates fuzzed (~500m) for citizen privacy.
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
