"use client";

import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import {
  Settings,
  Bell,
  Shield,
  Save,
  Building,
  User,
  Radio,
  Sliders,
} from "lucide-react";

export default function CoordinatorSettingsPage() {
  const { user } = useAuth();
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(true);
  const [priorityThreshold, setPriorityThreshold] = useState("75");
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Command Center Configuration">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xl shrink-0">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Coordinator Workspace Settings</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure alert dispatch thresholds, auto-refresh intervals, and regional staging rules
            </p>
          </div>
        </div>

        {saved && (
          <div className="p-3 bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md flex items-center justify-between">
            <span>Settings saved successfully.</span>
            <button onClick={() => setSaved(false)} className="text-white font-bold ml-2">
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Dispatch & Triage Thresholds */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Sliders className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Priority Thresholds & Queue Behavior
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Critical Escalation Priority Score Threshold: ({priorityThreshold})
                </label>
                <input
                  type="range"
                  min="50"
                  max="90"
                  step="5"
                  value={priorityThreshold}
                  onChange={(e) => setPriorityThreshold(e.target.value)}
                  className="w-full accent-brand-600"
                />
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                  Incidents scoring above this value trigger high-urgency notifications to online volunteers.
                </p>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Auto-refresh Dashboard Feed</p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Poll for new incoming incident reports every 15 seconds
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="w-4 h-4 text-brand-600 rounded border-slate-300 dark:border-slate-600 focus:ring-brand-500"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">High Priority Audio Chime</p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Play a sound alert when a Critical incident is reported
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={soundAlerts}
                  onChange={(e) => setSoundAlerts(e.target.checked)}
                  className="w-4 h-4 text-brand-600 rounded border-slate-300 dark:border-slate-600 focus:ring-brand-500"
                />
              </div>
            </div>
          </div>

          {/* Department Unit Details */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Building className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Assigned Department / Hub</h3>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 dark:text-slate-500 block font-semibold mb-1">Station Unit:</span>
                <p className="font-bold text-slate-800 dark:text-slate-200">Koshi Disaster Response HQ</p>
              </div>
              <div>
                <span className="text-slate-400 dark:text-slate-500 block font-semibold mb-1">Operational District:</span>
                <p className="font-bold text-slate-800 dark:text-slate-200">Sunsari (Province 1)</p>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center space-x-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>Save Configuration</span>
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
