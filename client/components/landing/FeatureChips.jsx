"use client";

import React from "react";
import { useI18n } from "@/lib/i18n";
import { Clock, BellRing, HeartHandshake, Zap } from "lucide-react";

export default function FeatureChips() {
  const { t } = useI18n();

  const chips = [
    {
      icon: <Clock className="w-5 h-5 text-brand-600 dark:text-brand-400" />,
      bg: "bg-brand-50 dark:bg-brand-950/40 border-brand-200/80 dark:border-brand-800",
      title: t("landing.chips_monitoring"),
      desc: t("landing.chips_monitoring_desc"),
    },
    {
      icon: <BellRing className="w-5 h-5 text-amber-700 dark:text-amber-400" />,
      bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800",
      title: t("landing.chips_alerts"),
      desc: t("landing.chips_alerts_desc"),
    },
    {
      icon: <HeartHandshake className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800",
      title: t("landing.chips_support"),
      desc: t("landing.chips_support_desc"),
    },
    {
      icon: <Zap className="w-5 h-5 text-sky-600 dark:text-sky-400" />,
      bg: "bg-sky-50 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800",
      title: t("landing.chips_response"),
      desc: t("landing.chips_response_desc"),
    },
  ];

  return (
    <section className="py-8 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800" aria-label="Core Capabilities">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {chips.map((chip, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl border ${chip.bg} transition-all duration-150 hover:shadow-xs flex items-start space-x-3.5`}
            >
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 shadow-xs shrink-0 mt-0.5">
                {chip.icon}
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                  {chip.title}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {chip.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
