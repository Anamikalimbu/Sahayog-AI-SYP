"use client";

import React, { useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import {
  CheckCircle,
  Copy,
  Check,
  Search,
  ArrowRight,
  PhoneCall,
  ShieldCheck,
  Clock,
  ArrowLeft,
} from "lucide-react";

export default function ReportSubmittedPage({ params }) {
  const publicId = params?.id || "SG-0001";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(publicId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AppLayout allowedRoles={["citizen", "volunteer", "coordinator", "admin"]} title="Report Confirmation">
      <div className="max-w-xl mx-auto my-8 bg-white p-6 sm:p-10 rounded-2xl border border-slate-200 shadow-sm text-center">
        {/* Success Icon */}
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5 shadow-sm">
          <CheckCircle className="w-10 h-10" />
        </div>

        <h2 className="text-2xl font-bold text-slate-900 mb-1">
          Report Submitted Successfully
        </h2>
        <p className="text-xs text-slate-500 mb-6">
          Your distress report has been queued for immediate AI structuring and crisis coordinator verification.
        </p>

        {/* Public ID Box (Wireframe 5b) */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-6 text-center max-w-sm mx-auto">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Your Tracking ID
          </span>
          <div className="flex items-center justify-center space-x-2">
            <span className="text-3xl font-mono font-extrabold text-brand-600 tracking-tight">
              {publicId}
            </span>
            <button
              onClick={handleCopy}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
              title="Copy Report ID"
            >
              {copied ? <Check className="w-5 h-5 text-emerald-600" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">
            Save this ID to track your report progress at any time without logging in.
          </p>
        </div>

        {/* 4-Step Status Tracker (Wireframe 5b) */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6 text-left">
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
            Response Progress
          </p>
          <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
            {/* Step 1 */}
            <div className="flex flex-col items-center">
              <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold mb-1 shadow-sm">
                ✓
              </span>
              <span className="font-bold text-slate-800">Submitted</span>
              <span className="text-[10px] text-slate-400">Just now</span>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col items-center">
              <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-bold mb-1 animate-pulse">
                2
              </span>
              <span className="font-semibold text-slate-600">Verification</span>
              <span className="text-[10px] text-amber-600 font-medium">In review</span>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col items-center opacity-50">
              <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold mb-1">
                3
              </span>
              <span className="font-medium text-slate-600">Assigned</span>
              <span className="text-[10px] text-slate-400">Pending</span>
            </div>

            {/* Step 4 */}
            <div className="flex flex-col items-center opacity-50">
              <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold mb-1">
                4
              </span>
              <span className="font-medium text-slate-600">Resolved</span>
              <span className="text-[10px] text-slate-400">Pending</span>
            </div>
          </div>
        </div>

        {/* Emergency services reminder (Core Requirement) */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-3 text-xs text-amber-900 mb-8 text-left">
          <PhoneCall className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Urgent Emergency Reminder</p>
            <p className="text-[11px] text-amber-800 mt-0.5">
              If life or property is in critical, immediate danger, do not wait for online response. Contact local emergency hotlines immediately: <strong>Nepal Police: 100</strong> or <strong>Ambulance: 102</strong>.
            </p>
          </div>
        </div>

        {/* Buttons (Wireframe 5b) */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href={`/citizen/track?id=${publicId}`}
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
          >
            <Search className="w-4 h-4" />
            <span>Track This Report</span>
          </Link>

          <Link
            href="/citizen"
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
