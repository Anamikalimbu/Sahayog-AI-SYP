"use client";

import React from "react";
import { useI18n } from "@/lib/i18n";
import { ShieldCheck, Heart, MapPin, Eye } from "lucide-react";

export default function AboutSection() {
  const { t } = useI18n();

  return (
    <section
      id="about"
      className="py-14 sm:py-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800"
      aria-labelledby="about-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Context Box */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-bold uppercase tracking-wider">
              <span>Origin & Mission</span>
            </div>

            <h2
              id="about-heading"
              className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight"
            >
              {t("landing.about_title")}
            </h2>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t("landing.about_p1")}
            </p>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t("landing.about_p2")}
            </p>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-start space-x-3 text-xs text-slate-700 dark:text-slate-300">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-100 block">Strict Human-in-the-Loop Guarantee</span>
                <span className="text-slate-600 dark:text-slate-400">
                  Artificial intelligence assists by structuring messy distress signals and calculating preliminary priorities, but official dispatch directives and duplicate mergers are always confirmed by human coordinators.
                </span>
              </div>
            </div>
          </div>

          {/* Right Highlights Cards */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-950/80 text-brand-700 dark:text-brand-300 flex items-center justify-center font-bold">
                <MapPin className="w-5 h-5" />
              </div>
              <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-100">Geospatial Routing</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                PostGIS spatial indexing matches nearest relief stockpiles and volunteer squads within reachable road radius.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold">
                <Eye className="w-5 h-5" />
              </div>
              <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-100">Full Audit Ledger</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Every task assignment, verification status update, and duplicate merge is recorded on an append-only tamper-evident ledger.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
                <Heart className="w-5 h-5" />
              </div>
              <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-100">Community Focused</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Designed specifically for local wards and municipalities across Koshi, Bagmati, and all provinces of Nepal.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-100">Privacy First</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Public crisis maps round incident coordinates to ~500m. Personal contact details are only visible to authorized triage staff.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
