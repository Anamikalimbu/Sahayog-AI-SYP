"use client";

import React, { useState, useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import {
  Smartphone,
  Download,
  CheckCircle2,
  Share2,
  WifiOff,
  CloudLightning,
} from "lucide-react";

export default function PwaInstallBand() {
  const { t } = useI18n();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    // Check if already in standalone mode
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    ) {
      setIsInstalled(true);
    }

    // Check if iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIos(isIosDevice);

    // Capture beforeinstallprompt event
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === "accepted") {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <section
      className="py-12 sm:py-16 bg-slate-900 text-white border-b border-slate-800 relative overflow-hidden"
      aria-labelledby="pwa-heading"
    >
      {/* Background glow effects */}
      <div className="absolute top-1/2 left-10 -translate-y-1/2 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 right-10 -translate-y-1/2 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-slate-800 via-slate-850 to-slate-800 rounded-3xl p-6 sm:p-10 border border-slate-700 shadow-xl flex flex-col md:flex-row items-center justify-between gap-8">
          {/* Left Text Block */}
          <div className="max-w-xl space-y-3.5 text-center md:text-left">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-900/60 border border-brand-700/60 text-brand-300 text-xs font-bold uppercase tracking-wider">
              <WifiOff className="w-3.5 h-3.5 text-brand-400" />
              <span>Offline First Progressive Web App</span>
            </div>

            <h2
              id="pwa-heading"
              className="text-2xl sm:text-3xl font-black text-white tracking-tight"
            >
              {t("landing.pwa_title")}
            </h2>

            <p className="text-sm text-slate-300 font-medium leading-relaxed">
              {t("landing.pwa_subtitle")}
            </p>

            {/* Offline sync explanation */}
            <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-slate-400">
              <span className="flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>IndexedDB Local Storage</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Auto Background Sync</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Zero Data Loss in Field</span>
              </span>
            </div>
          </div>

          {/* Right Frame & Action Button matching wireframe */}
          <div className="flex flex-col sm:flex-row items-center gap-6 shrink-0">
            {/* Phone-frame illustration */}
            <div className="w-20 h-36 rounded-2xl border-4 border-slate-600 bg-slate-950 p-1 flex flex-col justify-between shadow-lg relative shrink-0">
              {/* Speaker / Notch */}
              <div className="w-6 h-1 bg-slate-700 rounded-full mx-auto" />
              {/* Screen preview */}
              <div className="w-full h-24 rounded-lg bg-brand-950/80 border border-brand-800/60 flex flex-col items-center justify-center space-y-1 text-center p-1">
                <span className="w-3 h-3 rounded-full bg-brand-500 animate-pulse" />
                <span className="text-[8px] font-black text-white">SAHAYOG</span>
                <span className="text-[6px] text-brand-300">NEPAL PWA</span>
              </div>
              {/* Home bar */}
              <div className="w-8 h-1 bg-slate-700 rounded-full mx-auto" />
            </div>

            {/* Action Button & Device-specific state */}
            <div className="flex flex-col items-center sm:items-start space-y-2">
              {isInstalled ? (
                <div className="inline-flex items-center space-x-2 px-5 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{t("landing.pwa_installed")}</span>
                </div>
              ) : deferredPrompt ? (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-950 font-extrabold text-sm shadow-md transition focus:outline-none focus:ring-3 focus:ring-brand-500"
                >
                  <Download className="w-4 h-4 text-brand-600" />
                  <span>{t("landing.pwa_install_btn")}</span>
                </button>
              ) : isIos ? (
                <div className="max-w-xs text-xs text-slate-300 bg-slate-800 p-3 rounded-xl border border-slate-700 space-y-1">
                  <span className="font-bold text-white block">iOS Installation:</span>
                  <p>{t("landing.pwa_ios_hint")}</p>
                </div>
              ) : (
                <div className="inline-flex items-center space-x-2 px-5 py-3 rounded-2xl bg-slate-800 text-slate-300 border border-slate-700 text-xs font-medium">
                  <Smartphone className="w-4 h-4 text-brand-400" />
                  <span>PWA Supported in Modern Browsers</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
