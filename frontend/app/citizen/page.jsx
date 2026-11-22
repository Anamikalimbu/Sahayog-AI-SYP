"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldAlert,
  PlusCircle,
  FileText,
  Clock,
  MapPin,
  AlertTriangle,
  PhoneCall,
  CheckCircle2,
} from "lucide-react";
import RoleShell from "@/components/layout/RoleShell";
import { useAuth } from "@/lib/auth";

export default function CitizenDashboard() {
  const { user } = useAuth();

  return (
    <RoleShell role="citizen" title="Citizen Community Portal">
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-blue-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-300 bg-blue-950/60 px-3 py-1 rounded-full border border-blue-800/80">
              Citizen Reporter Dashboard
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-3 tracking-tight">
              Namaste, {user?.full_name || "Citizen"}!
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Report local hazards (floods, landslides, earthquakes) or request emergency relief assistance. Your reports are structured by AI and verified by trained disaster coordinators.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/citizen/report"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-crimson-600 hover:bg-crimson-700 font-semibold text-sm rounded-xl shadow-md shadow-crimson-600/30 transition text-white"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Report an Incident</span>
              </Link>

              <Link
                href="/#map-section"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 font-medium text-sm rounded-xl border border-slate-700 text-slate-200 transition"
              >
                <MapPin className="w-4 h-4 text-amber-400" />
                <span>View Live Hazard Map</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Emergency Protocol Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 font-medium">Nepal Police</span>
                <p className="text-base font-bold text-slate-900">100</p>
              </div>
            </div>
            <a
              href="tel:100"
              className="text-xs font-semibold text-crimson-600 hover:text-crimson-700 px-3 py-1 bg-red-50 rounded-lg"
            >
              Call Now
            </a>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 font-medium">Fire Brigade</span>
                <p className="text-base font-bold text-slate-900">101</p>
              </div>
            </div>
            <a
              href="tel:101"
              className="text-xs font-semibold text-crimson-600 hover:text-crimson-700 px-3 py-1 bg-orange-50 rounded-lg"
            >
              Call Now
            </a>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 font-medium">Ambulance</span>
                <p className="text-base font-bold text-slate-900">102</p>
              </div>
            </div>
            <a
              href="tel:102"
              className="text-xs font-semibold text-crimson-600 hover:text-crimson-700 px-3 py-1 bg-emerald-50 rounded-lg"
            >
              Call Now
            </a>
          </div>
        </div>

        {/* Placeholder: My Reports Section */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold text-slate-900">My Crisis Reports</h3>
              <p className="text-xs text-slate-500">Track status of reports submitted by your account</p>
            </div>
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
              Phase 1/2 Slice Demo
            </span>
          </div>

          <div className="py-12 text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-slate-800">
              Crisis Reporting & Triage Module
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              The full crisis submission workflow (location geocoding, multi-lingual audio/text reports, photo upload, and live status tracking) is part of subsequent project phases.
            </p>
            <div className="pt-2">
              <span className="inline-block text-[11px] font-mono text-slate-400 bg-slate-50 px-3 py-1 rounded border border-slate-200">
                [Feature coming in a later phase]
              </span>
            </div>
          </div>
        </div>
      </div>
    </RoleShell>
  );
}
