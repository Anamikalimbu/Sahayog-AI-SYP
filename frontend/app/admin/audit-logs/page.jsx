"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  History,
  Search,
  Filter,
  Download,
  ArrowLeft,
  Calendar,
  User,
  Shield,
  ChevronLeft,
  ChevronRight,
  Code,
  Eye,
  X,
} from "lucide-react";
import RoleShell from "@/components/layout/RoleShell";
import { apiClient } from "@/lib/api";

const ACTION_COLORS = {
  login_success: "bg-emerald-100 text-emerald-800 border-emerald-200",
  login_failed: "bg-red-100 text-red-800 border-red-200",
  volunteer_approved: "bg-blue-100 text-blue-800 border-blue-200",
  volunteer_rejected: "bg-orange-100 text-orange-800 border-orange-200",
  user_deactivated: "bg-red-100 text-red-800 border-red-200",
  user_reactivated: "bg-emerald-100 text-emerald-800 border-emerald-200",
  user_invited: "bg-purple-100 text-purple-800 border-purple-200",
  role_changed: "bg-amber-100 text-amber-800 border-amber-200",
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const [targetTypeFilter, setTargetTypeFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Inspector modal state
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      let query = `/api/v1/audit-logs?page=${page}&page_size=${pageSize}`;
      if (actionFilter) query += `&action=${encodeURIComponent(actionFilter)}`;
      if (targetTypeFilter) query += `&target_type=${encodeURIComponent(targetTypeFilter)}`;

      const data = await apiClient(query);
      setLogs(data.items || []);
      setTotal(data.total || 0);
      setTotalPages(data.pages || 1);
    } catch {
      setLogs([]);
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, actionFilter, targetTypeFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <RoleShell role="admin" title="Security & Audit Trail">
      <div className="space-y-6">
        {/* Header Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <h2 className="text-xl font-bold text-slate-900">Immutable Audit Trail</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1 ml-7">
              Append-only security log of sensitive system events ({total} total recorded)
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {/* Filter by action */}
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="py-1.5 px-3 text-xs rounded-xl border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-crimson-500"
            >
              <option value="">All Actions</option>
              <option value="login_success">login_success</option>
              <option value="login_failed">login_failed</option>
              <option value="volunteer_approved">volunteer_approved</option>
              <option value="volunteer_rejected">volunteer_rejected</option>
              <option value="user_deactivated">user_deactivated</option>
              <option value="user_reactivated">user_reactivated</option>
              <option value="user_invited">user_invited</option>
              <option value="role_changed">role_changed</option>
            </select>

            {/* Export Button */}
            <a
              href={`/api/v1/audit-logs/export${actionFilter ? `?action=${encodeURIComponent(actionFilter)}` : ""}`}
              download
              className="px-3.5 py-1.5 bg-crimson-600 hover:bg-crimson-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </a>
          </div>
        </div>

        {/* Logs Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">IP / Client</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-400">
                      Loading audit events...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-slate-400">
                      No audit events matching criteria.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const badgeClass =
                      ACTION_COLORS[log.action] || "bg-slate-100 text-slate-800 border-slate-200";

                    return (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString()}
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-900">
                            {log.actor_name || "System"}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}`}
                          >
                            {log.action}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-slate-600">
                          <span className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                            {log.target_type}:{log.target_id ? log.target_id.slice(0, 8) : "none"}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                          {log.ip || "127.0.0.1"}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedLog(log)}
                            className="p-1 text-slate-400 hover:text-crimson-600 rounded hover:bg-slate-100 transition"
                            title="Inspect metadata"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {page} of {totalPages} ({total} events)
            </span>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Metadata Inspector Modal */}
        {selectedLog && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
              <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-crimson-400" />
                  <h3 className="text-base font-bold">Audit Event Details</h3>
                </div>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-slate-500 block">Action:</span>
                    <strong className="text-slate-900">{selectedLog.action}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Timestamp:</span>
                    <strong className="text-slate-900 font-mono">
                      {new Date(selectedLog.created_at).toLocaleString()}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Actor:</span>
                    <strong className="text-slate-900">{selectedLog.actor_name || "System"}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">IP Address:</span>
                    <strong className="text-slate-900 font-mono">{selectedLog.ip || "127.0.0.1"}</strong>
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-slate-700 block mb-1">
                    Sanitized Event Metadata:
                  </span>
                  <pre className="p-3 bg-slate-900 text-emerald-400 rounded-xl text-xs font-mono overflow-x-auto max-h-60">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>

                <div className="pt-2 text-right">
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleShell>
  );
}
