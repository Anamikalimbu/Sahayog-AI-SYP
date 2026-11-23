"use client";

import React from "react";
import { useI18n } from "@/lib/i18n";
import { Clock, BellRing, HeartHandshake, Zap } from "lucide-react";

export default function FeatureChips() {
  const { t } = useI18n();

  const chips = [
    {
      icon: <Clock className="w-5 h-5 text-brand-600" />,
      bg: "bg-brand-50 border-brand-200/80",
      title: t("landing.chips_monitoring"),
      desc: t("landing.chips_monitoring_desc"),
    },
    {
      icon: <BellRing className="w-5 h-5 text-amber-600" />,
      bg: "bg-amber-50 border-amber-200/80",
      title: t("landing.chips_alerts"),
      desc: t("landing.chips_alerts_desc"),
    },
    {
      icon: <HeartHandshake className="w-5 h-5 text-teal-600" />,
      bg: "bg-teal-50 border-teal-200/80",
      title: t("landing.chips_support"),
      desc: t("landing.chips_support_desc"),
    },
    {
      icon: <Zap className="w-5 h-5 text-indigo-600" />,
      bg: "bg-indigo-50 border-indigo-200/80",
      title: t("landing.chips_response"),
      desc: t("landing.chips_response_desc"),
    },
  ];

  return (
    <section className="py-8 bg-white border-b border-slate-200/80" aria-label="Core Capabilities">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {chips.map((chip, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl border ${chip.bg} transition-all duration-150 hover:shadow-xs flex items-start space-x-3.5`}
            >
              <div className="p-2.5 rounded-xl bg-white shadow-xs shrink-0 mt-0.5">
                {chip.icon}
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                  {chip.title}
                </h4>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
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
