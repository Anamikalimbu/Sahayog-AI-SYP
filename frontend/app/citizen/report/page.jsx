"use client";

import React from "react";
import Link from "next/link";
import RoleShell from "@/components/layout/RoleShell";
import { AlertTriangle, Clock, ArrowLeft, ShieldAlert } from "lucide-react";

export default function CitizenReportPlaceholderPage() {
  return (
    <RoleShell activeNav="report">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link
            href="/citizen"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Citizen Dashboard</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6 text-center">
          <div className="w-16 h-16 bg-amber-50 border border-amber-200 text-amber-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <h1 className="text-2xl font-bold text-slate-900">
              Crisis Reporting Module
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              This is the Phase 1 Authentication & Authorization slice. The AI-assisted incident reporting intake (photo uploads, voice transcripts, and automatic triage) will be plugged into this role in the next crisis reporting module.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 text-left space-y-2 max-w-md mx-auto">
            <div className="font-semibold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-crimson-600" />
              Immediate Emergency Protocol
            </div>
            <p>
              In an active emergency, call official national dispatch services directly: Nepal Police (100), Fire Brigade (101), or Ambulance (102).
            </p>
          </div>

          <div>
            <Link
              href="/citizen"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-900 hover:bg-brand-800 text-white rounded-xl text-xs font-semibold shadow-sm transition"
            >
              Return to Citizen Overview
            </Link>
          </div>
        </div>
      </div>
    </RoleShell>
  );
}
