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
      icon: <BrainCircuit className="w-6 h-6 text-brand-600" />,
      tag: "Natural Language AI",
      tagColor: "bg-brand-50 text-brand-700 border-brand-200",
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
      icon: <GitMerge className="w-6 h-6 text-purple-600" />,
      tag: "Explainable Models",
      tagColor: "bg-purple-50 text-purple-700 border-purple-200",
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
      icon: <Truck className="w-6 h-6 text-emerald-600" />,
      tag: "Logistics Optimization",
      tagColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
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
      className="py-14 sm:py-20 bg-white border-b border-slate-200"
      aria-labelledby="features-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <span className="text-xs font-bold text-brand-600 tracking-wider uppercase">
            Architectural Pillars
          </span>
          <h2
            id="features-heading"
            className="text-2xl sm:text-4xl font-black text-slate-950 mt-1.5 tracking-tight"
          >
            {t("landing.features_title")}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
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
                className="bg-slate-50/70 rounded-3xl p-6 sm:p-8 border border-slate-200 hover:border-brand-300 transition-all duration-200 flex flex-col justify-between shadow-xs hover:shadow-md cursor-pointer group"
                onClick={() => toggleCard(feat.id)}
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-xs group-hover:scale-105 transition-transform">
                      {feat.icon}
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${feat.tagColor}`}>
                      {feat.tag}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
                    {feat.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
                    {feat.desc}
                  </p>

                  {/* Bullet points */}
                  <ul className="mt-4 space-y-2 border-t border-slate-200/60 pt-4 text-xs text-slate-700">
                    {feat.bullets.map((b, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Expandable Detail Section */}
                  {isExpanded && (
                    <div className="mt-4 p-4 rounded-2xl bg-white border border-brand-200/80 text-xs text-slate-600 animate-in fade-in duration-150">
                      <div className="flex items-center space-x-1.5 font-bold text-brand-900 mb-1">
                        <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                        <span>System Architecture Detail</span>
                      </div>
                      <p className="leading-relaxed">{feat.detail}</p>
                    </div>
                  )}
                </div>

                <div className="pt-6 mt-4 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-brand-600">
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
