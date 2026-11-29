"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import {
  Menu,
  X,
  Search,
  Bell,
  PhoneCall,
  User,
  LogOut,
  Shield,
  LifeBuoy,
  Radio,
  CheckSquare,
  AlertTriangle,
  MapPin,
  ExternalLink,
  ChevronDown,
  Check,
  CheckCheck,
  Clock,
  Sparkles,
  Command,
  Flame,
  Siren,
  Building2,
  FileText,
  Activity,
  Compass,
  Sliders,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme } from "@/lib/theme";

// Role-specific aesthetic and functional presets
const ROLE_CONFIG = {
  citizen: {
    label: "Citizen Portal",
    labelNe: "नागरिक सेवा",
    gradientTop: "from-sky-500 via-blue-600 to-indigo-600",
    badgeClass:
      "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800 ring-1 ring-sky-500/20",
    dotClass: "bg-sky-500",
    ringClass: "ring-sky-500",
    avatarBg: "bg-gradient-to-tr from-sky-600 to-blue-600",
    icon: LifeBuoy,
    searchPlaceholder: "Search reports, tracking ID (SG-xxxx), safety tips...",
    searchPlaceholderNe: "प्रतिवेदन, ट्र्याकिङ कोड (SG-xxxx), सुरक्षा उपाय खोज्नुहोस्...",
  },
  volunteer: {
    label: "Field Volunteer",
    labelNe: "स्वयंसेवक",
    gradientTop: "from-emerald-500 via-teal-500 to-cyan-600",
    badgeClass:
      "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 ring-1 ring-emerald-500/20",
    dotClass: "bg-emerald-500",
    ringClass: "ring-emerald-500",
    avatarBg: "bg-gradient-to-tr from-emerald-600 to-teal-600",
    icon: CheckSquare,
    searchPlaceholder: "Search assigned rescue tasks, locations, supplies...",
    searchPlaceholderNe: "खटाइएका कार्यहरू, स्थान, सामग्री खोज्नुहोस्...",
  },
  coordinator: {
    label: "Crisis Command",
    labelNe: "विपद् कमाण्ड",
    gradientTop: "from-indigo-600 via-purple-600 to-rose-600",
    badgeClass:
      "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800 ring-1 ring-indigo-500/20",
    dotClass: "bg-indigo-500",
    ringClass: "ring-indigo-500",
    avatarBg: "bg-gradient-to-tr from-indigo-600 to-purple-600",
    icon: Radio,
    searchPlaceholder: "Search incidents (INC-xxxx), triage priority, districts...",
    searchPlaceholderNe: "घटनाहरू (INC-xxxx), प्राथमिकता, जिल्ला खोज्नुहोस्...",
  },
  admin: {
    label: "System Admin",
    labelNe: "प्रशासक",
    gradientTop: "from-purple-600 via-fuchsia-600 to-pink-600",
    badgeClass:
      "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800 ring-1 ring-purple-500/20",
    dotClass: "bg-purple-500",
    ringClass: "ring-purple-500",
    avatarBg: "bg-gradient-to-tr from-purple-600 to-fuchsia-600",
    icon: Shield,
    searchPlaceholder: "Search users, audit ledger, engine settings...",
    searchPlaceholderNe: "प्रयोगकर्ता, अडिट लग, प्रणाली सेटिङ खोज्नुहोस्...",
  },
};

// Mock recent notifications for instant preview
const SAMPLE_NOTIFICATIONS = {
  citizen: [
    {
      id: "cn-1",
      title: "Report SG-9281 Verified",
      titleNe: "प्रतिवेदन SG-9281 प्रमाणित भयो",
      detail: "Field team deployed in Itahari Ward 4",
      time: "5m ago",
      type: "success",
      unread: true,
    },
    {
      id: "cn-2",
      title: "Monsoon Flash Flood Warning",
      titleNe: "मनसुन बाढीको पूर्वसूचना",
      detail: "Koshi Basin flow recorded above danger marker",
      time: "24m ago",
      type: "warning",
      unread: true,
    },
    {
      id: "cn-3",
      title: "Clean Water Point Activated",
      titleNe: "सफा पानी वितरण केन्द्र",
      detail: "Relief camp active at Dharan Stadium",
      time: "2h ago",
      type: "info",
      unread: false,
    },
  ],
  volunteer: [
    {
      id: "vn-1",
      title: "New Dispatch Assignment",
      titleNe: "नयाँ कार्य खटाइयो",
      detail: "Urgent medical supplies delivery to Ward 6",
      time: "3m ago",
      type: "danger",
      unread: true,
    },
    {
      id: "vn-2",
      title: "Coordinator Status Update",
      titleNe: "कमाण्डर अद्यावधिक",
      detail: "Sunsari highway route reopened for responders",
      time: "18m ago",
      type: "info",
      unread: true,
    },
    {
      id: "vn-3",
      title: "Task Verified Completed",
      titleNe: "कार्य सम्पन्न प्रमाणित",
      detail: "Relief pack delivered to 14 households",
      time: "1h ago",
      type: "success",
      unread: false,
    },
  ],
  coordinator: [
    {
      id: "co-1",
      title: "CRITICAL: Landslide in Sindhupalchok",
      titleNe: "आपतकालीन: सिन्धुपाल्चोकमा पहिरो",
      detail: "Priority score: 0.94 • 12 trapped residents",
      time: "Just now",
      type: "danger",
      unread: true,
    },
    {
      id: "co-2",
      title: "Duplicate Incident Detected",
      titleNe: "दोहोरिएको घटना पहिचान",
      detail: "AI flagged 3 similar flood reports in Morang",
      time: "12m ago",
      type: "warning",
      unread: true,
    },
    {
      id: "co-3",
      title: "Resource Pool Staging Updated",
      titleNe: "राहत सामग्री अद्यावधिक",
      detail: "150 inflatable boats added to Biratnagar depot",
      time: "45m ago",
      type: "info",
      unread: false,
    },
  ],
  admin: [
    {
      id: "ad-1",
      title: "Volunteer Registrations Pending",
      titleNe: "नयाँ स्वयंसेवक दर्ता बाँकी",
      detail: "4 field volunteers awaiting identity review",
      time: "8m ago",
      type: "warning",
      unread: true,
    },
    {
      id: "ad-2",
      title: "System Audit Ledger Synced",
      titleNe: "अडिट लेजर सिङ्क भयो",
      detail: "Immutable SHA-256 chain verified",
      time: "30m ago",
      type: "success",
      unread: false,
    },
    {
      id: "ad-3",
      title: "API Rate-Limit Alert",
      titleNe: "एपीआई दर-सीमा सतर्कता",
      detail: "Public endpoint throttling active for 2 IPs",
      time: "1h ago",
      type: "info",
      unread: false,
    },
  ],
};

export default function Navbar({ onToggleSidebar, title = "Sahayog AI" }) {
  const { user, logout } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();

  // State
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [onDuty, setOnDuty] = useState(true);
  const [copiedNum, setCopiedNum] = useState(null);
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);

  // Refs for outside click
  const userMenuRef = useRef(null);
  const notifRef = useRef(null);
  const searchInputRef = useRef(null);

  const role = user?.role || "citizen";
  const config = ROLE_CONFIG[role] || ROLE_CONFIG.citizen;
  const RoleIcon = config.icon;

  // Load volunteer duty state
  useEffect(() => {
    if (typeof window !== "undefined" && role === "volunteer") {
      const saved = localStorage.getItem("sahayog_volunteer_duty");
      if (saved !== null) {
        setOnDuty(saved === "true");
      }
    }
  }, [role]);

  // Load role notifications
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    let isMounted = true;
    async function loadNotifications() {
      try {
        const res = await api.get("/notifications?limit=10");
        const items = Array.isArray(res) ? res : res.data || [];
        if (isMounted) {
          if (items.length > 0) {
            const normalized = items.map((n) => ({
              id: n.id,
              title: n.title,
              titleNe: n.title,
              detail: n.body,
              time: n.created_at
                ? new Date(n.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : "Just now",
              type: (n.type || "").toLowerCase().includes("weather")
                ? "warning"
                : (n.type || "").toLowerCase().includes("task")
                ? "danger"
                : "info",
              unread: !n.is_read,
              link: n.link,
            }));
            setNotifications(normalized);
          } else {
            const list = SAMPLE_NOTIFICATIONS[role] || SAMPLE_NOTIFICATIONS.citizen;
            setNotifications(list);
          }
        }
      } catch (err) {
        if (isMounted) {
          const list = SAMPLE_NOTIFICATIONS[role] || SAMPLE_NOTIFICATIONS.citizen;
          setNotifications(list);
        }
      }
    }
    loadNotifications();
    const interval = setInterval(loadNotifications, 25000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [user, role]);

  const handleNotificationClick = async (item) => {
    if (item.unread && item.id && !String(item.id).startsWith("cn-") && !String(item.id).startsWith("vn-") && !String(item.id).startsWith("cr-") && !String(item.id).startsWith("ad-")) {
      try {
        await api.post(`/notifications/${item.id}/read`);
      } catch (e) {
        // ignore
      }
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
    );
    setShowNotifications(false);
    if (item.link) {
      router.push(item.link);
    } else {
      router.push(`/${role}/notifications`);
    }
  };

  // Toggle volunteer duty
  const toggleDuty = () => {
    const next = !onDuty;
    setOnDuty(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("sahayog_volunteer_duty", String(next));
    }
  };

  // Keyboard shortcut (Ctrl+K or Cmd+K) to open search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowSearchModal((prev) => !prev);
      }
      if (e.key === "Escape") {
        setShowUserMenu(false);
        setShowNotifications(false);
        setShowEmergencyModal(false);
        setShowSearchModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle Search Submission
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setShowSearchModal(false);

    // If query looks like a report tracking code (e.g. SG-xxx or INC-xxx)
    if (/^SG-/i.test(query)) {
      router.push(`/citizen/track?id=${encodeURIComponent(query)}`);
      return;
    }
    if (/^INC-/i.test(query)) {
      router.push(`/coordinator/incidents?q=${encodeURIComponent(query)}`);
      return;
    }

    // Role-based search redirection
    if (role === "coordinator") {
      router.push(`/coordinator/incidents?q=${encodeURIComponent(query)}`);
    } else if (role === "volunteer") {
      router.push(`/volunteer?q=${encodeURIComponent(query)}`);
    } else if (role === "admin") {
      router.push(`/admin/audit?q=${encodeURIComponent(query)}`);
    } else {
      router.push(`/citizen/reports?q=${encodeURIComponent(query)}`);
    }
  };

  // Copy emergency number
  const handleCopy = (num) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(num);
      setCopiedNum(num);
      setTimeout(() => setCopiedNum(null), 2000);
    }
  };

  // Mark all notifications read
  const markAllRead = async () => {
    try {
      await api.post("/notifications/read-all");
    } catch (e) {
      // ignore
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const unreadCount = notifications.filter((n) => n.unread).length;
  const displayedNotifications = filterUnreadOnly
    ? notifications.filter((n) => n.unread)
    : notifications;

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(0,0,0,0.05)] dark:shadow-[0_1px_3px_0_rgba(0,0,0,0.3)] h-16 flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 md:px-8">
        {/* 2px Top Accent Glow Strip anchored inside sticky header */}
        <div
          className={`pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${config.gradientTop} transition-all duration-300`}
        />

        {/* ================= LEFT SECTION: Navigation & Clean Single-Line Header ================= */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            onClick={onToggleSidebar}
            className="md:hidden min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 shrink-0"
            aria-label="Toggle navigation sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Clean Unified Brand / Role / Title Baseline */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {/* Role Capsule Badge */}
            <span
              className={`hidden sm:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-bold border shadow-2xs shrink-0 ${config.badgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass} animate-pulse`} />
              <RoleIcon className="w-3.5 h-3.5" />
              <span>{locale === "ne" ? config.labelNe : config.label}</span>
            </span>

            <span className="hidden sm:inline text-slate-300 dark:text-slate-700 font-light shrink-0">|</span>

            {/* Page Title */}
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
              {title}
            </h1>
          </div>
        </div>

        {/* ================= CENTER SECTION: Spotlight Search Pill ================= */}
        <div className="hidden xl:flex items-center max-w-sm 2xl:max-w-md w-full mx-2">
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className="w-full min-h-[40px] flex items-center justify-between bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/90 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-full px-4 py-1.5 text-xs text-slate-500 dark:text-slate-400 shadow-2xs transition-all text-left group"
          >
            <div className="flex items-center space-x-2.5 truncate">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors shrink-0" />
              <span className="truncate text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200 transition-colors font-medium">
                {locale === "ne" ? config.searchPlaceholderNe : config.searchPlaceholder}
              </span>
            </div>
            <div className="inline-flex items-center space-x-0.5 px-2 py-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-[10px] font-bold text-slate-500 dark:text-slate-400 shadow-2xs font-mono shrink-0 ml-2">
              <Command className="w-2.5 h-2.5 mr-0.5 text-slate-400 dark:text-slate-500" />
              <span>K</span>
            </div>
          </button>
        </div>

        {/* ================= RIGHT SECTION: High-Priority Controls ================= */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Compact Search Button (< xl) */}
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className="xl:hidden min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Open search dialog"
            title="Search (Ctrl+K)"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* 1. PRIMARY ROLE ACTION */}
          {/* Citizen: + Report Crisis */}
          {role === "citizen" && (
            <Link
              href="/citizen/report"
              className="inline-flex items-center space-x-1.5 min-h-[44px] px-2.5 sm:px-3.5 py-2 bg-gradient-to-r from-red-600 via-rose-600 to-red-600 hover:from-red-700 hover:to-rose-700 text-white text-xs font-black rounded-xl shadow-xs hover:shadow-md transition-all transform active:scale-95 group whitespace-nowrap"
            >
              <AlertTriangle className="w-3.5 h-3.5 animate-pulse text-amber-200 shrink-0" />
              <span className="hidden sm:inline">
                {locale === "ne" ? "+ रिपोर्ट गर्नुहोस्" : "+ Report Crisis"}
              </span>
              <span className="sm:hidden">{locale === "ne" ? "रिपोर्ट" : "Report"}</span>
            </Link>
          )}

          {/* Volunteer: Interactive Duty Switch */}
          {role === "volunteer" && (
            <button
              onClick={toggleDuty}
              className={`hidden md:inline-flex items-center space-x-2 min-h-[44px] px-3 py-1.5 text-xs font-bold rounded-xl border transition-all shadow-2xs whitespace-nowrap ${
                onDuty
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
              title="Click to toggle dispatch availability status"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  onDuty ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                }`}
              />
              <span>
                {onDuty
                  ? locale === "ne"
                    ? "उपलब्ध (Ready)"
                    : "Ready (On Duty)"
                  : locale === "ne"
                  ? "निष्क्रिय (Off Duty)"
                  : "Off Duty"}
              </span>
            </button>
          )}

          {/* Coordinator: Live Ops Telemetry */}
          {role === "coordinator" && (
            <Link
              href="/coordinator/incidents"
              className="hidden md:inline-flex items-center space-x-2 min-h-[44px] px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 text-xs font-bold rounded-xl transition shadow-2xs whitespace-nowrap"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              <span>{locale === "ne" ? "२६ सक्रिय घटना" : "26 Active Ops"}</span>
            </Link>
          )}

          {/* Admin: Operational Status */}
          {role === "admin" && (
            <Link
              href="/admin/audit"
              className="hidden md:inline-flex items-center space-x-1.5 min-h-[44px] px-3 py-1.5 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-300 text-xs font-bold rounded-xl transition shadow-2xs whitespace-nowrap"
            >
              <Activity className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 animate-pulse" />
              <span>{locale === "ne" ? "प्रणाली: सक्रिय" : "System: 100% OK"}</span>
            </Link>
          )}

          {/* 2. EMERGENCY HOTLINE BUTTON */}
          <button
            onClick={() => setShowEmergencyModal(true)}
            className="inline-flex items-center justify-center space-x-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 py-1.5 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 text-xs font-bold rounded-xl border border-red-200/90 dark:border-red-900/80 transition shadow-2xs group whitespace-nowrap"
            title="Nepal Emergency Hotlines: 100 Police • 101 Fire • 102 Ambulance"
            aria-label="Open Nepal Emergency Hotlines"
          >
            <PhoneCall className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-red-600 dark:text-red-400 group-hover:animate-bounce shrink-0" />
            <span className="hidden 2xl:inline font-mono font-black text-red-800 dark:text-red-200">
              100 | 101 | 102
            </span>
            <span className="2xl:hidden hidden lg:inline">
              {locale === "ne" ? "आपतकालीन" : "Hotlines"}
            </span>
          </button>

          {/* 3. LANGUAGE TOGGLE (hidden on xs mobile, accessible inside menu on <sm) */}
          <div className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-bold shadow-2xs min-h-[44px]">
            <button
              onClick={() => setLocale("en")}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                locale === "en"
                  ? "bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-xs font-extrabold"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLocale("ne")}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                locale === "ne"
                  ? "bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-xs font-extrabold"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              नेपा
            </button>
          </div>

          {/* 3b. DARK MODE TOGGLE */}
          <button
            onClick={toggleTheme}
            className={`${
              user ? "hidden sm:flex" : "flex"
            } p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition min-h-[44px] min-w-[44px] items-center justify-center focus:outline-none`}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle dark mode"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            )}
          </button>

          {/* 4. NOTIFICATION BELL */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none"
              aria-label="View notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-black text-white shadow-xs animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Menu */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/90 dark:border-slate-800 py-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center space-x-2">
                    <h3 className="font-black text-sm text-slate-900 dark:text-white">
                      {locale === "ne" ? "सूचना तथा सतर्कता" : "Notifications"}
                    </h3>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 text-[10px] font-bold rounded-full">
                        {unreadCount} unread
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setFilterUnreadOnly(!filterUnreadOnly)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition ${
                        filterUnreadOnly
                          ? "bg-brand-600 text-white"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white bg-slate-100 dark:bg-slate-800"
                      }`}
                    >
                      {filterUnreadOnly ? "Show All" : "Unread"}
                    </button>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 transition flex items-center space-x-1"
                        title="Mark all notifications as read"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                  {displayedNotifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500">
                      No notifications to display
                    </div>
                  ) : (
                    displayedNotifications.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleNotificationClick(item)}
                        className={`px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition cursor-pointer flex items-start space-x-3 ${
                          item.unread ? "bg-brand-50/25 dark:bg-brand-950/20" : ""
                        }`}
                      >
                        <span
                          className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                            item.type === "danger"
                              ? "bg-red-500"
                              : item.type === "warning"
                              ? "bg-amber-500"
                              : item.type === "success"
                              ? "bg-emerald-500"
                              : "bg-sky-500"
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {locale === "ne" ? item.titleNe || item.title : item.title}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                            {item.detail}
                          </p>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 block font-mono">
                            {item.time}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 rounded-b-3xl">
                  <Link
                    href={`/${role}/notifications`}
                    onClick={() => setShowNotifications(false)}
                    className="w-full py-2 text-center text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 hover:bg-white dark:hover:bg-slate-800 rounded-xl border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition block shadow-2xs"
                  >
                    {locale === "ne"
                      ? "सबै सूचनाहरू हेर्नुहोस् →"
                      : "Open Notification Center →"}
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* 5. USER AVATAR & DROPDOWN */}
          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-2 min-h-[44px] min-w-[44px] justify-center p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all focus:outline-none"
                aria-expanded={showUserMenu}
                aria-label="User account menu"
              >
                <div
                  className={`w-8 h-8 rounded-full ${config.avatarBg} text-white flex items-center justify-center font-black text-xs ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 ${config.ringClass} shadow-xs shrink-0`}
                >
                  {user.full_name?.charAt(0).toUpperCase() || "U"}
                </div>
                <div className="hidden xl:flex flex-col text-left pr-1">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate max-w-[105px] leading-tight">
                    {user.full_name}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold tracking-wide">
                    {user.role}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 hidden xl:block" />
              </button>

              {/* User Dropdown */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/90 dark:border-slate-800 py-2 z-50 text-sm animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                    <p className="font-black text-slate-900 dark:text-white truncate text-sm">
                      {user.full_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                    <div className="mt-2 flex items-center space-x-1.5">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-black rounded-md uppercase border ${config.badgeClass}`}
                      >
                        {user.role}
                      </span>
                      {user.role === "volunteer" && user.approval_status && (
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase ${
                            user.approval_status === "approved"
                              ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                              : "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          {user.approval_status}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Mobile-only quick Language & Theme row */}
                  <div className="sm:hidden px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-bold">
                      <button
                        onClick={() => setLocale("en")}
                        className={`px-2 py-1 rounded-md transition-all ${
                          locale === "en"
                            ? "bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-xs font-extrabold"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        EN
                      </button>
                      <button
                        onClick={() => setLocale("ne")}
                        className={`px-2 py-1 rounded-md transition-all ${
                          locale === "ne"
                            ? "bg-white dark:bg-slate-700 text-brand-700 dark:text-brand-300 shadow-xs font-extrabold"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        नेपा
                      </button>
                    </div>
                    <button
                      onClick={toggleTheme}
                      className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
                    >
                      {isDark ? (
                        <>
                          <Sun className="w-3.5 h-3.5 text-amber-400" />
                          <span>Light</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-3.5 h-3.5 text-slate-600" />
                          <span>Dark</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="py-1">
                    <Link
                      href={`/${user.role}/profile`}
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center space-x-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-brand-600 dark:hover:text-brand-400 transition"
                    >
                      <User className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      <span>{t("nav.profile") || "My Profile"}</span>
                    </Link>

                    <Link
                      href={`/${user.role}/notifications`}
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center space-x-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-brand-600 dark:hover:text-brand-400 transition"
                    >
                      <Bell className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      <span>{t("nav.notifications") || "Notifications"}</span>
                    </Link>

                    <Link
                      href="/"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center space-x-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-brand-600 dark:hover:text-brand-400 transition"
                    >
                      <ExternalLink className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      <span>
                        {locale === "ne" ? "गृहपृष्ठ (सार्वजनिक)" : "Public Landing Page"}
                      </span>
                    </Link>
                  </div>

                  <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        logout();
                      }}
                      className="w-full flex items-center space-x-2.5 px-4 py-2.5 text-xs font-black text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 text-left transition"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t("nav.logout") || "Log Out"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center min-h-[44px] px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-xs transition whitespace-nowrap"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {/* ================= MODAL 1: SEARCH / COMMAND PALETTE ================= */}
      {showSearchModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSearchModal(false);
          }}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <form onSubmit={handleSearchSubmit} className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center space-x-3">
              <Search className="w-5 h-5 text-brand-600 dark:text-brand-400 shrink-0" />
              <input
                ref={searchInputRef}
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={locale === "ne" ? config.searchPlaceholderNe : config.searchPlaceholder}
                className="w-full text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none bg-transparent font-medium"
              />
              <button
                type="button"
                onClick={() => setShowSearchModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="Close search modal"
              >
                <X className="w-4 h-4" />
              </button>
            </form>

            <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between px-4">
              <span className="font-bold text-slate-700 dark:text-slate-300">Quick Navigation Suggestions:</span>
              <span className="font-mono text-[10px] bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold shadow-2xs">
                Press Enter ↵
              </span>
            </div>

            <div className="p-3 space-y-1 max-h-80 overflow-y-auto">
              {role === "citizen" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/citizen/report");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-red-50 dark:hover:bg-red-950/40 text-xs text-red-900 dark:text-red-300 font-bold transition group"
                  >
                    <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Report a New Crisis Incident</p>
                      <p className="text-[11px] text-red-600 dark:text-red-400/80 font-normal">Lodge distress report for rapid AI extraction & response</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/citizen/track");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Compass className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Track Report by Reference ID (SG-xxxx)</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Look up live triage verification & volunteer dispatch status</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/citizen/alerts");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Browse Community Safety Bulletins</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Regional flood forecasts and landslide risk warnings</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/citizen/resources");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <LifeBuoy className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Find Safe Shelters & Water Points</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Verified community relief hubs across districts</p>
                    </div>
                  </button>
                </>
              )}

              {role === "volunteer" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/volunteer/map");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Open Volunteer Mission Task Map</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Spatial view of all active field directives</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/volunteer");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <CheckSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">View Assigned Field Directives</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Update task progress, log evidence & request supplies</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/volunteer/history");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Inspect Mission History & Logs</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Past completed assignments and service record</p>
                    </div>
                  </button>
                </>
              )}

              {role === "coordinator" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/coordinator/incidents");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">All Active Incidents & Priority Queue</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Filter by severity, district, and AI priority score</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/coordinator/resources");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Manage Disaster Relief Staging Depots</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Inventory tracking, boat staging, and medical reserves</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/coordinator/analytics");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Situation Room & Predictive Metrics</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Real-time incident response latency and resolution rates</p>
                    </div>
                  </button>
                </>
              )}

              {role === "admin" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/admin/reports");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Master Incident Reports Oversight</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Audit-ready CSV export and compliance tracking</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/admin/users");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">User Management & Volunteer Approvals</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Review credential submissions and role assignments</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/admin/settings");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Sliders className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">System Governance & Engine Configuration</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Tune duplicate detection radius, AI thresholds, rate limits</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      router.push("/admin/audit");
                    }}
                    className="w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 font-bold transition"
                  >
                    <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="leading-tight">Inspect Security & Event Audit Logs</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">Immutable SHA-256 ledger of all crisis actions</p>
                    </div>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: OFFICIAL EMERGENCY HOTLINES ================= */}
      {showEmergencyModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEmergencyModal(false);
          }}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl relative border border-red-100 dark:border-red-900/50 animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setShowEmergencyModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Close hotline modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3.5 mb-4 pr-10">
              <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/80 text-red-600 dark:text-red-400 flex items-center justify-center shadow-xs shrink-0">
                <Siren className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                  {locale === "ne" ? "नेपाल आपतकालीन सम्पर्क" : "Nepal Emergency Hotlines"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {locale === "ne" ? "२४ घण्टा निःशुल्क सरकारी सेवा" : "24/7 Official Toll-Free Services"}
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-800/60 rounded-2xl text-xs text-amber-950 dark:text-amber-200 mb-5 leading-relaxed">
              <strong>{locale === "ne" ? "महत्वपूर्ण सूचना:" : "Critical Public Safety Notice:"}</strong>{" "}
              {locale === "ne"
                ? "जीवन जोखिममा परेको अवस्थामा सर्वप्रथम स्थानीय सरकारी उद्धारकर्तालाई सम्पर्क गर्नुहोस्। सहयोग एआई समन्वयमा मद्दत गर्दछ, सरकारी उद्धारकर्ताको विकल्प होइन।"
                : "In life-threatening emergencies, dial official responders immediately. Sahayog AI supports coordination; it does not replace official dispatch."}
            </div>

            {/* The 3 Verified Official Nepal Hotlines */}
            <div className="space-y-3">
              {/* Nepal Police: 100 */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <p className="font-bold text-slate-900 dark:text-white text-sm">
                      {locale === "ne" ? "नेपाल प्रहरी" : "Nepal Police"}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {locale === "ne" ? "शान्ति सुरक्षा तथा उद्धार कमाण्ड" : "Law enforcement & rescue command"}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleCopy("100")}
                    className="min-h-[40px] px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-white dark:hover:bg-slate-800 text-xs font-bold border border-transparent hover:border-slate-200 dark:hover:border-slate-700 shadow-2xs"
                    title="Copy number"
                  >
                    {copiedNum === "100" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : "Copy"}
                  </button>
                  <a
                    href="tel:100"
                    className="min-h-[40px] inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-mono font-black text-sm rounded-xl shadow-xs transition"
                  >
                    100
                  </a>
                </div>
              </div>

              {/* Fire Service: 101 */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-700 hover:bg-orange-50/30 dark:hover:bg-orange-950/30 transition">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <Flame className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    <p className="font-bold text-slate-900 dark:text-white text-sm">
                      {locale === "ne" ? "दमकल (अग्निनियन्त्रण)" : "Fire Service / Damkal"}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {locale === "ne" ? "आगलागी नियन्त्रण तथा संरचना उद्धार" : "Firefighting & structural collapse rescue"}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleCopy("101")}
                    className="min-h-[40px] px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-white dark:hover:bg-slate-800 text-xs font-bold border border-transparent hover:border-slate-200 dark:hover:border-slate-700 shadow-2xs"
                    title="Copy number"
                  >
                    {copiedNum === "101" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : "Copy"}
                  </button>
                  <a
                    href="tel:101"
                    className="min-h-[40px] inline-flex items-center px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-mono font-black text-sm rounded-xl shadow-xs transition"
                  >
                    101
                  </a>
                </div>
              </div>

              {/* Ambulance: 102 */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/30 transition">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <LifeBuoy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <p className="font-bold text-slate-900 dark:text-white text-sm">
                      {locale === "ne" ? "एम्बुलेन्स सेवा" : "Emergency Ambulance"}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {locale === "ne" ? "नेपाल रेडक्रस तथा स्वास्थ्य सेवा" : "Red Cross & emergency medical transport"}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleCopy("102")}
                    className="min-h-[40px] px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-white dark:hover:bg-slate-800 text-xs font-bold border border-transparent hover:border-slate-200 dark:hover:border-slate-700 shadow-2xs"
                    title="Copy number"
                  >
                    {copiedNum === "102" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : "Copy"}
                  </button>
                  <a
                    href="tel:102"
                    className="min-h-[40px] inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-mono font-black text-sm rounded-xl shadow-xs transition"
                  >
                    102
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-6 text-center">
              <button
                onClick={() => setShowEmergencyModal(false)}
                className="w-full min-h-[44px] py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition"
              >
                {locale === "ne" ? "बन्द गर्नुहोस्" : "Dismiss"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
