"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import { api } from "@/lib/api";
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
            <h2 className="text-xl font-bold text-slate-900">Submitted Reports</h2>
            <p className="text-xs text-slate-500 mt-0.5">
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
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center space-x-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {["all", "reported", "verified", "assigned", "resolved"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition ${
                  statusFilter === st
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID (SG-xxxx) or keyword..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </form>
        </div>

        {/* Reports Listing */}
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            Loading your submitted reports...
          </div>
        ) : incidents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <AlertTriangle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 text-sm">No Reports Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-6">
              You haven't submitted any incident reports matching this criteria yet.
            </p>
            <Link
              href="/citizen/report"
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-brand-600 text-white font-bold text-xs rounded-xl shadow-sm hover:bg-brand-700 transition"
            >
              <span>Submit a Crisis Report</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.map((inc) => (
              <div
                key={inc.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                      {inc.public_id}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        inc.status === "verified"
                          ? "bg-blue-100 text-blue-700"
                          : inc.status === "resolved"
                          ? "bg-emerald-100 text-emerald-700"
                          : inc.status === "assigned"
                          ? "bg-purple-100 text-purple-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {inc.status}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        inc.priority_label === "critical"
                          ? "bg-red-100 text-red-700"
                          : inc.priority_label === "high"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {inc.priority_label} priority
                    </span>

                    <span className="text-[11px] text-slate-400">
                      {new Date(inc.created_at).toLocaleDateString()} at{" "}
                      {new Date(inc.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 leading-snug">
                    {inc.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-2">
                    {inc.raw_text}
                  </p>

                  <div className="flex items-center space-x-2 text-xs text-slate-500 pt-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span>{inc.location_text} ({inc.district})</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-center">
                  <Link
                    href={`/citizen/track?id=${inc.public_id}`}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-brand-50 text-slate-700 hover:text-brand-700 text-xs font-semibold rounded-xl transition"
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
