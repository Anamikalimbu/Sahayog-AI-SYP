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
  Loader2,
} from "lucide-react";

export default function AdminProfilePage() {
  const { user } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || "Anamika Limbu (Admin)");
  const [phone, setPhone] = useState(user?.phone || "+977-9801122334");
  const [language, setLanguage] = useState(user?.preferred_language || "en");

  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "Anamika Limbu (Admin)");
      setPhone(user.phone || "+977-9801122334");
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
      showToast("Admin profile updated successfully!");
    } catch (err) {
      alert("Failed to update profile: " + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout allowedRoles={["admin"]} title="Administrator Profile">
      <div className="max-w-4xl mx-auto space-y-6">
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

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-600 to-brand-500 text-white flex items-center justify-center font-black text-2xl shadow-md">
              {fullName?.charAt(0) || "A"}
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900 leading-tight">
                {fullName}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{user?.email || "admin@sahayog.test"}</span>
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center space-x-1">
                  <Building2 className="w-3.5 h-3.5 text-brand-500" />
                  <span className="font-semibold text-slate-700">National Crisis Coordination Cell</span>
                </span>
              </div>
              <div className="pt-0.5">
                <span className="px-2.5 py-0.5 bg-red-50 text-red-700 text-[11px] font-bold rounded-lg uppercase tracking-wide border border-red-200">
                  System Super Administrator
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Link
              href="/admin"
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition"
            >
              Admin Panel →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
              <User className="w-4 h-4 text-brand-600" />
              <h3 className="font-bold text-sm text-slate-900">Administrator Identity</h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Anamika Limbu (Admin)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-semibold text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Secure Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+977-9801122334"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-mono font-medium text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Language Preference
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-semibold text-slate-900"
                >
                  <option value="en">English (US/UK)</option>
                  <option value="ne">नेपाली (Nepali)</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition shadow-sm flex items-center space-x-1.5 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{saving ? "Saving..." : "Save Admin Details"}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3 text-xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-2.5">
                <Shield className="w-4 h-4 text-red-600" />
                <h4 className="font-bold text-slate-900">Security & Privileges</h4>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Security Clearance:</span>
                  <span className="font-semibold text-red-600 font-mono">Level 4 (Superadmin)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Audit Trail Query:</span>
                  <span className="font-semibold text-emerald-600">Full Access</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Volunteer Approval:</span>
                  <span className="font-semibold text-slate-800">Gatekeeper</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
