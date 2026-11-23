"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import {
  User,
  Phone,
  Mail,
  Languages,
  Shield,
  Save,
  CheckCircle2,
  FileText,
  Clock,
  Loader2,
  AlertTriangle,
} from "lucide-react";

export default function CitizenProfilePage() {
  const { user, login } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || "Anamika Limbu");
  const [phone, setPhone] = useState(user?.phone || "+977-9801234567");
  const [language, setLanguage] = useState(user?.preferred_language || "ne");
  const [reportsCount, setReportsCount] = useState(0);
  const [verifiedCount, setVerifiedCount] = useState(0);

  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "Anamika Limbu");
      setPhone(user.phone || "+977-9801234567");
      setLanguage(user.preferred_language || "ne");

      // Fetch user's reports count
      api.get("/incidents?page_size=100")
        .then((res) => {
          const items = res.items || res.data?.items || [];
          setReportsCount(items.length);
          setVerifiedCount(items.filter((i) => i.verification_state === "verified").length);
        })
        .catch(() => {});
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
      showToast("Profile details updated successfully!");
    } catch (err) {
      alert("Failed to update profile: " + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout allowedRoles={["citizen", "coordinator", "admin", "volunteer"]} title="Citizen Profile">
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
                  <span>{user?.email || "citizen@sahayog.test"}</span>
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center space-x-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{phone}</span>
                </span>
              </div>
              <div className="pt-0.5">
                <span className="px-2.5 py-0.5 bg-brand-50 text-brand-700 text-[11px] font-bold rounded-lg uppercase tracking-wide border border-brand-200">
                  Citizen Reporter
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-center">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl min-w-[90px]">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Reports</span>
              <span className="text-xl font-black text-slate-800">{reportsCount}</span>
            </div>
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl min-w-[90px]">
              <span className="text-[10px] font-bold text-emerald-600 uppercase block">Verified</span>
              <span className="text-xl font-black text-emerald-700">{verifiedCount}</span>
            </div>
          </div>
        </div>

        {/* Edit Form & Account Security Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left 2 Cols: Edit Details Form */}
          <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
              <User className="w-4 h-4 text-brand-600" />
              <h3 className="font-bold text-sm text-slate-900">Personal & Contact Details</h3>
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
                  placeholder="Anamika Limbu"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-semibold text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Primary Contact Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+977-9801234567"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-mono font-medium text-slate-900"
                  required
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Used by dispatchers and rescue squads to coordinate emergency assistance.
                </span>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Preferred Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-xs font-semibold text-slate-900"
                >
                  <option value="ne">नेपाली (Nepali)</option>
                  <option value="en">English (US/UK)</option>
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
                  <span>{saving ? "Saving..." : "Save Profile Details"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right 1 Col: Account Metadata & Hotlines */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3 text-xs">
              <div className="flex items-center space-x-2 border-b border-slate-100 pb-2.5">
                <Shield className="w-4 h-4 text-emerald-600" />
                <h4 className="font-bold text-slate-900">Account Credentials</h4>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Account Role:</span>
                  <span className="font-semibold text-slate-800 capitalize">{user?.role || "Citizen"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Account Status:</span>
                  <span className="font-semibold text-emerald-600">Active / Verified</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Security Encryption:</span>
                  <span className="font-mono text-slate-700">Argon2id (Strict)</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl space-y-2 text-xs">
              <span className="font-bold text-red-800 block flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <span>Emergency Contact Numbers</span>
              </span>
              <p className="text-[11px] text-red-700 leading-tight">
                For life-threatening emergencies, call official services first:
              </p>
              <div className="space-y-1 font-mono font-bold text-red-900 text-[11px]">
                <div>Nepal Police: 100</div>
                <div>Fire Department: 101</div>
                <div>Ambulance: 102</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
