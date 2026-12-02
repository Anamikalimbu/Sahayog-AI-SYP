"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  X,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Info,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";

export default function DemoTourBanner() {
  const { user } = useAuth();
  const { t } = useI18n();

  const [isDemo, setIsDemo] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const demoFlag = sessionStorage.getItem("sahayog_demo_mode") === "true";
      const isDemoUser = user?.email?.endsWith("@sahayog.test");
      setIsDemo(demoFlag || isDemoUser);

      const isDismissed = sessionStorage.getItem("sahayog_demo_tour_dismissed") === "true";
      setDismissed(isDismissed);
    }
  }, [user]);

  if (!isDemo) return null;

  const role = user?.role || "citizen";

  // 4 steps customized per role
  const roleSteps = {
    citizen: [
      {
        title: "Step 1: Rapid Multilingual Crisis Reporting",
        desc: "Citizens can report emergencies in colloquial Nepali or English with voice recording, photos, and automatic GPS tagging. Works offline with automatic background sync.",
      },
      {
        title: "Step 2: Intelligent AI Incident Structuring",
        desc: "Our AI pipeline parses raw text to extract crisis categories, casualty counts, vulnerable groups (elderly, infants), and urgent relief needs in real-time.",
      },
      {
        title: "Step 3: Private Public Tracking (SG-xxxx)",
        desc: "Every report receives an anonymous tracking code (SG-xxxx) to follow verification, task assignment, and volunteer dispatch without exposing personal identity.",
      },
      {
        title: "Step 4: Emergency Hotlines & Human Safeguards",
        desc: "Sahayog AI supports coordination and never replaces official first responders. In life-threatening emergencies, always call Nepal Police (100) or Ambulance (102).",
      },
    ],
    volunteer: [
      {
        title: "Step 1: Role Overview & Responder Readiness",
        desc: "As an active volunteer, view emergency missions dispatched in your district and toggle your standby availability status.",
      },
      {
        title: "Step 2: Mission Acceptance & Map Navigation",
        desc: "Accept assigned dispatch tasks, view interactive route maps with casualty counts, and receive coordinator dispatch instructions.",
      },
      {
        title: "Step 3: Real-Time Field Mission Updates",
        desc: "Update your progress (On the Way, In Progress, Completed) and communicate directly with dispatch coordinators.",
      },
      {
        title: "Step 4: Task Evidence & Verification Sign-Off",
        desc: "Upload geotagged field photos and relief notes to confirm completed aid delivery. Tasks undergo coordinator verification before closure.",
      },
    ],
    coordinator: [
      {
        title: "Step 1: Central Triage & Incident Overview",
        desc: "Review incoming crisis reports across Koshi Province. Filter unverified incidents, review AI urgency scores, and track volunteer deployments.",
      },
      {
        title: "Step 2: AI Multi-Factor Decision Breakdown",
        desc: "Inspect explainable AI rationale: view severity, casualty count, vulnerability factors, and spatial/temporal duplicate clustering metrics.",
      },
      {
        title: "Step 3: Human-in-the-Loop Feedback & Auditing",
        desc: "Grade AI extraction quality (correct/wrong/corrected) to refine model accuracy. All coordinator decisions are logged to the immutable audit trail.",
      },
      {
        title: "Step 4: Official Situation Report (SitRep) PDF Export",
        desc: "Filter by district and date range to export high-density, single-page A4 Situation Reports for district disaster management committees.",
      },
    ],
    admin: [
      {
        title: "Step 1: System Governance & Security Controls",
        desc: "Govern crisis platform parameters: configure AI confidence thresholds, rate limits, volunteer auto-approval rules, and audit retention policies.",
      },
      {
        title: "Step 2: Immutable Audit Log Verification",
        desc: "Inspect cryptographically logged records of every system event, user login, AI extraction, incident verification, and volunteer dispatch.",
      },
      {
        title: "Step 3: Resource Inventory & Fund Transparency",
        desc: "Manage disaster supply stockpiles, relief campaign ledgers, eSewa/Khalti digital donation tracking, and bank disbursement receipts.",
      },
      {
        title: "Step 4: Demo Sandbox Baseline Control",
        desc: "As an administrator, safely re-run database seeding anytime using the 'Reset Demo Data' button below to restore clean demo scenarios.",
      },
    ],
  };

  const steps = roleSteps[role] || roleSteps.citizen;
  const totalSteps = steps.length;
  const currentStepData = steps[currentStep];

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("sahayog_demo_tour_dismissed", "true");
    }
  };

  const handleReopen = () => {
    setDismissed(false);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("sahayog_demo_tour_dismissed");
    }
  };

  const handleResetDemoData = async () => {
    try {
      setResetting(true);
      setResetMessage(null);
      const res = await api.post("/admin/reset-demo-data");
      setResetMessage({
        type: "success",
        text: res.data?.message || t("demo.reset_success"),
      });
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      console.error("Failed to reset demo data:", err);
      setResetMessage({
        type: "error",
        text: t("demo.reset_error") + (err.response?.data?.detail || err.message),
      });
    } finally {
      setResetting(false);
    }
  };

  // If dismissed, show a minimal reopening pill
  if (dismissed) {
    return (
      <div className="mb-4 flex justify-end">
        <button
          onClick={handleReopen}
          className="inline-flex items-center space-x-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 rounded-full text-xs font-semibold shadow-sm transition"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
          <span>{t("demo.btn_reopen")}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mb-6 bg-amber-50 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-800 rounded-2xl p-4 sm:p-5 shadow-sm relative transition-all">
      {/* Close button */}
      <button
        onClick={handleDismiss}
        className="absolute top-3.5 right-3.5 p-1 text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-100 hover:bg-amber-200/50 dark:hover:bg-amber-900/50 rounded-lg transition"
        title={t("demo.btn_dismiss")}
        aria-label="Dismiss tour"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Header Badge */}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-200/70 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200 text-[11px] font-bold uppercase tracking-wider">
          <Sparkles className="w-3 h-3 text-amber-700 dark:text-amber-300" />
          <span>{t("demo.tour_banner_badge")}</span>
        </span>
        <span className="text-xs font-medium text-amber-800 dark:text-amber-300">
          Role: <strong className="capitalize">{role}</strong> | {t("demo.tour_step_prefix")} {currentStep + 1} {t("demo.tour_of")} {totalSteps}
        </span>
      </div>

      {/* Content */}
      <div className="pr-6">
        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
          {currentStepData.title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 leading-relaxed max-w-4xl">
          {currentStepData.desc}
        </p>
      </div>

      {/* Admin Demo Reset Notice / Message */}
      {resetMessage && (
        <div
          className={`mt-3 p-2.5 rounded-xl text-xs font-medium flex items-center space-x-2 ${
            resetMessage.type === "success"
              ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
              : "bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800"
          }`}
        >
          {resetMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{resetMessage.text}</span>
        </div>
      )}

      {/* Footer Controls: Dots, Prev, Next, and Admin Reset */}
      <div className="mt-4 pt-3 border-t border-amber-200/70 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-3">
        {/* Step dots */}
        <div className="flex items-center space-x-1.5">
          {steps.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentStep(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === currentStep ? "w-6 bg-amber-600 dark:bg-amber-500" : "w-2 bg-amber-300 dark:bg-amber-800 hover:bg-amber-400 dark:hover:bg-amber-700"
              }`}
              title={`Go to step ${idx + 1}`}
            />
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Admin Reset Demo Data Button */}
          {role === "admin" && (
            <button
              onClick={handleResetDemoData}
              disabled={resetting}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 dark:hover:bg-red-500 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5 disabled:opacity-50"
            >
              {resetting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span>{resetting ? t("demo.resetting_demo") : t("demo.btn_reset_demo")}</span>
            </button>
          )}

          {currentStep > 0 && (
            <button
              onClick={() => setCurrentStep((s) => s - 1)}
              className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold text-xs rounded-xl transition flex items-center space-x-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{t("demo.btn_prev")}</span>
            </button>
          )}

          {currentStep < totalSteps - 1 ? (
            <button
              onClick={() => setCurrentStep((s) => s + 1)}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 dark:hover:bg-amber-500 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1"
            >
              <span>{t("demo.btn_next")}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleDismiss}
              className="px-3 py-1.5 bg-slate-900 dark:bg-brand-600 hover:bg-slate-800 dark:hover:bg-brand-500 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1"
            >
              <span>{t("demo.btn_finish")}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
