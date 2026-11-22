"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  CheckSquare,
  MapPin,
  Clock,
  Car,
  Award,
  ToggleLeft,
  ToggleRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import RoleShell from "@/components/layout/RoleShell";
import { useAuth } from "@/lib/auth";
import { apiClient } from "@/lib/api";

export default function VolunteerDashboard() {
  const { user, refreshUser } = useAuth();
  const [isAvailable, setIsAvailable] = useState(
    user?.volunteer_profile?.is_available ?? true
  );
  const [isUpdating, setIsUpdating] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const handleToggleAvailability = async () => {
    setIsUpdating(true);
    setSuccessMsg("");
    try {
      const nextState = !isAvailable;
      await apiClient("/api/v1/volunteers/me", {
        method: "PATCH",
        body: JSON.stringify({ is_available: nextState }),
      });
      setIsAvailable(nextState);
      setSuccessMsg(`Status updated: ${nextState ? "Available for Dispatch" : "Off-Duty"}`);
      await refreshUser();
    } catch {
      // Revert on error
    } finally {
      setIsUpdating(false);
    }
  };

  const skills = user?.volunteer_profile?.skills || ["First Aid & CPR", "Search & Rescue"];
  const vehicle = user?.volunteer_profile?.vehicle_type || "Motorcycle";

  return (
    <RoleShell role="volunteer" title="Volunteer Field Responder Portal">
      <div className="space-y-6">
        {/* Welcome & Profile Summary Banner */}
        <div className="bg-gradient-to-r from-emerald-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg relative overflow-hidden">
          <div className="relative z-10 max-w-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-800/80">
                Verified Emergency Responder
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-3 tracking-tight">
                Namaste, {user?.full_name || "Volunteer"}!
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Thank you for supporting community crisis response across Nepal. When disaster tasks are verified by coordinators, assignments matching your location and skills will appear here.
              </p>

              {/* Responder Meta Pills */}
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-200">
                  <Car className="w-3.5 h-3.5 text-emerald-400" />
                  Vehicle: {vehicle}
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-200">
                  <Award className="w-3.5 h-3.5 text-blue-400" />
                  {skills.length} Certified Skills
                </span>
              </div>
            </div>

            {/* Interactive Availability Toggle Card */}
            <div className="bg-slate-800/90 p-4 rounded-xl border border-slate-700 flex flex-col items-center min-w-[200px]">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Deployment Status
              </span>
              <button
                onClick={handleToggleAvailability}
                disabled={isUpdating}
                className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 ${
                  isAvailable
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : "bg-slate-700 hover:bg-slate-600 text-slate-300"
                }`}
              >
                {isAvailable ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                <span>{isAvailable ? "Ready for Dispatch" : "Off-Duty / Standby"}</span>
              </button>
              {successMsg && (
                <span className="text-[11px] text-emerald-400 mt-2 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {successMsg}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Placeholder: Assigned Tasks Queue */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold text-slate-900">Assigned Crisis Tasks</h3>
              <p className="text-xs text-slate-500">Live operational missions and supply deliveries</p>
            </div>
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
              Phase 1/2 Slice Demo
            </span>
          </div>

          <div className="py-12 text-center max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckSquare className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-slate-800">
              Task Dispatch & Tracking Engine
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Task allocation, GPS routing, delivery confirmation, and resource handoff workflows are part of subsequent project phases.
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
