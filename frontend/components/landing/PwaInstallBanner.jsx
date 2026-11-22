"use client";

import React, { useState, useEffect } from "react";
import { Download, Smartphone, WifiOff, CheckCircle2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function PwaInstallBanner() {
  const { t } = useI18n();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if installed
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    ) {
      setIsInstalled(true);
    }

    // Check if iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isAppleDevice);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      alert("To install Sahayog AI, open your browser menu and tap 'Add to Home Screen'.");
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="w-full bg-gradient-to-r from-brand-900 via-slate-900 to-brand-950 text-white rounded-2xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
      {/* Background accents */}
      <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-crimson-600/10 rounded-full blur-2xl pointer-events-none"></div>

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-teal-300 backdrop-blur-sm border border-white/10">
            <WifiOff className="w-3.5 h-3.5" />
            <span>{t("pwa.offline_badge")}</span>
          </div>

          <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
            {t("pwa.title")}
          </h3>

          <p className="text-sm text-slate-300 leading-relaxed">
            {t("pwa.subtitle")} Fast, lightweight, and installable on Android and iOS devices without an app store download.
          </p>

          {isIOS && !isInstalled && (
            <div className="text-xs text-amber-300 bg-amber-950/40 border border-amber-800/40 p-2.5 rounded-lg">
              {t("pwa.manual_ios")}
            </div>
          )}
        </div>

        <div className="flex-shrink-0">
          {isInstalled ? (
            <div className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span>{t("pwa.installed")}</span>
            </div>
          ) : (
            <button
              onClick={handleInstallClick}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-crimson-600 hover:bg-crimson-500 text-white font-semibold text-sm shadow-md transition transform active:scale-95"
            >
              <Smartphone className="w-5 h-5" />
              <span>{t("pwa.install_button")}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
