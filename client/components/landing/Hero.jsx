"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { AlertCircle, ArrowRight, ShieldCheck, Sparkles, Navigation } from "lucide-react";

export default function Hero() {
  const { t } = useI18n();
  const { user } = useAuth();

  // If visitor is logged in, link directly to /citizen/report; otherwise send to /login with next redirect
  const reportUrl = user ? "/citizen/report" : "/login?next=/citizen/report";

  const handleLearnMore = (e) => {
    e.preventDefault();
    const el = document.getElementById("how-it-works");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-slate-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 pt-8 sm:pt-14 pb-12 sm:pb-20 border-b border-slate-200/80 dark:border-slate-800"
      aria-labelledby="hero-heading"
    >
      {/* Subtle decorative background glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Heading, Subtitle & Actions */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-7">
            {/* National Crisis Platform Pill */}
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-bold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-brand-600 animate-pulse" />
              <span>Nepal Community Crisis Coordination Platform</span>
            </div>

            {/* Main Headline */}
            <h1
              id="hero-heading"
              className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-950 dark:text-white tracking-tight leading-[1.12]"
            >
              {t("landing.hero_title")}
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 font-normal leading-relaxed max-w-2xl">
              {t("landing.hero_subtitle")}
            </p>

            {/* CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4">
              <Link
                href={reportUrl}
                className="inline-flex items-center justify-center space-x-2.5 px-7 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 active:bg-brand-800 text-white font-extrabold text-sm sm:text-base shadow-md hover:shadow-lg transition-all focus:outline-none focus:ring-3 focus:ring-brand-500 focus:ring-offset-2 min-h-[48px]"
              >
                <AlertCircle className="w-5 h-5 text-amber-300" />
                <span>{t("landing.report_crisis_btn")}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={handleLearnMore}
                className="inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-bold text-sm sm:text-base shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 min-h-[48px]"
              >
                <span>{t("landing.learn_more_btn")}</span>
              </button>
            </div>

            {/* Trust Highlights */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center space-x-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Human-in-the-Loop Verified</span>
              </div>
              <div className="flex items-center space-x-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Navigation className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                <span>Offline PWA Sync Enabled</span>
              </div>
              <div className="flex items-center space-x-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Transparent AI Confidence Scores</span>
              </div>
            </div>
          </div>

          {/* Right Column: Original Vector Landscape & Intelligence Illustration */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-md lg:max-w-none relative rounded-3xl p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white shadow-xl border border-slate-800 overflow-hidden">
              {/* Radar pulse ripples */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full border border-sky-500/20 animate-ping pointer-events-none" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full border border-brand-500/10 pointer-events-none" />

              {/* Inline SVG Art: Nepal Himalayan Mountain Silhouette, Koshi River, Signal Tower & Geospatial Pins */}
              <svg
                viewBox="0 0 420 300"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto drop-shadow-md select-none"
                aria-label="Illustration representing community crisis signal intelligence over Nepal mountains and river valleys"
              >
                {/* Starry night sky gradient */}
                <rect width="420" height="300" rx="20" fill="url(#skyGradient)" />

                {/* Grid Overlay */}
                <path
                  d="M0 60 H420 M0 120 H420 M0 180 H420 M0 240 H420 M70 0 V300 M140 0 V300 M210 0 V300 M280 0 V300 M350 0 V300"
                  className="stroke-slate-700"
                  strokeWidth="0.7"
                  strokeDasharray="3 3"
                  opacity="0.4"
                />

                {/* Distant Mountain Ridge */}
                <polygon
                  points="0,210 50,140 100,180 160,110 220,170 290,120 360,185 420,135 420,300 0,300"
                  className="fill-slate-800"
                  opacity="0.8"
                />

                {/* Snowcaps on high peaks */}
                <polygon points="50,140 35,160 65,160" className="fill-slate-50" opacity="0.85" />
                <polygon points="160,110 145,130 175,130" className="fill-slate-50" opacity="0.9" />
                <polygon points="290,120 275,140 305,140" className="fill-slate-50" opacity="0.85" />

                {/* Midground Hills */}
                <polygon
                  points="0,230 70,180 140,210 210,165 290,205 380,170 420,195 420,300 0,300"
                  className="fill-slate-900"
                  opacity="0.95"
                />

                {/* Meandering River Valley (Koshi Basin Motif) */}
                <path
                  d="M210,165 Q180,210 230,240 T210,300 L260,300 Q280,250 245,230 T225,165 Z"
                  fill="url(#riverGradient)"
                  opacity="0.8"
                />

                {/* Communication Beacon Tower */}
                <line x1="210" y1="165" x2="210" y2="120" className="stroke-sky-400" strokeWidth="2.5" />
                <circle cx="210" cy="118" r="4.5" className="fill-sky-400" />
                {/* Radiating beacon signals */}
                <circle cx="210" cy="118" r="14" className="stroke-sky-400" strokeWidth="1.2" opacity="0.7" />
                <circle cx="210" cy="118" r="26" className="stroke-sky-400" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.5" />

                {/* Geospatial Map Pins (Critical, Verified, Responding) */}
                {/* Pin 1: Sunsari Basin (Flood alert) */}
                <g transform="translate(130, 195)">
                  <circle cx="0" cy="0" r="10" className="fill-red-500" fillOpacity="0.25" />
                  <path d="M0,-12 C-5,-12 -8,-8 -8,-3 C-8,4 0,11 0,11 C0,11 8,4 8,-3 C8,-8 5,-12 0,-12 Z" className="fill-red-500" />
                  <circle cx="0" cy="-4" r="3" className="fill-white" />
                </g>

                {/* Pin 2: Sindhupalchok (Landslide unit) */}
                <g transform="translate(290, 180)">
                  <circle cx="0" cy="0" r="10" className="fill-amber-500" fillOpacity="0.25" />
                  <path d="M0,-12 C-5,-12 -8,-8 -8,-3 C-8,4 0,11 0,11 C0,11 8,4 8,-3 C8,-8 5,-12 0,-12 Z" className="fill-amber-500" />
                  <circle cx="0" cy="-4" r="3" className="fill-white" />
                </g>

                {/* Pin 3: Biratnagar (Medical Base) */}
                <g transform="translate(225, 250)">
                  <circle cx="0" cy="0" r="10" className="fill-emerald-500" fillOpacity="0.25" />
                  <path d="M0,-12 C-5,-12 -8,-8 -8,-3 C-8,4 0,11 0,11 C0,11 8,4 8,-3 C8,-8 5,-12 0,-12 Z" className="fill-emerald-500" />
                  <circle cx="0" cy="-4" r="3" className="fill-white" />
                </g>

                {/* Connecting Vector Signal Arcs */}
                <path
                  d="M130,190 Q170,145 210,120"
                  className="stroke-sky-400"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  opacity="0.8"
                />
                <path
                  d="M290,175 Q250,140 210,120"
                  className="stroke-sky-400"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  opacity="0.8"
                />
                <path
                  d="M225,245 Q215,180 210,120"
                  className="stroke-emerald-500"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                  opacity="0.8"
                />

                {/* Gradients */}
                <defs>
                  <linearGradient id="skyGradient" x1="0" y1="0" x2="420" y2="300" gradientUnits="userSpaceOnUse">
                    <stop stopColor="currentColor" className="text-slate-950" />
                    <stop offset="0.6" stopColor="currentColor" className="text-slate-900" />
                    <stop offset="1" stopColor="currentColor" className="text-brand-950" />
                  </linearGradient>
                  <linearGradient id="riverGradient" x1="210" y1="165" x2="230" y2="300" gradientUnits="userSpaceOnUse">
                    <stop stopColor="currentColor" className="text-sky-600" />
                    <stop offset="1" stopColor="currentColor" className="text-brand-500" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Status HUD Pill at bottom of illustration */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-mono text-[11px]">
                  KOSHI-BASIN // LIVE NODE 01
                </span>
                <span className="inline-flex items-center space-x-1.5 text-emerald-400 font-bold text-[11px]">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Telemetry Active</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
