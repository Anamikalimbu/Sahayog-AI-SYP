"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import {
  Users,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  Shield,
  Loader2,
  RefreshCw,
  Mail,
  Phone,
} from "lucide-react";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append("page_size", "50");
      if (roleFilter !== "all") params.append("role", roleFilter);
      if (statusFilter !== "all") params.append("approval_status", statusFilter);
      if (search.trim()) params.append("q", search.trim());

      const res = await api.get(`/users?${params.toString()}`);
      setUsers(res.items || res.data?.items || []);
      setTotalCount(res.total || res.data?.total || 0);
    } catch (err) {
      console.error("Failed to load users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 250);
    return () => clearTimeout(timer);
  }, [roleFilter, statusFilter, search]);

  const handleApprove = async (userId) => {
    try {
      await api.post(`/users/${userId}/approve`);
      await fetchUsers();
    } catch (err) {
      alert("Failed to approve volunteer: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleReject = async (userId) => {
    if (!confirm("Are you sure you want to reject this volunteer?")) return;
    try {
      await api.post(`/users/${userId}/reject`);
      await fetchUsers();
    } catch (err) {
      alert("Failed to reject volunteer: " + (err.response?.data?.detail || err.message));
    }
  };

  return (
    <AppLayout allowedRoles={["admin"]} title="User & Responder Management">
      <div className="space-y-6">
        {/* Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">User & Responder Accounts</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage role-based access control, approve field volunteers, and oversee platform participants
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl">
            {totalCount} Total Accounts
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="coordinator">Coordinator</option>
              <option value="volunteer">Volunteer</option>
              <option value="citizen">Citizen</option>
            </select>

            <span className="font-semibold text-slate-500 dark:text-slate-400 pl-2">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending Approval</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* User Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400 dark:text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
              <p className="text-sm">Retrieving user accounts...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-slate-400 dark:text-slate-500">
              <Users className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p className="text-base font-semibold text-slate-700 dark:text-slate-200">No users found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase font-bold">
                  <tr>
                    <th className="py-3.5 px-6">User & Contact</th>
                    <th className="py-3.5 px-6">Role</th>
                    <th className="py-3.5 px-6">Approval Status</th>
                    <th className="py-3.5 px-6">Account Status</th>
                    <th className="py-3.5 px-6">Registered</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs shrink-0">
                            {u.full_name?.charAt(0).toUpperCase() || "U"}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">{u.full_name}</p>
                            <div className="flex items-center space-x-2 text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                              <span className="flex items-center space-x-1">
                                <Mail className="w-3 h-3" />
                                <span>{u.email}</span>
                              </span>
                              {u.phone && (
                                <span className="flex items-center space-x-1">
                                  <Phone className="w-3 h-3" />
                                  <span>{u.phone}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            u.role === "admin"
                              ? "bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300"
                              : u.role === "coordinator"
                              ? "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300"
                              : u.role === "volunteer"
                              ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="py-4 px-6">
                        {u.role === "volunteer" ? (
                          <span
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                              u.approval_status === "approved"
                                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                                : u.approval_status === "pending"
                                ? "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 animate-pulse"
                                : "bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300"
                            }`}
                          >
                            {u.approval_status === "approved" && (
                              <CheckCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            )}
                            {u.approval_status === "pending" && (
                              <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                            )}
                            {u.approval_status === "rejected" && (
                              <XCircle className="w-3 h-3 text-red-600 dark:text-red-400" />
                            )}
                            <span>{u.approval_status}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Directly Active</span>
                        )}
                      </td>

                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center space-x-1.5 text-xs font-semibold ${
                            u.is_active ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              u.is_active ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                            }`}
                          ></span>
                          <span>{u.is_active ? "Active" : "Disabled"}</span>
                        </span>
                      </td>

                      <td className="py-4 px-6 text-slate-500 dark:text-slate-400 text-[11px]">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-4 px-6 text-right">
                        {u.role === "volunteer" && u.approval_status === "pending" && (
                          <div className="inline-flex space-x-1.5">
                            <button
                              onClick={() => handleApprove(u.id)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs transition"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(u.id)}
                              className="px-3 py-1 bg-red-100 dark:bg-red-950/70 hover:bg-red-200 dark:hover:bg-red-900 text-red-700 dark:text-red-300 rounded-lg font-semibold text-xs transition"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
