"use client";

import React from "react";
import { useI18n } from "@/lib/i18n";
import { FileEdit, BrainCircuit, UserCheck, Truck } from "lucide-react";

export default function HowItWorks() {
  const { t } = useI18n();

  const steps = [
    {
      number: "1",
      icon: <FileEdit className="w-5 h-5 text-brand-600 dark:text-brand-400" />,
      title: t("landing.step1_title"),
      desc: t("landing.step1_desc"),
    },
    {
      number: "2",
      icon: <BrainCircuit className="w-5 h-5 text-sky-600 dark:text-sky-400" />,
      title: t("landing.step2_title"),
      desc: t("landing.step2_desc"),
    },
    {
      number: "3",
      icon: <UserCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
      title: t("landing.step3_title"),
      desc: t("landing.step3_desc"),
    },
    {
      number: "4",
      icon: <Truck className="w-5 h-5 text-amber-700 dark:text-amber-400" />,
      title: t("landing.step4_title"),
      desc: t("landing.step4_desc"),
    },
  ];

  return (
    <section
      id="how-it-works"
      className="py-14 sm:py-20 bg-slate-50/70 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800"
      aria-labelledby="how-it-works-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <span className="text-xs font-bold text-brand-600 dark:text-brand-400 tracking-wider uppercase">
            Transparent Workflow
          </span>
          <h2
            id="how-it-works-heading"
            className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white mt-1.5 tracking-tight"
          >
            {t("landing.how_it_works_title")}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
            {t("landing.how_it_works_subtitle")}
          </p>
        </div>

        {/* 4 Connected Steps Grid */}
        <div className="relative">
          {/* Connecting line on desktop (horizontal) */}
          <div
            className="hidden lg:block absolute top-1/2 left-12 right-12 h-0.5 bg-slate-200 dark:bg-slate-800 -translate-y-8 pointer-events-none z-0"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 relative z-10">
            {steps.map((step, idx) => (
              <div
                key={step.number}
                className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow duration-200 flex flex-col justify-between"
              >
                <div>
                  {/* Step Number Circle + Icon */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/70 border border-brand-200/80 dark:border-brand-800 flex items-center justify-center font-black text-brand-700 dark:text-brand-300 text-lg shadow-xs">
                      {step.number}
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                      {step.icon}
                    </div>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Step 0{idx + 1} of 04
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
