"use client";

import React from "react";
import { Flame, AlertTriangle, Clock, CheckCircle2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function Badge({
  children,
  variant = "brand",
  size = "md",
  className = "",
  ...props
}) {
  const variants = {
    brand:
      "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-950/70 dark:text-brand-300 dark:border-brand-800",
    success:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
    warning:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
    danger:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800",
    info:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
    neutral:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    // Severity variants (incident severity/priority only)
    critical:
      "bg-red-50 text-red-700 border-red-300 dark:bg-red-950/80 dark:text-red-300 dark:border-red-800",
    high:
      "bg-orange-50 text-orange-700 border-orange-300 dark:bg-orange-950/80 dark:text-orange-300 dark:border-orange-800",
    medium:
      "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800",
    low:
      "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-[10px]",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-xs sm:text-sm font-semibold",
  };

  return (
    <span
      className={`inline-flex items-center font-medium border rounded-full ${
        variants[variant] || variants.brand
      } ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}

/**
 * Accessible Priority Badge:
 * Always combines an explicit Icon + Human-Readable Text Label + High-Contrast Color.
 */
export function PriorityBadge({
  priority = "medium",
  score = null,
  size = "md",
  className = "",
  showScore = false,
}) {
  const { language } = useI18n();
  const normalized = (priority || "medium").toLowerCase();

  const configs = {
    critical: {
      labelEn: "Critical Priority",
      labelNe: "अत्यधिक गम्भीर",
      icon: Flame,
      classes:
        "bg-red-50 text-red-700 border-red-300 dark:bg-red-950/80 dark:text-red-300 dark:border-red-800",
      iconClasses: "text-red-600 dark:text-red-400",
    },
    high: {
      labelEn: "High Priority",
      labelNe: "उच्च प्राथमिकता",
      icon: AlertTriangle,
      classes:
        "bg-orange-50 text-orange-700 border-orange-300 dark:bg-orange-950/80 dark:text-orange-300 dark:border-orange-800",
      iconClasses: "text-orange-600 dark:text-orange-400",
    },
    medium: {
      labelEn: "Medium Priority",
      labelNe: "मध्यम प्राथमिकता",
      icon: Clock,
      classes:
        "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800",
      iconClasses: "text-amber-700 dark:text-amber-400",
    },
    low: {
      labelEn: "Low Priority",
      labelNe: "सामान्य प्राथमिकता",
      icon: CheckCircle2,
      classes:
        "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800",
      iconClasses: "text-emerald-600 dark:text-emerald-400",
    },
  };

  const current = configs[normalized] || configs.medium;
  const Icon = current.icon;
  const label = language === "ne" ? current.labelNe : current.labelEn;

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[10px] space-x-1",
    md: "px-2.5 py-1 text-xs space-x-1.5",
    lg: "px-3 py-1.5 text-xs sm:text-sm font-semibold space-x-1.5",
  }[size] || "px-2.5 py-1 text-xs space-x-1.5";

  const iconSizes = {
    sm: "w-3 h-3",
    md: "w-3.5 h-3.5",
    lg: "w-4 h-4",
  }[size] || "w-3.5 h-3.5";

  return (
    <span
      role="status"
      aria-label={`Crisis Priority: ${label}${score !== null ? ` (Score ${score})` : ""}`}
      className={`inline-flex items-center font-bold border rounded-full uppercase tracking-wider ${current.classes} ${sizeClasses} ${className}`}
    >
      <Icon className={`${iconSizes} ${current.iconClasses} flex-shrink-0`} aria-hidden="true" />
      <span>{label}</span>
      {showScore && score !== null && (
        <span className="font-mono text-[10px] sm:text-xs opacity-75">
          ({score.toFixed ? score.toFixed(1) : score})
        </span>
      )}
    </span>
  );
}

export default Badge;
