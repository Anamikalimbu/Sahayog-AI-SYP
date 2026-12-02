"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import {
  FileText,
  Search,
  Filter,
  Shield,
  Clock,
  User,
  ChevronDown,
  ChevronRight,
  Loader2,
  RefreshCw,
  Database,
} from "lucide-react";

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [expandedLogId, setExpandedLogId] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append("page_size", "50");
      if (entityFilter !== "all") params.append("entity_type", entityFilter);
      if (search.trim()) params.append("q", search.trim());

      const res = await api.get(`/audit?${params.toString()}`);
      setLogs(res.items || res.data?.items || []);
      setTotalCount(res.total || res.data?.total || 0);
    } catch (err) {
      console.error("Failed to load audit trail:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchAuditLogs, 250);
    return () => clearTimeout(timer);
  }, [entityFilter, search]);

  const toggleExpand = (id) => {
    setExpandedLogId((prev) => (prev === id ? null : id));
  };

  return (
    <AppLayout allowedRoles={["admin"]} title="System Audit Logs">
      <div className="space-y-6">
        {/* Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Append-Only Audit Ledger</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Immutable, cryptographically indexed logs of all operational actions, verifications, and resource allocations
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl">
            {totalCount} Total Audit Records
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by action, entity ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Entity:</span>
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Entities</option>
              <option value="incident">Incidents</option>
              <option value="task">Tasks</option>
              <option value="resource">Resources</option>
              <option value="user">Users</option>
              <option value="department">Departments</option>
              <option value="auth">Auth & Sessions</option>
            </select>
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400 dark:text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
              <p className="text-sm">Querying audit database...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 dark:text-slate-500">
              <FileText className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p className="text-base font-semibold text-slate-700 dark:text-slate-200">No audit records found</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Actions performed on the platform will be logged here.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                return (
                  <div key={log.id} className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                    <div
                      onClick={() => toggleExpand(log.id)}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none"
                    >
                      <div className="flex items-center space-x-3">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                        )}

                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                              {log.action}
                            </span>
                            <span className="px-2 py-0.5 bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 rounded text-[10px] font-bold uppercase">
                              {log.entity_type}
                            </span>
                          </div>
                          {log.entity_id && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              Entity: {log.entity_id}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right text-xs text-slate-400 dark:text-slate-500 flex items-center space-x-4">
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                          <span>{new Date(log.created_at).toLocaleString()}</span>
                        </span>
                        {log.actor_id && (
                          <span className="hidden md:inline font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            Actor: {log.actor_id.slice(0, 8)}...
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Expanded Diff Viewer */}
                    {isExpanded && (
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                        {log.before && (
                          <div className="p-3 bg-red-50/50 dark:bg-red-950/30 border border-red-100 dark:border-red-900 rounded-xl">
                            <span className="font-sans font-bold text-red-700 dark:text-red-300 block mb-1">
                              State Before:
                            </span>
                            <pre className="text-[11px] text-red-900 dark:text-red-200 whitespace-pre-wrap overflow-x-auto">
                              {JSON.stringify(log.before, null, 2)}
                            </pre>
                          </div>
                        )}

                        {log.after && (
                          <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 rounded-xl">
                            <span className="font-sans font-bold text-emerald-700 dark:text-emerald-300 block mb-1">
                              State After / Payload:
                            </span>
                            <pre className="text-[11px] text-emerald-900 dark:text-emerald-200 whitespace-pre-wrap overflow-x-auto">
                              {JSON.stringify(log.after, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
