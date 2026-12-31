"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home, PhoneCall } from "lucide-react";

export default function GlobalErrorPage({ error, reset }) {
  useEffect(() => {
    console.error("Sahayog AI runtime error boundary:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-gradient-surface text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div
        role="alert"
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 shadow-lg p-6 sm:p-8 text-center space-y-6"
      >
        <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Something went wrong
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            An unexpected display error occurred. Your saved offline drafts and crisis reports remain safe on this device.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-left space-y-1">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-200">
            <PhoneCall className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            <span>Nepal Emergency Hotlines</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold">
            Nepal Police: 100 • Fire Service: 101 • Ambulance: 102
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-brand hover:bg-gradient-brand-strong text-white text-xs font-bold shadow-xs transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try again</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition"
          >
            <Home className="w-4 h-4" />
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
