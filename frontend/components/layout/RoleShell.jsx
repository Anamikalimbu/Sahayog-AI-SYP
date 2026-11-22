"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldAlert,
  Home,
  FileText,
  Clock,
  Bell,
  User,
  LogOut,
  MapPin,
  CheckSquare,
  Package,
  BarChart3,
  Settings,
  Users,
  Building2,
  FileSpreadsheet,
  History,
  Menu,
  X,
  Globe,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

const ROLE_MENUS = {
  citizen: [
    { label: "Dashboard", href: "/citizen", icon: Home },
    { label: "My Reports", href: "/citizen/reports", icon: FileText, placeholder: true },
    { label: "Track Status", href: "/citizen/track", icon: Clock, placeholder: true },
    { label: "Notifications", href: "/citizen/notifications", icon: Bell, placeholder: true },
    { label: "Profile", href: "/profile", icon: User },
  ],
  volunteer: [
    { label: "My Tasks", href: "/volunteer", icon: CheckSquare },
    { label: "Live Crisis Map", href: "/volunteer/map", icon: MapPin, placeholder: true },
    { label: "Task History", href: "/volunteer/history", icon: History, placeholder: true },
    { label: "Notifications", href: "/volunteer/notifications", icon: Bell, placeholder: true },
    { label: "Profile", href: "/profile", icon: User },
  ],
  coordinator: [
    { label: "Dashboard", href: "/coordinator", icon: Home },
    { label: "Incidents", href: "/coordinator/incidents", icon: FileText, placeholder: true },
    { label: "Tasks", href: "/coordinator/tasks", icon: CheckSquare, placeholder: true },
    { label: "Resources", href: "/coordinator/resources", icon: Package, placeholder: true },
    { label: "Analytics", href: "/coordinator/analytics", icon: BarChart3, placeholder: true },
    { label: "Settings", href: "/coordinator/settings", icon: Settings, placeholder: true },
  ],
  admin: [
    { label: "Admin Panel", href: "/admin", icon: Home },
    { label: "User Management", href: "/admin#users", icon: Users },
    { label: "Departments", href: "/admin#departments", icon: Building2 },
    { label: "Audit Logs", href: "/admin/audit-logs", icon: History },
    { label: "Analytics", href: "/admin#analytics", icon: BarChart3, placeholder: true },
    { label: "System Settings", href: "/admin#settings", icon: Settings, placeholder: true },
  ],
};

const ROLE_COLORS = {
  citizen: "bg-blue-100 text-blue-800 border-blue-200",
  volunteer: "bg-emerald-100 text-emerald-800 border-emerald-200",
  coordinator: "bg-purple-100 text-purple-800 border-purple-200",
  admin: "bg-crimson-100 text-crimson-800 border-crimson-200",
};

export default function RoleShell({ role, title, children }) {
  const { user, logout } = useAuth();
  const { locale, setLocale } = useI18n();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = ROLE_MENUS[role] || ROLE_MENUS.citizen;
  const roleBadgeStyle = ROLE_COLORS[role] || ROLE_COLORS.citizen;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 md:hidden backdrop-blur-sm"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-64 bg-slate-900 text-slate-300 flex flex-col transition-transform duration-200 ease-in-out md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-crimson-600 flex items-center justify-center text-white font-bold">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <span className="font-bold text-white text-base">
              Sahayog <span className="text-crimson-500">AI</span>
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-4 mx-3 my-3 bg-slate-800/60 rounded-xl border border-slate-700/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-white font-semibold flex-shrink-0">
            {user?.full_name ? user.full_name[0].toUpperCase() : "U"}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-white truncate">
              {user?.full_name || "Authorized User"}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${roleBadgeStyle}`}
              >
                {role}
              </span>
            </div>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? "bg-crimson-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="flex-1">{item.label}</span>
                {item.placeholder && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                    Soon
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-slate-800 space-y-1">
          <div className="flex items-center justify-between px-3 py-2 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" /> Language
            </span>
            <button
              onClick={() => setLocale(locale === "en" ? "ne" : "en")}
              className="text-xs font-semibold px-2 py-0.5 bg-slate-800 text-white rounded hover:bg-slate-700 transition"
            >
              {locale === "en" ? "नेपाली" : "English"}
            </button>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-950/30 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-slate-900">{title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-medium text-slate-600 hover:text-crimson-600 border border-slate-200 px-3 py-1.5 rounded-lg transition"
            >
              ← Public Portal
            </Link>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
