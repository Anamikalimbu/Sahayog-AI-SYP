"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { loginSchema } from "@/lib/schemas/auth";
import {
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Zap,
  MapPin,
  Radio,
  ArrowRight,
  PhoneCall,
  X,
  CheckCircle2,
} from "lucide-react";

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const { locale, setLocale, t } = useI18n();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  // Google / Gmail modal states
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleName, setGoogleName] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");

  // Demo auto-fill helper
  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrors({});
    setServerError("");
  };

  const handleOpenGoogle = () => {
    setGoogleError("");
    setGoogleEmail(email.trim() || "");
    setShowGoogleModal(true);
  };

  const handleGoogleSubmit = async (e) => {
    if (e) e.preventDefault();
    setGoogleError("");
    const targetEmail = googleEmail.trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes("@")) {
      setGoogleError("Please enter a valid Gmail / Google email address.");
      return;
    }

    setGoogleLoading(true);
    try {
      await loginWithGoogle({
        email: targetEmail,
        full_name: googleName.trim() || undefined,
      });
    } catch (err) {
      setGoogleError(err.message || "Google sign-in failed. Please try again.");
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setServerError("");

    const cleanEmail = email.trim().toLowerCase();
    const validation = loginSchema.safeParse({
      email: cleanEmail,
      password,
      remember_me: rememberMe,
    });

    if (!validation.success) {
      const fieldErrors = {};
      validation.error.errors.forEach((err) => {
        fieldErrors[err.path[0]] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    try {
      await login(cleanEmail, password, rememberMe);
    } catch (err) {
      setServerError(err.message || "Failed to sign in. Please verify your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950">
      {/* Top Banner: Emergency notice */}
      <div className="lg:hidden bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold text-center flex items-center justify-center space-x-1">
        <PhoneCall className="w-3.5 h-3.5" />
        <span>In emergency call 100 / 101 / 102 first</span>
      </div>

      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl pointer-events-none"></div>

        <div>
          {/* Logo & Lang Switcher */}
          <div className="flex items-center justify-between mb-12">
            <Link href="/" className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-brand-500 flex items-center justify-center font-black text-white text-xl shadow-md">
                S
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight text-white block">
                  Sahayog AI
                </span>
                <span className="text-[10px] text-brand-300 font-semibold tracking-wider uppercase block">
                  Nepal Crisis Intelligence
                </span>
              </div>
            </Link>

            {/* Language Toggle */}
            <div className="inline-flex rounded-lg border border-slate-700 bg-slate-800/80 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`px-2.5 py-1 rounded-md transition ${
                  locale === "en"
                    ? "bg-brand-600 text-white font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("ne")}
                className={`px-2.5 py-1 rounded-md transition ${
                  locale === "ne"
                    ? "bg-brand-600 text-white font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                नेपाली
              </button>
            </div>
          </div>

          {/* Heading */}
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3 leading-snug">
              Rapid, AI-Assisted Crisis Coordination for Nepal
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Transforming raw distress signals into verified, prioritized emergency tasks for community volunteers and response units.
            </p>
          </div>

          {/* 3 Value Proposition Bullets */}
          <div className="space-y-4 mb-10">
            <div className="flex items-start space-x-3.5">
              <div className="w-8 h-8 rounded-lg bg-brand-500/20 text-brand-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Instant AI Report Structuring</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Natural language extraction in Nepali and English with transparent confidence scoring.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Geospatial Resource Linking</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  PostGIS distance-based matching of nearest available relief supplies and volunteers.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Human-In-The-Loop Verification</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Coordinators confirm all duplicate merges and task dispatches with full audit trails.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Demo Credentials Quick-Select Pill Box */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 text-xs">
          <p className="font-bold text-slate-300 uppercase tracking-wider text-[11px] mb-2">
            Demo Credentials — Anamika Limbu (Click to fill):
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("admin@sahayog.test", "Admin123!")}
              className="p-2 bg-slate-700/60 hover:bg-slate-700 text-left rounded-lg transition"
            >
              <span className="font-semibold text-white block">Anamika Limbu (Admin)</span>
              <span className="text-[10px] text-slate-400 block truncate">admin@sahayog.test</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("coordinator@sahayog.test", "Coordinator123!")}
              className="p-2 bg-slate-700/60 hover:bg-slate-700 text-left rounded-lg transition"
            >
              <span className="font-semibold text-white block">Anamika Limbu (Coord)</span>
              <span className="text-[10px] text-slate-400 block truncate">coordinator@sahayog.test</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("volunteer@sahayog.test", "Volunteer123!")}
              className="p-2 bg-slate-700/60 hover:bg-slate-700 text-left rounded-lg transition"
            >
              <span className="font-semibold text-white block">Anamika Limbu (Vol)</span>
              <span className="text-[10px] text-slate-400 block truncate">volunteer@sahayog.test</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo("citizen@sahayog.test", "Citizen123!")}
              className="p-2 bg-slate-700/60 hover:bg-slate-700 text-left rounded-lg transition"
            >
              <span className="font-semibold text-white block">Anamika Limbu (Citizen)</span>
              <span className="text-[10px] text-slate-400 block truncate">citizen@sahayog.test</span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="lg:w-7/12 flex items-center justify-center p-6 sm:p-12 lg:p-16">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 p-8 sm:p-10 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {t("auth.login_title")}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {t("auth.login_subtitle")}
            </p>
          </div>

          {serverError && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-xl flex items-start space-x-3 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500 dark:text-red-400" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                {t("auth.email")}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition ${
                  errors.email ? "border-red-500 dark:border-red-600" : "border-slate-200 dark:border-slate-700"
                }`}
              />
              {errors.email && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.email}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {t("auth.password")}
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
                >
                  {t("auth.forgot_password")}
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-4 py-2.5 pr-10 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition ${
                    errors.password ? "border-red-500 dark:border-red-600" : "border-slate-200 dark:border-slate-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 focus:outline-none"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.password}</p>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex items-center">
              <input
                id="remember_me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-brand-600 border-slate-300 dark:border-slate-700 rounded focus:ring-brand-500"
              />
              <label htmlFor="remember_me" className="ml-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                {t("auth.remember_me")}
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 active:bg-brand-800 text-white font-semibold text-sm rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-70"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>{t("auth.sign_in_btn")}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* OAuth Row (Live Google / Gmail Sign-In) */}
            <div className="pt-2">
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                <span className="flex-shrink mx-4 text-xs font-medium text-slate-400 dark:text-slate-500 uppercase">
                  Or continue with
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
              </div>

              <div className="mt-2">
                <button
                  type="button"
                  onClick={handleOpenGoogle}
                  className="w-full py-2.5 px-4 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-xs transition flex items-center justify-center space-x-2"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#EA4335"
                      d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.1-2.1.4-2.8L1.9 6.3C.7 8.7 0 11.2 0 14s.7 5.3 1.9 7.7l3.7-2.9z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"
                    />
                  </svg>
                  <span>Continue with Google / Gmail</span>
                </button>
              </div>
            </div>
          </form>

          {/* Google Sign-in Modal */}
          {showGoogleModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z" />
                        <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z" />
                        <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.1-2.1.4-2.8L1.9 6.3C.7 8.7 0 11.2 0 14s.7 5.3 1.9 7.7l3.7-2.9z" />
                        <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z" />
                      </svg>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Sign in with Google</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowGoogleModal(false)}
                    className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Enter your Gmail address to sign in or instantly register as a Citizen responder.
                </p>

                {googleError && (
                  <div className="mb-3 p-2.5 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                    {googleError}
                  </div>
                )}

                <form onSubmit={handleGoogleSubmit} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Gmail Address
                    </label>
                    <input
                      type="email"
                      required
                      value={googleEmail}
                      onChange={(e) => setGoogleEmail(e.target.value)}
                      placeholder="e.g. yourname@gmail.com"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Full Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={googleName}
                      onChange={(e) => setGoogleName(e.target.value)}
                      placeholder="e.g. Anamika Limbu"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900"
                    />
                  </div>

                  <div className="pt-2 flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowGoogleModal(false)}
                      className="w-1/2 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={googleLoading}
                      className="w-1/2 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 disabled:opacity-70"
                    >
                      {googleLoading ? (
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <span>Continue</span>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Register Link */}
          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t("auth.need_account")}{" "}
              <Link
                href="/register"
                className="font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
              >
                {t("auth.register_btn")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
