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
  Sparkles,
  RefreshCw,
  RotateCcw,
  AlertCircle,
  TrendingUp,
  MapPin,
  ChevronRight,
  Check,
} from "lucide-react";
import Link from "next/link";

export default function CoordinatorTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active View Tab: "ai_priority", "all_tasks", "stalled"
  const [activeTab, setActiveTab] = useState("ai_priority");

  // AI Prioritization state
  const [aiPrioritization, setAiPrioritization] = useState({
    prioritized_tasks: [],
    total_active_tasks: 0,
    stalled_tasks_count: 0,
    critical_tasks_count: 0,
  });
  const [aiLoading, setAiLoading] = useState(true);
  const [reassigningId, setReassigningId] = useState(null);

  // AI Task Suggestion state (inside modal)
  const [aiGenerating, setAiGenerating] = useState(false);
  const [suggestedTasks, setSuggestedTasks] = useState([]);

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
    setTimeout(() => setToastMessage(null), 4000);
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

  const fetchAiPrioritization = async () => {
    try {
      setAiLoading(true);
      const res = await api.get("/tasks/prioritization");
      setAiPrioritization(res || {
        prioritized_tasks: [],
        total_active_tasks: 0,
        stalled_tasks_count: 0,
        critical_tasks_count: 0,
      });
    } catch (err) {
      console.error("Failed to fetch task prioritization:", err);
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    fetchTasksData();
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    fetchAiPrioritization();
  }, []);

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
      setSuggestedTasks([]);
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
      fetchAiPrioritization();
    } catch (err) {
      setFormError(err.response?.data?.detail || err.message || "Failed to create task");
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
      fetchAiPrioritization();
    } catch (err) {
      alert(err.response?.data?.detail || err.message || "Failed to confirm task");
    }
  };

  const handleCancelTask = async (taskId) => {
    if (!confirm("Are you sure you want to cancel this assigned task?")) return;
    try {
      const res = await api.post(`/tasks/${taskId}/cancel`);
      const updatedTask = res.data || res;
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
      showToast("Task cancelled. Allocated resources restored to inventory.");
      fetchAiPrioritization();
    } catch (err) {
      alert(err.response?.data?.detail || err.message || "Failed to cancel task");
    }
  };

  // AI 1-click Auto-Reassign for stalled / rejected task
  const handleAiAutoReassign = async (taskId) => {
    try {
      setReassigningId(taskId);
      const res = await api.post(`/tasks/${taskId}/ai-reassign`);
      const updated = res.data || res;
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      showToast(
        `Mission successfully reassigned to standby volunteer (${updated.assignee?.full_name || "Volunteer"})!`
      );
      fetchAiPrioritization();
    } catch (err) {
      alert("AI Reassignment failed: " + (err.response?.data?.detail || err.message));
    } finally {
      setReassigningId(null);
    }
  };

  // AI Task Decomposition for selected incident inside Create Modal
  const handleAiSuggestTasks = async (incidentId) => {
    if (!incidentId) return;
    try {
      setAiGenerating(true);
      const res = await api.get(`/tasks/ai-suggest?incident_id=${incidentId}`);
      setSuggestedTasks(res.suggested_tasks || []);
    } catch (err) {
      console.error("AI task suggestion failed:", err);
    } finally {
      setAiGenerating(false);
    }
  };

  // Apply a suggested task to the creation form
  const handleApplySuggestion = (sugg) => {
    const matchedVolId = sugg.recommended_volunteer?.volunteer_id;
    const matchedResId = sugg.recommended_resource?.resource_id;

    setNewTask((prev) => ({
      ...prev,
      title: sugg.title,
      description: sugg.description,
      priority: sugg.priority || "high",
      assigned_to: matchedVolId || prev.assigned_to,
      resource_id: matchedResId || prev.resource_id,
      allocated_quantity: sugg.recommended_resource?.suggested_dispatch_quantity || prev.allocated_quantity,
    }));
    showToast(`Applied AI suggestion: "${sugg.title}"`);
  };

  // AI Auto-Match Best Volunteer
  const handleAutoMatchVolunteer = () => {
    if (!newTask.incident_id) {
      alert("Please select a target incident first so the AI can evaluate crisis location and skills.");
      return;
    }
    const targetInc = incidents.find((i) => i.id === newTask.incident_id);
    const crisisType = targetInc?.crisis_type || "other";

    // Find best volunteer
    const availableVols = volunteers.filter((v) => v.is_available);
    if (availableVols.length === 0) {
      alert("No volunteers are currently marked as available/standby.");
      return;
    }

    // Rank by skill matching
    const matched = [...availableVols].sort((a, b) => {
      const aSkills = (a.skills || []).map((s) => s.toLowerCase());
      const bSkills = (b.skills || []).map((s) => s.toLowerCase());
      const aMatches = aSkills.filter((s) => s.includes(crisisType)).length;
      const bMatches = bSkills.filter((s) => s.includes(crisisType)).length;
      return bMatches - aMatches;
    });

    const chosen = matched[0];
    setNewTask((prev) => ({ ...prev, assigned_to: chosen.user_id }));
    showToast(`Matched ${chosen.user.full_name} (${chosen.vehicle_type || "Responder"})`);
  };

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

  // Stalled tasks list
  const stalledTasks = aiPrioritization.prioritized_tasks.filter((t) => t.is_stalled);

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Task Dispatch & Tracking">
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 text-white flex items-center justify-center font-bold shadow-sm">
              <CheckSquare className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  Mission Task Dispatch & Verification
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 text-xs font-bold border border-brand-200 dark:border-brand-800">
                  AI Prioritized
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                AI-assisted task urgency triage, stalled mission detection, and automated responder matching
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => fetchAiPrioritization()}
              disabled={aiLoading}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition"
              title="Refresh AI Prioritization"
            >
              <Sparkles className={`w-3.5 h-3.5 text-brand-600 dark:text-brand-400 ${aiLoading ? "animate-spin" : ""}`} />
              <span>Refresh AI Triage</span>
            </button>

            <button
              onClick={() => {
                setShowCreateModal(true);
                setSuggestedTasks([]);
              }}
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold shadow-xs transition shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Assign New Task</span>
            </button>
          </div>
        </div>

        {/* Toast */}
        {toastMessage && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between shadow-2xs animate-in slide-in-from-top">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
            <button onClick={() => setToastMessage(null)} className="text-emerald-700 dark:text-emerald-300 font-bold ml-2">
              &times;
            </button>
          </div>
        )}

        {/* AI Task Urgency Banner */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/10 text-brand-300 text-xs font-bold mb-2 backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>AI Task Urgency & Health Active</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight">
                Disaster Response Task Prioritization & Health
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Real-time scoring evaluating linked incident priority scores, volunteer response latency,
                casualty exposure, and dispatch bottlenecks across the operational theater.
              </p>
            </div>

            <div className="flex items-center space-x-3 self-start md:self-auto shrink-0">
              <div className="text-center px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="text-2xl font-black text-red-400 font-mono">
                  {aiPrioritization.critical_tasks_count}
                </div>
                <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                  Critical Urgency
                </div>
              </div>

              <div className="text-center px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="text-2xl font-black text-amber-400 font-mono">
                  {aiPrioritization.stalled_tasks_count}
                </div>
                <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                  Stalled Dispatches
                </div>
              </div>

              <div className="text-center px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="text-2xl font-black text-emerald-400 font-mono">
                  {aiPrioritization.total_active_tasks}
                </div>
                <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                  Active Tasks
                </div>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="mt-6 pt-4 border-t border-white/10 flex items-center space-x-2 text-xs font-bold">
            <button
              onClick={() => setActiveTab("ai_priority")}
              className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 ${
                activeTab === "ai_priority"
                  ? "bg-white text-slate-900 shadow-md"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>AI Prioritized Tasks ({aiPrioritization.prioritized_tasks?.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveTab("all_tasks")}
              className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 ${
                activeTab === "all_tasks"
                  ? "bg-white text-slate-900 shadow-md"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>All Task Dispatches ({tasks.length})</span>
            </button>

            {aiPrioritization.stalled_tasks_count > 0 && (
              <button
                onClick={() => setActiveTab("stalled")}
                className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 ${
                  activeTab === "stalled"
                    ? "bg-red-500 text-white shadow-md"
                    : "bg-red-500/20 text-red-300 hover:bg-red-500/30"
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5 text-red-300" />
                <span>Stalled / At-Risk Dispatches ({aiPrioritization.stalled_tasks_count})</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: AI Prioritized Tasks View */}
        {activeTab === "ai_priority" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                  AI Task Urgency Rankings
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ranked by AI triage evaluating incident severity, casualty exposure, time elapsed, and volunteer progress.
                </p>
              </div>
            </div>

            {aiLoading ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-600 dark:text-brand-400" />
                <p className="text-sm font-semibold">Computing dynamic task urgency scores...</p>
              </div>
            ) : aiPrioritization.prioritized_tasks.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">No Active Mission Tasks</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Dispatch a mission from a verified crisis incident to begin AI tracking.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {aiPrioritization.prioritized_tasks.map((task) => {
                  const isCritical = task.urgency_tier === "CRITICAL";
                  const isHigh = task.urgency_tier === "HIGH";

                  return (
                    <div
                      key={task.task_id}
                      className={`bg-white dark:bg-slate-900 rounded-3xl p-5 border shadow-sm transition hover:shadow-md flex flex-col justify-between ${
                        task.is_stalled
                          ? "border-red-300 dark:border-red-800 ring-2 ring-red-400/20 bg-red-50/20 dark:bg-red-950/20"
                          : isCritical
                          ? "border-red-200 dark:border-red-900"
                          : isHigh
                          ? "border-amber-200 dark:border-amber-900"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div>
                        {/* Top: Score & Public ID */}
                        <div className="flex items-center justify-between mb-2.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isCritical
                                ? "bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                                : isHigh
                                ? "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                : "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800"
                            }`}
                          >
                            {task.urgency_tier} • {task.ai_urgency_score} pts
                          </span>

                          <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                            {task.incident_public_id}
                          </span>
                        </div>

                        {/* Title & Description */}
                        <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug line-clamp-1">
                          {task.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {task.description}
                        </p>

                        {/* Meta Box */}
                        <div className="mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 text-xs space-y-1.5">
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Status:</span>
                            <span className="font-bold uppercase text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                              {task.status.replace(/_/g, " ")}
                            </span>
                          </div>

                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Assignee:</span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{task.assignee_name}</span>
                          </div>

                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Locus:</span>
                            <span className="truncate max-w-[170px] text-slate-700 dark:text-slate-300">{task.incident_location}</span>
                          </div>

                          <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                            <span className="text-slate-500 dark:text-slate-400">Elapsed Time:</span>
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{task.elapsed_hours}h ago</span>
                          </div>
                        </div>

                        {/* AI Rationale */}
                        <div className="mt-3 text-[11px] text-slate-600 dark:text-slate-300 bg-amber-50/70 dark:bg-amber-950/40 p-2.5 rounded-xl border border-amber-200/60 dark:border-amber-800 leading-relaxed">
                          <span className="font-bold text-amber-900 dark:text-amber-300">AI Priority Rationale: </span>
                          {task.ai_rationale}
                        </div>

                        {/* Action recommendation */}
                        <div className="mt-2 text-[11px] text-brand-700 dark:text-brand-400 font-semibold flex items-center space-x-1">
                          <span>💡 {task.action_recommendation}</span>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        {task.is_stalled ? (
                          <button
                            onClick={() => handleAiAutoReassign(task.task_id)}
                            disabled={reassigningId === task.task_id}
                            className="w-full py-1.5 px-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center justify-center space-x-1.5"
                          >
                            {reassigningId === task.task_id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="w-3.5 h-3.5" />
                            )}
                            <span>⚡ AI Auto-Reassign Volunteer</span>
                          </button>
                        ) : (
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              Phone: {task.assignee_phone || "On File"}
                            </span>

                            {task.status === "completed" && (
                              <button
                                onClick={() => handleConfirmTask(task.task_id)}
                                className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition"
                              >
                                Confirm ✓
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Stalled & At-Risk Tasks */}
        {activeTab === "stalled" && (
          <div className="space-y-4">
            <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-3xl flex items-center justify-between">
              <div>
                <h3 className="font-black text-sm text-red-900 dark:text-red-200">
                  Stalled & Rejected Dispatch Interventions
                </h3>
                <p className="text-xs text-red-700 dark:text-red-300 mt-0.5">
                  These tasks have been pending volunteer action for over 2 hours or were rejected.
                  Use AI Auto-Reassign to transfer immediately to the next closest qualified responder.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stalledTasks.map((task) => (
                <div
                  key={task.task_id}
                  className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-red-200 dark:border-red-800 shadow-sm space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300 text-[10px] font-black uppercase">
                        STALLED • {task.elapsed_hours}h
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-2">{task.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{task.incident_location}</p>
                    </div>

                    <span className="font-mono text-xs font-bold text-slate-400 dark:text-slate-500">{task.incident_public_id}</span>
                  </div>

                  <div className="p-3 bg-red-50/50 dark:bg-red-950/30 rounded-2xl border border-red-100 dark:border-red-900 text-xs space-y-1">
                    <p className="text-red-900 dark:text-red-200 font-semibold">{task.action_recommendation}</p>
                    <p className="text-slate-600 dark:text-slate-400 text-[11px]">Current Assignee: {task.assignee_name}</p>
                  </div>

                  <div className="pt-2 flex items-center justify-end">
                    <button
                      onClick={() => handleAiAutoReassign(task.task_id)}
                      disabled={reassigningId === task.task_id}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center space-x-1.5"
                    >
                      {reassigningId === task.task_id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5" />
                      )}
                      <span>Transfer to Next Optimal Standby Volunteer</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: All Task Dispatches (Table with Filters) */}
        {activeTab === "all_tasks" && (
          <div className="space-y-4">
            {/* Filters Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Search */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search tasks by title, volunteer, or resource..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Priority Filter */}
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Priority:</span>
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
                        : "bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Task Table */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
                  <p className="text-sm">Loading task dispatches...</p>
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <CheckSquare className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p className="text-base font-semibold text-slate-700 dark:text-slate-200">No tasks found</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    Dispatch a new mission to mobilize approved volunteers.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-6 py-3.5">Task & Priority</th>
                        <th className="px-6 py-3.5">Assigned Volunteer</th>
                        <th className="px-6 py-3.5">Allocated Resource</th>
                        <th className="px-6 py-3.5">Status</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredTasks.map((task) => {
                        const priorityColor =
                          task.priority === "critical"
                            ? "bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800"
                            : task.priority === "high"
                            ? "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                            : "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800";

                        return (
                          <tr key={task.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                            {/* Title & Priority */}
                            <td className="px-6 py-4">
                              <div className="space-y-1">
                                <div className="flex items-center space-x-2">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${priorityColor}`}
                                  >
                                    {task.priority}
                                  </span>
                                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                                    #{task.id.slice(0, 8)}
                                  </span>
                                </div>
                                <p className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{task.title}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{task.description}</p>
                              </div>
                            </td>

                            {/* Assignee Volunteer */}
                            <td className="px-6 py-4">
                              {task.assignee ? (
                                <div className="flex items-center space-x-2.5">
                                  <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold text-xs shrink-0">
                                    {task.assignee.full_name?.charAt(0) || "V"}
                                  </div>
                                  <div className="text-xs">
                                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                                      {task.assignee.full_name}
                                    </p>
                                    <p className="text-slate-400 dark:text-slate-500 flex items-center space-x-1">
                                      <Phone className="w-3 h-3" />
                                      <span>{task.assignee.phone || "No phone"}</span>
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500">Unassigned</span>
                              )}
                            </td>

                            {/* Allocated Resource */}
                            <td className="px-6 py-4">
                              {task.resource ? (
                                <div className="text-xs">
                                  <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center space-x-1">
                                    <Package className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
                                    <span>{task.resource.name}</span>
                                  </p>
                                  <p className="text-slate-400 dark:text-slate-500 font-mono">
                                    {task.allocated_quantity} {task.resource.unit}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                              )}
                            </td>

                            {/* Status */}
                            <td className="px-6 py-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${
                                  task.status === "assigned"
                                    ? "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                                    : task.status === "accepted"
                                    ? "bg-brand-100 dark:bg-brand-950/70 text-brand-800 dark:text-brand-300"
                                    : task.status === "on_the_way"
                                    ? "bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300"
                                    : task.status === "in_progress"
                                    ? "bg-brand-600 text-white"
                                    : task.status === "completed"
                                    ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                                    : task.status === "confirmed"
                                    ? "bg-emerald-700 text-white"
                                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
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
                                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition"
                                  >
                                    Verify ✓
                                  </button>
                                )}

                                {(task.status === "assigned" || task.status === "rejected") && (
                                  <button
                                    onClick={() => handleAiAutoReassign(task.task_id || task.id)}
                                    className="px-2.5 py-1 bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-950 text-red-700 dark:text-red-300 text-xs font-bold rounded-lg transition"
                                    title="AI Reassign to alternate volunteer"
                                  >
                                    Reassign
                                  </button>
                                )}

                                {task.status !== "confirmed" && task.status !== "cancelled" && (
                                  <button
                                    onClick={() => handleCancelTask(task.id)}
                                    className="px-2.5 py-1 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold rounded-lg transition"
                                  >
                                    Cancel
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
              )}
            </div>
          </div>
        )}

        {/* Modal: Create & Dispatch Task with AI Assistance */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full p-6 shadow-2xl relative border border-slate-100 dark:border-slate-800 max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95">
              <button
                onClick={() => setShowCreateModal(false)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold"
              >
                &times;
              </button>

              <div className="flex items-center space-x-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">Dispatch Emergency Task</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Assign a field responder and allocate relief supplies with AI assistance
                  </p>
                </div>
              </div>

              {formError && (
                <div className="p-3 mb-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-xs">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateTask} className="space-y-4">
                {/* Select Incident with AI Suggest Button */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Target Crisis Incident *
                    </label>

                    {newTask.incident_id && (
                      <button
                        type="button"
                        onClick={() => handleAiSuggestTasks(newTask.incident_id)}
                        disabled={aiGenerating}
                        className="text-[11px] font-bold text-brand-700 dark:text-brand-400 hover:text-brand-900 dark:hover:text-brand-300 flex items-center space-x-1"
                      >
                        <Sparkles className={`w-3 h-3 ${aiGenerating ? "animate-spin" : ""}`} />
                        <span>{aiGenerating ? "Generating Tasks..." : "✨ AI Generate Mission Tasks"}</span>
                      </button>
                    )}
                  </div>

                  <select
                    required
                    value={newTask.incident_id}
                    onChange={(e) => {
                      const incId = e.target.value;
                      setNewTask({ ...newTask, incident_id: incId });
                      if (incId) handleAiSuggestTasks(incId);
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">-- Choose verified crisis incident --</option>
                    {incidents.map((inc) => (
                      <option key={inc.id} value={inc.id}>
                        [{inc.public_id}] {inc.title.slice(0, 50)}... ({inc.district})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Suggested Tasks Pills */}
                {suggestedTasks.length > 0 && (
                  <div className="p-3.5 bg-brand-50/50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 rounded-2xl space-y-2">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-brand-900 dark:text-brand-200">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                      <span>AI Recommended Mission Sub-Tasks (Click to Auto-Fill):</span>
                    </div>

                    <div className="space-y-2">
                      {suggestedTasks.map((sugg) => (
                        <div
                          key={sugg.task_key}
                          onClick={() => handleApplySuggestion(sugg)}
                          className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-brand-100 dark:border-brand-800 hover:border-brand-400 dark:hover:border-brand-500 cursor-pointer transition shadow-2xs text-xs space-y-1"
                        >
                          <div className="flex justify-between items-center">
                            <span className="font-extrabold text-slate-900 dark:text-slate-100">{sugg.title}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-brand-100 dark:bg-brand-950/70 text-brand-800 dark:text-brand-300">
                              {sugg.priority}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1">{sugg.description}</p>
                          {sugg.recommended_volunteer && (
                            <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                              ✓ Recommended Match: {sugg.recommended_volunteer.name} ({sugg.recommended_volunteer.distance_km} km away)
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Select Volunteer with AI Match Button */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Field Responder / Volunteer *
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoMatchVolunteer}
                      className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-300 flex items-center space-x-1"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      <span>✨ Auto-Match Best Volunteer</span>
                    </button>
                  </div>

                  <select
                    required
                    value={newTask.assigned_to}
                    onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">-- Select available volunteer --</option>
                    {volunteers.map((vol) => (
                      <option key={vol.user_id} value={vol.user_id}>
                        {vol.user.full_name} • {vol.vehicle_type || "Responder"} •{" "}
                        {vol.is_available ? "Online" : "Standby"} • Skills:{" "}
                        {(vol.skills || []).slice(0, 2).join(", ")}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title & Priority */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Task Directive Title *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Deliver water purification kits"
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Priority *
                    </label>
                    <select
                      value={newTask.priority}
                      onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 capitalize"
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
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Operational Instructions & Landmark *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Provide specific instructions, contact person on site, and safety cautions."
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Optional Resource Allocation */}
                <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center space-x-1.5">
                    <Package className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                    <span>Allocate Equipment or Supplies (Optional)</span>
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <select
                        value={newTask.resource_id}
                        onChange={(e) => setNewTask({ ...newTask, resource_id: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                      >
                        <option value="">-- No supply item --</option>
                        {resources.map((res) => (
                          <option key={res.id} value={res.id}>
                            {res.name} ({res.available_quantity} {res.unit} available)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        placeholder="Quantity to assign"
                        value={newTask.allocated_quantity}
                        onChange={(e) => setNewTask({ ...newTask, allocated_quantity: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    className="px-5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    {formSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Dispatch Mission Task</span>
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
