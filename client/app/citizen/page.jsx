"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { api } from "@/lib/api";
import { getOfflineQueue, flushOfflineQueue } from "@/lib/offlineSync";
import Link from "next/link";
import {
  AlertTriangle,
  Search,
  Bell,
  Package,
  PhoneCall,
  Shield,
  Clock,
  ArrowRight,
  Wifi,
  WifiOff,
  RefreshCw,
  Plus,
} from "lucide-react";

export default function CitizenDashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offlineDraftCount, setOfflineDraftCount] = useState(0);
  const [isOnline, setIsOnline] = useState(true);

  // Check online/offline status & queued outbox + local draft count
  useEffect(() => {
    const refreshCount = () => {
      const queued = getOfflineQueue().length;
      const hasDraft = localStorage.getItem("sahayog_report_draft") ? 1 : 0;
      setOfflineDraftCount(queued + hasDraft);
    };

    setIsOnline(navigator.onLine);
    refreshCount();

    const handleOnline = () => {
      setIsOnline(true);
      refreshCount();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("sahayog_queue_updated", refreshCount);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("sahayog_queue_updated", refreshCount);
    };
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.get("/incidents?page=1&page_size=5");
      setReports(res.items || []);
    } catch (err) {
      console.error("Failed to fetch citizen reports:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // Sync queued outbox reports and/or unsent local draft
  const handleSyncNow = async () => {
    try {
      await flushOfflineQueue(api, { force: true });
      const draftStr = localStorage.getItem("sahayog_report_draft");
      if (draftStr) {
        const d = JSON.parse(draftStr);
        if (d.description && d.description.trim().length >= 5) {
          await api.post("/incidents", {
            description: d.description,
            title: d.title || undefined,
            crisis_type: d.crisisType || "other",
            people_affected: d.peopleAffected ? parseInt(d.peopleAffected, 10) : undefined,
            immediate_needs: d.immediateNeeds || [],
            vulnerable_groups: d.vulnerableGroups || [],
            latitude: d.position ? d.position[0] : 26.8378,
            longitude: d.position ? d.position[1] : 87.1592,
            location_text: d.locationText || "Nepal",
            district: d.district || "Sunsari",
            contact_phone: d.contactPhone || undefined,
            client_uuid:
              typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : "sync-" + Date.now(),
          });
          localStorage.removeItem("sahayog_report_draft");
        }
      }
      const remaining = getOfflineQueue().length + (localStorage.getItem("sahayog_report_draft") ? 1 : 0);
      setOfflineDraftCount(remaining);
      fetchReports();
    } catch (err) {
      console.error("Failed to sync report:", err);
    }
  };

  return (
    <AppLayout allowedRoles={["citizen", "admin"]} title={t("nav.dashboard")}>
      {/* Offline Sync Bar (Section 6.4 requirement: hidden when empty, shows count + Sync now) */}
      {offlineDraftCount > 0 && (
        <div className="mb-6 p-4 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-brand-600 text-white rounded-xl">
              <RefreshCw className="w-4 h-4 animate-spin" />
            </div>
            <div>
              <p className="text-xs font-bold text-brand-900 dark:text-brand-200">
                {offlineDraftCount} report waiting to send
              </p>
              <p className="text-[11px] text-brand-700 dark:text-brand-300">
                It will sync automatically when you are online, or you can sync now.
              </p>
            </div>
          </div>
          <button
            onClick={handleSyncNow}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl transition shadow-sm"
          >
            Sync now
          </button>
        </div>
      )}

      {/* Active District Alert Banner */}
      <div className="mb-6 p-4 bg-amber-500/10 dark:bg-amber-950/50 border border-amber-500/30 dark:border-amber-800 rounded-2xl flex items-start space-x-3.5">
        <div className="p-2 bg-amber-500 text-slate-950 rounded-xl flex-shrink-0 mt-0.5">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 bg-amber-500 text-slate-950 font-extrabold text-[10px] rounded-full uppercase tracking-wider">
              District Alert
            </span>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
              Monsoon Flash Flood Warning — Sunsari & Morang (Koshi River Basin)
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
            High water levels reported near Chatara and Barahakshetra. Residents in low-lying riverside settlements are advised to stay alert and follow local safety advisories.
          </p>
        </div>
      </div>

      {/* Greeting Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Hello, {user?.full_name || "Citizen"}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Welcome to Sahayog AI crisis coordination network. Submit distress reports or track active assistance.
          </p>
        </div>

        <Link
          href="/citizen/report"
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-md transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Report Crisis</span>
        </Link>
      </div>

      {/* Four Quick-Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Report Crisis Card */}
        <Link
          href="/citizen/report"
          className="p-5 bg-gradient-danger hover:bg-red-700 text-white rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.01] transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
            <AlertTriangle className="w-6 h-6 text-white" />
          </div>
          <h4 className="font-bold text-base leading-snug">Report Crisis</h4>
          <p className="text-xs text-red-100 mt-1">Submit immediate distress details with GPS & photo</p>
          <div className="mt-4 flex items-center space-x-1 text-xs font-semibold text-white/90 group-hover:translate-x-1 transition-transform">
            <span>Report now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        {/* Track Status Card */}
        <Link
          href="/citizen/track"
          className="p-5 bg-gradient-soft border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:border-brand-500 dark:hover:border-brand-500 hover:shadow-md transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-3">
            <Search className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-base text-slate-900 dark:text-slate-100 leading-snug">Track Status</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Look up progress of your report via ID (SG-xxxx)</p>
          <div className="mt-4 flex items-center space-x-1 text-xs font-semibold text-brand-600 dark:text-brand-400 group-hover:translate-x-1 transition-transform">
            <span>Check timeline</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        {/* View Alerts Card */}
        <Link
          href="/citizen/alerts"
          className="p-5 bg-gradient-soft border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:border-amber-500 dark:hover:border-amber-500 hover:shadow-md transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 flex items-center justify-center mb-3">
            <Bell className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-base text-slate-900 dark:text-slate-100 leading-snug">View Alerts</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Real-time provincial warnings and disaster advisories</p>
          <div className="mt-4 flex items-center space-x-1 text-xs font-semibold text-amber-700 dark:text-amber-400 group-hover:translate-x-1 transition-transform">
            <span>All warnings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        {/* Community Resources Card */}
        <Link
          href="/citizen/resources"
          className="p-5 bg-gradient-soft border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-md transition group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-3">
            <Package className="w-5 h-5" />
          </div>
          <h4 className="font-bold text-base text-slate-900 dark:text-slate-100 leading-snug">Resources</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Available shelter sites, medical aid, clean water points</p>
          <div className="mt-4 flex items-center space-x-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 group-hover:translate-x-1 transition-transform">
            <span>View directory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </Link>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recent Reports List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Recent Reports</h3>
              <Link href="/citizen/reports" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300">
                View all reports &rarr;
              </Link>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">Loading reports...</div>
            ) : reports.length === 0 ? (
              <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                No reports submitted yet. Click "Report Crisis" to log an incident.
              </div>
            ) : (
              <div className="space-y-3">
                {reports.map((inc) => (
                  <div
                    key={inc.id}
                    className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded">
                          {inc.public_id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            inc.status === "verified"
                              ? "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300"
                              : inc.status === "resolved"
                              ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                              : inc.status === "assigned"
                              ? "bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {inc.status}
                        </span>
                      </div>
                      <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                        {inc.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {inc.location_text} • {new Date(inc.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {/* 4-Step Tracker */}
                    <div className="flex items-center space-x-1.5 text-[11px]">
                      <span className="flex items-center space-x-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <span>Logged</span>
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">&rarr;</span>
                      <span
                        className={`flex items-center space-x-1 font-semibold ${
                          inc.status === "verified" || inc.status === "assigned" || inc.status === "resolved"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-400 dark:text-slate-500"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            inc.status === "verified" || inc.status === "assigned" || inc.status === "resolved"
                              ? "bg-emerald-500"
                              : "bg-slate-300 dark:bg-slate-600"
                          }`}
                        ></span>
                        <span>Verified</span>
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">&rarr;</span>
                      <span
                        className={`flex items-center space-x-1 font-semibold ${
                          inc.status === "resolved" ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            inc.status === "resolved" ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                          }`}
                        ></span>
                        <span>Resolved</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Col: Safety Tip & Emergency Contacts */}
        <div className="space-y-6">
          {/* Safety Tip Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center space-x-2 mb-3">
              <Shield className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Monsoon Safety Tip</h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
              Never attempt to drive or walk through moving floodwaters. Just 15 cm (6 inches) of rapid water can sweep a person off their feet. Move immediately to higher ground.
            </p>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
              <span>National Disaster Risk Reduction</span>
              <a href="tel:100" className="text-brand-600 dark:text-brand-400 font-semibold hover:underline">
                Call Police (100)
              </a>
            </div>
          </div>

          {/* Quick Call Emergency Contacts */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm mb-3">
              {t("app.emergency_numbers")}
            </h3>
            <div className="space-y-2">
              <a
                href="tel:100"
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-red-50 dark:hover:bg-red-950/50 text-slate-800 dark:text-slate-200 transition border border-slate-100 dark:border-slate-800 group"
              >
                <span className="text-xs font-semibold">Nepal Police</span>
                <span className="px-2.5 py-1 bg-red-600 text-white font-mono font-bold text-xs rounded-lg group-hover:bg-red-700">
                  100
                </span>
              </a>
              <a
                href="tel:101"
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-red-50 dark:hover:bg-red-950/50 text-slate-800 dark:text-slate-200 transition border border-slate-100 dark:border-slate-800 group"
              >
                <span className="text-xs font-semibold">Fire Service</span>
                <span className="px-2.5 py-1 bg-red-600 text-white font-mono font-bold text-xs rounded-lg group-hover:bg-red-700">
                  101
                </span>
              </a>
              <a
                href="tel:102"
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-red-50 dark:hover:bg-red-950/50 text-slate-800 dark:text-slate-200 transition border border-slate-100 dark:border-slate-800 group"
              >
                <span className="text-xs font-semibold">Ambulance</span>
                <span className="px-2.5 py-1 bg-red-600 text-white font-mono font-bold text-xs rounded-lg group-hover:bg-red-700">
                  102
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
