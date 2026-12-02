"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import {
  User,
  Truck,
  Shield,
  MapPin,
  Check,
  Loader2,
  Power,
  Save,
  Phone,
  Mail,
  AlertTriangle,
} from "lucide-react";

const AVAILABLE_SKILLS = [
  "First Aid",
  "Swiftwater Rescue",
  "Technical Rope Rescue",
  "Search & Rescue",
  "Emergency Nursing",
  "Triage",
  "Heavy Vehicle Driving",
  "Community Navigation",
  "Boat Operation",
  "Food Distribution",
  "Radio Communication",
];

const VEHICLE_OPTIONS = [
  "None / Foot Patrol",
  "Bicycle",
  "Motorcycle / Scooter",
  "4x4 Pickup Truck",
  "Boat / Raft",
  "Ambulance / Van",
];

export default function VolunteerProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Editable fields
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [vehicleType, setVehicleType] = useState("");
  const [capacityNotes, setCapacityNotes] = useState("");
  const [latitude, setLatitude] = useState(26.8378);
  const [longitude, setLongitude] = useState(87.1592);
  const [isAvailable, setIsAvailable] = useState(true);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await api.get("/volunteers/me");
      const p = res.user ? res : res.data || res;
      setProfile(p);
      setSelectedSkills(p.skills || []);
      setVehicleType(p.vehicle_type || "Motorcycle / Scooter");
      setCapacityNotes(p.capacity_notes || "");
      setLatitude(p.latitude || 26.8378);
      setLongitude(p.longitude || 87.1592);
      setIsAvailable(p.is_available !== undefined ? p.is_available : true);
    } catch (err) {
      console.error("Failed to load profile:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const toggleSkill = (skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.patch("/volunteers/me", {
        skills: selectedSkills,
        vehicle_type: vehicleType,
        capacity_notes: capacityNotes,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        is_available: isAvailable,
      });
      const updated = res.user ? res : res.data || res;
      setProfile(updated);
      setToastMessage("Volunteer profile and readiness updated successfully!");
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err) {
      alert("Failed to save profile: " + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout allowedRoles={["volunteer", "coordinator", "admin"]} title="Volunteer Readiness Profile">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xl shrink-0">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">{user?.full_name}</h1>
              <div className="flex items-center space-x-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span className="flex items-center space-x-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>{user?.email}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>{user?.phone || "+977-9800000000"}</span>
                </span>
              </div>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shrink-0 ${
              isAvailable
                ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            }`}
          >
            {isAvailable ? "Ready for Dispatch" : "Offline / On Leave"}
          </span>
        </div>

        {toastMessage && (
          <div className="p-3 bg-emerald-600 text-white text-xs font-semibold rounded-xl shadow-md flex items-center justify-between">
            <span>{toastMessage}</span>
            <button onClick={() => setToastMessage(null)} className="text-white font-bold ml-2">
              ×
            </button>
          </div>
        )}

        {/* Profile Form */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          {loading ? (
            <div className="p-12 text-center text-slate-400 dark:text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-brand-500" />
              <p className="text-sm">Loading volunteer details...</p>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              {/* Availability Switch */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Dispatch Availability</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Switch off when sleeping, traveling, or unavailable for rapid emergency missions
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAvailable(!isAvailable)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                    isAvailable ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isAvailable ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Skills Multi-Select Pills */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Emergency Skills & Certifications
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_SKILLS.map((skill) => {
                    const active = selectedSkills.includes(skill);
                    return (
                      <button
                        type="button"
                        key={skill}
                        onClick={() => toggleSkill(skill)}
                        className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
                          active
                            ? "bg-brand-600 text-white border-brand-600 shadow-sm"
                            : "bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        <span>{skill}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Vehicle Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Available Transport Vehicle
                  </label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {VEHICLE_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Staging Coordinates */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Capacity Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Readiness & Capacity Remarks
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g., Equipped with 2-way VHF radio, familiar with Koshi river settlements, available for night rescue."
                  value={capacityNotes}
                  onChange={(e) => setCapacityNotes(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center space-x-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-sm font-bold shadow-sm transition"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Save Profile Updates</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
