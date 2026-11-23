"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  HeartHandshake,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { getPublicFundSummary, formatNPR } from "@/lib/fund";
import { useI18n } from "@/lib/i18n";

export default function ReliefFundSection() {
  const { locale } = useI18n();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getPublicFundSummary();
        setSummary(data);
      } catch (e) {
        console.error("Failed to load relief fund summary on landing:", e);
      } finally {
        setLoading(false);
      }
    }
    load();

    // 10s auto-refresh
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-12 bg-gradient-to-b from-slate-900 to-brand-950 text-white relative overflow-hidden">
      {/* Decorative background blur */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Prototype Banner */}
        {summary?.demo_mode && (
          <div className="mb-6 inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>
              {locale === "ne"
                ? "प्रदर्शन मोड: कुनै वास्तविक रकम काटिँदैन। सम्पूर्ण डिजिटल गेटवे परीक्षण मोडमा छन्।"
                : "Prototype Mode: No real money is charged. Gateways run in test sandbox."}
            </span>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          {/* Left Title & Mission */}
          <div className="max-w-2xl">
            <div className="inline-flex items-center space-x-2 text-xs font-bold text-red-400 uppercase tracking-widest mb-2">
              <HeartHandshake className="w-4 h-4" />
              <span>{locale === "ne" ? "राष्ट्रिय विपद् राहत कोष" : "National Crisis Relief Reserve"}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              {locale === "ne" ? "प्रत्यक्ष, पारदर्शी विपद् राहत कोष" : "Direct, 100% Transparent Relief Fund"}
            </h2>
            <p className="mt-3 text-slate-300 text-sm sm:text-base leading-relaxed">
              {locale === "ne"
                ? "नेपालका बाढी, पहिरो तथा विपद् प्रभावित क्षेत्रका लागि डिजिटल भुक्तानी गेटवेमार्फत संकलित कोष। सम्पूर्ण आम्दानी र खर्चको विवरण सबैका लागि प्रत्यक्ष सार्वजनिक छ।"
                : "Direct humanitarian support for families impacted by floods and landslides across Nepal. Backed by an immutable public ledger where every rupee received and spent is transparently verifiable by anyone, anytime."}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/donate"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs sm:text-sm shadow-lg shadow-red-600/30 transition transform active:scale-95 flex items-center space-x-2"
              >
                <HeartHandshake className="w-4 h-4" />
                <span>{locale === "ne" ? "राहत सहयोग गर्नुहोस्" : "Contribute Relief Aid"}</span>
              </Link>

              <Link
                href="/fund"
                className="px-5 py-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm transition flex items-center space-x-1.5"
              >
                <span>{locale === "ne" ? "सार्वजनिक लेजर हेर्नुहोस्" : "Inspect Public Ledger"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Live Fund Telemetry Card */}
          <div className="w-full lg:max-w-md bg-slate-800/70 backdrop-blur-md rounded-3xl border border-slate-700/80 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-700/60 text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-extrabold text-white">Live Verified Total</span>
              </div>
              <span className="text-slate-400 text-[11px] font-mono">100% On Ledger</span>
            </div>

            {/* Total Raised Big Display */}
            <div className="my-5">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono tracking-tight">
                {summary ? formatNPR(summary.total_raised_paisa) : "Loading..."}
              </div>
              <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
                <span>{summary?.donors_count || 0} {locale === "ne" ? "सहयोगी दाताहरू" : "Generous Donors"}</span>
                <span className="text-emerald-400 font-bold">{summary?.progress_pct || 0}% of Goal</span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-700 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-500 via-teal-400 to-brand-500 h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.min(100, summary?.progress_pct || 0)}%` }}
              />
            </div>

            {/* Stats Breakdown Grid */}
            <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-slate-700/60 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/50">
                <div className="text-[10px] text-slate-400 uppercase">Disbursed</div>
                <div className="font-black text-rose-400 mt-0.5">
                  {summary ? formatNPR(summary.total_disbursed_paisa) : "..."}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/50">
                <div className="text-[10px] text-slate-400 uppercase">Emergency Balance</div>
                <div className="font-black text-sky-300 mt-0.5">
                  {summary ? formatNPR(summary.balance_paisa) : "..."}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
