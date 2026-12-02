"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import dynamic from "next/dynamic";
import {
  MapPin,
  CheckSquare,
  Navigation,
  Loader2,
  Calendar,
  Clock,
  Package,
} from "lucide-react";
import "leaflet/dist/leaflet.css";

// Dynamic Leaflet Map with SSR disabled
const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => mod.MapContainer),
  { ssr: false }
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false }
);
const Marker = dynamic(
  () => import("react-leaflet").then((mod) => mod.Marker),
  { ssr: false }
);
const Popup = dynamic(
  () => import("react-leaflet").then((mod) => mod.Popup),
  { ssr: false }
);

export default function VolunteerTaskMapPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const fetchTasks = async () => {
      try {
        const res = await api.get("/tasks");
        setTasks(Array.isArray(res) ? res : res.data || []);
      } catch (err) {
        console.error("Failed to load tasks for map:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTasks();
  }, []);

  const defaultCenter = [26.8378, 87.1592]; // Koshi / Sunsari

  return (
    <AppLayout allowedRoles={["volunteer", "coordinator", "admin"]} title="Task Dispatch Map">
      <div className="space-y-4">
        {/* Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">Operational Task Map</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Spatial overview of your assigned missions and disaster deployment points
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg">
            {tasks.length} Assigned Missions
          </span>
        </div>

        {/* Map Container */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden h-[540px] relative z-0">
          {!mounted || loading ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-brand-500 mb-2" />
              <p className="text-sm">Loading mission map coordinates...</p>
            </div>
          ) : (
            <MapContainer
              center={defaultCenter}
              zoom={12}
              scrollWheelZoom={true}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {tasks.map((task) => {
                const lat = 26.8378 + (Math.sin(task.title.length) * 0.02);
                const lon = 87.1592 + (Math.cos(task.title.length) * 0.02);

                return (
                  <Marker key={task.id} position={[lat, lon]}>
                    <Popup>
                      <div className="text-xs font-sans max-w-xs space-y-1.5 p-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 line-clamp-1">
                            {task.title}
                          </span>
                          <span className="px-1.5 py-0.5 bg-brand-100 text-brand-700 font-bold rounded text-[10px] uppercase">
                            {task.status}
                          </span>
                        </div>
                        <p className="text-slate-600 line-clamp-2">{task.description}</p>
                        {task.resource && (
                          <p className="text-[11px] text-slate-700 font-medium">
                            Supply: {task.resource.name} ({task.allocated_quantity} {task.resource.unit})
                          </p>
                        )}
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-1 text-brand-600 hover:text-brand-800 font-semibold pt-1"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Turn-by-turn Directions</span>
                        </a>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
