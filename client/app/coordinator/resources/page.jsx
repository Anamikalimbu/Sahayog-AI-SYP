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
  FirstAid,
  Home,
  Wrench,
  Users,
  MapPin,
  Phone,
  Building,
  Loader2,
  X,
  Edit2,
} from "lucide-react";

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

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedResource, setSelectedResource] = useState(null);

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
    } catch (err) {
      alert("Failed to update stock: " + (err.response?.data?.detail || err.message));
    } finally {
      setFormSubmitting(false);
    }
  };

  // Compute summary stats
  const totalItems = resources.length;
  const lowStockCount = resources.filter((r) => r.is_low_stock).length;
  const totalAvailable = resources.reduce((acc, r) => acc + (r.available_quantity || 0), 0);
  const totalAllocated = resources.reduce((acc, r) => acc + (r.allocated_quantity || 0), 0);

  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Resource Pool & Staging">
      <div className="space-y-6">
        {/* Header with Title and Add Button */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">
                  Crisis Resource Pool & Staging Hub
                </h1>
                <p className="text-xs text-slate-500">
                  Manage emergency supply inventories, vehicles, equipment, and medical allocations
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-semibold shadow-sm transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Resource</span>
          </button>
        </div>

        {/* Inventory KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Cataloged
            </p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{totalItems}</p>
            <span className="text-[11px] text-slate-400">Tracked items</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Available Units
            </p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {Math.round(totalAvailable).toLocaleString()}
            </p>
            <span className="text-[11px] text-emerald-600/80 font-medium">Ready for dispatch</span>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Currently Allocated
            </p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {Math.round(totalAllocated).toLocaleString()}
            </p>
            <span className="text-[11px] text-blue-600/80 font-medium">Committed to missions</span>
          </div>

          <div
            className={`p-4 rounded-xl border shadow-sm ${
              lowStockCount > 0
                ? "bg-red-50/50 border-red-200 text-red-900"
                : "bg-white border-slate-200 text-slate-800"
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Low Stock Alerts
              </p>
              {lowStockCount > 0 && <AlertTriangle className="w-4 h-4 text-red-600" />}
            </div>
            <p
              className={`text-2xl font-bold mt-1 ${
                lowStockCount > 0 ? "text-red-600" : "text-slate-800"
              }`}
            >
              {lowStockCount}
            </p>
            <span className="text-[11px] text-slate-500">Below threshold</span>
          </div>
        </div>

        {/* Filters & Category Pills */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Bar */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search resources by name, location, or provider..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Low Stock Filter Checkbox */}
            <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="w-4 h-4 text-red-600 rounded border-slate-300 focus:ring-red-500"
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
                      : "bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Resources Table / Grid */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
              <p className="text-sm">Loading crisis resources...</p>
            </div>
          ) : resources.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <Package className="w-12 h-12 mx-auto mb-2 text-slate-300" />
              <p className="text-base font-semibold text-slate-700">No resources found</p>
              <p className="text-xs text-slate-400 mt-1">
                Try adjusting your search criteria or add new supply items.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3.5">Resource Name & Type</th>
                    <th className="px-6 py-3.5">Stock Status</th>
                    <th className="px-6 py-3.5">Location & Staging Hub</th>
                    <th className="px-6 py-3.5">Provider Organization</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resources.map((item) => {
                    const percentAvailable =
                      item.quantity > 0
                        ? Math.max(0, Math.min(100, (item.available_quantity / item.quantity) * 100))
                        : 0;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition">
                        {/* Name & Type */}
                        <td className="px-6 py-4">
                          <div className="flex items-start space-x-3">
                            <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 mt-0.5">
                              <Package className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800 text-sm">{item.name}</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-semibold rounded-md uppercase">
                                  {item.resource_type}
                                </span>
                                {item.is_low_stock && (
                                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-red-50 text-red-700 text-[10px] font-bold rounded-md border border-red-200 animate-pulse">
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
                              <span className="font-bold text-slate-800">
                                {item.available_quantity} {item.unit}
                              </span>
                              <span className="text-slate-400">Total: {item.quantity}</span>
                            </div>
                            {/* Stock Bar */}
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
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
                            <div className="flex justify-between text-[10px] text-slate-400">
                              <span>Allocated: {item.allocated_quantity}</span>
                              <span>Threshold: {item.low_stock_threshold}</span>
                            </div>
                          </div>
                        </td>

                        {/* Location */}
                        <td className="px-6 py-4">
                          <div className="text-xs space-y-0.5">
                            <p className="font-medium text-slate-800 flex items-center space-x-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[200px]">{item.location_text}</span>
                            </p>
                            <p className="text-[11px] text-slate-400 pl-4">
                              {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                            </p>
                          </div>
                        </td>

                        {/* Provider */}
                        <td className="px-6 py-4">
                          <div className="text-xs space-y-0.5">
                            <p className="font-medium text-slate-700 flex items-center space-x-1">
                              <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[180px]">{item.provider_org}</span>
                            </p>
                            <p className="text-[11px] text-slate-400 pl-4 flex items-center space-x-1">
                              <Phone className="w-3 h-3 text-slate-300" />
                              <span>{item.contact_info}</span>
                            </p>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedResource(item);
                              setEditQuantity(item.quantity);
                              setEditAvailability(item.availability);
                              setShowEditModal(true);
                            }}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 bg-slate-100 hover:bg-brand-50 text-slate-700 hover:text-brand-700 text-xs font-semibold rounded-lg transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Adjust Stock</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal: Add New Resource */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative border border-slate-100 max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setShowAddModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Add New Crisis Resource</h3>
                  <p className="text-xs text-slate-500">
                    Register available inventory into the regional response pool
                  </p>
                </div>
              </div>

              {formError && (
                <div className="p-3 mb-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateResource} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Resource Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Inflatable 6-Person Rescue Boat"
                    value={newResource.name}
                    onChange={(e) => setNewResource({ ...newResource, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Resource Category *
                    </label>
                    <select
                      value={newResource.resource_type}
                      onChange={(e) =>
                        setNewResource({ ...newResource, resource_type: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 capitalize"
                    >
                      {availableTypes.map((typeKey) => (
                        <option key={typeKey} value={typeKey}>
                          {typeKey.charAt(0).toUpperCase() + typeKey.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Unit of Measure *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. units, kits, boxes"
                      value={newResource.unit}
                      onChange={(e) => setNewResource({ ...newResource, unit: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={newResource.latitude}
                      onChange={(e) =>
                        setNewResource({ ...newResource, latitude: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={newResource.longitude}
                      onChange={(e) =>
                        setNewResource({ ...newResource, longitude: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Provider Organization
                    </label>
                    <input
                      type="text"
                      required
                      value={newResource.provider_org}
                      onChange={(e) =>
                        setNewResource({ ...newResource, provider_org: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Hotline
                    </label>
                    <input
                      type="text"
                      required
                      value={newResource.contact_info}
                      onChange={(e) =>
                        setNewResource({ ...newResource, contact_info: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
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
                    <span>Save Resource</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Adjust Stock */}
        {showEditModal && selectedResource && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-slate-100">
              <button
                onClick={() => setShowEditModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 mb-1">Adjust Inventory Level</h3>
              <p className="text-xs text-slate-500 mb-4">{selectedResource.name}</p>

              <form onSubmit={handleUpdateStock} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Total In-Stock Quantity ({selectedResource.unit})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={editQuantity}
                    onChange={(e) => setEditQuantity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Currently allocated: {selectedResource.allocated_quantity} {selectedResource.unit}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Availability Status
                  </label>
                  <select
                    value={editAvailability}
                    onChange={(e) => setEditAvailability(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
