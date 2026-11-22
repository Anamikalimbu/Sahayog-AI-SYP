"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  User,
  Shield,
  Lock,
  Phone,
  Mail,
  Globe,
  Key,
  Laptop,
  Smartphone,
  LogOut,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
} from "lucide-react";
import zxcvbn from "zxcvbn";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useAuth } from "@/lib/auth";
import { apiClient } from "@/lib/api";

export default function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();

  // Profile Edit State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState("en");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwError, setPwError] = useState("");
  const [isUpdatingPw, setIsUpdatingPw] = useState(false);

  // Active Sessions State
  const [sessions, setSessions] = useState([]);
  const [sessionMsg, setSessionMsg] = useState("");

  const newPwScore = newPassword ? zxcvbn(newPassword).score : 0;
  const strengthLabels = ["Very Weak", "Weak", "Fair", "Strong", "Very Strong"];
  const strengthColors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-amber-500",
    "bg-emerald-500",
    "bg-green-600",
  ];

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
      setPhone(user.phone || "");
      setLanguage(user.preferred_language || "en");
    }
  }, [user]);

  // Fetch active sessions
  const fetchSessions = useCallback(async () => {
    try {
      const data = await apiClient("/api/v1/auth/sessions");
      setSessions(data || []);
    } catch {}
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // Update profile
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileError("");
    setIsUpdatingProfile(true);

    try {
      await apiClient("/api/v1/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          preferred_language: language,
        }),
      });
      setProfileMsg("Profile updated successfully.");
      await refreshUser();
    } catch (err) {
      setProfileError(err?.error?.message || "Failed to update profile.");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Change password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg("");
    setPwError("");

    if (newPassword !== confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setPwError("New password must contain at least 8 characters.");
      return;
    }

    setIsUpdatingPw(true);
    try {
      await apiClient("/api/v1/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setPwMsg("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwError(err?.error?.message || "Failed to update password.");
    } finally {
      setIsUpdatingPw(false);
    }
  };

  // Revoke specific session
  const handleRevokeSession = async (sessionId) => {
    try {
      await apiClient(`/api/v1/auth/sessions/${sessionId}`, { method: "DELETE" });
      setSessionMsg("Session terminated.");
      fetchSessions();
    } catch {}
  };

  // Logout all sessions
  const handleLogoutAll = async () => {
    try {
      await apiClient("/api/v1/auth/logout-all", { method: "POST" });
      logout();
    } catch {}
  };

  const getDashboardHref = () => {
    if (!user) return "/";
    switch (user.role) {
      case "admin":
        return "/admin";
      case "coordinator":
        return "/coordinator";
      case "volunteer":
        return "/volunteer";
      default:
        return "/citizen";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <Header />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
        {/* Top Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href={getDashboardHref()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-crimson-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Dashboard</span>
          </Link>

          <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-crimson-100 text-crimson-800">
            {user?.role} Account
          </span>
        </div>

        {/* Section 1: Profile Details Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200 mb-6">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Personal & Responder Profile</h2>
              <p className="text-xs text-slate-500">Manage your identity and language preferences</p>
            </div>
          </div>

          {profileMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>{profileMsg}</span>
            </div>
          )}

          {profileError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address (Primary Identity)
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+977-98XXXXXXXX"
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preferred Interface Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                >
                  <option value="en">English (EN)</option>
                  <option value="ne">नेपाली (NP)</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isUpdatingProfile}
                className="px-5 py-2.5 bg-crimson-600 hover:bg-crimson-700 text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-60 transition"
              >
                {isUpdatingProfile ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>

        {/* Section 2: Change Password */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200 mb-6">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Security & Password</h2>
              <p className="text-xs text-slate-500">
                Update your account password using argon2id secure verification
              </p>
            </div>
          </div>

          {pwMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>{pwMsg}</span>
            </div>
          )}

          {pwError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span>{pwError}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Password *
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full p-2.5 pr-10 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400"
                >
                  {showCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Password *
                </label>
                <div className="relative">
                  <input
                    type={showNew ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full p-2.5 pr-10 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400"
                  >
                    {showNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm New Password *
                </label>
                <input
                  type={showNew ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                />
              </div>
            </div>

            {newPassword && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Strength:</span>
                  <span className="font-semibold text-slate-700">{strengthLabels[newPwScore]}</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden flex gap-0.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`h-full flex-1 transition-all ${
                        i <= newPwScore ? strengthColors[newPwScore] : "bg-transparent"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isUpdatingPw}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-60 transition"
              >
                {isUpdatingPw ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>

        {/* Section 3: Active Device Sessions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Active Device Sessions</h2>
                <p className="text-xs text-slate-500">
                  Manage logged in browsers and mobile apps with rotating refresh tokens
                </p>
              </div>
            </div>

            <button
              onClick={handleLogoutAll}
              className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out All Devices</span>
            </button>
          </div>

          {sessionMsg && (
            <div className="mb-4 p-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs">
              {sessionMsg}
            </div>
          )}

          <div className="space-y-3">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-600 flex items-center justify-center">
                    <Laptop className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 truncate max-w-xs">
                        {sess.user_agent ? sess.user_agent.slice(0, 45) : "Browser Session"}
                      </span>
                      {sess.is_current && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Current Device
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      IP: {sess.ip || "127.0.0.1"} • Signed in {new Date(sess.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {!sess.is_current && (
                  <button
                    onClick={() => handleRevokeSession(sess.id)}
                    className="text-xs font-semibold text-red-600 hover:text-red-700 px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-red-50 transition"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
