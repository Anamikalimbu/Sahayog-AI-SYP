"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { Compass, Home, BellRing, FileWarning, PhoneCall } from "lucide-react";

export default function NotFoundPage() {
  const { locale, t } = useI18n();
  const isNe = locale === "ne";

  return (
    <main className="min-h-screen bg-gradient-surface text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-6 sm:p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            404
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            {isNe ? "पृष्ठ फेला परेन" : "Page Not Found"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isNe
              ? "तपाईंले खोज्नुभएको पृष्ठ सरेको वा उपलब्ध नहुन सक्छ। तलका द्रुत लिङ्कहरूबाट आवश्यक सेवामा जानुहोस्।"
              : "The page you are looking for may have moved or does not exist. Use the quick links below to return to Sahayog AI."}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-left space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-200">
            <PhoneCall className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            <span>{t("app.emergency_numbers")}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold">
            {t("app.police")} • {t("app.fire")} • {t("app.ambulance")}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-brand hover:bg-gradient-brand-strong text-white text-xs font-bold shadow-xs transition"
          >
            <Home className="w-4 h-4" />
            <span>{isNe ? "गृहपृष्ठ" : "Go Home"}</span>
          </Link>

          <Link
            href="/alerts"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition"
          >
            <BellRing className="w-4 h-4" />
            <span>{isNe ? "सुरक्षा चेतावनी" : "Safety Alerts"}</span>
          </Link>

          <Link
            href="/citizen/report"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/50 text-xs font-bold transition"
          >
            <FileWarning className="w-4 h-4" />
            <span>{isNe ? "विपद् रिपोर्ट" : "Report Crisis"}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
