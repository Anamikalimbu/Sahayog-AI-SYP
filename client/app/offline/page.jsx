"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { WifiOff, RefreshCw, Home, FileWarning, PhoneCall } from "lucide-react";

export default function OfflinePage() {
  const { t } = useI18n();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-6 sm:p-8 space-y-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto">
          <WifiOff className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            {t("pwa.offline_page_title")}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {t("pwa.offline_page_desc")}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-left space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-200">
            <PhoneCall className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{t("app.emergency_numbers")}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold">
            {t("app.police")} • {t("app.fire")} • {t("app.ambulance")}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold transition shadow-xs"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t("pwa.retry_connection")}</span>
          </button>

          <Link
            href="/citizen/report"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition"
          >
            <FileWarning className="w-4 h-4" />
            <span>{t("pwa.open_offline_report")}</span>
          </Link>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-bold transition"
          >
            <Home className="w-4 h-4" />
            <span>{t("pwa.back_home")}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
