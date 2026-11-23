"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { registerSchema } from "@/lib/schemas/auth";
import {
  AlertCircle,
  Eye,
  EyeOff,
  UserCheck,
  HeartHandshake,
  ShieldAlert,
  ArrowRight,
  Info,
} from "lucide-react";

export default function RegisterPage() {
  const { register } = useAuth();
  const { locale, setLocale, t } = useI18n();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("citizen");
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [skills, setSkills] = useState("");
  const [vehicleType, setVehicleType] = useState("");

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  // Password strength calculation
  const getPasswordStrength = (pass) => {
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;
    return score; // 0 to 4
  };

  const strength = getPasswordStrength(password);
  const strengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["bg-red-500", "bg-red-400", "bg-amber-500", "bg-blue-500", "bg-emerald-500"];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setServerError("");

    const payload = {
      full_name: fullName,
      email,
      phone: phone || undefined,
      role,
      preferred_language: preferredLanguage,
      password,
      confirm_password: confirmPassword,
      skills: role === "volunteer" ? skills : undefined,
      vehicle_type: role === "volunteer" ? vehicleType : undefined,
    };

    const validation = registerSchema.safeParse(payload);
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
      await register({
        email: payload.email,
        full_name: payload.full_name,
        password: payload.password,
        role: payload.role,
        phone: payload.phone,
        preferred_language: payload.preferred_language,
        skills: payload.skills ? payload.skills.split(",").map((s) => s.trim()) : undefined,
        vehicle_type: payload.vehicle_type,
      });
    } catch (err) {
      setServerError(err.message || "Registration failed. Please check your information.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Top Header & Language Toggle */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md flex items-center justify-between px-4 sm:px-0 mb-6">
        <Link href="/" className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-400 flex items-center justify-center font-black text-white text-lg shadow-sm">
            S
          </div>
          <span className="font-extrabold text-xl tracking-tight text-slate-900">
            Sahayog AI
          </span>
        </Link>

        {/* Language Switcher */}
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium shadow-sm">
          <button
            type="button"
            onClick={() => {
              setLocale("en");
              setPreferredLanguage("en");
            }}
            className={`px-2.5 py-1 rounded-md transition ${
              locale === "en" ? "bg-brand-600 text-white font-bold" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => {
              setLocale("ne");
              setPreferredLanguage("ne");
            }}
            className={`px-2.5 py-1 rounded-md transition ${
              locale === "ne" ? "bg-brand-600 text-white font-bold" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            नेपाली
          </button>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-xl px-4 sm:px-0">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-sm rounded-2xl border border-slate-200">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900">
              {t("auth.register_title")}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t("auth.register_subtitle")}
            </p>
          </div>

          {serverError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-3 text-sm text-red-700">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Role Selection (Citizen vs Volunteer per ADR-003) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                {t("auth.role")}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Citizen Option */}
                <button
                  type="button"
                  onClick={() => setRole("citizen")}
                  className={`p-4 rounded-xl border text-left transition flex items-start space-x-3 ${
                    role === "citizen"
                      ? "border-brand-500 bg-brand-50/50 ring-2 ring-brand-500"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg ${
                      role === "citizen"
                        ? "bg-brand-500 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">
                      {t("auth.citizen_role")}
                    </span>
                    <span className="text-xs text-slate-500 block mt-0.5">
                      Report crises, track incident status & receive alerts
                    </span>
                  </div>
                </button>

                {/* Volunteer Option */}
                <button
                  type="button"
                  onClick={() => setRole("volunteer")}
                  className={`p-4 rounded-xl border text-left transition flex items-start space-x-3 ${
                    role === "volunteer"
                      ? "border-brand-500 bg-brand-50/50 ring-2 ring-brand-500"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg ${
                      role === "volunteer"
                        ? "bg-brand-500 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <HeartHandshake className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-slate-900 block">
                      {t("auth.volunteer_role")}
                    </span>
                    <span className="text-xs text-slate-500 block mt-0.5">
                      Accept crisis tasks, provide field relief & evidence
                    </span>
                  </div>
                </button>
              </div>

              {/* Note about admin & coordinator roles */}
              <div className="mt-2 flex items-center space-x-1.5 text-[11px] text-slate-500">
                <Info className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Coordinator and Admin roles are provisioned exclusively by organization administrators.
                </span>
              </div>
            </div>

            {/* Volunteer Pending Notice Banner */}
            {role === "volunteer" && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-3 text-xs text-amber-800">
                <ShieldAlert className="w-5 h-5 flex-shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold text-amber-900">Volunteer Approval Required</p>
                  <p className="mt-0.5">{t("auth.pending_notice")}</p>
                </div>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                {t("auth.full_name")}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Anamika Limbu"
                className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition ${
                  errors.full_name ? "border-red-500" : "border-slate-200"
                }`}
              />
              {errors.full_name && (
                <p className="text-xs text-red-600 mt-1">{errors.full_name}</p>
              )}
            </div>

            {/* Email & Phone Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("auth.email")}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="anamika@example.com"
                  className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition ${
                    errors.email ? "border-red-500" : "border-slate-200"
                  }`}
                />
                {errors.email && (
                  <p className="text-xs text-red-600 mt-1">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("auth.phone")}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+977-98XXXXXXXX"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition"
                />
              </div>
            </div>

            {/* Volunteer Specific Fields */}
            {role === "volunteer" && (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Volunteer Qualifications
                </p>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {t("auth.volunteer_skills")}
                  </label>
                  <input
                    type="text"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="First Aid, CPR, Search & Rescue, Swimming"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {t("auth.vehicle_type")}
                  </label>
                  <input
                    type="text"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    placeholder="4x4 Truck, Motorcycle, None"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>
            )}

            {/* Password & Confirm Password Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("auth.password")}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full px-4 py-2.5 pr-10 bg-slate-50 border rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition ${
                      errors.password ? "border-red-500" : "border-slate-200"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-600 mt-1">{errors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  {t("auth.confirm_password")}
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition ${
                    errors.confirm_password ? "border-red-500" : "border-slate-200"
                  }`}
                />
                {errors.confirm_password && (
                  <p className="text-xs text-red-600 mt-1">{errors.confirm_password}</p>
                )}
              </div>
            </div>

            {/* Password Strength Meter */}
            {password && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">{t("auth.password_strength")}:</span>
                  <span className="font-semibold text-slate-700">
                    {strengthLabels[strength]}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-full transition-all ${
                        step <= strength ? strengthColors[strength] : "bg-slate-200"
                      }`}
                    ></div>
                  ))}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-70 mt-4"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>{t("auth.register_btn")}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Link to Login */}
          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-600">
              {t("auth.have_account")}{" "}
              <Link
                href="/login"
                className="font-bold text-brand-600 hover:text-brand-700 transition"
              >
                {t("auth.sign_in_btn")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
