"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Users,
  UserCheck,
  Clock,
  AlertTriangle,
  Search,
  Plus,
  Lock,
  Unlock,
  UserX,
  RefreshCw,
  CheckCircle,
  XCircle,
  LogOut,
  Building2,
  FileSpreadsheet,
  Download,
  Check,
  X,
  ExternalLink,
} from "lucide-react";
import RoleShell from "@/components/layout/RoleShell";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function AdminPanel() {
  const { user: currentUser } = useAuth();

  // Stats state
  const [stats, setStats] = useState({
    total_users: 0,
    active_users: 0,
    total_volunteers: 0,
    active_volunteers: 0,
    pending_volunteers: 0,
    total_incidents: 0,
    active_incidents: 0,
    total_resources: 0,
    audit_events_count: 0,
  });

  // Users state
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Pending volunteers state
  const [pendingVolunteers, setPendingVolunteers] = useState([]);
  const [loadingPending, setLoadingPending] = useState(true);

  // Departments state
  const [departments, setDepartments] = useState([]);
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptCode, setNewDeptCode] = useState("");

  // Invite modal state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("coordinator");
  const [inviteDept, setInviteDept] = useState("");
  const [inviteSuccessLink, setInviteSuccessLink] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [isInviting, setIsInviting] = useState(false);

  // Toast / feedback state
  const [actionNotice, setActionNotice] = useState("");

  const showNotice = (msg) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(""), 4000);
  };

  // Fetch admin overview stats
  const fetchStats = useCallback(async () => {
    try {
      const data = await apiClient("/api/v1/admin/stats");
      setStats(data);
    } catch {}
  }, []);

  // Fetch users list
  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      let query = "/api/v1/users?limit=100";
      if (userSearch) query += `&search=${encodeURIComponent(userSearch)}`;
      if (roleFilter) query += `&role=${encodeURIComponent(roleFilter)}`;
      const data = await apiClient(query);
      setUsers(data);
    } catch {}
    finally {
      setLoadingUsers(false);
    }
  }, [userSearch, roleFilter]);

  // Fetch pending volunteers
  const fetchPendingVolunteers = useCallback(async () => {
    setLoadingPending(true);
    try {
      const data = await apiClient("/api/v1/volunteers/pending");
      setPendingVolunteers(data);
    } catch {}
    finally {
      setLoadingPending(false);
    }
  }, []);

  // Fetch departments
  const fetchDepartments = useCallback(async () => {
    try {
      const data = await apiClient("/api/v1/admin/departments");
      setDepartments(data);
    } catch {}
  }, []);

  useEffect(() => {
    fetchStats();
    fetchUsers();
    fetchPendingVolunteers();
    fetchDepartments();
  }, [fetchStats, fetchUsers, fetchPendingVolunteers, fetchDepartments]);

  // Handle Role Change
  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      await apiClient(`/api/v1/users/${targetUserId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      showNotice(`User role updated to ${newRole}.`);
      fetchUsers();
      fetchStats();
    } catch (err) {
      showNotice(err?.error?.message || "Failed to update user role.");
    }
  };

  // Handle Deactivate / Reactivate
  const handleToggleActive = async (targetUser) => {
    try {
      const endpoint = targetUser.is_active
        ? `/api/v1/users/${targetUser.id}/deactivate`
        : `/api/v1/users/${targetUser.id}/reactivate`;
      await apiClient(endpoint, { method: "POST" });
      showNotice(
        targetUser.is_active ? "User account deactivated." : "User account reactivated."
      );
      fetchUsers();
      fetchStats();
    } catch (err) {
      showNotice(err?.error?.message || "Action failed.");
    }
  };

  // Handle Unlock
  const handleUnlock = async (targetUserId) => {
    try {
      await apiClient(`/api/v1/users/${targetUserId}/unlock`, { method: "POST" });
      showNotice("Account unlocked successfully.");
      fetchUsers();
    } catch (err) {
      showNotice(err?.error?.message || "Failed to unlock account.");
    }
  };

  // Handle Force Logout
  const handleForceLogout = async (targetUserId) => {
    try {
      await apiClient(`/api/v1/users/${targetUserId}/force-logout`, { method: "POST" });
      showNotice("All active sessions terminated for user.");
    } catch (err) {
      showNotice(err?.error?.message || "Failed to terminate sessions.");
    }
  };

  // Handle Approve Volunteer
  const handleApproveVolunteer = async (volunteerUserId) => {
    try {
      await apiClient(`/api/v1/volunteers/${volunteerUserId}/approve`, { method: "POST" });
      showNotice("Volunteer application approved successfully.");
      fetchPendingVolunteers();
      fetchUsers();
      fetchStats();
    } catch (err) {
      showNotice(err?.error?.message || "Failed to approve volunteer.");
    }
  };

  // Handle Reject Volunteer
  const handleRejectVolunteer = async (volunteerUserId) => {
    const reason = prompt("Enter rejection rationale (optional):");
    try {
      await apiClient(`/api/v1/volunteers/${volunteerUserId}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      showNotice("Volunteer registration rejected.");
      fetchPendingVolunteers();
      fetchUsers();
      fetchStats();
    } catch (err) {
      showNotice(err?.error?.message || "Failed to reject volunteer.");
    }
  };

  // Handle Add Department
  const handleAddDepartment = async (e) => {
    e.preventDefault();
    if (!newDeptName || !newDeptCode) return;
    try {
      await apiClient("/api/v1/admin/departments", {
        method: "POST",
        body: JSON.stringify({ name: newDeptName, code: newDeptCode }),
      });
      setNewDeptName("");
      setNewDeptCode("");
      showNotice("Department added successfully.");
      fetchDepartments();
    } catch (err) {
      showNotice(err?.error?.message || "Failed to create department.");
    }
  };

  // Handle Send Invite
  const handleSendInvite = async (e) => {
    e.preventDefault();
    setInviteError("");
    setInviteSuccessLink("");
    setIsInviting(true);

    try {
      const res = await apiClient("/api/v1/users", {
        method: "POST",
        body: JSON.stringify({
          full_name: inviteName.trim(),
          email: inviteEmail.trim(),
          role: inviteRole,
          department_id: inviteDept || null,
        }),
      });

      if (res.invite_url) {
        setInviteSuccessLink(res.invite_url);
      } else {
        setShowInviteModal(false);
        showNotice(`Invitation dispatched to ${inviteEmail}.`);
      }
      fetchUsers();
    } catch (err) {
      setInviteError(err?.error?.message || "Failed to send invitation.");
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <RoleShell role="admin" title="Administration & Governance Panel">
      <div className="space-y-6">
        {/* Action Notice Toast */}
        {actionNotice && (
          <div className="p-3 bg-slate-900 text-white text-xs rounded-xl shadow-lg flex items-center justify-between border border-slate-700 animate-fade-in">
            <span>{actionNotice}</span>
            <button onClick={() => setActionNotice("")} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Top Metric Cards (Wireframe 10) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total Users
              </span>
              <p className="text-3xl font-black text-slate-900 mt-1">{stats.total_users}</p>
              <span className="text-[11px] text-emerald-600 font-medium">
                {stats.active_users} active accounts
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Active Responders
              </span>
              <p className="text-3xl font-black text-emerald-600 mt-1">{stats.active_volunteers}</p>
              <span className="text-[11px] text-slate-500">
                {stats.total_volunteers} registered total
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserCheck className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Pending Approvals
              </span>
              <p className="text-3xl font-black text-amber-600 mt-1">{stats.pending_volunteers}</p>
              <span className="text-[11px] text-amber-600 font-medium">Volunteers awaiting review</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Incident Volume
              </span>
              <p className="text-3xl font-black text-crimson-600 mt-1">{stats.total_incidents}</p>
              <span className="text-[11px] text-crimson-600 font-medium">
                {stats.active_incidents} active across Nepal
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-crimson-50 text-crimson-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Pending Volunteer Approvals Section */}
        {pendingVolunteers.length > 0 && (
          <div className="bg-amber-50/60 rounded-2xl border border-amber-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-amber-200/80 mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Pending Volunteer Approvals ({pendingVolunteers.length})
                </h3>
              </div>
              <span className="text-xs text-amber-800 font-medium">
                Action required by Administrator
              </span>
            </div>

            <div className="space-y-3">
              {pendingVolunteers.map((vol) => (
                <div
                  key={vol.user_id}
                  className="bg-white p-4 rounded-xl border border-amber-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{vol.full_name}</span>
                      <span className="text-xs text-slate-500 font-mono">{vol.email}</span>
                      {vol.phone && (
                        <span className="text-xs text-slate-500 font-mono">({vol.phone})</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {vol.skills?.map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                        >
                          {skill}
                        </span>
                      ))}
                      {vol.vehicle_type && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                          Vehicle: {vol.vehicle_type}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApproveVolunteer(vol.user_id)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleRejectVolunteer(vol.user_id)}
                      className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 hover:text-red-600 hover:border-red-300 rounded-lg text-xs font-medium transition"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* User Management Section (Wireframe 10 Table) */}
        <div id="users" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base font-bold text-slate-900">User Management</h3>
              <p className="text-xs text-slate-500">
                Oversee role assignments, account statuses, and access boundaries
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Search */}
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-crimson-500"
                />
              </div>

              {/* Role filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="py-1.5 px-3 text-xs rounded-xl border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-crimson-500"
              >
                <option value="">All Roles</option>
                <option value="citizen">Citizen</option>
                <option value="volunteer">Volunteer</option>
                <option value="coordinator">Coordinator</option>
                <option value="admin">Admin</option>
              </select>

              {/* Add User Button */}
              <button
                onClick={() => {
                  setInviteError("");
                  setInviteSuccessLink("");
                  setShowInviteModal(true);
                }}
                className="px-3.5 py-1.5 bg-crimson-600 hover:bg-crimson-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add User</span>
              </button>
            </div>
          </div>

          {/* Users Table */}
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const isLocked = u.locked_until && new Date(u.locked_until) > new Date();

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                            {u.full_name}
                            {isSelf && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded">
                                You
                              </span>
                            )}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">{u.email}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          disabled={isSelf}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="py-1 px-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-800 disabled:opacity-60 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                        >
                          <option value="citizen">Citizen</option>
                          <option value="volunteer">Volunteer</option>
                          <option value="coordinator">Coordinator</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {u.is_active ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                              Deactivated
                            </span>
                          )}

                          {isLocked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              <Lock className="w-3 h-3" />
                              Locked
                            </span>
                          )}

                          {u.role === "volunteer" && u.approval_status === "pending" && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-100 text-yellow-800">
                              Pending
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-500">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isLocked && (
                            <button
                              onClick={() => handleUnlock(u.id)}
                              title="Unlock account"
                              className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                            >
                              <Unlock className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u)}
                            title={u.is_active ? "Deactivate account" : "Reactivate account"}
                            className={`p-1.5 rounded-lg transition disabled:opacity-40 ${
                              u.is_active
                                ? "text-slate-400 hover:text-red-600 hover:bg-red-50"
                                : "text-emerald-600 hover:bg-emerald-50"
                            }`}
                          >
                            <UserX className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleForceLogout(u.id)}
                            title="Force terminate all active sessions"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                          >
                            <LogOut className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Section: Departments and Audit Logs Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Coordination Departments */}
          <div id="departments" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-purple-600" />
                <h3 className="text-base font-bold text-slate-900">Coordination Departments</h3>
              </div>
            </div>

            <div className="space-y-2 mb-4">
              {departments.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-900">{d.name}</span>
                    <span className="ml-2 font-mono text-[10px] bg-slate-200 px-1.5 py-0.5 rounded text-slate-700">
                      {d.code}
                    </span>
                  </div>
                  <span className="text-slate-500">{d.user_count} assigned</span>
                </div>
              ))}
            </div>

            {/* Quick Add Dept Form */}
            <form onSubmit={handleAddDepartment} className="flex gap-2">
              <input
                type="text"
                placeholder="Dept Name"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                className="flex-1 py-1.5 px-3 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
              <input
                type="text"
                placeholder="CODE"
                value={newDeptCode}
                onChange={(e) => setNewDeptCode(e.target.value)}
                className="w-24 py-1.5 px-3 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 uppercase"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold shadow-xs"
              >
                Add
              </button>
            </form>
          </div>

          {/* Audit Logs Quick Link Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 pb-3 border-b border-slate-200 mb-4">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Security Audit Trail</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sahayog AI records an immutable, append-only audit trail of every authentication event, role change, account deactivation, and verification decision with IP and user-agent logging.
              </p>
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-center justify-between">
                <span>Recorded System Events:</span>
                <span className="font-bold font-mono">{stats.audit_events_count} events</span>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Link
                href="/admin/audit-logs"
                className="flex-1 py-2 px-3 text-center bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition"
              >
                Inspect Audit Logs
              </Link>
              <a
                href="/api/v1/audit-logs/export"
                download
                className="py-2 px-3 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </a>
            </div>
          </div>
        </div>

        {/* Modal: Add / Invite User */}
        {showInviteModal && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
              <div className="bg-crimson-600 text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  <h3 className="text-base font-bold">Invite New System User</h3>
                </div>
                <button
                  onClick={() => setShowInviteModal(false)}
                  className="text-crimson-100 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                {inviteError && (
                  <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200">
                    {inviteError}
                  </div>
                )}

                {inviteSuccessLink ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
                      <p className="font-bold mb-1">Invitation Link Generated!</p>
                      <p className="text-[11px] text-emerald-800 mb-2">
                        In development mode, this link is also printed to the dev console and inspectable at <Link href="/dev/outbox" className="underline font-bold">/dev/outbox</Link>.
                      </p>
                      <input
                        type="text"
                        readOnly
                        value={inviteSuccessLink}
                        className="w-full p-2 bg-white rounded border border-emerald-300 font-mono text-[11px]"
                      />
                    </div>
                    <button
                      onClick={() => setShowInviteModal(false)}
                      className="w-full py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSendInvite} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={inviteName}
                        onChange={(e) => setInviteName(e.target.value)}
                        placeholder="e.g. Sita Dahal"
                        className="w-full p-2 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="sita@agency.gov.np"
                        className="w-full p-2 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Role *
                      </label>
                      <select
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value)}
                        className="w-full p-2 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500 bg-white"
                      >
                        <option value="coordinator">Coordinator</option>
                        <option value="volunteer">Volunteer</option>
                        <option value="citizen">Citizen</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Department (Optional)
                      </label>
                      <select
                        value={inviteDept}
                        onChange={(e) => setInviteDept(e.target.value)}
                        className="w-full p-2 text-xs rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-1 focus:ring-crimson-500 bg-white"
                      >
                        <option value="">None / Independent</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowInviteModal(false)}
                        className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-medium rounded-xl hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isInviting}
                        className="px-4 py-2 bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-semibold rounded-xl shadow-xs disabled:opacity-60"
                      >
                        {isInviting ? "Sending..." : "Create Invitation"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </RoleShell>
  );
}
