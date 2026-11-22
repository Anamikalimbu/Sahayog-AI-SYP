"use client";

import React from "react";
import { ShieldCheck, Eye, Compass, Lock, GraduationCap, Building } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function AboutSection() {
  const { t } = useI18n();

  const principles = [
    {
      title: "Human in the Loop",
      desc: "AI never verifies, merges, or dispatches autonomously. Human coordinators hold complete operational authority.",
      icon: ShieldCheck,
      color: "text-blue-600 bg-blue-50 border-blue-200",
    },
    {
      title: "Explainable Intelligence",
      desc: "Every AI prediction displays confidence levels, detected keywords, and duplicate rationales openly.",
      icon: Eye,
      color: "text-purple-600 bg-purple-50 border-purple-200",
    },
    {
      title: "Complements First Responders",
      desc: "Designed to support and streamline, never replace, official municipal police, fire, and health services.",
      icon: Compass,
      color: "text-emerald-600 bg-emerald-50 border-emerald-200",
    },
    {
      title: "Minimal Data & Audit Trail",
      desc: "Zero unnecessary PII collection, fuzzed public coordinates, and append-only tamper-evident audit logs.",
      icon: Lock,
      color: "text-amber-600 bg-amber-50 border-amber-200",
    },
  ];

  return (
    <section id="about" className="scroll-mt-20 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Narrative */}
        <div className="lg:col-span-7 space-y-4">
          <span className="text-xs font-bold uppercase tracking-wider text-crimson-600 bg-crimson-50 px-2.5 py-1 rounded-full border border-crimson-200">
            About Our Mission
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t("about.section_title")}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t("about.content_p1")}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t("about.content_p2")}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-lg text-slate-700">
              <GraduationCap className="w-4 h-4 text-brand-900" />
              Second Year Academic Project
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-lg text-slate-700">
              <Building className="w-4 h-4 text-brand-900" />
              Itahari International College (LMU)
            </span>
          </div>
        </div>

        {/* 4 Core Principles Cards */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
          {principles.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex items-start gap-3.5 hover:shadow-md transition"
              >
                <div className={`p-2.5 rounded-xl border ${p.color} flex-shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {p.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
