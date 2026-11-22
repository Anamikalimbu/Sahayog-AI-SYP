"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Zap,
  MapPin,
  Radio,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Shield,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

function LoginForm() {
  const { login } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const reasonParam = searchParams.get("reason");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(
    reasonParam === "expired" ? "Your session has expired. Please sign in again." : ""
  );

  const demoAccounts = [
    {
      label: "Anamika Limbu (Admin)",
      email: "admin@sahayog.test",
      pass: "SahayogAdmin2026!",
      role: "admin",
    },
    {
      label: "Anamika Limbu (Coord)",
      email: "coordinator@sahayog.test",
      pass: "CoordinatorPass2026!",
      role: "coordinator",
    },
    {
      label: "Anamika Limbu (Vol)",
      email: "volunteer@sahayog.test",
      pass: "VolunteerPass2026!",
      role: "volunteer",
    },
    {
      label: "Anamika Limbu (Citizen)",
      email: "citizen@sahayog.test",
      pass: "CitizenPass2026!",
      role: "citizen",
    },
  ];

  const handleFillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setErrorMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!email.trim() || !password) {
      setErrorMessage("Please enter both email address and password.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await login(email.trim(), password, remember);
      const user = response?.user;

      if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
        router.push(nextParam);
        return;
      }

      if (user?.role === "admin") {
        router.push("/admin");
      } else if (user?.role === "coordinator") {
        router.push("/coordinator");
      } else if (user?.role === "volunteer") {
        if (user?.approval_status === "pending") {
          router.push("/pending-approval");
        } else {
          router.push("/volunteer");
        }
      } else {
        router.push("/citizen");
      }
    } catch (err) {
      const errCode = err?.error?.code;
      const errMsg = err?.error?.message;

      if (errCode === "invalid_credentials") {
        setErrorMessage("Invalid email or password. Please try again.");
      } else if (errCode === "account_locked") {
        setErrorMessage(
          errMsg || "Account temporarily locked due to 5 consecutive failed attempts. Please wait 15 minutes."
        );
      } else if (errCode === "account_deactivated") {
        setErrorMessage("This account has been deactivated by an administrator. Please contact support.");
      } else if (errCode === "rate_limit_exceeded") {
        setErrorMessage("Too many login requests. Please wait a moment before trying again.");
      } else {
        setErrorMessage(
          errMsg || "Network connection failure. Please verify backend server is reachable at http://localhost:8000."
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-100">
      {/* LEFT COLUMN: Deep Navy Brand & Value Props (Matches Wireframe & Visual Design) */}
      <div className="lg:w-1/2 bg-[#07172d] text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        {/* Ambient Glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Bar: Brand + Language Toggle */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-brand-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/30 group-hover:scale-105 transition-transform font-bold text-xl">
              S
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white block">
                Sahayog AI
              </span>
              <span className="text-[10px] text-cyan-400 font-bold tracking-widest uppercase block">
                Nepal Crisis Intelligence
              </span>
            </div>
          </Link>

          {/* Language Toggle Pill */}
          <div className="flex items-center bg-slate-900/80 p-1 rounded-lg border border-slate-700/60 text-xs">
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`px-2.5 py-1 rounded font-bold transition ${
                locale === "en" ? "bg-brand-600 text-white shadow" : "text-slate-400 hover:text-white"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("ne")}
              className={`px-2.5 py-1 rounded font-bold transition ${
                locale === "ne" ? "bg-brand-600 text-white shadow" : "text-slate-400 hover:text-white"
              }`}
            >
              नेपाली
            </button>
          </div>
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 my-8 space-y-4">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
            Rapid, AI-Assisted Crisis Coordination for Nepal
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            Transforming raw distress signals into verified, prioritized emergency tasks for community volunteers and response units.
          </p>

          {/* 3 Value Proposition Bullets */}
          <div className="space-y-4 pt-4">
            {/* 1. AI Structuring */}
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-blue-950/80 border border-blue-500/40 text-blue-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Zap className="w-4 h-4 text-blue-400" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-white">
                  Instant AI Report Structuring
                </h4>
                <p className="text-xs text-slate-400 leading-snug">
                  Natural language extraction in Nepali and English with transparent confidence scoring.
                </p>
              </div>
            </div>

            {/* 2. Geospatial Linking */}
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-white">
                  Geospatial Resource Linking
                </h4>
                <p className="text-xs text-slate-400 leading-snug">
                  PostGIS distance-based matching of nearest available relief supplies and volunteers.
                </p>
              </div>
            </div>

            {/* 3. Human in the Loop */}
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-amber-950/80 border border-amber-500/40 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Radio className="w-4 h-4 text-amber-400" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-white">
                  Human-In-The-Loop Verification
                </h4>
                <p className="text-xs text-slate-400 leading-snug">
                  Coordinators confirm all duplicate merges and task dispatches with full audit trails.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section: DEMO CREDENTIALS — ANAMIKA LIMBU (CLICK TO FILL) */}
        <div className="relative z-10 pt-6 border-t border-slate-800">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-3">
            Demo Credentials — Anamika Limbu (Click to fill):
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {demoAccounts.map((acc, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleFillDemo(acc)}
                className="text-left p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition group"
              >
                <div className="text-xs font-bold text-white group-hover:text-cyan-300 transition">
                  {acc.label}
                </div>
                <div className="text-[11px] font-mono text-slate-400 group-hover:text-slate-300 truncate">
                  {acc.email}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Sign In Card */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8 sm:p-10">
          {/* Header */}
          <div className="mb-6">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Sign in to Sahayog AI
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Access community crisis coordination platform
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Address */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 text-slate-900 placeholder-slate-400 bg-white"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 text-slate-900 placeholder-slate-400 bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-slate-300"
                />
                <span className="text-xs text-slate-600 font-medium">Remember me</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl font-bold text-sm text-white bg-brand-600 hover:bg-brand-700 active:bg-brand-800 shadow-md shadow-brand-600/25 disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Social Auth Divider */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-white text-slate-400 uppercase tracking-wider font-semibold">
                  Or continue with
                </span>
              </div>
            </div>

            {/* Google OAuth Disabled Chip */}
            <div className="mt-4">
              <button
                type="button"
                disabled
                title="Google OAuth can be enabled in production deployment."
                className="w-full py-2.5 px-3 border border-slate-200 rounded-xl text-xs font-semibold text-slate-500 bg-slate-50 cursor-not-allowed opacity-75 flex items-center justify-center gap-2 hover:bg-slate-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Google (Configure OAuth in Settings)</span>
              </button>
            </div>
          </div>

          {/* Bottom Register Prompt */}
          <div className="mt-8 text-center text-xs text-slate-600">
            <span>Don&apos;t have an account? </span>
            <Link
              href="/register"
              className="font-bold text-brand-600 hover:text-brand-700 hover:underline"
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
