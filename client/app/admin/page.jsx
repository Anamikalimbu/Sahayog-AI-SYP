"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { api } from "@/lib/api";
import Link from "next/link";
import {
  Users,
  Building2,
  AlertTriangle,
  Clock,
  CheckCircle,
  XCircle,
  Shield,
  Search,
  Plus,
} from "lucide-react";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const data = await api.get("/users?page=1&page_size=10");
      setUsers(data.items || []);
      setTotalCount(data.total || 0);

      // Count pending volunteers
      const pendingData = await api.get("/users?role=volunteer&approval_status=pending");
      setPendingCount(pendingData.total || 0);
    } catch (err) {
      console.error("Failed to load users:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleApprove = async (userId) => {
    try {
      await api.post(`/users/${userId}/approve`);
      await fetchUsers();
    } catch (err) {
      alert("Failed to approve volunteer: " + err.message);
    }
  };

  const handleReject = async (userId) => {
    if (!confirm("Are you sure you want to reject this volunteer?")) return;
    try {
      await api.post(`/users/${userId}/reject`);
      await fetchUsers();
    } catch (err) {
      alert("Failed to reject volunteer: " + err.message);
    }
  };

  return (
    <AppLayout allowedRoles={["admin"]} title="System Administration">
      {/* 4 Stat Cards (Wireframe 10) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
            Registered Users
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {totalCount || 5}
            </span>
            <Users className="w-5 h-5 text-brand-600" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider block mb-1">
            Pending Approvals
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-600">
              {pendingCount}
            </span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider block mb-1">
            Response Units
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600">4</span>
            <Building2 className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
            System Status
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-emerald-600">Operational</span>
            <Shield className="w-5 h-5 text-emerald-600" />
          </div>
        </div>
      </div>

      {/* Users Management Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-900">User Management & Approvals</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review volunteer applications, assign roles, and inspect active responders
            </p>
          </div>
          <button
            onClick={fetchUsers}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
          >
            Refresh List
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Approval Status</th>
                <th className="py-3 px-4">Active</th>
                <th className="py-3 px-4">Registered</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {loadingUsers ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-400">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{u.full_name}</div>
                      <div className="text-slate-400 text-[11px]">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 capitalize">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.role === "admin"
                            ? "bg-purple-100 text-purple-700"
                            : u.role === "coordinator"
                            ? "bg-blue-100 text-blue-700"
                            : u.role === "volunteer"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {u.role === "volunteer" ? (
                        <span
                          className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            u.approval_status === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : u.approval_status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {u.approval_status === "approved" && <CheckCircle className="w-3 h-3 text-emerald-600" />}
                          {u.approval_status === "pending" && <Clock className="w-3 h-3 text-amber-600" />}
                          {u.approval_status === "rejected" && <XCircle className="w-3 h-3 text-red-600" />}
                          <span>{u.approval_status}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          u.is_active ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      ></span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {u.role === "volunteer" && u.approval_status === "pending" && (
                        <div className="inline-flex space-x-1.5">
                          <button
                            onClick={() => handleApprove(u.id)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold text-[11px] transition"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleReject(u.id)}
                            className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded font-semibold text-[11px] transition"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
