"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import {
  Bell,
  Check,
  CheckCheck,
  AlertTriangle,
  Info,
  Calendar,
  Send,
  Loader2,
  ExternalLink,
  ShieldAlert,
  Flame,
  CloudRain,
  CheckCircle2,
  Radio,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

export default function NotificationCenter({ roleTitle = "Notifications" }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState("all"); // "all", "unread", "weather", "tasks", "system"
  const [sendingTest, setSendingTest] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [pushStatus, setPushStatus] = useState("default"); // default, granted, denied, subscribing

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const url = selectedFilter === "unread" ? "/notifications?unread_only=true" : "/notifications";
      const res = await api.get(url);
      const list = Array.isArray(res) ? res : res.data || [];
      setNotifications(list);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushStatus(Notification.permission);
    }
  }, [user, selectedFilter]);

  const markAsRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error("Failed to mark as read:", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.post("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setStatusMessage("All notifications marked as read.");
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  const sendTestAlert = async (type = "weather_alert") => {
    try {
      setSendingTest(true);
      const alertPayloads = {
        weather_alert: {
          title: "Monsoon Flash Flood Warning - Koshi Basin",
          body: "Elevated river levels recorded at Chatara gauging station. Residents in low-lying wards are advised to remain vigilant.",
          type: "weather_alert",
        },
        task_assigned: {
          title: "Emergency Task Directive: Water Distribution",
          body: "Priority allocation of 40 water purification units approved for immediate staging at Sunsari Relief Hub.",
          type: "task_assigned",
        },
        info: {
          title: "Community Safety Protocol Active",
          body: "Emergency hotlines active: Nepal Police 100, Fire Brigade 101, Ambulance 102. Report any rising floodwaters immediately.",
          type: "info",
        },
      };

      const payload = alertPayloads[type] || alertPayloads.weather_alert;
      const res = await api.post("/notifications/test", payload);
      const newAlert = res.data || res;
      if (newAlert && newAlert.id) {
        setNotifications((prev) => [newAlert, ...prev]);
        setStatusMessage("Simulated test alert dispatched across local network & in-app feed!");
        setTimeout(() => setStatusMessage(null), 3500);
      }
    } catch (err) {
      console.error("Failed to trigger test notification:", err);
      setStatusMessage("Could not trigger test alert. Backend error.");
      setTimeout(() => setStatusMessage(null), 3500);
    } finally {
      setSendingTest(false);
    }
  };

  const handleEnablePush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      alert("Browser push notifications are not supported by your current browser.");
      return;
    }

    try {
      setPushStatus("subscribing");
      const permission = await Notification.requestPermission();
      setPushStatus(permission);

      if (permission === "granted") {
        // Register mock/active subscription on backend
        await api.post("/notifications/subscribe", {
          endpoint: "https://fcm.googleapis.com/fcm/send/demo-sahayog-webpush-token",
          keys: {
            p256dh: "BMw5xT1g_demo_key_sahayog_ai_client_p256dh",
            auth: "auth_token_secret_demo"
          }
        });
        setStatusMessage("Web Push notifications enabled successfully for this device!");
        setTimeout(() => setStatusMessage(null), 4000);
      }
    } catch (err) {
      console.error("Push registration error:", err);
      setPushStatus("default");
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  // Filter items based on selected category
  const filteredNotifications = notifications.filter((item) => {
    if (selectedFilter === "unread") return !item.is_read;
    const itemType = (item.type || "").toLowerCase();
    if (selectedFilter === "weather") return itemType.includes("weather") || itemType.includes("alert");
    if (selectedFilter === "tasks") return itemType.includes("task") || itemType.includes("incident");
    if (selectedFilter === "system") return itemType.includes("audit") || itemType.includes("user") || itemType.includes("info");
    return true;
  });

  const getNotificationIcon = (type) => {
    const tLower = (type || "").toLowerCase();
    if (tLower.includes("weather") || tLower.includes("flood")) {
      return (
        <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
          <CloudRain className="w-4 h-4" />
        </div>
      );
    }
    if (tLower.includes("task") || tLower.includes("incident") || tLower.includes("alert")) {
      return (
        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
      );
    }
    if (tLower.includes("audit") || tLower.includes("security")) {
      return (
        <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
        <Info className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 text-white flex items-center justify-center font-bold shadow-sm">
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">{roleTitle}</h1>
                {unreadCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 font-extrabold text-xs">
                    {unreadCount} unread
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live disaster warnings, incident triage dispatches, and emergency broadcast alerts
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Web push toggle */}
          {pushStatus !== "granted" && (
            <button
              onClick={handleEnablePush}
              disabled={pushStatus === "subscribing"}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition"
              title="Enable desktop/mobile browser notifications"
            >
              <Radio className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span>{pushStatus === "subscribing" ? "Enabling..." : "Enable Push Alerts"}</span>
            </button>
          )}

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition"
            >
              <CheckCheck className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Mark All Read</span>
            </button>
          )}

          <button
            onClick={() => sendTestAlert("weather_alert")}
            disabled={sendingTest}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50"
          >
            {sendingTest ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>Send Test Alert</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-between shadow-2xs">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-emerald-700 dark:text-emerald-300 font-bold ml-2">
            &times;
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto text-xs font-bold">
        {[
          { id: "all", label: "All Alerts", count: notifications.length },
          { id: "unread", label: "Unread", count: unreadCount },
          { id: "weather", label: "Weather & Hazards" },
          { id: "tasks", label: "Incidents & Tasks" },
          { id: "system", label: "System & Safety" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl whitespace-nowrap transition flex items-center space-x-1.5 ${
              selectedFilter === tab.id
                ? "bg-brand-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  selectedFilter === tab.id ? "bg-brand-700 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
        {loading ? (
          <div className="p-14 text-center text-slate-400 dark:text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-600 dark:text-brand-400" />
            <p className="text-sm font-semibold">Loading real-time notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-14 text-center text-slate-400 dark:text-slate-500">
            <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto mb-3 text-slate-400 dark:text-slate-500">
              <Bell className="w-7 h-7" />
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">No notifications found</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              You are all caught up! Simulated or real alerts for disaster warnings, incident triage, and mission directives will appear here.
            </p>
            <div className="mt-4">
              <button
                onClick={() => sendTestAlert("weather_alert")}
                disabled={sendingTest}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center space-x-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                <span>Generate Test Alert Now</span>
              </button>
            </div>
          </div>
        ) : (
          filteredNotifications.map((item) => (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition ${
                item.is_read ? "bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800/50" : "bg-brand-50/30 dark:bg-brand-950/20 hover:bg-brand-50/50 dark:hover:bg-brand-950/30"
              }`}
            >
              <div className="flex items-start space-x-3.5 min-w-0">
                {getNotificationIcon(item.type)}

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <h3
                      className={`text-sm ${
                        item.is_read ? "font-semibold text-slate-800 dark:text-slate-200" : "font-black text-slate-900 dark:text-white"
                      }`}
                    >
                      {item.title}
                    </h3>
                    {!item.is_read && (
                      <span className="w-2 h-2 rounded-full bg-red-600 shrink-0" title="Unread alert"></span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">{item.body}</p>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    <span className="flex items-center space-x-1 font-mono">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(item.created_at).toLocaleString()}</span>
                    </span>
                    {item.channel_results && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                        Channels: {Object.keys(item.channel_results).join(", ")}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-1.5 shrink-0">
                {item.link && (
                  <Link
                    href={item.link}
                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    title="Open related incident or page"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                )}

                {!item.is_read && (
                  <button
                    onClick={() => markAsRead(item.id)}
                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
