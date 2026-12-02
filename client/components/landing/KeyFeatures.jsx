"use client";

import React, { useState } from "react";
import { useI18n } from "@/lib/i18n";
import {
  BrainCircuit,
  GitMerge,
  Truck,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

export default function KeyFeatures() {
  const { t } = useI18n();
  const [expandedCard, setExpandedCard] = useState(null);

  const toggleCard = (id) => {
    setExpandedCard((prev) => (prev === id ? null : id));
  };

  const features = [
    {
      id: "structuring",
      icon: <BrainCircuit className="w-6 h-6 text-brand-600 dark:text-brand-400" />,
      tag: "Natural Language AI",
      tagColor: "bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800",
      title: t("landing.feat1_title"),
      desc: t("landing.feat1_desc"),
      detail: t("landing.feat1_detail"),
      bullets: [
        "Nepali Devanagari & English crisis parsing",
        "Transparent extraction confidence score (0.0 to 1.0)",
        "Coordinators can inspect and override any extracted field",
      ],
    },
    {
      id: "scoring",
      icon: <GitMerge className="w-6 h-6 text-sky-600 dark:text-sky-400" />,
      tag: "Explainable Models",
      tagColor: "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
      title: t("landing.feat2_title"),
      desc: t("landing.feat2_desc"),
      detail: t("landing.feat2_detail"),
      bullets: [
        "Deterministic mathematical factor score S ∈ [0, 100]",
        "Haversine proximity (<1km) + character 3-gram text similarity",
        "Coordinators must review and confirm duplicate merges",
      ],
    },
    {
      id: "matching",
      icon: <Truck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
      tag: "Logistics Optimization",
      tagColor: "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
      title: t("landing.feat3_title"),
      desc: t("landing.feat3_desc"),
      detail: t("landing.feat3_detail"),
      bullets: [
        "Ranks available volunteers by distance, skills & vehicle type",
        "Suggests staging depots with sufficient unallocated stock",
        "End-to-end task tracking from dispatch to resolution",
      ],
    },
  ];

  return (
    <section
      id="features"
      className="py-14 sm:py-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800"
      aria-labelledby="features-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <span className="text-xs font-bold text-brand-600 dark:text-brand-400 tracking-wider uppercase">
            Architectural Pillars
          </span>
          <h2
            id="features-heading"
            className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white mt-1.5 tracking-tight"
          >
            {t("landing.features_title")}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
            {t("landing.features_subtitle")}
          </p>
        </div>

        {/* 3 Large Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {features.map((feat) => {
            const isExpanded = expandedCard === feat.id;
            return (
              <div
                key={feat.id}
                className="bg-slate-50/70 dark:bg-slate-800/50 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 transition-all duration-200 flex flex-col justify-between shadow-xs hover:shadow-md cursor-pointer group"
                onClick={() => toggleCard(feat.id)}
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 shadow-xs group-hover:scale-105 transition-transform">
                      {feat.icon}
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${feat.tagColor}`}>
                      {feat.tag}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
                    {feat.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
                    {feat.desc}
                  </p>

                  {/* Bullet points */}
                  <ul className="mt-4 space-y-2 border-t border-slate-200/60 dark:border-slate-700 pt-4 text-xs text-slate-700 dark:text-slate-300">
                    {feat.bullets.map((b, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Expandable Detail Section */}
                  {isExpanded && (
                    <div className="mt-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-brand-200/80 dark:border-brand-800 text-xs text-slate-600 dark:text-slate-300 animate-in fade-in duration-150">
                      <div className="flex items-center space-x-1.5 font-bold text-brand-900 dark:text-brand-300 mb-1">
                        <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        <span>System Architecture Detail</span>
                      </div>
                      <p className="leading-relaxed">{feat.detail}</p>
                    </div>
                  )}
                </div>

                <div className="pt-6 mt-4 border-t border-slate-200/60 dark:border-slate-700 flex items-center justify-between text-xs font-bold text-brand-600 dark:text-brand-400">
                  <span>{isExpanded ? "Collapse Details" : "Expand Details"}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
