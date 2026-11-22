"use client";

import React from "react";
import Link from "next/link";
import { Clock, ShieldAlert, CheckCircle, Mail, Phone, LogOut, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function PendingApprovalPage() {
  const { user, logout, refreshUser } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden text-center p-8 sm:p-10">
          {/* Top Status Icon */}
          <div className="w-16 h-16 rounded-2xl bg-amber-100 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-6 shadow-sm">
            <Clock className="w-8 h-8 animate-pulse" />
          </div>

          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Volunteer Application Pending
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Namaste <strong className="text-slate-900">{user?.full_name || "Volunteer"}</strong>, your registration has been successfully received and is currently undergoing review by the district emergency coordination unit.
          </p>

          {/* Verification Protocol Card */}
          <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Verification Protocol
            </h3>
            <ul className="text-xs text-slate-600 space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                <span>Basic responder profile registered with Nepal crisis system.</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span>Coordinators verify stated emergency skills (First Aid, Rescue, etc.).</span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                <span>You will receive an email confirmation once your account is active.</span>
              </li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 space-y-3">
            <button
              onClick={() => refreshUser()}
              className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white bg-crimson-600 hover:bg-crimson-700 shadow-md shadow-crimson-600/20 transition flex items-center justify-center gap-2"
            >
              <span>Check Approval Status</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={logout}
              className="w-full py-2 px-4 rounded-xl font-medium text-xs text-slate-600 hover:text-slate-900 border border-slate-300 hover:bg-slate-50 transition flex items-center justify-center gap-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Return Home */}
          <div className="mt-6 pt-6 border-t border-slate-200 text-xs text-slate-500">
            <span>Need immediate operational assistance? </span>
            <Link href="/" className="font-semibold text-crimson-600 hover:text-crimson-700">
              Return to Public Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
