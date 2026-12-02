"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import {
  CheckSquare,
  AlertTriangle,
  Clock,
  MapPin,
  Navigation,
  CheckCircle2,
  XCircle,
  Truck,
  Shield,
  Loader2,
  Package,
  FileText,
  Upload,
  Calendar,
  Phone,
  Power,
  ChevronRight,
  X,
  ExternalLink,
  Sparkles,
  ShieldAlert,
  ListChecks,
} from "lucide-react";
import { PriorityBadge } from "@/components/ui/Badge";
import { SkeletonList } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("assigned");
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  // Modals
  const [selectedTask, setSelectedTask] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completionNotes, setCompletionNotes] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [evidenceFilePath, setEvidenceFilePath] = useState("");
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [evidenceUploading, setEvidenceUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // AI Mission Guidance Modal State
  const [guidanceModalOpen, setGuidanceModalOpen] = useState(false);
  const [activeGuidance, setActiveGuidance] = useState(null);
  const [guidanceLoading, setGuidanceLoading] = useState(false);
  const [checkedGear, setCheckedGear] = useState({});

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleOpenAiGuidance = async (taskId) => {
    try {
      setGuidanceLoading(true);
      setGuidanceModalOpen(true);
      setActiveGuidance(null);
      const res = await api.get(`/tasks/${taskId}/ai-guidance`);
      setActiveGuidance(res.data || res);
      setCheckedGear({});
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to load AI field protocol");
      setGuidanceModalOpen(false);
    } finally {
      setGuidanceLoading(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [profRes, tasksRes] = await Promise.all([
        api.get("/volunteers/me"),
        api.get("/tasks"),
      ]);
      setProfile(profRes.user ? profRes : profRes.data || profRes);
      setTasks(Array.isArray(tasksRes) ? tasksRes : tasksRes.data || []);
    } catch (err) {
      console.error("Failed to load volunteer data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const toggleAvailability = async () => {
    if (!profile) return;
    try {
      setTogglingAvailability(true);
      const newStatus = !profile.is_available;
      const res = await api.patch("/volunteers/me", {
        is_available: newStatus,
      });
      setProfile(res.data || res);
      showToast(newStatus ? "Status: Online for dispatch" : "Status: Offline (Standby)");
    } catch (err) {
      alert("Failed to update status");
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleAccept = async (taskId) => {
    try {
      setActionLoading(true);
      const res = await api.post(`/tasks/${taskId}/accept`);
      const updated = res.data || res;
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      showToast("Mission accepted! Status updated to Accepted.");
      setActiveTab("active");
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to accept task");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!selectedTask || !rejectReason.trim()) return;
    try {
      setActionLoading(true);
      const res = await api.post(`/tasks/${selectedTask.id}/reject`, {
        reject_reason: rejectReason.trim(),
      });
      const updated = res.data || res;
      setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? updated : t)));
      setShowRejectModal(false);
      setRejectReason("");
      showToast("Task declined. Response coordinator has been notified.");
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to decline task");
    } finally {
      setActionLoading(false);
    }
  };

  const handleProgress = async (taskId, nextStatus, note) => {
    try {
      setActionLoading(true);
      const res = await api.post(`/tasks/${taskId}/progress`, {
        status: nextStatus,
        progress_notes: note,
      });
      const updated = res.data || res;
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      showToast(
        nextStatus === "on_the_way"
          ? "Status: On The Way to incident site"
          : "Status: In Progress on site"
      );
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to update progress");
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    try {
      setActionLoading(true);

      let finalFilePath = evidenceFilePath.trim();
      let mimeType = "image/jpeg";

      if (evidenceFile) {
        setEvidenceUploading(true);
        const formData = new FormData();
        formData.append("file", evidenceFile);
        const uploadRes = await api.post("/uploads", formData);
        finalFilePath = uploadRes.url || uploadRes.file_path;
        mimeType = uploadRes.mime_type || evidenceFile.type || "image/jpeg";
      }

      // If evidence note/photo is provided, upload evidence first
      if (finalFilePath || evidenceNote.trim()) {
        await api.post(`/tasks/${selectedTask.id}/evidence`, {
          file_path: finalFilePath,
          mime_type: mimeType,
          note: evidenceNote.trim() || "Field task completed",
        });
      }

      // Mark task completed
      const res = await api.post(`/tasks/${selectedTask.id}/complete`, {
        completion_notes: completionNotes.trim() || "Mission completed successfully.",
      });
      const updated = res.data || res;

      setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? updated : t)));
      setShowCompleteModal(false);
      setCompletionNotes("");
      setEvidenceNote("");
      setEvidenceFilePath("");
      setEvidenceFile(null);
      showToast("Mission marked completed! Awaiting coordinator confirmation.");
      setActiveTab("completed");
    } catch (err) {
      alert(err.response?.data?.detail || err.message || "Failed to complete task");
    } finally {
      setActionLoading(false);
      setEvidenceUploading(false);
    }
  };

  // Filter tasks by tab
  const assignedTasks = tasks.filter((t) => t.status === "assigned");
  const activeTasks = tasks.filter(
    (t) => t.status === "accepted" || t.status === "on_the_way" || t.status === "in_progress"
  );
  const completedTasks = tasks.filter(
    (t) => t.status === "completed" || t.status === "confirmed" || t.status === "rejected"
  );

  const displayedTasks =
    activeTab === "assigned"
      ? assignedTasks
      : activeTab === "active"
      ? activeTasks
      : completedTasks;

  return (
    <AppLayout allowedRoles={["volunteer", "coordinator", "admin"]} title="Volunteer Mission Dashboard">
      <div className="space-y-6">
        {/* Volunteer Duty & Status Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xl shrink-0">
              <CheckSquare className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                  {user?.full_name}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                    profile?.is_available
                      ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {profile?.is_available ? "ONLINE FOR MISSIONS" : "OFFLINE / STANDBY"}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Community Emergency Response Volunteer • Barahakshetra & Sunsari Unit
              </p>

              {/* Skills and Vehicle Badges */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                {profile?.vehicle_type && (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 text-xs font-medium rounded-lg border border-sky-200 dark:border-sky-800">
                    <Truck className="w-3.5 h-3.5" />
                    <span>{profile.vehicle_type}</span>
                  </span>
                )}
                {(profile?.skills || []).map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-lg"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Availability Toggle Button */}
          <div className="shrink-0 flex items-center space-x-3">
            <button
              onClick={toggleAvailability}
              disabled={togglingAvailability}
              className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-sm border ${
                profile?.is_available
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600"
                  : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700"
              }`}
            >
              <Power className="w-4 h-4" />
              <span>
                {profile?.is_available ? "Go Standby (Offline)" : "Go Ready (Online)"}
              </span>
            </button>
          </div>
        </div>

        {/* Official Emergency Disclaimer */}
        <div className="p-4 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl flex items-start space-x-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          <Shield className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Official Responder Coordination Protocol</p>
            <p className="mt-0.5">
              Sahayog AI assists community and volunteer task allocation. It does not replace official
              Nepal Police (100) or Nepal Red Cross (102) emergency commands. Always prioritize personal safety and never enter hazardous waters or unstable landslide debris without certified backup.
            </p>
          </div>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="p-3 bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md flex items-center justify-between">
            <span>{toastMessage}</span>
            <button onClick={() => setToastMessage(null)} className="text-white font-bold ml-2">
              ×
            </button>
          </div>
        )}

        {/* Task Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab("assigned")}
            className={`inline-flex items-center space-x-2 px-4 py-2 min-h-[44px] rounded-xl text-sm font-semibold transition ${
              activeTab === "assigned"
                ? "bg-brand-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <span>New Missions</span>
            {assignedTasks.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeTab === "assigned"
                    ? "bg-white text-brand-700"
                    : "bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300"
                }`}
              >
                {assignedTasks.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("active")}
            className={`inline-flex items-center space-x-2 px-4 py-2 min-h-[44px] rounded-xl text-sm font-semibold transition ${
              activeTab === "active"
                ? "bg-brand-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <span>Active Duties</span>
            {activeTasks.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeTab === "active" ? "bg-white text-brand-700" : "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300"
                }`}
              >
                {activeTasks.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("completed")}
            className={`inline-flex items-center space-x-2 px-4 py-2 min-h-[44px] rounded-xl text-sm font-semibold transition ${
              activeTab === "completed"
                ? "bg-brand-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <span>Completed History</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                activeTab === "completed"
                  ? "bg-white text-brand-700"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {completedTasks.length}
            </span>
          </button>
        </div>

        {/* Task Cards Grid */}
        <div className="space-y-4">
          {loading ? (
            <SkeletonList count={3} />
          ) : displayedTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks in this category"
              description={
                activeTab === "assigned"
                  ? "No pending assignments. You are ready for dispatch when a crisis occurs."
                  : activeTab === "active"
                  ? "You have no missions currently in progress."
                  : "Completed missions will appear here."
              }
            />
          ) : (
            displayedTasks.map((task) => {
              const priorityColor =
                task.priority === "critical"
                  ? "bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800"
                  : task.priority === "high"
                  ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                  : "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800";

              return (
                <div
                  key={task.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition space-y-4"
                >
                  {/* Top Bar: Title, Priority, Status */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center space-x-2.5">
                      <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-xs font-bold rounded-lg">
                        Task #{task.id.slice(0, 8)}
                      </span>
                      <PriorityBadge priority={task.priority} size="sm" />
                    </div>

                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          task.status === "assigned"
                            ? "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                            : task.status === "accepted"
                            ? "bg-brand-100 dark:bg-brand-950/70 text-brand-800 dark:text-brand-300"
                            : task.status === "on_the_way"
                            ? "bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300"
                            : task.status === "in_progress"
                            ? "bg-brand-600 text-white animate-pulse"
                            : task.status === "completed"
                            ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                            : task.status === "confirmed"
                            ? "bg-emerald-700 text-white"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {task.status.replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>

                  {/* Task Title & Description */}
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {task.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {task.description}
                    </p>
                  </div>

                  {/* Allocated Resource if present */}
                  {task.resource && (
                    <div className="p-3 bg-brand-50/40 dark:bg-brand-950/40 border border-brand-100 dark:border-brand-800 rounded-xl flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <Package className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          Allocated Resource: {task.resource.name}
                        </span>
                      </div>
                      <span className="font-bold text-brand-700 dark:text-brand-300">
                        {task.allocated_quantity} {task.resource.unit}
                      </span>
                    </div>
                  )}

                  {/* Progress Notes */}
                  {task.progress_notes && (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line font-mono">
                      <span className="font-sans font-bold text-slate-500 dark:text-slate-400 block mb-1">
                        Mission Log & Notes:
                      </span>
                      {task.progress_notes}
                    </div>
                  )}

                  {/* Meta: Timing & Direct Navigation */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center space-x-4">
                      {task.due_at && (
                        <span className="flex items-center space-x-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                          <span>Due: {new Date(task.due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </span>
                      )}
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        <span>Created: {new Date(task.created_at).toLocaleDateString()}</span>
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleOpenAiGuidance(task.id)}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-brand-50 dark:bg-brand-950/70 hover:bg-brand-100 dark:hover:bg-brand-900/70 text-brand-700 dark:text-brand-300 font-semibold rounded-lg transition border border-brand-200 dark:border-brand-800 shadow-xs"
                        title="View situational safety protocol and gear checklist"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        <span>AI Protocol & Checklist</span>
                      </button>

                      {/* Directions External Link */}
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=26.8378,87.1592`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-lg transition"
                      >
                        <Navigation className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        <span>Open Turn-by-Turn GPS</span>
                      </a>
                    </div>
                  </div>

                  {/* Interactive Action Controls by Status */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5">
                    {task.status === "assigned" && (
                      <>
                        <button
                          onClick={() => {
                            setSelectedTask(task);
                            setShowRejectModal(true);
                          }}
                          disabled={actionLoading}
                          className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/50 text-slate-700 dark:text-slate-200 hover:text-red-700 dark:hover:text-red-300 text-xs font-bold rounded-xl transition"
                        >
                          Decline Mission
                        </button>
                        <button
                          onClick={() => handleAccept(task.id)}
                          disabled={actionLoading}
                          className="inline-flex items-center space-x-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Accept Assignment</span>
                        </button>
                      </>
                    )}

                    {task.status === "accepted" && (
                      <button
                        onClick={() =>
                          handleProgress(task.id, "on_the_way", "Mobilizing transport to site")
                        }
                        disabled={actionLoading}
                        className="inline-flex items-center space-x-1.5 px-5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-sm transition"
                      >
                        <Truck className="w-4 h-4" />
                        <span>Depart: Start Journey (On The Way)</span>
                      </button>
                    )}

                    {task.status === "on_the_way" && (
                      <button
                        onClick={() =>
                          handleProgress(task.id, "in_progress", "Arrived on site, commencing relief")
                        }
                        disabled={actionLoading}
                        className="inline-flex items-center space-x-1.5 px-5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-sm transition"
                      >
                        <MapPin className="w-4 h-4" />
                        <span>Arrived: Commencing Work (In Progress)</span>
                      </button>
                    )}

                    {task.status === "in_progress" && (
                      <button
                        onClick={() => {
                          setSelectedTask(task);
                          setShowCompleteModal(true);
                        }}
                        disabled={actionLoading}
                        className="inline-flex items-center space-x-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Complete Mission & Submit Evidence</span>
                      </button>
                    )}

                    {task.status === "completed" && (
                      <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Submitted • Awaiting Coordinator Verification</span>
                      </div>
                    )}

                    {task.status === "confirmed" && (
                      <div className="flex items-center space-x-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 px-3 py-1.5 rounded-xl">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Verified & Confirmed by Response HQ</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal: Decline Task */}
        {showRejectModal && selectedTask && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setShowRejectModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">Decline Assignment</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{selectedTask.title}</p>

              <form onSubmit={handleReject} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Reason for Declining *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="e.g., Road submerged, route inaccessible, or vehicle mechanical breakdown"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    Allocated resources will be immediately returned to the central pool.
                  </p>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRejectModal(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                  >
                    Confirm Decline
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Complete Mission & Evidence */}
        {showCompleteModal && selectedTask && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setShowCompleteModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Mark Mission Completed</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{selectedTask.title}</p>
                </div>
              </div>

              <form onSubmit={handleComplete} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Completion Field Summary *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="e.g., Successfully delivered 200 water packets and relocated stranded families to the relief center."
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Photo / Evidence Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Handed over to Barahakshetra Ward 4 representative"
                    value={evidenceNote}
                    onChange={(e) => setEvidenceNote(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Upload Field Evidence Photo (JPG, PNG, WebP)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (file.size > 5 * 1024 * 1024) {
                          alert("Evidence photo must be less than 5 MB");
                          e.target.value = "";
                          return;
                        }
                        setEvidenceFile(file);
                      }
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 dark:file:bg-emerald-950 file:text-emerald-700 dark:file:text-emerald-300 hover:file:bg-emerald-100 dark:hover:file:bg-emerald-900"
                  />
                  {evidenceFile && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                      Selected: {evidenceFile.name} ({(evidenceFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCompleteModal(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="inline-flex items-center space-x-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                  >
                    {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Submit Completion</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: AI Field Mission Protocol & Checklist */}
        {guidanceModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative border border-slate-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setGuidanceModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-brand-500 text-white flex items-center justify-center font-bold shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">AI Mission Protocol</h3>
                    {activeGuidance && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-brand-100 dark:bg-brand-950/70 text-brand-800 dark:text-brand-300">
                        {activeGuidance.crisis_type || "Crisis"}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeGuidance?.task_title || "Field SOP & Safety Guidance"}
                  </p>
                </div>
              </div>

              {guidanceLoading ? (
                <div className="p-8 text-center text-slate-400 dark:text-slate-500">
                  <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2 text-brand-600 dark:text-brand-400" />
                  <p className="text-xs">Generating crisis-specific field protocols and safety checklist...</p>
                </div>
              ) : activeGuidance ? (
                <div className="space-y-4 text-xs">
                  {/* Incident Context */}
                  {activeGuidance.incident_title && (
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <span className="font-bold text-slate-700 dark:text-slate-200 block">Incident: {activeGuidance.incident_title}</span>
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                        Priority Level: <span className="font-semibold text-slate-800 dark:text-slate-200 uppercase">{activeGuidance.incident_severity}</span>
                      </p>
                    </div>
                  )}

                  {/* Situational Precautions */}
                  {activeGuidance.precautions?.length > 0 && (
                    <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-2">
                      <div className="flex items-center space-x-1.5 text-amber-900 dark:text-amber-200 font-bold">
                        <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                        <span>⚠️ Situational Hazards & Precautions</span>
                      </div>
                      <ul className="space-y-1.5 pl-5 list-disc text-amber-900 dark:text-amber-200">
                        {activeGuidance.precautions.map((p, idx) => (
                          <li key={idx} className="leading-relaxed">{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Gear Readiness Checklist */}
                  {activeGuidance.gear_checklist?.length > 0 && (
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5 text-slate-800 dark:text-slate-200 font-bold">
                          <ListChecks className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                          <span>🦺 Field Readiness & Equipment Checklist</span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {Object.values(checkedGear).filter(Boolean).length} / {activeGuidance.gear_checklist.length} Ready
                        </span>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        {activeGuidance.gear_checklist.map((gear, idx) => {
                          const isChecked = !!checkedGear[gear];
                          return (
                            <label
                              key={idx}
                              className={`flex items-center space-x-2.5 p-2 rounded-lg cursor-pointer transition ${
                                isChecked
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-medium"
                                  : "bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                              } border border-slate-200 dark:border-slate-700`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) =>
                                  setCheckedGear((prev) => ({
                                    ...prev,
                                    [gear]: e.target.checked,
                                  }))
                                }
                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                              />
                              <span className={isChecked ? "line-through opacity-80" : ""}>{gear}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* SOP Steps */}
                  {activeGuidance.sop_steps?.length > 0 && (
                    <div className="p-3.5 bg-sky-50/50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-xl space-y-2">
                      <span className="font-bold text-sky-900 dark:text-sky-200 block">📋 Standard Operating Procedure (SOP)</span>
                      <ol className="space-y-2 pl-4 list-decimal text-slate-700 dark:text-slate-300">
                        {activeGuidance.sop_steps.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">
                            <span className="font-medium text-slate-800 dark:text-slate-200">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* Nepal Emergency Hotlines Reminder */}
                  <div className="pt-2 text-[11px] text-slate-400 dark:text-slate-500 text-center">
                    Emergency: Nepal Police <span className="font-semibold text-slate-600 dark:text-slate-300">100</span> | Ambulance <span className="font-semibold text-slate-600 dark:text-slate-300">102</span> | Fire <span className="font-semibold text-slate-600 dark:text-slate-300">101</span>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setGuidanceModalOpen(false)}
                      className="px-5 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 text-white rounded-xl text-xs font-bold transition shadow-sm"
                    >
                      Understood & Proceed
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
