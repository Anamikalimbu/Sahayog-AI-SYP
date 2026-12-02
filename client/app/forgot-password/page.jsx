"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import {
  Shield,
  Mail,
  ArrowLeft,
  CheckCircle2,
  PhoneCall,
  AlertTriangle,
  KeyRound,
} from "lucide-react";

export default function ForgotPasswordPage() {
  const { locale, t } = useI18n();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);

    // Simulate recovery email dispatch
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 800);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-brand-500/10 blur-3xl pointer-events-none rounded-full" />

      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10 mb-6">
        <Link href="/" className="inline-flex items-center space-x-3 group">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 flex items-center justify-center font-black text-xl text-white shadow-lg">
            S
          </div>
          <span className="text-2xl font-extrabold text-white tracking-tight">
            Sahayog <span className="text-brand-400">AI</span>
          </span>
        </Link>
        <p className="mt-2 text-xs text-slate-400">
          {locale === "ne"
            ? "विपद् समन्वय तथा प्रतिकार्य प्रणाली"
            : "AI Assisted Community Crisis Intelligence for Nepal"}
        </p>
      </div>

      {/* Main Card */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4 relative z-10">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 dark:border-slate-800 space-y-6">
          <div className="flex items-center space-x-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                {locale === "ne" ? "पासवर्ड रिसेट गर्नुहोस्" : "Reset Your Password"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {locale === "ne"
                  ? "तपाईंको दर्ता गरिएको ईमेल प्रविष्ट गर्नुहोस्"
                  : "Enter your registered email address"}
              </p>
            </div>
          </div>

          {/* Critical Emergency Banner */}
          <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-900 dark:text-red-200 flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>{locale === "ne" ? "आपतकालीन सूचना:" : "In Immediate Crisis?"}</strong>{" "}
              {locale === "ne"
                ? "यदि तपाईं आपतकालीन अवस्थामा हुनुहुन्छ भने सिधै १००, १०१ वा १०२ मा कल गर्नुहोस्।"
                : "Do not wait for password recovery. Dial 100 (Police), 101 (Fire), or 102 (Ambulance) immediately."}
            </p>
          </div>

          {submitted ? (
            <div className="text-center py-4 space-y-4 animate-in fade-in duration-300">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  {locale === "ne" ? "पुनर्प्राप्ति निर्देशन पठाइयो" : "Reset Link Dispatched"}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {locale === "ne"
                    ? `यदि ${email} प्रणालीमा अवस्थित छ भने, हामीले पासवर्ड रिसेट लिङ्क पठाएका छौं।`
                    : `If an account exists for ${email}, a secure password reset link has been dispatched.`}
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{locale === "ne" ? "लगइनमा फर्कनुहोस्" : "Return to Sign In"}</span>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {locale === "ne" ? "ईमेल ठेगाना" : "Account Email"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. citizen@sahayog.test"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50"
              >
                {loading
                  ? locale === "ne"
                    ? "पठाउँदै..."
                    : "Sending Instructions..."
                  : locale === "ne"
                  ? "रिसेट लिङ्क पठाउनुहोस्"
                  : "Send Password Reset Link"}
              </button>

              <div className="text-center pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center space-x-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{locale === "ne" ? "लगइनमा फर्कनुहोस्" : "Back to Sign In"}</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
