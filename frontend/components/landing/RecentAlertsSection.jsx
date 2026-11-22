"use client";

import React, { useState, useEffect } from "react";
import { AlertTriangle, Clock, MapPin, Radio, ShieldAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const DEFAULT_ALERTS = [
  {
    id: "alert-1",
    title_en: "Koshi River Flood Warning - Water Level Rising Above Danger Mark",
    title_ne: "कोशी नदी बाढी चेतावनी - पानीको बहाव खतराको चिन्हभन्दा माथि",
    severity: "warning",
    district: "Sunsari / Morang",
    description_en: "Continuous rainfall in the eastern watershed has raised Koshi discharge. Downstream villages advise immediate precautionary evacuation.",
    description_ne: "पूर्वी जलाधार क्षेत्रमा निरन्तर वर्षाका कारण कोशी नदीको बहाव बढेको छ। तटीय क्षेत्रका बासिन्दालाई उच्च सतर्कता अपनाउन अनुरोध छ।",
    created_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: "alert-2",
    title_en: "Bhotekoshi Highway Landslide Watch - Road Blocked Near Jure",
    title_ne: "भोटेकोशी राजमार्ग पहिरो निगरानी - जुरे नजिक सडक अवरुद्ध",
    severity: "watch",
    district: "Sindhupalchok",
    description_en: "Active debris slide observed on the Araniko highway corridor. Commuters advised to avoid non-essential travel.",
    description_ne: "अरनिको राजमार्ग खण्डमा सुख्खा पहिरो खसिरहेकाले अत्यावश्यक बाहेक यात्रा नगर्नुहोला।",
    created_at: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
  },
  {
    id: "alert-3",
    title_en: "Thunderstorm & Heavy Monsoon Advisory for Gandaki Province",
    title_ne: "गण्डकी प्रदेशका लागि भारी वर्षा र चट्याङको पूर्वसूचना",
    severity: "advisory",
    district: "Kaski / Lamjung",
    description_en: "Department of Hydrology predicts 80-120mm rainfall over next 12 hours. Flash floods possible in small rivulets.",
    description_ne: "जल तथा मौसम विज्ञान विभागका अनुसार आगामी १२ घण्टामा भारी वर्षाको सम्भावना छ। खोला किनारमा सतर्कता अपनाउनुहोस्।",
    created_at: new Date(Date.now() - 240 * 60 * 1000).toISOString(),
  },
];

export default function RecentAlertsSection() {
  const { locale, t } = useI18n();
  const [alerts, setAlerts] = useState(DEFAULT_ALERTS);

  useEffect(() => {
    async function fetchAlerts() {
      try {
        const res = await fetch("/api/v1/public/alerts?limit=5");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setAlerts(data);
          }
        }
      } catch {
        // Fallback default alerts
      }
    }
    fetchAlerts();
  }, []);

  const getSeverityBadge = (severity) => {
    switch (severity.toLowerCase()) {
      case "warning":
        return {
          bg: "bg-red-100 text-red-800 border-red-200",
          icon: ShieldAlert,
          label: locale === "ne" ? "चेतावनी (Warning)" : "Warning",
        };
      case "watch":
        return {
          bg: "bg-amber-100 text-amber-800 border-amber-200",
          icon: AlertTriangle,
          label: locale === "ne" ? "निगरानी (Watch)" : "Watch",
        };
      default:
        return {
          bg: "bg-sky-100 text-sky-800 border-sky-200",
          icon: Radio,
          label: locale === "ne" ? "सल्लाह (Advisory)" : "Advisory",
        };
    }
  };

  const formatTimeAgo = (dateStr) => {
    try {
      const diffMin = Math.round((Date.now() - new Date(dateStr).getTime()) / 60000);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHours = Math.round(diffMin / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return `${Math.round(diffHours / 24)}d ago`;
    } catch {
      return "recently";
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Radio className="w-5 h-5 text-crimson-600 animate-pulse" />
            <span>{t("tips_alerts.alerts_title")}</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {t("tips_alerts.alerts_subtitle")}
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 bg-crimson-50 text-crimson-700 rounded-lg border border-crimson-200 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-crimson-600 animate-ping"></span>
          Live Feed
        </span>
      </div>

      <div className="space-y-4">
        {alerts.map((alert) => {
          const sev = alert.level || alert.severity || "info";
          const badge = getSeverityBadge(sev);
          const Icon = badge.icon;
          const title = alert.title || (locale === "ne" && alert.title_ne ? alert.title_ne : alert.title_en);
          const desc = alert.body || (locale === "ne" && alert.description_ne ? alert.description_ne : alert.description_en);

          return (
            <div
              key={alert.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${badge.bg}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{badge.label}</span>
                </span>

                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-medium text-slate-700">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {alert.district}
                  </span>
                  <span className="flex items-center gap-1 text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    {formatTimeAgo(alert.created_at)}
                  </span>
                </div>
              </div>

              <h4 className="text-sm font-bold text-slate-900 leading-snug">
                {title}
              </h4>

              {desc && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {desc}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
