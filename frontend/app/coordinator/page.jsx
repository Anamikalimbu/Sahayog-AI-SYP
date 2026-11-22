"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldAlert,
  FileText,
  CheckSquare,
  Package,
  BarChart3,
  Users,
  MapPin,
  Clock,
  AlertTriangle,
} from "lucide-react";
import RoleShell from "@/components/layout/RoleShell";
import { useAuth } from "@/lib/auth";

export default function CoordinatorDashboard() {
  const { user } = useAuth();

  return (
    <RoleShell role="coordinator" title="Disaster Operations Coordination">
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="bg-gradient-to-r from-purple-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-300 bg-purple-950/60 px-3 py-1 rounded-full border border-purple-800/80">
              Agency Operations Desk
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-3 tracking-tight">
              Namaste, Coordinator {user?.full_name?.split(" ")[0] || ""}!
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Central emergency operations center: Review incoming AI-triaged incident reports, verify severity, allocate relief equipment, and deploy nearby volunteer responders.
            </p>
          </div>
        </div>

        {/* Operational Overview Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Unverified Reports</span>
            <p className="text-2xl font-black text-amber-600 mt-1">12</p>
            <span className="text-[11px] text-slate-400">Awaiting triage</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Active Tasks</span>
            <p className="text-2xl font-black text-blue-600 mt-1">8</p>
            <span className="text-[11px] text-slate-400">In progress</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Deployed Responders</span>
            <p className="text-2xl font-black text-emerald-600 mt-1">24</p>
            <span className="text-[11px] text-slate-400">On field across Koshi</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Critical Alerts</span>
            <p className="text-2xl font-black text-crimson-600 mt-1">3</p>
            <span className="text-[11px] text-slate-400">High severity</span>
          </div>
        </div>

        {/* Placeholder: Incident Triage & Verification Queue */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold text-slate-900">Incident Triage & Verification Queue</h3>
              <p className="text-xs text-slate-500">Review AI priority predictions and confirm response actions</p>
            </div>
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
              Phase 1/2 Slice Demo
            </span>
          </div>

          <div className="py-12 text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-slate-800">
              AI Incident Triage & Verification Engine
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Duplicate grouping, AI confidence explanation cards, verification toggles, and task creation workflows are part of subsequent project phases.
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
