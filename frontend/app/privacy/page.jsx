"use client";

import React from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { ShieldCheck, Lock, Eye, Database, ArrowLeft } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Privacy Policy & Data Protection
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Last Updated: November 2026 | Sahayog AI Disaster Resilience Architecture
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-crimson-600" />
              1. Minimal Data Collection Principle
            </h2>
            <p>
              Sahayog AI collects only data strictly required for crisis dispatch and life safety coordination. Full names and optional phone numbers are collected for volunteers and citizens. Passwords are never stored in plaintext and are hashed using state-of-the-art <strong>argon2id</strong> cryptographic algorithms.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Eye className="w-5 h-5 text-blue-600" />
              2. Public Map Location Fuzzing
            </h2>
            <p>
              To protect the privacy and physical safety of crisis victims and community reporters, exact geographic coordinates of reported incidents are <strong>never</strong> exposed on the public crisis map. Public API outputs round all coordinates to 3 decimal places (~500m fuzzing radius) to prevent physical household enumeration.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-purple-600" />
              3. Strict Role-Based Access Control (RBAC)
            </h2>
            <p>
              Access to sensitive responder data, unverified citizen testimonies, and internal dispatch queues is partitioned across strictly audited roles:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li><strong>Citizens:</strong> Can view their own submitted reports and public safety alerts.</li>
              <li><strong>Volunteers:</strong> Can view only tasks officially assigned to their unit.</li>
              <li><strong>Coordinators:</strong> Can review, verify, and link resources to verified crisis cases.</li>
              <li><strong>Administrators:</strong> Oversee user roles, security audits, and department credentials.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-emerald-600" />
              4. Immutable Audit Logs & Session Security
            </h2>
            <p>
              All administrative operations, role promotions, and critical verification updates are permanently logged into an append-only database audit table. Sessions utilize short-lived 15-minute JSON Web Tokens paired with rotating refresh tokens stored in secure, httpOnly cookies protected against cross-site scripting (XSS) and CSRF attacks.
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              5. Academic Research & Demonstration Context
            </h2>
            <p className="text-xs text-slate-500">
              Sahayog AI is developed as a Second Year Capstone Project at Itahari International College (affiliated with London Metropolitan University). Public demonstration instances utilize simulated disaster data to demonstrate platform capabilities without compromising real-world responders.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
