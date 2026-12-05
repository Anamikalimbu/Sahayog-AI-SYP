"use client";

import React, { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import {
  getOfflineQueue,
  initOfflineSync,
  flushOfflineQueue,
} from "@/lib/offlineSync";
import {
  isSecureSwContext,
  isInstallBannerDismissed,
  dismissInstallBanner,
} from "@/lib/pwaUtils";
import {
  WifiOff,
  RefreshCw,
  Download,
  X,
  Share2,
  Sparkles,
} from "lucide-react";

export default function ServiceWorkerRegister() {
  const { t } = useI18n();
  const { toast } = useToast();

  const [isOnline, setIsOnline] = useState(true);
  const [queuedCount, setQueuedCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const [waitingWorker, setWaitingWorker] = useState(null);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(true);

  const refreshingRef = useRef(false);

  // 1. Offline status & automatic exponential-backoff sync initialization
  useEffect(() => {
    if (typeof window === "undefined") return;

    const refreshQueueCount = () => {
      setQueuedCount(getOfflineQueue().length);
    };

    setIsOnline(navigator.onLine);
    refreshQueueCount();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleSynced = (event) => {
      const count = event?.detail?.synced || 0;
      if (count > 0) {
        toast.success(t("pwa.sync_success", { count }));
      }
      refreshQueueCount();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("sahayog_queue_updated", refreshQueueCount);
    window.addEventListener("sahayog_offline_synced", handleSynced);

    const cleanupSync = initOfflineSync(api, () => {
      refreshQueueCount();
    });

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("sahayog_queue_updated", refreshQueueCount);
      window.removeEventListener("sahayog_offline_synced", handleSynced);
      if (cleanupSync) cleanupSync();
    };
  }, [toast, t]);

  // 2. Service Worker registration & controlled update flow
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production" ||
      !isSecureSwContext(window.location)
    ) {
      return;
    }

    const handleControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(reg.waiting);
        }

        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              setWaitingWorker(installing);
            }
          });
        });
      })
      .catch((err) => {
        console.warn("ServiceWorker registration failed:", err);
      });

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
    };
  }, []);

  // 3. Install prompt detection & 14-day dismissal persistence
  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua) && !window.MSStream;
    setIsIos(iosDevice);

    setInstallDismissed(isInstallBannerDismissed(window.localStorage));

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleManualSync = async () => {
    if (!isOnline || syncing) return;
    setSyncing(true);
    try {
      await flushOfflineQueue(api, { force: true });
    } finally {
      setSyncing(false);
      setQueuedCount(getOfflineQueue().length);
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === "accepted") {
      setIsStandalone(true);
    }
    setDeferredPrompt(null);
  };

  const handleDismissInstall = () => {
    dismissInstallBanner(window.localStorage);
    setInstallDismissed(true);
  };

  const handleRefreshUpdate = () => {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  };

  const showOfflineOrQueueBanner = !isOnline || queuedCount > 0;
  const showInstallBanner =
    !isStandalone && !installDismissed && (Boolean(deferredPrompt) || isIos);

  const queueText =
    queuedCount === 1
      ? t("pwa.queue_waiting_one", { count: queuedCount })
      : t("pwa.queue_waiting_many", { count: queuedCount });

  return (
    <>
      {/* Offline & Queued Reports Banner */}
      {showOfflineOrQueueBanner && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-50 w-full bg-slate-900 dark:bg-slate-800 text-white border-b border-slate-700 px-4 py-2.5"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <WifiOff className="w-4 h-4 text-brand-400 shrink-0" />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {!isOnline && (
                  <span className="font-extrabold">{t("pwa.offline_banner_title")}</span>
                )}
                {queuedCount > 0 ? (
                  <span className="font-semibold text-slate-200">{queueText}</span>
                ) : (
                  <span className="text-slate-300">{t("pwa.offline_banner_desc")}</span>
                )}
              </div>
            </div>

            {isOnline && queuedCount > 0 && (
              <button
                type="button"
                onClick={handleManualSync}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-bold transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                <span>{syncing ? t("pwa.syncing") : t("pwa.sync_now")}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Controlled SW Update Banner */}
      {waitingWorker && (
        <div
          role="region"
          aria-label={t("pwa.update_title")}
          className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm z-50 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-700 shadow-xl p-3.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs font-bold">
            <Sparkles className="w-4 h-4 text-brand-400 shrink-0" />
            <span>{t("pwa.update_title")}</span>
          </div>
          <button
            type="button"
            onClick={handleRefreshUpdate}
            className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition shrink-0"
          >
            {t("pwa.update_refresh")}
          </button>
        </div>
      )}

      {/* Dismissible Install Prompt Banner (14-day TTL) */}
      {showInstallBanner && !waitingWorker && (
        <div
          role="region"
          aria-label={t("pwa.install_title")}
          className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-40 rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-xl p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-brand text-white flex items-center justify-center font-black text-lg shrink-0 shadow-xs">
                S
              </div>
              <div className="space-y-1">
                <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  {t("pwa.install_title")}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                  {isIos && !deferredPrompt
                    ? t("pwa.install_ios_hint")
                    : t("pwa.install_desc")}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDismissInstall}
              aria-label={t("pwa.dismiss")}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleDismissInstall}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {t("pwa.dismiss")}
            </button>

            {deferredPrompt ? (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t("pwa.install_btn")}</span>
              </button>
            ) : (
              isIos && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 dark:text-brand-300">
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Add to Home Screen</span>
                </span>
              )
            )}
          </div>
        </div>
      )}
    </>
  );
}
