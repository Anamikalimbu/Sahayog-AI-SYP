"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import {
  Shield,
  Brain,
  MapPin,
  CheckCircle2,
  Users,
  Layers,
  ArrowRight,
  PhoneCall,
  GraduationCap,
  Sparkles,
  Lock,
  Globe,
} from "lucide-react";

export default function AboutPage() {
  const { locale, t } = useI18n();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
      {/* Top Simple Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 h-16 flex items-center justify-between px-4 sm:px-8">
        <Link href="/" className="inline-flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-brand-500 flex items-center justify-center font-black text-lg text-white shadow-sm">
            S
          </div>
          <span className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Sahayog <span className="text-brand-600 dark:text-brand-400">AI</span>
          </span>
        </Link>

        <div className="flex items-center space-x-3 text-xs font-semibold">
          <Link href="/" className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition">
            Home
          </Link>
          <Link href="/alerts" className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition">
            Alerts
          </Link>
          <Link
            href="/login"
            className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl shadow-xs transition"
          >
            Sign In
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white py-16 sm:py-24 px-4 sm:px-8 relative overflow-hidden">
        <div className="max-w-4xl mx-auto text-center space-y-4 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold text-brand-300 border border-white/10">
            <GraduationCap className="w-4 h-4 text-brand-300" />
            <span>Second Year Project (SYP) • Itahari International College (LMU)</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
            AI-Assisted Community Crisis Intelligence for Nepal
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Transforming unstructured, high-velocity community distress signals into verified,
            prioritized, and resource-linked crisis response action.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-12 space-y-12">
        {/* Mission & Background */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-10 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Background & Humanitarian Mission</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Why Sahayog AI was engineered for Nepal</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Nepal ranks among the world’s most vulnerable nations to recurring natural disasters,
            including monsoon flash floods across the Terai river basins (Koshi, Narayani, Karnali),
            seismic faults along the Himalayan collision zone, and catastrophic seasonal landslides.
            During disasters, emergency responder phone lines become overloaded, while social media and
            community networks are inundated with incomplete, unverified distress messages.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            <strong>Sahayog AI</strong> bridges this critical communication gap by ingesting citizen reports,
            applying bilingual Natural Language Processing (NLP) in Nepali and English, detecting spatial
            duplicates, computing explainable priority scores, and matching immediate resource needs to
            verified local field responders.
          </p>
        </div>

        {/* 4 Architectural Pillars */}
        <div>
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Four Architectural Pillars</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Engineered under strict crisis constraints</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold">
                <Brain className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">1. Explainable AI & Heuristics</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Every AI output provides confidence scores and contributing factors. Priority scores
                are computed mathematically from severity, vulnerable population counts, and time elapsed,
                eliminating black-box opacity.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">2. Human-in-the-Loop Guarantee</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                AI assists; it never auto-dispatches responders or auto-merges reports without authorization.
                Crisis coordinators retain final authority on all incident verifications and supply stage orders.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">3. Privacy-First PostGIS Spatial Snapping</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Public live map coordinates are snapped to a 0.005° (~500 meter) grid to protect citizen privacy
                and prevent location leakage, while maintaining municipal utility for dispatch coordination.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">4. Offline Resilience & Zero Blank Screens</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Comprehensive bundled fallback telemetry guarantees the application never displays blank screens
                or crashes during cellular tower collapses or network outages.
              </p>
            </div>
          </div>
        </div>

        {/* Emergency Hotlines Box */}
        <div className="p-6 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">Official Nepal Emergency Services</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Sahayog AI is a coordination tool. In life danger, call official services first:
            </p>
            <div className="pt-2 flex flex-wrap gap-2 text-xs font-mono font-bold">
              <span className="px-3 py-1 bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg">
                Police: 100
              </span>
              <span className="px-3 py-1 bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg">
                Fire / Damkal: 101
              </span>
              <span className="px-3 py-1 bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg">
                Ambulance: 102
              </span>
            </div>
          </div>

          <Link
            href="/citizen/report"
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-xs transition self-start sm:self-auto shrink-0"
          >
            Report Crisis
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        <p>© {new Date().getFullYear()} Sahayog AI • Second Year Project (SYP) • Itahari International College</p>
      </footer>
    </div>
  );
}
