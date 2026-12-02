"use client";

import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { getOfflineQueue, initOfflineSync, flushOfflineQueue } from "@/lib/offlineSync";
import { WifiOff, RefreshCw, CheckCircle2 } from "lucide-react";

export default function CitizenLayout({ children }) {
  const [queuedCount, setQueuedCount] = useState(0);
  const [isOnline, setIsOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsOnline(navigator.onLine);
    setQueuedCount(getOfflineQueue().length);

    const updateCount = () => {
      setQueuedCount(getOfflineQueue().length);
    };

    const handleOnline = () => {
      setIsOnline(true);
      triggerSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("sahayog_queue_updated", updateCount);

    // Listen for background sync messages from Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", (event) => {
        if (event.data?.type === "FLUSH_OFFLINE_QUEUE") {
          triggerSync();
        }
      });
    }

    // Sync on load
    const cleanup = initOfflineSync(api, (syncedCount) => {
      setSyncToast(`Successfully synced ${syncedCount} offline report(s)!`);
      setQueuedCount(getOfflineQueue().length);
      setTimeout(() => setSyncToast(""), 4000);
    });

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("sahayog_queue_updated", updateCount);
      if (cleanup) cleanup();
    };
  }, []);

  const triggerSync = async () => {
    setSyncing(true);
    try {
      const res = await flushOfflineQueue(api);
      if (res.synced > 0) {
        setSyncToast(`Successfully synced ${res.synced} offline report(s)!`);
        setTimeout(() => setSyncToast(""), 4000);
      }
    } finally {
      setSyncing(false);
      setQueuedCount(getOfflineQueue().length);
    }
  };

  return (
    <div className="relative min-h-screen">
      {/* Queued Reports Alert Banner */}
      {queuedCount > 0 && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-between shadow-xs sticky top-0 z-40">
          <div className="flex items-center space-x-2">
            <WifiOff className="w-4 h-4 flex-shrink-0" />
            <span>
              {queuedCount} report{queuedCount > 1 ? "s" : ""} queued offline. Will send automatically when connected.
            </span>
          </div>
          {isOnline && (
            <button
              onClick={triggerSync}
              disabled={syncing}
              className="inline-flex items-center space-x-1.5 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-amber-300 rounded-lg text-[11px] font-semibold transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing..." : "Sync Now"}</span>
            </button>
          )}
        </div>
      )}

      {syncToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl text-xs font-bold flex items-center space-x-2 animate-in slide-in-from-bottom">
          <CheckCircle2 className="w-4 h-4" />
          <span>{syncToast}</span>
        </div>
      )}

      {children}
    </div>
  );
}
