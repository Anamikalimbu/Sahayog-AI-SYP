"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import {
  History,
  CheckCircle2,
  Calendar,
  Clock,
  Package,
  Loader2,
  Shield,
  Search,
} from "lucide-react";

export default function VolunteerTaskHistoryPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.get("/tasks");
        const allTasks = Array.isArray(res) ? res : res.data || [];
        setTasks(allTasks);
      } catch (err) {
        console.error("Failed to load task history:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const completedOrConfirmed = tasks.filter(
    (t) => t.status === "completed" || t.status === "confirmed" || t.status === "rejected"
  );

  const filtered = completedOrConfirmed.filter((t) =>
    t.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout allowedRoles={["volunteer", "coordinator", "admin"]} title="Mission History & Logs">
      <div className="space-y-6">
        {/* Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Volunteer Mission Log</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Permanent audit history of deployed responses, relief operations, and verified outcomes
              </p>
            </div>
          </div>

          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search history..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>

        {/* History Table / List */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400 dark:text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
              <p className="text-sm">Retrieving mission logs...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-400 dark:text-slate-500">
              <History className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p className="text-base font-semibold text-slate-700 dark:text-slate-200">No completed missions recorded yet</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                Completed and verified tasks will be archived here with timestamped evidence.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((task) => (
                <div key={task.id} className="p-5 hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center space-x-2.5">
                      <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                        #{task.id.slice(0, 8)}
                      </span>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">{task.title}</h3>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        task.status === "confirmed"
                          ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                          : task.status === "completed"
                          ? "bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300"
                          : "bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300"
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{task.description}</p>

                  {task.progress_notes && (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 font-mono">
                      {task.progress_notes}
                    </div>
                  )}

                  {task.reject_reason && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300">
                      <strong>Decline Reason:</strong> {task.reject_reason}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center space-x-4">
                      {task.completed_at && (
                        <span className="flex items-center space-x-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Completed: {new Date(task.completed_at).toLocaleString()}</span>
                        </span>
                      )}
                      {task.confirmed_at && (
                        <span className="flex items-center space-x-1">
                          <Shield className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                          <span>Verified: {new Date(task.confirmed_at).toLocaleString()}</span>
                        </span>
                      )}
                    </div>
                    {task.resource && (
                      <span className="text-slate-600 dark:text-slate-300 font-medium">
                        Resource: {task.resource.name} ({task.allocated_quantity} {task.resource.unit})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
