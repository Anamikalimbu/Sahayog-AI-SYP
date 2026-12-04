"use client";

import React, { useRef } from "react";
import { UserCheck, HeartHandshake, Check, Info } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function RoleSelector({
  role,
  onChange,
  disabled = false,
}) {
  const { t } = useI18n();
  const citizenRef = useRef(null);
  const volunteerRef = useRef(null);

  const options = [
    {
      value: "citizen",
      ref: citizenRef,
      icon: UserCheck,
      title: t("auth.citizen_role"),
      desc: t("auth.citizen_desc"),
    },
    {
      value: "volunteer",
      ref: volunteerRef,
      icon: HeartHandshake,
      title: t("auth.volunteer_role"),
      desc: t("auth.volunteer_desc"),
    },
  ];

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (
      e.key === "ArrowRight" ||
      e.key === "ArrowDown" ||
      e.key === "ArrowLeft" ||
      e.key === "ArrowUp"
    ) {
      e.preventDefault();
      const nextRole = role === "citizen" ? "volunteer" : "citizen";
      onChange(nextRole);
      if (nextRole === "citizen") citizenRef.current?.focus();
      else volunteerRef.current?.focus();
    }
  };

  return (
    <div>
      <span
        id="role-group-label"
        className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2"
      >
        {t("auth.role")}
      </span>

      <div
        role="radiogroup"
        aria-labelledby="role-group-label"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const isSelected = role === opt.value;
          return (
            <button
              key={opt.value}
              ref={opt.ref}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(opt.value)}
              onKeyDown={handleKeyDown}
              className={`relative min-h-[44px] p-3.5 rounded-xl border text-left transition flex items-start space-x-3 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60 disabled:cursor-not-allowed ${
                isSelected
                  ? "border-brand-600 dark:border-brand-500 bg-brand-50 dark:bg-brand-950/40 ring-1 ring-brand-600/20"
                  : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/50"
              }`}
            >
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  isSelected
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="min-w-0 pr-5">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 block break-words">
                  {opt.title}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 leading-snug break-words">
                  {opt.desc}
                </span>
              </div>

              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-3 right-3 w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center"
                >
                  <Check className="w-3 h-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-start space-x-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <Info className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
        <span className="leading-snug break-words">{t("auth.org_role_note")}</span>
      </div>
    </div>
  );
}
