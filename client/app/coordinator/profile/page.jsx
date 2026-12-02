"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import Link from "next/link";
import {
  User,
  Phone,
  Mail,
  Shield,
  Save,
  CheckCircle2,
  Building2,
  MapPin,
  Clock,
  Loader2,
  AlertTriangle,
  Award,
} from "lucide-react";

export default function CoordinatorProfilePage() {
  const { user } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || "Anamika Limbu (Lead Coordinator)");
  const [phone, setPhone] = useState(user?.phone || "+977-9812345678");
  const [language, setLanguage] = useState(user?.preferred_language || "en");

  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "Anamika Limbu (Lead Coordinator)");
      setPhone(user.phone || "+977-9812345678");
      setLanguage(user.preferred_language || "en");
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return;
    try {
      setSaving(true);
      await api.patch(`/users/${user.id}`, {
        full_name: fullName,
        phone: phone,
        preferred_language: language,
      });
      showToast("Coordinator profile updated successfully!");
    } catch (err) {
      alert("Failed to update profile: " + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Coordinator Profile">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Toast */}
        {toastMessage && (
          <div className="p-3 bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{toastMessage}</span>
            </div>
            <button onClick={() => setToastMessage(null)} className="text-white font-bold ml-2">
              ×
            </button>
          </div>
        )}

        {/* Profile Header Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 text-white flex items-center justify-center font-black text-2xl shadow-md">
              {fullName?.charAt(0) || "A"}
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {fullName}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>{user?.email || "coordinator@sahayog.test"}</span>
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="flex items-center space-x-1">
                  <Building2 className="w-3.5 h-3.5 text-brand-500 dark:text-brand-400" />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Koshi Disaster Response HQ</span>
                </span>
              </div>
              <div className="pt-0.5">
                <span className="px-2.5 py-0.5 bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 text-[11px] font-bold rounded-lg uppercase tracking-wide border border-brand-200 dark:border-brand-800">
                  Crisis Operations Coordinator
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Link
              href="/coordinator"
              className="px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-sm transition"
            >
              Command Center →
            </Link>
          </div>
        </div>

        {/* Details & Department Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <User className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Coordinator Identity & Contact</h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Full Name & Designation
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Anamika Limbu (Lead Coordinator)"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Duty Contact Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+977-9812345678"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-mono font-medium text-slate-900 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  System Language Preference
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  <option value="en">English (US/UK)</option>
                  <option value="ne">नेपाली (Nepali)</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white font-bold rounded-xl transition shadow-sm flex items-center space-x-1.5 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{saving ? "Saving..." : "Update Coordinator Profile"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Jurisdiction & Authorizations */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 text-xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <Shield className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <h4 className="font-bold text-slate-900 dark:text-slate-100">Operational Jurisdiction</h4>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Department:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Koshi HQ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Locus Zone:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Sunsari, Morang</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Triage Authority:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">Full Verification & Dispatch</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Duplicate Merge:</span>
                  <span className="font-semibold text-brand-600 dark:text-brand-400">Authorized</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
