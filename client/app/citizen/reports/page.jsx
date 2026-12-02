"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import { api } from "@/lib/api";
import { PriorityBadge } from "@/components/ui/Badge";
import { SkeletonList } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  AlertTriangle,
  Search,
  MapPin,
  Clock,
  ArrowRight,
  Filter,
  Plus,
  CheckCircle,
} from "lucide-react";

export default function MyReportsPage() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchReports = async () => {
    setLoading(true);
    try {
      let endpoint = `/incidents?page=1&page_size=50`;
      if (statusFilter !== "all") endpoint += `&status=${statusFilter}`;
      if (search.trim()) endpoint += `&q=${encodeURIComponent(search.trim())}`;
      const res = await api.get(endpoint);
      setIncidents(res.items || []);
    } catch (err) {
      console.error("Failed to fetch reports:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchReports();
  };

  return (
    <AppLayout allowedRoles={["citizen", "volunteer", "coordinator", "admin"]} title="My Incident Reports">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header with Search and New Report Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Submitted Reports</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Review and track real-time progress on your crisis submissions.
            </p>
          </div>

          <Link
            href="/citizen/report"
            className="inline-flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Report New Crisis</span>
          </Link>
        </div>

        {/* Filter Strip & Search */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center space-x-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {["all", "reported", "verified", "assigned", "resolved"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition ${
                  statusFilter === st
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID (SG-xxxx) or keyword..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </form>
        </div>

        {/* Reports Listing */}
        {loading ? (
          <SkeletonList count={3} />
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="No Reports Found"
            description="You haven't submitted any incident reports matching this criteria yet."
            actionLabel="Submit a Crisis Report"
            onAction={() => (window.location.href = "/citizen/report")}
          />
        ) : (
          <div className="space-y-3">
            {incidents.map((inc) => (
              <div
                key={inc.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded">
                      {inc.public_id}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        inc.status === "verified"
                          ? "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300"
                          : inc.status === "resolved"
                          ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                          : inc.status === "assigned"
                          ? "bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {inc.status}
                    </span>

                    <PriorityBadge priority={inc.priority_label} size="sm" />

                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      {new Date(inc.created_at).toLocaleDateString()} at{" "}
                      {new Date(inc.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug">
                    {inc.title}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {inc.raw_text}
                  </p>

                  <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
                    <span>{inc.location_text} ({inc.district})</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-center">
                  <Link
                    href={`/citizen/track?id=${inc.public_id}`}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 dark:hover:bg-brand-950/60 text-slate-700 dark:text-slate-200 hover:text-brand-700 dark:hover:text-brand-300 text-xs font-semibold rounded-xl transition"
                  >
                    <span>Track Status</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
