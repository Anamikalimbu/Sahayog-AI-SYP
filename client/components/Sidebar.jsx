"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import {
  LayoutDashboard,
  AlertTriangle,
  FileText,
  Search,
  CheckSquare,
  Package,
  Building2,
  BarChart3,
  Shield,
  Settings,
  Bell,
  User,
  LogOut,
  MapPin,
  History,
  LifeBuoy,
  HeartHandshake,
  Wallet,
  SendHorizonal,
  Bot,
} from "lucide-react";

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const pathname = usePathname();
  const [pendingAlertCount, setPendingAlertCount] = useState(null);

  const loadPendingAlertCount = useCallback(async () => {
    if (!user || user.role !== "admin") {
      setPendingAlertCount(null);
      return;
    }
    try {
      const res = await api.get("/admin/alerts?status=draft");
      const list = Array.isArray(res) ? res : res?.data || [];
      setPendingAlertCount(list.length);
    } catch {
      // Keep previous count silently if sidebar refresh fails
    }
  }, [user]);

  useEffect(() => {
    loadPendingAlertCount();
    const handleUpdated = (event) => {
      if (typeof event?.detail?.count === "number") {
        setPendingAlertCount(event.detail.count);
      } else {
        loadPendingAlertCount();
      }
    };
    window.addEventListener("sahayog_pending_alerts_updated", handleUpdated);
    return () => window.removeEventListener("sahayog_pending_alerts_updated", handleUpdated);
  }, [loadPendingAlertCount]);

  if (!user) return null;

  const role = user.role;

  // Define nav links by role matching the wireframes
  const navItems = {
    citizen: [
      { href: "/citizen", label: t("nav.dashboard"), icon: LayoutDashboard },
      { href: "/citizen/report", label: "Report Crisis", icon: AlertTriangle, highlight: true },
      { href: "/chat", label: "AI Crisis Bot", icon: Bot },
      { href: "/citizen/reports", label: t("nav.my_reports"), icon: FileText },
      { href: "/citizen/track", label: t("nav.track_status"), icon: Search },
      { href: "/citizen/donations", label: "My Donations", icon: HeartHandshake },
      { href: "/citizen/notifications", label: t("nav.notifications"), icon: Bell },
      { href: "/citizen/profile", label: t("nav.profile"), icon: User },
    ],
    volunteer: [
      { href: "/volunteer", label: "My Tasks", icon: CheckSquare },
      { href: "/volunteer/map", label: "Task Map", icon: MapPin },
      { href: "/volunteer/history", label: "Task History", icon: History },
      { href: "/fund", label: "Relief Fund", icon: HeartHandshake },
      { href: "/volunteer/notifications", label: t("nav.notifications"), icon: Bell },
      { href: "/volunteer/profile", label: t("nav.profile"), icon: User },
    ],
    coordinator: [
      { href: "/coordinator", label: t("nav.dashboard"), icon: LayoutDashboard },
      { href: "/chat", label: "AI Crisis Bot", icon: Bot },
      { href: "/coordinator/incidents", label: t("nav.incidents"), icon: AlertTriangle },
      { href: "/coordinator/tasks", label: t("nav.tasks"), icon: CheckSquare },
      { href: "/coordinator/resources", label: t("nav.resources"), icon: Package },
      { href: "/coordinator/fund", label: "Fund Dispatch", icon: SendHorizonal },
      { href: "/coordinator/analytics", label: t("nav.analytics"), icon: BarChart3 },
      { href: "/coordinator/settings", label: t("nav.settings"), icon: Settings },
      { href: "/coordinator/profile", label: t("nav.profile"), icon: User },
    ],
    admin: [
      { href: "/admin", label: "Admin Panel", icon: Shield },
      { href: "/admin/users", label: "Users", icon: User },
      { href: "/admin/departments", label: t("nav.departments"), icon: Building2 },
      { href: "/admin/reports", label: "Incident Reports", icon: AlertTriangle },
      {
        href: "/admin/alerts/pending",
        label: t("nav.pending_alerts"),
        icon: Bell,
        badge: pendingAlertCount,
      },
      { href: "/admin/fund", label: "Fund Admin", icon: Wallet },
      { href: "/admin/settings", label: "System Settings", icon: Settings },
      { href: "/admin/audit", label: t("nav.audit_logs"), icon: FileText },
      { href: "/admin/analytics", label: t("nav.analytics"), icon: BarChart3 },
      { href: "/admin/profile", label: t("nav.profile"), icon: User },
    ],
  }[role] || [];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky md:self-start top-0 left-0 z-40 h-screen w-64 shrink-0 bg-slate-900 dark:bg-slate-950 dark:border-r dark:border-slate-800 text-slate-100 flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Logo / Header */}
          <div className="h-16 flex items-center px-6 border-b border-slate-800">
            <Link href="/" className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-brand flex items-center justify-center font-black text-white text-lg shadow-sm">
                S
              </div>
              <div>
                <span className="font-bold text-base tracking-tight text-white block">
                  Sahayog AI
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
                  Nepal Crisis Network
                </span>
              </div>
            </Link>
          </div>

          {/* User Role Badge Banner */}
          <div className="px-6 py-3.5 bg-slate-800/60 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium capitalize">
                {user.role} workspace
              </span>
              {user.role === "volunteer" && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                    user.approval_status === "approved"
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                  }`}
                >
                  {user.approval_status}
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-white truncate mt-0.5">
              {user.full_name}
            </p>
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-1 overflow-y-auto max-h-[calc(100vh-220px)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== `/${role}` && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "bg-brand-600 text-white shadow-sm"
                      : item.highlight
                      ? "bg-red-600/10 text-red-400 hover:bg-red-600/20 border border-red-500/20"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive
                        ? "text-white"
                        : item.highlight
                        ? "text-red-400"
                        : "text-slate-400"
                    }`}
                  />
                  <span className="flex-1 truncate">{item.label}</span>
                  {typeof item.badge === "number" && (
                    <span
                      aria-label={`${item.badge} pending`}
                      className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : item.badge > 0
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer / Logout */}
        <div className="p-4 border-t border-slate-800 space-y-1">
          {/* Quick Donate link for all roles */}
          <Link
            href="/donate"
            onClick={onClose}
            className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-emerald-400 hover:bg-emerald-950/40 hover:text-emerald-300 transition border border-emerald-500/20 bg-emerald-500/5 mb-2"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Donate to Relief Fund</span>
          </Link>
          <button
            onClick={() => {
              onClose();
              logout();
            }}
            className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-red-950/40 hover:text-red-400 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{t("nav.logout")}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
