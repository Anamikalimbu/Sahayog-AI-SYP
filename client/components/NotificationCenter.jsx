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
} from "lucide-react";
import Link from "next/link";

export default function NotificationCenter({ roleTitle = "Notifications" }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterUnread, setFilterUnread] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const url = filterUnread ? "/notifications?unread_only=true" : "/notifications";
      const res = await api.get(url);
      setNotifications(Array.isArray(res) ? res : res.data || []);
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
  }, [user, filterUnread]);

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
      setStatusMessage("All notifications marked as read");
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error("Failed to mark all as read:", err);
    }
  };

  const sendTestAlert = async () => {
    try {
      setSendingTest(true);
      const res = await api.post("/notifications/test", {
        title: "Disaster Preparedness Alert",
        body: "Monsoon river levels monitoring active for Koshi Basin. Ensure mobile devices are charged.",
        type: "weather_alert",
      });
      setNotifications((prev) => [res.data, ...prev]);
      setStatusMessage("Simulated test notification delivered across enabled channels!");
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error("Failed to trigger test notification:", err);
    } finally {
      setSendingTest(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">{roleTitle}</h1>
              <p className="text-xs text-slate-500">
                In-app alerts, Web Push dispatches, and emergency broadcast stubs
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setFilterUnread(!filterUnread)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              filterUnread
                ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
            }`}
          >
            {filterUnread ? "Showing Unread Only" : "Show All"}
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
            >
              <CheckCheck className="w-4 h-4 text-slate-500" />
              <span>Mark All Read</span>
            </button>
          )}

          <button
            onClick={sendTestAlert}
            disabled={sendingTest}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 text-xs font-semibold rounded-lg transition"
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
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium flex items-center justify-between">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} className="text-emerald-600 font-bold">
            ×
          </button>
        </div>
      )}

      {/* Notifications List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
            <p className="text-sm">Loading alerts and notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Bell className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">No notifications found</p>
            <p className="text-xs text-slate-400 mt-1">
              You are all caught up with response dispatches and alerts.
            </p>
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition ${
                item.is_read ? "bg-white hover:bg-slate-50/50" : "bg-brand-50/20 hover:bg-brand-50/40"
              }`}
            >
              <div className="flex items-start space-x-3.5">
                <div
                  className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    item.type.includes("task")
                      ? "bg-blue-100 text-blue-600"
                      : item.type.includes("alert")
                      ? "bg-red-100 text-red-600"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {item.type.includes("task") ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : item.type.includes("alert") ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <Info className="w-4 h-4" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <h3
                      className={`text-sm ${
                        item.is_read ? "font-semibold text-slate-700" : "font-bold text-slate-900"
                      }`}
                    >
                      {item.title}
                    </h3>
                    {!item.is_read && (
                      <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0"></span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">{item.body}</p>

                  <div className="flex items-center space-x-4 pt-1 text-[11px] text-slate-400">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(item.created_at).toLocaleString()}</span>
                    </span>
                    {item.channel_results && (
                      <span className="text-slate-400">
                        Delivered: {Object.keys(item.channel_results).join(", ")}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                {item.link && (
                  <Link
                    href={item.link}
                    className="p-1.5 text-slate-400 hover:text-brand-600 rounded-lg hover:bg-slate-100 transition"
                    title="View related item"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                )}

                {!item.is_read && (
                  <button
                    onClick={() => markAsRead(item.id)}
                    className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition"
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
