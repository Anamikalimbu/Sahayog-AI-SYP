"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Shield, Lock, EyeOff, FileText, Database } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
      {/* Top Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-4 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Sahayog AI Home</span>
          </Link>

          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
            Privacy & Data Governance
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-bold uppercase tracking-wider">
            <Shield className="w-3.5 h-3.5" />
            <span>Data Protection Policy</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-950 dark:text-slate-100 tracking-tight">
            Privacy Policy & Crisis Data Principles
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Last Updated: November 2026 • Sahayog AI Platform (Academic SYP Prototype)
          </p>
        </div>

        {/* Prototype Disclosure Alert */}
        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-300 space-y-1.5">
          <span className="font-bold block text-sm text-amber-900 dark:text-amber-200">
            Prototype & Simulated Data Notice
          </span>
          <p className="leading-relaxed">
            Sahayog AI is developed as a Second Year Project (SYP) at Itahari International College / London Metropolitan University (LMU). All live incidents, simulated volunteer squads, and stockpile inventories currently rendered on the public map are synthetic demonstrations and do not represent real-world emergency dispatch requests.
          </p>
        </div>

        {/* Section 1: Minimal Data Collection */}
        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center space-x-2.5 text-brand-600 dark:text-brand-400">
            <Database className="w-5 h-5" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">1. Minimal Data Collection Policy</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            In humanitarian disaster conditions, speed and personal safety are critical. Sahayog AI enforces strict data minimization:
          </p>
          <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5">
            <li>Citizen reports require only the emergency description and location landmark. Contact phone numbers are optional.</li>
            <li>We never collect national ID numbers (Nagrikta / Citizenship IDs), financial credentials, or biometric markers.</li>
            <li>Media uploads (photos / videos) are scrubbed of unneeded client metadata and stored exclusively for coordinator verification.</li>
          </ul>
        </section>

        {/* Section 2: Public Map Anonymization */}
        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center space-x-2.5 text-brand-600 dark:text-brand-400">
            <EyeOff className="w-5 h-5" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">2. Public Map Anonymization & Grid Snapping</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            The public situational map renders only verified, active crisis points to prevent false rumors. To safeguard reporter security:
          </p>
          <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5">
            <li>Incident coordinates exposed via <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-slate-800 dark:text-slate-200 font-mono text-xs">/api/v1/public/map</code> are mathematically snapped to a coarse ~500m ($0.005^\circ$) grid. Exact house coordinates are never published publicly.</li>
            <li>Public map markers show only the crisis type, district, and time elapsed. Personal reporter identities and raw distress notes are excluded from public responses.</li>
          </ul>
        </section>

        {/* Section 3: Role-Based Access Control */}
        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center space-x-2.5 text-emerald-600 dark:text-emerald-400">
            <Lock className="w-5 h-5" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">3. Role-Based Access Control (RBAC)</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Access to operational crisis telemetry is segregated through cryptographically signed JWT tokens with Argon2id password hashing:
          </p>
          <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5">
            <li><strong>Citizens:</strong> Can only view their own filed reports and track progress via anonymized tracking tokens.</li>
            <li><strong>Volunteers:</strong> Can only view tasks explicitly assigned to them by regional coordinators.</li>
            <li><strong>Coordinators & Admins:</strong> Undergo administrative verification before receiving triage privileges.</li>
          </ul>
        </section>

        {/* Section 4: Audit Logging */}
        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center space-x-2.5 text-amber-600 dark:text-amber-400">
            <FileText className="w-5 h-5" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">4. Tamper-Evident Audit Logging</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            All incident state changes, duplicate merges, resource dispatch orders, and coordinator notes are recorded in an append-only audit ledger with user ID, IP hash, and timestamp to prevent unilateral data tampering.
          </p>
        </section>

        {/* Footer Link */}
        <div className="pt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-2xl bg-slate-900 dark:bg-brand-600 text-white font-bold text-xs hover:bg-slate-800 dark:hover:bg-brand-500 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Landing Page</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
