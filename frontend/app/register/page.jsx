"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldAlert,
  User,
  Users,
  ShieldCheck,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Car,
  Award,
  ArrowRight,
} from "lucide-react";
import zxcvbn from "zxcvbn";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

const AVAILABLE_SKILLS = [
  "First Aid & CPR",
  "Search & Rescue",
  "Medical Triage",
  "Water Rescue",
  "Heavy Vehicle Driving",
  "Nepali/Local Translation",
  "Shelter Management",
  "Food Distribution",
];

const VEHICLE_OPTIONS = [
  { value: "", label: "No vehicle (Pedestrian responder)" },
  { value: "Motorcycle", label: "Motorcycle / Scooter" },
  { value: "4WD Vehicle", label: "4WD Jeep / SUV" },
  { value: "Light Truck", label: "Pickup / Light Truck" },
  { value: "Boat", label: "Inflatable / Rescue Boat" },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const { t } = useI18n();
  const router = useRouter();

  const [role, setRole] = useState("citizen"); // citizen or volunteer
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Volunteer specific fields
  const [selectedSkills, setSelectedSkills] = useState(["First Aid & CPR"]);
  const [vehicleType, setVehicleType] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Calculate password strength using zxcvbn
  const passwordScore = password ? zxcvbn(password).score : 0;
  const strengthLabels = ["Very Weak", "Weak", "Fair", "Strong", "Very Strong"];
  const strengthColors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-amber-500",
    "bg-emerald-500",
    "bg-green-600",
  ];

  const toggleSkill = (skill) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter((s) => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please verify and try again.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must contain at least 8 characters.");
      return;
    }

    setIsLoading(true);

    try {
      const payload = {
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
        role,
        phone: phone.trim() || null,
      };

      if (role === "volunteer") {
        payload.skills = selectedSkills;
        payload.vehicle_type = vehicleType || null;
        payload.is_available = isAvailable;
      }

      await register(payload);

      if (role === "citizen") {
        router.push("/citizen");
      } else {
        router.push("/pending-approval");
      }
    } catch (err) {
      const errCode = err?.error?.code;
      const errMsg = err?.error?.message;
      const fields = err?.error?.fields;

      if (errCode === "validation_error" && fields) {
        const firstField = Object.keys(fields)[0];
        setErrorMessage(`${firstField}: ${fields[firstField]}`);
      } else {
        setErrorMessage(errMsg || "An error occurred during registration. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-4xl">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Left Column: Context Framing (5 cols) */}
          <div className="md:col-span-5 bg-slate-900 text-white p-8 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-crimson-600/20 blur-3xl pointer-events-none" />

            <div className="relative z-10">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-crimson-600 flex items-center justify-center text-white shadow-lg">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-bold tracking-tight">
                    Sahayog <span className="text-crimson-500">AI</span>
                  </span>
                  <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">
                    Nepal Crisis Platform
                  </span>
                </div>
              </Link>

              <div className="mt-8 space-y-3">
                <h2 className="text-xl font-extrabold text-white leading-tight">
                  Join Nepal&apos;s Crisis Response Network
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Register as a citizen to submit emergency reports, or sign up as a field volunteer to receive coordinated rescue assignments.
                </p>
              </div>

              {/* Roles Guide */}
              <div className="mt-6 space-y-3">
                <div
                  onClick={() => setRole("citizen")}
                  className={`p-3 rounded-xl border cursor-pointer transition ${
                    role === "citizen"
                      ? "bg-slate-800 border-crimson-500/80 shadow-sm"
                      : "bg-slate-800/40 border-slate-700/60 opacity-80"
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <User className="w-4 h-4 text-blue-400" />
                    <span>Citizen Reporter</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Instant access: Report emergencies, request relief supplies, and view verified crisis maps.
                  </p>
                </div>

                <div
                  onClick={() => setRole("volunteer")}
                  className={`p-3 rounded-xl border cursor-pointer transition ${
                    role === "volunteer"
                      ? "bg-slate-800 border-crimson-500/80 shadow-sm"
                      : "bg-slate-800/40 border-slate-700/60 opacity-80"
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Users className="w-4 h-4 text-emerald-400" />
                    <span>Volunteer Responder</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Requires admin approval: Accept verified rescue tasks, manage supplies, and coordinate in the field.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-8 pt-4 border-t border-slate-800 text-[11px] text-slate-400">
              <span>Coordinators and Administrators are agency-assigned via direct invite.</span>
            </div>
          </div>

          {/* Right Column: Registration Form (7 cols) */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
            <div className="mb-5">
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                {t("auth.register_title")}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t("auth.register_subtitle")}
              </p>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="leading-snug">{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role Selection Segmented Control */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t("auth.role_label")}
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setRole("citizen")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                      role === "citizen"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    <span>{t("auth.citizen_role")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole("volunteer")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                      role === "volunteer"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t("auth.volunteer_role")}</span>
                  </button>
                </div>
              </div>

              {/* Full Name & Phone Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t("auth.full_name")} *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ramesh Adhikari"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-crimson-500 text-slate-900 placeholder-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t("auth.phone")}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+977-98XXXXXXXX"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-crimson-500 text-slate-900 placeholder-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t("auth.email")} *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-crimson-500 text-slate-900 placeholder-slate-400"
                  />
                </div>
              </div>

              {/* Passwords */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t("auth.password")} *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-9 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-crimson-500 text-slate-900 placeholder-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t("auth.confirm_password")} *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-crimson-500 text-slate-900 placeholder-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* Password Strength Meter */}
              {password && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Password Strength:</span>
                    <span className="font-semibold text-slate-700">
                      {strengthLabels[passwordScore]}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden flex gap-0.5">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-full flex-1 transition-all ${
                          i <= passwordScore ? strengthColors[passwordScore] : "bg-transparent"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Volunteer Specific Section */}
              {role === "volunteer" && (
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t("auth.skills_label")}</span>
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {AVAILABLE_SKILLS.map((skill) => {
                        const isSelected = selectedSkills.includes(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => toggleSkill(skill)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                              isSelected
                                ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                : "bg-white text-slate-700 border-slate-300 hover:border-slate-400"
                            }`}
                          >
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t("auth.vehicle_label")}</span>
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      className="w-full py-1.5 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-crimson-500"
                    >
                      {VEHICLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={isAvailable}
                      onChange={(e) => setIsAvailable(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                    />
                    <span className="text-xs text-slate-700 font-medium">
                      {t("auth.availability_label")}
                    </span>
                  </label>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-2.5 px-4 rounded-xl font-semibold text-sm text-white bg-crimson-600 hover:bg-crimson-700 active:bg-crimson-800 shadow-md shadow-crimson-600/20 disabled:opacity-60 transition flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{t("auth.register_button")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Bottom Login Prompt */}
            <div className="mt-5 text-center text-xs text-slate-600">
              <span>{t("auth.have_account")} </span>
              <Link
                href="/login"
                className="font-semibold text-crimson-600 hover:text-crimson-700"
              >
                {t("auth.login_button")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
