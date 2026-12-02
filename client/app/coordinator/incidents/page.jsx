"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import Link from "next/link";
import { PriorityBadge } from "@/components/ui/Badge";
import { SkeletonTable } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  AlertTriangle,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  ArrowRight,
  Shield,
  Loader2,
  RefreshCw,
  Eye,
} from "lucide-react";

export default function CoordinatorIncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [search, setSearch] = useState("");
  const [crisisType, setCrisisType] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [verificationFilter, setVerificationFilter] = useState("all");
  const [sortBy, setSortBy] = useState("priority");
  const [sortOrder, setSortOrder] = useState("desc");
  const [toastMessage, setToastMessage] = useState(null);

  const fetchIncidents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append("page_size", "50");
      params.append("sort_by", sortBy);
      params.append("sort_order", sortOrder);
      if (crisisType !== "all") params.append("crisis_type", crisisType);
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (verificationFilter !== "all") params.append("verification_state", verificationFilter);
      if (search.trim()) params.append("q", search.trim());

      const res = await api.get(`/incidents?${params.toString()}`);
      setIncidents(res.items || res.data?.items || []);
      setTotalCount(res.total || res.data?.total || 0);
    } catch (err) {
      console.error("Failed to load incidents:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIncidents();
    }, 200);
    return () => clearTimeout(timer);
  }, [crisisType, statusFilter, verificationFilter, sortBy, sortOrder, search]);

  const handleVerify = async (id, e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/incidents/${id}/verify`);
      const updated = res.data || res;
      setIncidents((prev) => prev.map((i) => (i.id === id ? updated : i)));
      setToastMessage("Incident verified successfully.");
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      alert("Failed to verify incident: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleReject = async (id, e) => {
    e.preventDefault();
    if (!confirm("Are you sure you want to reject this incident report as false alarm/duplicate?")) return;
    try {
      const res = await api.post(`/incidents/${id}/reject`);
      const updated = res.data || res;
      setIncidents((prev) => prev.map((i) => (i.id === id ? updated : i)));
      setToastMessage("Incident marked as rejected.");
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      alert("Failed to reject incident: " + (err.response?.data?.detail || err.message));
    }
  };

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Incidents Intelligence Hub">
      <div className="space-y-6">
        {/* Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Crisis Incident Registry</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Review incoming citizen reports, perform human-in-the-loop verification, and track lifecycle status
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl">
            {totalCount} Total Reports Cataloged
          </div>
        </div>

        {/* Toast */}
        {toastMessage && (
          <div className="p-3 bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md flex items-center justify-between">
            <span>{toastMessage}</span>
            <button onClick={() => setToastMessage(null)} className="text-white font-bold ml-2">
              ×
            </button>
          </div>
        )}

        {/* Filters Strip */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by keywords, location, or tracking ID (SG-xxxx)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Sort Controls */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="priority">Priority Score</option>
                <option value="created">Reported Date</option>
                <option value="status">Status</option>
              </select>
            </div>
          </div>

          {/* Secondary Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-medium">
            <span className="text-slate-500 dark:text-slate-400 font-semibold">Filter by:</span>

            <select
              value={crisisType}
              onChange={(e) => setCrisisType(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="all">All Crisis Types</option>
              <option value="flood">Flood</option>
              <option value="landslide">Landslide</option>
              <option value="earthquake">Earthquake</option>
              <option value="medical">Medical</option>
              <option value="fire">Fire</option>
              <option value="other">Other</option>
            </select>

            <select
              value={verificationFilter}
              onChange={(e) => setVerificationFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="all">All Verification States</option>
              <option value="unverified">Unverified</option>
              <option value="needs_review">Needs Review</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="all">All Operational Statuses</option>
              <option value="reported">Reported</option>
              <option value="verified">Verified</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        {/* Incident Table */}
        {loading ? (
          <SkeletonTable rows={5} cols={6} />
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No matching incidents found"
            description="Adjust search terms or reset filters to see crisis reports."
          />
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-3.5">Tracking ID & Priority</th>
                    <th className="px-6 py-3.5">Crisis Incident</th>
                    <th className="px-6 py-3.5">Location & District</th>
                    <th className="px-6 py-3.5">Affected & Needs</th>
                    <th className="px-6 py-3.5">Verification</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {incidents.map((item) => {
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                        {/* Tracking ID & Priority */}
                        <td className="px-6 py-4">
                          <div className="space-y-1.5">
                            <span className="font-mono font-bold text-sm text-slate-900 dark:text-white block">
                              {item.public_id}
                            </span>
                            <PriorityBadge
                              priority={item.priority_label}
                              score={item.priority_score}
                              showScore={true}
                              size="sm"
                            />
                          </div>
                        </td>

                        {/* Title & Type */}
                        <td className="px-6 py-4 max-w-xs">
                          <div>
                            <Link
                              href={`/coordinator/incidents/${item.id}`}
                              className="font-bold text-slate-900 dark:text-slate-100 text-sm hover:text-brand-600 dark:hover:text-brand-400 line-clamp-1"
                            >
                              {item.title}
                            </Link>
                            <span className="inline-block mt-0.5 px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold rounded uppercase">
                              {item.crisis_type}
                            </span>
                          </div>
                        </td>

                        {/* Location */}
                        <td className="px-6 py-4">
                          <div className="text-xs space-y-0.5">
                            <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center space-x-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                              <span className="truncate max-w-[180px]">{item.district}</span>
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px] pl-4">
                              {item.location_text}
                            </p>
                          </div>
                        </td>

                        {/* Affected & Needs */}
                        <td className="px-6 py-4">
                          <div className="text-xs space-y-1">
                            <p className="font-semibold text-slate-700 dark:text-slate-200">
                              {item.people_affected} affected
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {(item.immediate_needs || []).slice(0, 2).map((need, idx) => (
                                <span
                                  key={idx}
                                  className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] rounded"
                                >
                                  {need}
                                </span>
                              ))}
                            </div>
                          </div>
                        </td>

                        {/* Verification State */}
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                              item.verification_state === "verified"
                                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                                : item.verification_state === "needs_review"
                                ? "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 animate-pulse"
                                : item.verification_state === "rejected"
                                ? "bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {item.verification_state === "verified" && <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />}
                            {item.verification_state === "needs_review" && <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
                            {item.verification_state === "rejected" && <XCircle className="w-3 h-3 text-red-600 dark:text-red-400" />}
                            <span>{item.verification_state}</span>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            <Link
                              href={`/coordinator/incidents/${item.id}`}
                              className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect</span>
                            </Link>

                            {item.verification_state !== "verified" && (
                              <button
                                onClick={(e) => handleVerify(item.id, e)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition"
                                title="Verify Report"
                              >
                                Verify
                              </button>
                            )}

                            {item.verification_state !== "rejected" && (
                              <button
                                onClick={(e) => handleReject(item.id, e)}
                                className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/50 text-slate-600 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-300 text-xs font-semibold rounded-lg transition"
                                title="Reject as false alarm"
                              >
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          )}
      </div>
    </AppLayout>
  );
}
