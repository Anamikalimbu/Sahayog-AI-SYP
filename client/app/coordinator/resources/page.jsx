"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle,
  Truck,
  Droplet,
  Utensils,
  Home,
  Wrench,
  Users,
  MapPin,
  Phone,
  Building,
  Loader2,
  X,
  Edit2,
  Sparkles,
  Send,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  Flame,
  CheckCircle2,
  Activity,
  BarChart3,
} from "lucide-react";
import Link from "next/link";

const CATEGORIES = [
  { id: "all", label: "All Resources", icon: Package },
  { id: "food", label: "Food & Rations", icon: Utensils },
  { id: "water", label: "Water & Sanitation", icon: Droplet },
  { id: "medicine", label: "Medical & First Aid", icon: Package },
  { id: "shelter", label: "Shelter & Tents", icon: Home },
  { id: "vehicle", label: "Vehicles & Boats", icon: Truck },
  { id: "equipment", label: "Equipment & Tools", icon: Wrench },
  { id: "personnel", label: "Rescue Personnel", icon: Users },
];

export default function CoordinatorResourcesPage() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [activeTab, setActiveTab] = useState("ai_priority"); // "ai_priority", "inventory", "gap_analysis"

  // AI Prioritization state
  const [aiPrioritization, setAiPrioritization] = useState({
    prioritized_allocations: [],
    demand_summary: [],
    total_active_incidents: 0,
    critical_allocations_count: 0,
  });
  const [aiLoading, setAiLoading] = useState(true);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedResource, setSelectedResource] = useState(null);

  // Allocate modal state
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [allocationTarget, setAllocationTarget] = useState(null);
  const [allocateQty, setAllocateQty] = useState(1);
  const [allocateNotes, setAllocateNotes] = useState("");
  const [allocating, setAllocating] = useState(false);
  const [actionToast, setActionToast] = useState("");

  // Form states
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [newResource, setNewResource] = useState({
    name: "",
    resource_type: "water",
    quantity: 100,
    unit: "kits",
    low_stock_threshold: 20,
    location_text: "Dharan Municipal Warehouse, Sunsari",
    latitude: 26.8124,
    longitude: 87.2834,
    contact_info: "+977-9801234567",
    provider_org: "Nepal Red Cross Society / Koshi Pool",
    availability: "available",
  });

  const [editQuantity, setEditQuantity] = useState(0);
  const [editAvailability, setEditAvailability] = useState("available");
  const [availableTypes, setAvailableTypes] = useState([
    "water", "food", "medicine", "shelter", "vehicle", "equipment", "personnel"
  ]);

  useEffect(() => {
    async function loadResourceTypes() {
      try {
        const types = await api.get("/resources/types");
        if (Array.isArray(types) && types.length > 0) {
          setAvailableTypes(types);
        }
      } catch (err) {
        // keep defaults
      }
    }
    loadResourceTypes();
  }, []);

  const fetchResources = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory !== "all") params.append("resource_type", selectedCategory);
      if (lowStockOnly) params.append("low_stock_only", "true");
      if (searchQuery.trim()) params.append("search", searchQuery.trim());

      const res = await api.get(`/resources?${params.toString()}`);
      setResources(res.items || res.data?.items || []);
    } catch (err) {
      console.error("Failed to fetch resources:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAiPrioritization = async () => {
    try {
      setAiLoading(true);
      const res = await api.get("/resources/prioritization");
      setAiPrioritization(res || {
        prioritized_allocations: [],
        demand_summary: [],
        total_active_incidents: 0,
        critical_allocations_count: 0,
      });
    } catch (err) {
      console.error("Failed to fetch AI prioritization:", err);
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    fetchAiPrioritization();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchResources();
    }, 250);
    return () => clearTimeout(timer);
  }, [selectedCategory, lowStockOnly, searchQuery]);

  const handleCreateResource = async (e) => {
    e.preventDefault();
    setFormError(null);
    setFormSubmitting(true);
    try {
      const res = await api.post("/resources", {
        ...newResource,
        quantity: parseFloat(newResource.quantity),
        low_stock_threshold: parseFloat(newResource.low_stock_threshold),
        latitude: parseFloat(newResource.latitude),
        longitude: parseFloat(newResource.longitude),
      });
      const createdItem = res.data || res;
      setShowAddModal(false);
      setResources((prev) => [createdItem, ...prev]);
      fetchAiPrioritization();
      setNewResource({
        name: "",
        resource_type: "water",
        quantity: 100,
        unit: "kits",
        low_stock_threshold: 20,
        location_text: "Barahakshetra Depot, Sunsari",
        latitude: 26.8378,
        longitude: 87.1592,
        contact_info: "+977-9801234567",
        provider_org: "Koshi Provincial Pool",
        availability: "available",
      });
    } catch (err) {
      setFormError(err.response?.data?.detail || "Failed to create resource");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleUpdateStock = async (e) => {
    e.preventDefault();
    if (!selectedResource) return;
    setFormSubmitting(true);
    try {
      const res = await api.patch(`/resources/${selectedResource.id}`, {
        quantity: parseFloat(editQuantity),
        availability: editAvailability,
      });
      const updatedItem = res.data || res;
      setShowEditModal(false);
      setResources((prev) =>
        prev.map((r) => (r.id === selectedResource.id ? updatedItem : r))
      );
      fetchAiPrioritization();
    } catch (err) {
      alert("Failed to update stock: " + (err.response?.data?.detail || err.message));
    } finally {
      setFormSubmitting(false);
    }
  };

  const openAllocateModal = (item) => {
    setAllocationTarget(item);
    setAllocateQty(item.suggested_dispatch_quantity || 1);
    setAllocateNotes("");
    setShowAllocateModal(true);
  };

  const handleConfirmAllocation = async (e) => {
    e.preventDefault();
    if (!allocationTarget) return;

    setAllocating(true);
    try {
      const resourceId = allocationTarget.resource_id;
      const incidentId = allocationTarget.incident_id;
      const res = await api.post(`/resources/${resourceId}/allocate`, {
        incident_id: incidentId,
        quantity: parseFloat(allocateQty),
        notes: allocateNotes.trim() || undefined,
      });

      const updated = res.data || res;
      setResources((prev) =>
        prev.map((r) => (r.id === resourceId ? updated : r))
      );
      setShowAllocateModal(false);
      setActionToast(
        `Successfully allocated ${allocateQty} ${allocationTarget.resource_unit || "units"} of ${allocationTarget.resource_name} to incident ${allocationTarget.public_id}!`
      );
      setTimeout(() => setActionToast(""), 5000);
      fetchAiPrioritization();
    } catch (err) {
      alert("Allocation failed: " + (err.message || "Unknown error"));
    } finally {
      setAllocating(false);
    }
  };

  // Compute summary stats
  const totalItems = resources.length;
  const lowStockCount = resources.filter((r) => r.is_low_stock).length;
  const totalAvailable = resources.reduce((acc, r) => acc + (r.available_quantity || 0), 0);
  const totalAllocated = resources.reduce((acc, r) => acc + (r.allocated_quantity || 0), 0);

  // Find priority match for individual resource items in inventory table
  const getResourceAiPriorityTag = (resourceId) => {
    const match = aiPrioritization.prioritized_allocations?.find(
      (a) => a.resource_id === resourceId
    );
    return match || null;
  };

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Resource Pool & Staging">
      <div className="space-y-6">
        {/* Header with Title and Add Button */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 text-white flex items-center justify-center font-bold shadow-sm">
                <Package className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                    Crisis Resource Pool & Staging Hub
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 text-xs font-bold border border-brand-200 dark:border-brand-800">
                    AI Prioritized
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  AI-assisted supply triage, deficit forecasting, and rapid crisis staging
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => fetchAiPrioritization()}
              disabled={aiLoading}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition"
              title="Refresh AI Prioritization Matrix"
            >
              <Sparkles className={`w-3.5 h-3.5 text-brand-600 dark:text-brand-400 ${aiLoading ? "animate-spin" : ""}`} />
              <span>Refresh AI Triage</span>
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold shadow-xs transition shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Resource</span>
            </button>
          </div>
        </div>

        {actionToast && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between shadow-2xs animate-in slide-in-from-top">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{actionToast}</span>
            </div>
            <button onClick={() => setActionToast("")} className="text-emerald-700 dark:text-emerald-300 font-bold ml-2">
              &times;
            </button>
          </div>
        )}

        {/* Top AI Urgency Overview Banner */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/10 text-brand-300 text-xs font-bold mb-2 backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>AI Dispatch Prioritization Active</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight">
                Crisis Supply Triage & Prioritized Allocation
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Evaluating {aiPrioritization.total_active_incidents} active incidents across Koshi Basin.
                Resources are prioritized by casualty density, immediate life-safety needs, and depot transit time.
              </p>
            </div>

            <div className="flex items-center space-x-3 self-start md:self-auto shrink-0">
              <div className="text-center px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="text-2xl font-black text-red-400 font-mono">
                  {aiPrioritization.critical_allocations_count}
                </div>
                <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                  Critical Demands
                </div>
              </div>

              <div className="text-center px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <div className="text-2xl font-black text-emerald-400 font-mono">
                  {Math.round(totalAvailable).toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                  Available Units
                </div>
              </div>
            </div>
          </div>

          {/* Navigation View Switcher */}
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
              <span>AI Prioritized Demands ({aiPrioritization.prioritized_allocations?.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveTab("inventory")}
              className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 ${
                activeTab === "inventory"
                  ? "bg-white text-slate-900 shadow-md"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Staging Pool Inventory ({totalItems})</span>
            </button>

            <button
              onClick={() => setActiveTab("gap_analysis")}
              className={`px-4 py-2 rounded-xl transition flex items-center space-x-2 ${
                activeTab === "gap_analysis"
                  ? "bg-white text-slate-900 shadow-md"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-sky-400" />
              <span>Supply vs Demand Gaps</span>
            </button>
          </div>
        </div>

        {/* TAB 1: AI Prioritized Demands View */}
        {activeTab === "ai_priority" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                  Top Urgency Crisis Allocations
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ranked by AI triage score based on incident severity, vulnerable populations, and depot proximity.
                </p>
              </div>
            </div>

            {aiLoading ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-600 dark:text-brand-400" />
                <p className="text-sm font-semibold">Analyzing active incidents and supply inventory...</p>
              </div>
            ) : aiPrioritization.prioritized_allocations.length === 0 ? (
              <div className="p-12 text-center text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">No Pending Emergency Demands</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  All active incident needs have either been allocated or no high-priority shortages exist.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {aiPrioritization.prioritized_allocations.map((item, idx) => {
                  const isCritical = item.urgency_label === "CRITICAL";
                  const isHigh = item.urgency_label === "HIGH";

                  return (
                    <div
                      key={`${item.incident_id}-${item.resource_id}-${idx}`}
                      className={`bg-white dark:bg-slate-900 rounded-3xl p-5 border shadow-sm transition hover:shadow-md flex flex-col justify-between ${
                        isCritical
                          ? "border-red-200 dark:border-red-900 ring-1 ring-red-400/20"
                          : isHigh
                          ? "border-amber-200 dark:border-amber-900"
                          : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div>
                        {/* Header: Urgency Score & Public ID */}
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
                            {item.urgency_label} • {item.urgency_score} pts
                          </span>

                          <Link
                            href={`/coordinator/incidents/${item.incident_id}`}
                            className="font-mono font-bold text-xs text-brand-600 dark:text-brand-400 hover:underline"
                          >
                            {item.public_id}
                          </Link>
                        </div>

                        {/* Incident Title & Locus */}
                        <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 line-clamp-1">
                          {item.incident_title}
                        </h4>
                        <div className="flex items-center space-x-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                          <span className="truncate">{item.incident_location}</span>
                        </div>

                        {/* Supply Matching Box */}
                        <div className="mt-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">Needed Resource:</span>
                            <span className="font-extrabold text-slate-900 dark:text-slate-100">{item.resource_name}</span>
                          </div>

                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">Fulfills Need:</span>
                            <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold uppercase text-[10px]">
                              {item.immediate_need}
                            </span>
                          </div>

                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">Depot Transit:</span>
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{item.distance_km} km</span>
                          </div>

                          <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-200 dark:border-slate-700">
                            <span className="text-slate-600 dark:text-slate-300 font-medium">Suggested Dispatch:</span>
                            <span className="font-mono font-black text-brand-700 dark:text-brand-400">
                              {item.suggested_dispatch_quantity} {item.resource_unit}
                            </span>
                          </div>
                        </div>

                        {/* Explainable AI Rationale */}
                        <div className="mt-3 text-[11px] text-slate-600 dark:text-slate-300 bg-amber-50/60 dark:bg-amber-950/40 p-2.5 rounded-xl border border-amber-200/60 dark:border-amber-800 leading-relaxed">
                          <span className="font-bold text-amber-900 dark:text-amber-300">AI Priority Rationale: </span>
                          {item.ai_rationale}
                        </div>
                      </div>

                      {/* Action Button */}
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                          Available: {item.available_quantity} {item.resource_unit}
                        </span>

                        <button
                          onClick={() => openAllocateModal(item)}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-brand-600 dark:hover:bg-brand-600 text-white text-xs font-bold transition shadow-xs flex items-center space-x-1"
                        >
                          <Send className="w-3 h-3" />
                          <span>Dispatch Units</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Inventory Staging Pool (Existing Table + AI Priority Badges) */}
        {activeTab === "inventory" && (
          <div className="space-y-4">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Total Cataloged
                </p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">{totalItems}</p>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">Tracked items</span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Available Units
                </p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  {Math.round(totalAvailable).toLocaleString()}
                </p>
                <span className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 font-medium">Ready for dispatch</span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Currently Allocated
                </p>
                <p className="text-2xl font-bold text-brand-600 dark:text-brand-400 mt-1">
                  {Math.round(totalAllocated).toLocaleString()}
                </p>
                <span className="text-[11px] text-brand-600/80 dark:text-brand-400/80 font-medium">Committed to missions</span>
              </div>

              <div
                className={`p-4 rounded-2xl border shadow-sm ${
                  lowStockCount > 0
                    ? "bg-red-50/50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Low Stock Alerts
                  </p>
                  {lowStockCount > 0 && <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />}
                </div>
                <p
                  className={`text-2xl font-bold mt-1 ${
                    lowStockCount > 0 ? "text-red-600 dark:text-red-400" : "text-slate-800 dark:text-slate-100"
                  }`}
                >
                  {lowStockCount}
                </p>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Below threshold</span>
              </div>
            </div>

            {/* Filters & Category Pills */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Search Bar */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search resources by name, location, or provider..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Low Stock Filter Checkbox */}
                <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={lowStockOnly}
                    onChange={(e) => setLowStockOnly(e.target.checked)}
                    className="w-4 h-4 text-red-600 rounded border-slate-300 dark:border-slate-600 focus:ring-red-500"
                  />
                  <span>Show Low Stock Items Only</span>
                </label>
              </div>

              {/* Category Pills */}
              <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-thin">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                        isSelected
                          ? "bg-brand-600 text-white shadow-sm"
                          : "bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Resources Table */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
                  <p className="text-sm">Loading crisis resources...</p>
                </div>
              ) : resources.length === 0 ? (
                <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                  <Package className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p className="text-base font-semibold text-slate-700 dark:text-slate-200">No resources found</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                    Try adjusting your search criteria or add new supply items.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-6 py-3.5">Resource Name & Type</th>
                        <th className="px-6 py-3.5">Stock Status</th>
                        <th className="px-6 py-3.5">AI Triage Demand</th>
                        <th className="px-6 py-3.5">Location & Staging Hub</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {resources.map((item) => {
                        const percentAvailable =
                          item.quantity > 0
                            ? Math.max(0, Math.min(100, (item.available_quantity / item.quantity) * 100))
                            : 0;
                        const prioMatch = getResourceAiPriorityTag(item.id);

                        return (
                          <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                            {/* Name & Type */}
                            <td className="px-6 py-4">
                              <div className="flex items-start space-x-3">
                                <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 mt-0.5">
                                  <Package className="w-4 h-4" />
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">{item.name}</p>
                                  <div className="flex items-center space-x-2 mt-1">
                                    <span className="inline-block px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold rounded-md uppercase">
                                      {item.resource_type}
                                    </span>
                                    {item.is_low_stock && (
                                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 text-[10px] font-bold rounded-md border border-red-200 dark:border-red-800">
                                        <AlertTriangle className="w-3 h-3" />
                                        <span>LOW STOCK</span>
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Stock Progress & Numbers */}
                            <td className="px-6 py-4">
                              <div className="space-y-1.5 min-w-[140px]">
                                <div className="flex justify-between text-xs">
                                  <span className="font-black text-slate-900 dark:text-slate-100">
                                    {item.available_quantity} {item.unit}
                                  </span>
                                  <span className="text-slate-400 dark:text-slate-500">Total: {item.quantity}</span>
                                </div>
                                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      item.is_low_stock
                                        ? "bg-red-500"
                                        : percentAvailable > 50
                                        ? "bg-emerald-500"
                                        : "bg-amber-500"
                                    }`}
                                    style={{ width: `${percentAvailable}%` }}
                                  ></div>
                                </div>
                                <div className="flex justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                  <span>Allocated: {item.allocated_quantity}</span>
                                  <span>Min: {item.low_stock_threshold}</span>
                                </div>
                              </div>
                            </td>

                            {/* AI Demand Indicator */}
                            <td className="px-6 py-4">
                              {prioMatch ? (
                                <div className="space-y-1">
                                  <span
                                    className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                      prioMatch.urgency_label === "CRITICAL"
                                        ? "bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                                        : "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                    }`}
                                  >
                                    <Sparkles className="w-3 h-3" />
                                    <span>{prioMatch.urgency_label} Demand</span>
                                  </span>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1">
                                    Target: <span className="font-bold">{prioMatch.public_id}</span> ({prioMatch.distance_km} km)
                                  </p>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400 dark:text-slate-500">Normal Stock Reserve</span>
                              )}
                            </td>

                            {/* Location */}
                            <td className="px-6 py-4">
                              <div className="text-xs space-y-0.5">
                                <p className="font-medium text-slate-800 dark:text-slate-200 flex items-center space-x-1">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                                  <span className="truncate max-w-[200px]">{item.location_text}</span>
                                </p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 pl-4">{item.provider_org}</p>
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end space-x-2">
                                {prioMatch && (
                                  <button
                                    onClick={() => openAllocateModal(prioMatch)}
                                    className="px-2.5 py-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-brand-600 dark:hover:bg-brand-600 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1"
                                    title="Quick dispatch to high-priority incident"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>Dispatch</span>
                                  </button>
                                )}

                                <button
                                  onClick={() => {
                                    setSelectedResource(item);
                                    setEditQuantity(item.quantity);
                                    setEditAvailability(item.availability);
                                    setShowEditModal(true);
                                  }}
                                  className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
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

        {/* TAB 3: Deficit & Gap Analysis */}
        {activeTab === "gap_analysis" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                Regional Demand vs Supply Gap Analysis
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Calculated by aggregating immediate disaster needs from active incident triage against regional warehouse inventories.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {aiPrioritization.demand_summary?.map((summaryItem) => {
                const isDeficit = summaryItem.has_deficit;

                return (
                  <div
                    key={summaryItem.resource_type}
                    className={`p-5 rounded-2xl border transition ${
                      isDeficit
                        ? "bg-red-50/40 dark:bg-red-950/30 border-red-200 dark:border-red-800"
                        : "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm uppercase text-slate-900 dark:text-slate-100">
                        {summaryItem.resource_type}
                      </span>
                      {isDeficit ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 font-extrabold text-[10px] uppercase">
                          Deficit Alert
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] uppercase">
                          Sufficient
                        </span>
                      )}
                    </div>

                    <div className="mt-4 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Total Demanded:</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
                          {summaryItem.demanded_quantity} units
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Available Stock:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                          {summaryItem.available_quantity} units
                        </span>
                      </div>

                      {isDeficit && (
                        <div className="flex justify-between pt-2 border-t border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 font-extrabold">
                          <span>Regional Shortfall:</span>
                          <span className="font-mono">-{summaryItem.deficit_quantity} units</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 pt-2 text-[11px] text-slate-500 dark:text-slate-400">
                      Impacts {summaryItem.incident_count} active incident(s) (
                      {summaryItem.critical_incident_count} critical)
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Modal: Allocate Resource to Incident */}
        {showAllocateModal && allocationTarget && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in-95">
              <button
                onClick={() => setShowAllocateModal(false)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold"
              >
                &times;
              </button>

              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                    Dispatch Resource to Incident
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Target: <span className="font-bold text-brand-700 dark:text-brand-400">{allocationTarget.public_id}</span> ({allocationTarget.incident_location})
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-1.5 mb-4">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Resource:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">{allocationTarget.resource_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Depot Available:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {allocationTarget.available_quantity} {allocationTarget.resource_unit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">AI Suggested Quantity:</span>
                  <span className="font-mono font-black text-brand-700 dark:text-brand-400">
                    {allocationTarget.suggested_dispatch_quantity} {allocationTarget.resource_unit}
                  </span>
                </div>
              </div>

              <form onSubmit={handleConfirmAllocation} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Quantity to Allocate ({allocationTarget.resource_unit}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={allocationTarget.available_quantity}
                    step="any"
                    required
                    value={allocateQty}
                    onChange={(e) => setAllocateQty(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Dispatch Log Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Priority dispatch for Koshi embankment community evacuation..."
                    value={allocateNotes}
                    onChange={(e) => setAllocateNotes(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAllocateModal(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={allocating}
                    className="px-5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center space-x-1.5 disabled:opacity-50"
                  >
                    {allocating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm Dispatch & Update Stock</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Add New Resource */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative border border-slate-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setShowAddModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Add New Crisis Resource</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Register available inventory into the regional response pool
                  </p>
                </div>
              </div>

              {formError && (
                <div className="p-3 mb-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-xs">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateResource} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Resource Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Inflatable 6-Person Rescue Boat"
                    value={newResource.name}
                    onChange={(e) => setNewResource({ ...newResource, name: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Resource Category *
                    </label>
                    <select
                      value={newResource.resource_type}
                      onChange={(e) =>
                        setNewResource({ ...newResource, resource_type: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 capitalize"
                    >
                      {availableTypes.map((typeKey) => (
                        <option key={typeKey} value={typeKey}>
                          {typeKey.charAt(0).toUpperCase() + typeKey.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Unit of Measure *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. units, kits, boxes"
                      value={newResource.unit}
                      onChange={(e) => setNewResource({ ...newResource, unit: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Initial Quantity *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      required
                      value={newResource.quantity}
                      onChange={(e) =>
                        setNewResource({ ...newResource, quantity: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Low Stock Alert Threshold *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      required
                      value={newResource.low_stock_threshold}
                      onChange={(e) =>
                        setNewResource({ ...newResource, low_stock_threshold: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Staging Location & Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Prakashpur Staging Ground, Sunsari"
                    value={newResource.location_text}
                    onChange={(e) =>
                      setNewResource({ ...newResource, location_text: e.target.value })
                    }
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={newResource.latitude}
                      onChange={(e) =>
                        setNewResource({ ...newResource, latitude: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={newResource.longitude}
                      onChange={(e) =>
                        setNewResource({ ...newResource, longitude: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Provider Organization
                    </label>
                    <input
                      type="text"
                      required
                      value={newResource.provider_org}
                      onChange={(e) =>
                        setNewResource({ ...newResource, provider_org: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Contact Hotline
                    </label>
                    <input
                      type="text"
                      required
                      value={newResource.contact_info}
                      onChange={(e) =>
                        setNewResource({ ...newResource, contact_info: e.target.value })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    className="inline-flex items-center space-x-1.5 px-5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-sm font-semibold transition shadow-sm"
                  >
                    {formSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Save Resource</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Adjust Stock */}
        {showEditModal && selectedResource && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setShowEditModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">Adjust Inventory Level</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{selectedResource.name}</p>

              <form onSubmit={handleUpdateStock} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Total In-Stock Quantity ({selectedResource.unit})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={editQuantity}
                    onChange={(e) => setEditQuantity(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                    Currently allocated: {selectedResource.allocated_quantity} {selectedResource.unit}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Availability Status
                  </label>
                  <select
                    value={editAvailability}
                    onChange={(e) => setEditAvailability(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="available">Available</option>
                    <option value="limited">Limited Reserves</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>

                <div className="pt-3 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    className="inline-flex items-center space-x-1.5 px-5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-sm font-semibold transition shadow-sm"
                  >
                    {formSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Update Stock</span>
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
