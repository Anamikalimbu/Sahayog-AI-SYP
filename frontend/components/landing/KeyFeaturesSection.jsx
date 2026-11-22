"use client";

import React from "react";
import { Sparkles, GitMerge, MapPinCheck, CheckCircle2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function KeyFeaturesSection() {
  const { t } = useI18n();

  const features = [
    {
      title: t("key_features.feat1_title"),
      desc: t("key_features.feat1_desc"),
      icon: Sparkles,
      color: "bg-purple-50 text-purple-700 border-purple-200",
      benefits: [
        "Normalizes Nepali & regional dialects",
        "Extracts location landmarks & victim counts",
        "Coordinators review & edit every field",
      ],
    },
    {
      title: t("key_features.feat2_title"),
      desc: t("key_features.feat2_desc"),
      icon: GitMerge,
      color: "bg-blue-50 text-blue-700 border-blue-200",
      benefits: [
        "Transparent confidence score indicators",
        "Geographic & temporal cluster analysis",
        "Prevents duplicate field dispatch",
      ],
    },
    {
      title: t("key_features.feat3_title"),
      desc: t("key_features.feat3_desc"),
      icon: MapPinCheck,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      benefits: [
        "Proximity-based responder matching",
        "Volunteer skill & equipment filtering",
        "Live inventory synchronization",
      ],
    },
  ];

  return (
    <section id="features" className="scroll-mt-20 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-crimson-600 bg-crimson-50 px-2.5 py-1 rounded-full border border-crimson-200">
          Features
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {t("key_features.section_title")}
        </h2>
        <p className="text-sm text-slate-600">
          Engineered for high-stakes coordination in challenging topographical terrain
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {features.map((feat) => {
          const Icon = feat.icon;
          return (
            <div
              key={feat.title}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className={`w-12 h-12 rounded-xl border ${feat.color} flex items-center justify-center`}>
                  <Icon className="w-6 h-6" />
                </div>

                <h3 className="text-lg font-bold text-slate-900">
                  {feat.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {feat.desc}
                </p>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  {feat.benefits.map((b) => (
                    <div key={b} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
