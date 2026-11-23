"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import {
  CheckSquare,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Clock,
  UserCheck,
  Package,
  Calendar,
  Phone,
  Shield,
  Loader2,
  X,
  User,
  Truck,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

export default function CoordinatorTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // New task form
  const [newTask, setNewTask] = useState({
    incident_id: "",
    assigned_to: "",
    title: "",
    description: "",
    priority: "high",
    resource_id: "",
    allocated_quantity: "",
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchTasksData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (priorityFilter !== "all") params.append("priority", priorityFilter);

      const [tasksRes, incRes, volRes, resRes] = await Promise.all([
        api.get(`/tasks?${params.toString()}`),
        api.get("/incidents?page_size=50"),
        api.get("/volunteers"),
        api.get("/resources?page_size=50"),
      ]);

      setTasks(Array.isArray(tasksRes) ? tasksRes : tasksRes.data || []);
      setIncidents(incRes.items || incRes.data?.items || []);
      setVolunteers(Array.isArray(volRes) ? volRes : volRes.data || []);
      setResources(resRes.items || resRes.data?.items || []);
    } catch (err) {
      console.error("Failed to load tasks data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasksData();
  }, [statusFilter, priorityFilter]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setFormError(null);
    setFormSubmitting(true);

    try {
      const payload = {
        incident_id: newTask.incident_id,
        assigned_to: newTask.assigned_to,
        title: newTask.title,
        description: newTask.description,
        priority: newTask.priority,
        resource_id: newTask.resource_id ? newTask.resource_id : null,
        allocated_quantity: newTask.allocated_quantity
          ? parseFloat(newTask.allocated_quantity)
          : null,
      };

      const res = await api.post("/tasks", payload);
      const createdTask = res.data || res;
      setTasks((prev) => [createdTask, ...prev]);
      setShowCreateModal(false);
      setNewTask({
        incident_id: "",
        assigned_to: "",
        title: "",
        description: "",
        priority: "high",
        resource_id: "",
        allocated_quantity: "",
      });
      showToast("Emergency task dispatched to volunteer with automated SMS/WebPush notification!");
    } catch (err) {
      setFormError(err.response?.data?.detail || "Failed to create task");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleConfirmTask = async (taskId) => {
    try {
      const res = await api.post(`/tasks/${taskId}/confirm`);
      const updatedTask = res.data || res;
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
      showToast("Task resolution officially verified & confirmed.");
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to confirm task");
    }
  };

  const handleCancelTask = async (taskId) => {
    if (!confirm("Are you sure you want to cancel this assigned task?")) return;
    try {
      const res = await api.post(`/tasks/${taskId}/cancel`);
      const updatedTask = res.data || res;
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
      showToast("Task cancelled. Allocated resources restored to inventory.");
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to cancel task");
    }
  };

  // Find selected resource in modal for available quantity display
  const selectedResourceItem = resources.find((r) => r.id === newTask.resource_id);

  // Filter tasks by search query
  const filteredTasks = tasks.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      (t.assignee?.full_name || "").toLowerCase().includes(q) ||
      (t.resource?.name || "").toLowerCase().includes(q)
    );
  });

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Task Dispatch & Tracking">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">
                Mission Task Dispatch & Verification
              </h1>
              <p className="text-xs text-slate-500">
                Coordinate volunteer deployments, track mission milestones, and confirm resolutions
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold shadow-sm transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Assign New Task</span>
          </button>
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

        {/* Filters Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search tasks by title, volunteer, or resource..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Priority Filter */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-500">Priority:</span>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="all">All Priorities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-thin">
            {[
              { id: "all", label: "All Tasks" },
              { id: "assigned", label: "Awaiting Volunteer" },
              { id: "accepted", label: "Accepted" },
              { id: "in_progress", label: "In Progress" },
              { id: "completed", label: "Needs Confirmation" },
              { id: "confirmed", label: "Confirmed" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  statusFilter === tab.id
                    ? "bg-brand-600 text-white shadow-sm"
                    : "bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Task Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
              <p className="text-sm">Loading task dispatches...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <CheckSquare className="w-12 h-12 mx-auto mb-2 text-slate-300" />
              <p className="text-base font-semibold text-slate-700">No tasks found</p>
              <p className="text-xs text-slate-400 mt-1">
                Dispatch a new mission to mobilize approved volunteers.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3.5">Task & Priority</th>
                    <th className="px-6 py-3.5">Assigned Volunteer</th>
                    <th className="px-6 py-3.5">Allocated Resource</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTasks.map((task) => {
                    const priorityColor =
                      task.priority === "critical"
                        ? "bg-red-50 text-red-700 border-red-200"
                        : task.priority === "high"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-blue-50 text-blue-700 border-blue-200";

                    return (
                      <tr key={task.id} className="hover:bg-slate-50/70 transition">
                        {/* Title & Priority */}
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${priorityColor}`}
                              >
                                {task.priority}
                              </span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                #{task.id.slice(0, 8)}
                              </span>
                            </div>
                            <p className="font-semibold text-slate-800 text-sm">{task.title}</p>
                            <p className="text-xs text-slate-500 line-clamp-1">{task.description}</p>
                            {task.progress_notes && (
                              <p className="text-[11px] text-brand-700 font-medium truncate max-w-sm">
                                💬 {task.progress_notes}
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Assignee Volunteer */}
                        <td className="px-6 py-4">
                          {task.assignee ? (
                            <div className="flex items-center space-x-2.5">
                              <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                                {task.assignee.full_name?.charAt(0) || "V"}
                              </div>
                              <div className="text-xs">
                                <p className="font-semibold text-slate-800">
                                  {task.assignee.full_name}
                                </p>
                                <p className="text-slate-400 flex items-center space-x-1">
                                  <Phone className="w-3 h-3" />
                                  <span>{task.assignee.phone || "No phone"}</span>
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Unassigned</span>
                          )}
                        </td>

                        {/* Allocated Resource */}
                        <td className="px-6 py-4">
                          {task.resource ? (
                            <div className="text-xs">
                              <p className="font-semibold text-slate-800 flex items-center space-x-1">
                                <Package className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                                <span>{task.resource.name}</span>
                              </p>
                              <span className="text-brand-600 font-bold">
                                {task.allocated_quantity} {task.resource.unit}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">None allocated</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                              task.status === "assigned"
                                ? "bg-amber-100 text-amber-800"
                                : task.status === "accepted"
                                ? "bg-blue-100 text-blue-800"
                                : task.status === "on_the_way"
                                ? "bg-indigo-100 text-indigo-800"
                                : task.status === "in_progress"
                                ? "bg-purple-100 text-purple-800"
                                : task.status === "completed"
                                ? "bg-emerald-100 text-emerald-800 animate-pulse font-extrabold"
                                : task.status === "confirmed"
                                ? "bg-emerald-700 text-white"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {task.status.replace(/_/g, " ")}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            {task.status === "completed" && (
                              <button
                                onClick={() => handleConfirmTask(task.id)}
                                className="inline-flex items-center space-x-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Confirm Resolution</span>
                              </button>
                            )}

                            {task.status !== "confirmed" && task.status !== "cancelled" && (
                              <button
                                onClick={() => handleCancelTask(task.id)}
                                className="px-2.5 py-1 text-slate-400 hover:text-red-600 hover:bg-red-50 text-xs font-semibold rounded-lg transition"
                                title="Cancel task"
                              >
                                Cancel
                              </button>
                            )}

                            {task.status === "confirmed" && (
                              <span className="text-xs font-semibold text-emerald-600">
                                Verified ✓
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal: Create & Dispatch Task */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative border border-slate-100 max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setShowCreateModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Dispatch Emergency Task</h3>
                  <p className="text-xs text-slate-500">
                    Assign a field responder and allocate relief supplies
                  </p>
                </div>
              </div>

              {formError && (
                <div className="p-3 mb-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateTask} className="space-y-4">
                {/* Select Incident */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Target Crisis Incident *
                  </label>
                  <select
                    required
                    value={newTask.incident_id}
                    onChange={(e) => setNewTask({ ...newTask, incident_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">-- Choose verified crisis incident --</option>
                    {incidents.map((inc) => (
                      <option key={inc.id} value={inc.id}>
                        [{inc.public_id}] {inc.title.slice(0, 50)}... ({inc.district})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Select Volunteer */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Field Responder / Volunteer *
                  </label>
                  <select
                    required
                    value={newTask.assigned_to}
                    onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">-- Select available volunteer --</option>
                    {volunteers.map((vol) => (
                      <option key={vol.user_id} value={vol.user_id}>
                        {vol.user.full_name} • {vol.vehicle_type || "No vehicle"} • Skills:{" "}
                        {(vol.skills || []).slice(0, 2).join(", ")}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title & Priority */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Task Directive Title *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Deliver water purification kits"
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Priority *
                    </label>
                    <select
                      value={newTask.priority}
                      onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Operational Instructions & Landmark *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Provide specific instructions, contact person on site, and safety cautions."
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Optional Resource Allocation */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <p className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                    <Package className="w-3.5 h-3.5 text-brand-600" />
                    <span>Allocate Equipment or Supplies (Optional)</span>
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Resource
                      </label>
                      <select
                        value={newTask.resource_id}
                        onChange={(e) => setNewTask({ ...newTask, resource_id: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        <option value="">-- No resource --</option>
                        {resources.map((r) => (
                          <option key={r.id} value={r.id} disabled={r.available_quantity <= 0}>
                            {r.name} (Avail: {r.available_quantity} {r.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Quantity ({selectedResourceItem?.unit || "units"})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        max={selectedResourceItem?.available_quantity || 9999}
                        placeholder={selectedResourceItem ? `Max: ${selectedResourceItem.available_quantity}` : "0"}
                        value={newTask.allocated_quantity}
                        onChange={(e) =>
                          setNewTask({ ...newTask, allocated_quantity: e.target.value })
                        }
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    className="inline-flex items-center space-x-1.5 px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold transition shadow-sm"
                  >
                    {formSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Dispatch Directive</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
