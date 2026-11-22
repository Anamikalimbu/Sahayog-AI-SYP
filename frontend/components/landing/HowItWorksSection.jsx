"use client";

import React from "react";
import { FileText, Cpu, CheckCheck, Truck, ShieldAlert } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function HowItWorksSection() {
  const { t } = useI18n();

  const steps = [
    {
      num: "01",
      icon: FileText,
      title: t("how_it_works.step1_title"),
      desc: t("how_it_works.step1_desc"),
      color: "bg-blue-600 text-white",
    },
    {
      num: "02",
      icon: Cpu,
      title: t("how_it_works.step2_title"),
      desc: t("how_it_works.step2_desc"),
      color: "bg-purple-600 text-white",
    },
    {
      num: "03",
      icon: CheckCheck,
      title: t("how_it_works.step3_title"),
      desc: t("how_it_works.step3_desc"),
      color: "bg-emerald-600 text-white",
    },
    {
      num: "04",
      icon: Truck,
      title: t("how_it_works.step4_title"),
      desc: t("how_it_works.step4_desc"),
      color: "bg-amber-600 text-white",
    },
  ];

  return (
    <section id="how-it-works" className="scroll-mt-20 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-crimson-600 bg-crimson-50 px-2.5 py-1 rounded-full border border-crimson-200">
          Workflow
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {t("how_it_works.section_title")}
        </h2>
        <p className="text-sm text-slate-600">
          {t("how_it_works.section_subtitle")}
        </p>
      </div>

      {/* Steps Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div
              key={step.num}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition relative flex flex-col items-start"
            >
              <div className="w-full flex items-center justify-between mb-4">
                <span className="text-2xl font-black text-slate-200 font-mono">
                  {step.num}
                </span>
                <div className={`w-10 h-10 rounded-xl ${step.color} flex items-center justify-center shadow-sm`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <h3 className="text-base font-bold text-slate-900 mb-2">
                {step.title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed">
                {step.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Human-in-the-loop Callout Banner */}
      <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border-l-4 border-amber-500 p-4 rounded-r-xl flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 leading-relaxed">
          <strong className="text-slate-900 font-semibold">Strict Human-in-the-Loop Principle: </strong>
          Artificial Intelligence in Sahayog AI is strictly assistive. AI normalizes dialect variations and suggests duplicate clusters, but trained human coordinators make every operational verification and task dispatch decision.
        </div>
      </div>
    </section>
  );
}
