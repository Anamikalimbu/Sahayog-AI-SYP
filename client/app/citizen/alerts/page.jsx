"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import { FALLBACK_ALERTS } from "@/lib/fallbackData";
import AlertMetaBadges from "@/components/alerts/AlertMetaBadges";
import {
  Bell,
  AlertTriangle,
  ShieldAlert,
  Search,
  Filter,
  MapPin,
  Calendar,
  Radio,
  PhoneCall,
  Info,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

const DISTRICTS = [
  "All",
  "Sunsari",
  "Morang",
  "Jhapa",
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
  "Sindhupalchok",
  "Kaski",
  "Chitwan",
];

const SEVERITIES = ["All", "critical", "warning", "info"];

export default function CitizenAlertsPage() {
  const { locale, t } = useI18n();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("All");
  const [selectedSeverity, setSelectedSeverity] = useState("All");

  useEffect(() => {
    async function loadAlerts() {
      try {
        setLoading(true);
        const res = await api.get("/public/alerts");
        const list = Array.isArray(res) ? res : res?.data || [];
        setAlerts(list.length > 0 ? list : FALLBACK_ALERTS);
      } catch (err) {
        console.warn("Using fallback alerts:", err);
        setAlerts(FALLBACK_ALERTS);
      } finally {
        setLoading(false);
      }
    }
    loadAlerts();
  }, []);

  const filteredAlerts = alerts.filter((item) => {
    const bodyText = item.body || item.message || "";
    const levelText = item.level || item.severity || "";
    const matchesSearch =
      (item.title && item.title.toLowerCase().includes(search.toLowerCase())) ||
      bodyText.toLowerCase().includes(search.toLowerCase()) ||
      (item.district && item.district.toLowerCase().includes(search.toLowerCase()));

    const matchesDistrict =
      selectedDistrict === "All" ||
      (item.district && item.district.toLowerCase() === selectedDistrict.toLowerCase());

    const matchesSeverity =
      selectedSeverity === "All" ||
      levelText.toLowerCase() === selectedSeverity.toLowerCase();

    return matchesSearch && matchesDistrict && matchesSeverity;
  });

  return (
    <AppLayout
      allowedRoles={["citizen", "volunteer", "coordinator", "admin"]}
      title={locale === "ne" ? "सामुदायिक सुरक्षा चेतावनीहरू" : "Community Safety Alerts"}
    >
      <div className="space-y-6">
        {/* Banner */}
        <div className="bg-gradient-hero rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 backdrop-blur-xs rounded-full text-xs font-bold mb-3">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>
                {locale === "ne"
                  ? "प्रत्यक्ष विपद् पूर्वसूचना प्रणाली"
                  : "Live Crisis Bulletin & Advisory Feed"}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
              {locale === "ne"
                ? "नेपाल विपद् सतर्कता तथा सुरक्षा बुलेटिन"
                : "Nepal Disaster Alerts & Emergency Bulletins"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              {locale === "ne"
                ? "जल तथा मौसम विज्ञान विभाग र विपद् जोखिम न्यूनीकरण प्राधिकरण (NDRRMA) सँग समन्वयित आधिकारिक चेतावनीहरू।"
                : "Verified public alerts coordinated with Department of Hydrology & Meteorology and NDRRMA for provincial safety."}
            </p>
          </div>
          <div className="absolute right-4 -bottom-6 opacity-15 pointer-events-none hidden md:block">
            <ShieldAlert className="w-48 h-48 text-amber-400" />
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Search input */}
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  locale === "ne"
                    ? "चेतावनी, जिल्ला वा जोखिम खोज्नुहोस्..."
                    : "Search bulletins by keyword, river basin, district..."
                }
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
              />
            </div>

            {/* District dropdown */}
            <div className="sm:col-span-3">
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                aria-label="Filter by district"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d === "All" ? (locale === "ne" ? "सबै जिल्लाहरू" : "All Districts") : d}
                  </option>
                ))}
              </select>
            </div>

            {/* Severity dropdown */}
            <div className="sm:col-span-3">
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                aria-label="Filter by severity level"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition capitalize"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s === "All"
                      ? locale === "ne"
                        ? "सबै तह (Severity)"
                        : "All Levels"
                      : s.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Alerts Grid */}
        {loading ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="inline-block animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full mb-3" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Loading live crisis advisories...</p>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            <Info className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No matching advisories found</p>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Try adjusting your search terms or clearing district filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAlerts.map((alert) => {
              const isCrit =
                alert.severity?.toLowerCase() === "critical" ||
                alert.level?.toLowerCase() === "critical";
              const isWarn =
                alert.severity?.toLowerCase() === "warning" ||
                alert.level?.toLowerCase() === "warning";

              return (
                <div
                  key={alert.id || alert.title}
                  className={`bg-white dark:bg-slate-900 rounded-2xl p-5 border shadow-xs transition hover:shadow-md flex flex-col justify-between ${
                    isCrit
                      ? "border-red-300 dark:border-red-800 ring-1 ring-red-100 dark:ring-red-900/40"
                      : isWarn
                      ? "border-amber-300 dark:border-amber-800 ring-1 ring-amber-100 dark:ring-amber-900/40"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header tags */}
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${
                          isCrit
                            ? "bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300"
                            : isWarn
                            ? "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                            : "bg-brand-100 dark:bg-brand-950/70 text-brand-800 dark:text-brand-300"
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3" />
                        <span>{alert.severity || alert.level || "ADVISORY"}</span>
                      </span>

                      {alert.district && (
                        <span className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                          <MapPin className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                          <span>{alert.district}</span>
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base leading-snug">
                      {locale === "ne" ? alert.title_ne || alert.title : alert.title}
                    </h3>

                    {/* Body message */}
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {locale === "ne"
                        ? alert.body_ne || alert.message_ne || alert.body || alert.message
                        : alert.body || alert.message}
                    </p>
                  </div>

                  {/* Footer metadata */}
                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3" />
                      <span>{alert.created_at ? new Date(alert.created_at).toLocaleDateString() : "Active Bulletin"}</span>
                    </span>

                    <AlertMetaBadges alert={alert} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Emergency Hotline Assistance Card */}
        <div className="p-4 sm:p-5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center font-bold shrink-0">
              <PhoneCall className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                {locale === "ne" ? "तत्काल आपतकालीन सेवाहरू" : "Direct Emergency Responders"}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {locale === "ne"
                  ? "प्रहरी: १०० • दमकल: १०१ • एम्बुलेन्स: १०२"
                  : "Nepal Police: 100 • Fire: 101 • Ambulance: 102"}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <a
              href="tel:100"
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition"
            >
              Call 100
            </a>
            <Link
              href="/citizen/report"
              className="px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-xl transition"
            >
              Report Incident
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
