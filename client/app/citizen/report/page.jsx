"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/AppLayout";
import MapPicker from "@/components/MapPicker";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { api } from "@/lib/api";
import { queueOfflineReport } from "@/lib/offlineSync";
import {
  AlertTriangle,
  MapPin,
  CheckCircle,
  Upload,
  X,
  Navigation,
  ArrowRight,
  ArrowLeft,
  Save,
  Clock,
  ShieldAlert,
  Info,
  WifiOff,
} from "lucide-react";

const DISTRICTS = [
  "Sunsari",
  "Morang",
  "Jhapa",
  "Sankhuwasabha",
  "Sindhupalchok",
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
  "Kaski",
  "Chitwan",
  "Dhanusha",
  "Rupandehi",
];

const IMMEDIATE_NEEDS = [
  { id: "rescue", label: "Rescue / Evacuation" },
  { id: "water", label: "Clean Drinking Water" },
  { id: "food", label: "Emergency Food" },
  { id: "medical", label: "Medical Aid / First Aid" },
  { id: "shelter", label: "Emergency Shelter / Tarpaulin" },
  { id: "other", label: "Other Supplies" },
];

const VULNERABLE_GROUPS = [
  { id: "children", label: "Children" },
  { id: "elderly", label: "Elderly" },
  { id: "disabled", label: "Persons with Disabilities" },
  { id: "injured", label: "Injured Persons" },
  { id: "pregnant", label: "Pregnant / Nursing Mothers" },
];

export default function ReportCrisisPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [description, setDescription] = useState("");
  const [crisisType, setCrisisType] = useState("");
  const [title, setTitle] = useState("");
  const [peopleAffected, setPeopleAffected] = useState("");
  const [immediateNeeds, setImmediateNeeds] = useState([]);
  const [vulnerableGroups, setVulnerableGroups] = useState([]);
  const [contactPhone, setContactPhone] = useState(user?.phone || "");
  const [mediaFiles, setMediaFiles] = useState([]);

  // Location State (Default: Chatara, Sunsari)
  const [position, setPosition] = useState([26.8378, 87.1592]);
  const [locationText, setLocationText] = useState("Prakashpur, Barahakshetra, Sunsari");
  const [district, setDistrict] = useState("Sunsari");

  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState("");
  const [draftSavedMessage, setDraftSavedMessage] = useState("");
  const [uploadProgress, setUploadProgress] = useState("");
  const [savedOfflineUuid, setSavedOfflineUuid] = useState(null);

  // Load draft from localStorage on mount (wizard state survives refresh)
  useEffect(() => {
    const saved = localStorage.getItem("sahayog_report_draft");
    if (saved) {
      try {
        const d = JSON.parse(saved);
        if (d.description) setDescription(d.description);
        if (d.crisisType) setCrisisType(d.crisisType);
        if (d.title) setTitle(d.title);
        if (d.peopleAffected) setPeopleAffected(d.peopleAffected);
        if (d.immediateNeeds) setImmediateNeeds(d.immediateNeeds);
        if (d.vulnerableGroups) setVulnerableGroups(d.vulnerableGroups);
        if (d.contactPhone) setContactPhone(d.contactPhone);
        if (d.locationText) setLocationText(d.locationText);
        if (d.district) setDistrict(d.district);
        if (d.position) setPosition(d.position);
      } catch {
        // ignore parse error
      }
    }
  }, []);

  // Save draft locally
  const saveDraftLocally = () => {
    const draft = {
      description,
      crisisType,
      title,
      peopleAffected,
      immediateNeeds,
      vulnerableGroups,
      contactPhone,
      locationText,
      district,
      position,
    };
    localStorage.setItem("sahayog_report_draft", JSON.stringify(draft));
    setDraftSavedMessage("Draft saved to device!");
    setTimeout(() => setDraftSavedMessage(""), 3000);
  };

  const toggleNeed = (id) => {
    setImmediateNeeds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleVulnerable = (id) => {
    setVulnerableGroups((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Browser Geolocation
  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setPosition([lat, lng]);
        setLocationText(`GPS Location: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        alert("Unable to retrieve GPS coordinates: " + err.message + ". You can describe the location manually.");
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Media upload handler
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    const newMedia = files.map((file) => ({
      file,
      name: file.name,
      size: (file.size / 1024 / 1024).toFixed(2) + " MB",
      preview: URL.createObjectURL(file),
      type: file.type.startsWith("video/") ? "video" : "image",
    }));
    setMediaFiles((prev) => [...prev, ...newMedia]);
  };

  const removeMedia = (index) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Validation
  const validateStep1 = () => {
    if (!description.trim() || description.trim().length < 5) {
      setError("Please describe the crisis situation (at least 5 characters).");
      return false;
    }
    setError("");
    return true;
  };

  const validateStep2 = () => {
    if (!locationText.trim()) {
      setError("Please provide a location description or landmark.");
      return false;
    }
    setError("");
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      saveDraftLocally();
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      saveDraftLocally();
      setStep(3);
    }
  };

  const handleBack = () => {
    setError("");
    setStep((prev) => Math.max(1, prev - 1));
  };

  // Final Submission
  const handleSubmit = async () => {
    setError("");
    setSubmitting(true);
    setUploadProgress("");

    let uploadedUrls = [];
    if (mediaFiles.length > 0) {
      setUploadProgress(`Uploading 0 of ${mediaFiles.length} photos...`);
      for (let i = 0; i < mediaFiles.length; i++) {
        const item = mediaFiles[i];
        if (item.file) {
          setUploadProgress(`Uploading photo ${i + 1} of ${mediaFiles.length}...`);
          const formData = new FormData();
          formData.append("file", item.file);
          try {
            const uploadRes = await api.post("/uploads", formData);
            uploadedUrls.push(uploadRes.url || uploadRes.file_path);
          } catch (uploadErr) {
            setError(`Failed to upload photo "${item.name}": ${uploadErr.message || "Upload failed"}`);
            setSubmitting(false);
            setUploadProgress("");
            return;
          }
        }
      }
      setUploadProgress("Submitting report...");
    }

    const clientUuid =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "uuid-" + Date.now();

    const payload = {
      description,
      title: title.trim() || undefined,
      crisis_type: crisisType || "other",
      people_affected: peopleAffected ? parseInt(peopleAffected, 10) : undefined,
      immediate_needs: immediateNeeds,
      vulnerable_groups: vulnerableGroups,
      latitude: position[0],
      longitude: position[1],
      location_text: locationText,
      district,
      contact_phone: contactPhone || undefined,
      client_uuid: clientUuid,
      media_urls: uploadedUrls,
    };

    // If device is offline, queue report locally
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      queueOfflineReport(payload);
      localStorage.removeItem("sahayog_report_draft");
      setSavedOfflineUuid(clientUuid);
      setSubmitting(false);
      setUploadProgress("");
      return;
    }

    try {
      const res = await api.post("/incidents", payload);
      // Clear draft on successful submission
      localStorage.removeItem("sahayog_report_draft");
      router.push(`/citizen/report/submitted/${res.public_id}`);
    } catch (err) {
      // If network error, queue offline and notify user
      if (err.status === 0 || !navigator.onLine || err.message?.toLowerCase().includes("network")) {
        queueOfflineReport(payload);
        localStorage.removeItem("sahayog_report_draft");
        setSavedOfflineUuid(clientUuid);
      } else {
        setError(err.message || "Failed to submit report. Please try again.");
      }
      setSubmitting(false);
      setUploadProgress("");
    }
  };

  if (savedOfflineUuid) {
    return (
      <AppLayout allowedRoles={["citizen", "volunteer", "coordinator", "admin"]} title="Report Saved Offline">
        <div className="max-w-xl mx-auto py-12 px-4 text-center">
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm">
            <WifiOff className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Saved Offline</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
            You are currently offline or experiencing network connectivity issues. Your crisis report has been safely saved on your device, and <strong>will send automatically</strong> as soon as your connection is restored.
          </p>
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4 mb-6 text-left">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Tracking ID (Offline Reference)</p>
            <p className="text-xs font-mono text-slate-800 dark:text-slate-200 break-all select-all font-medium">{savedOfflineUuid}</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => router.push("/citizen")}
              className="w-full sm:w-auto px-6 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              Go to Citizen Dashboard
            </button>
            <button
              onClick={() => {
                setSavedOfflineUuid(null);
                setStep(1);
                setDescription("");
                setTitle("");
                setImmediateNeeds([]);
                setVulnerableGroups([]);
                setMediaFiles([]);
              }}
              className="w-full sm:w-auto px-6 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition"
            >
              Submit Another Report
            </button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout allowedRoles={["citizen", "volunteer", "coordinator", "admin"]} title="Report a Crisis">
      <div className="max-w-4xl mx-auto">
        {/* Wizard Stepper Bar */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-6">
          <div className="flex items-center justify-between max-w-lg mx-auto">
            <div className="flex items-center space-x-2">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                  step >= 1
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                }`}
              >
                1
              </span>
              <span className={`text-xs font-bold ${step >= 1 ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}`}>
                Details
              </span>
            </div>

            <div className={`flex-1 h-0.5 mx-4 ${step >= 2 ? "bg-brand-600" : "bg-slate-200 dark:bg-slate-700"}`}></div>

            <div className="flex items-center space-x-2">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                  step >= 2
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                }`}
              >
                2
              </span>
              <span className={`text-xs font-bold ${step >= 2 ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}`}>
                Location
              </span>
            </div>

            <div className={`flex-1 h-0.5 mx-4 ${step >= 3 ? "bg-brand-600" : "bg-slate-200 dark:bg-slate-700"}`}></div>

            <div className="flex items-center space-x-2">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                  step >= 3
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                }`}
              >
                3
              </span>
              <span className={`text-xs font-bold ${step >= 3 ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}`}>
                Review
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl flex items-start space-x-3 text-xs text-red-700 dark:text-red-300">
            <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-500 dark:text-red-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {draftSavedMessage && (
          <div className="mb-6 p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{draftSavedMessage}</span>
          </div>
        )}

        {/* STEP 1: Details */}
        {step === 1 && (
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Step 1: Emergency Details</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Describe the situation. You can write in Nepali, English, or romanized Nepali.
              </p>
            </div>

            {/* Description (Required *) */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                Description of Crisis <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What happened? (e.g. Flooding has entered 10 houses in Prakashpur. 14 people trapped on school roof. Water level rising quickly.)"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900"
              ></textarea>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                Tip: Mention trapped individuals, medical emergencies, or road blocks clearly.
              </p>
            </div>

            {/* Optional Crisis Type & People Affected */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                  Crisis Type <span className="text-xs text-slate-400 dark:text-slate-500 font-normal">(Optional — AI will infer)</span>
                </label>
                <select
                  value={crisisType}
                  onChange={(e) => setCrisisType(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="">Auto-detect with AI</option>
                  <option value="flood">Flood (बाढी)</option>
                  <option value="landslide">Landslide (पहिरो)</option>
                  <option value="earthquake">Earthquake (भूकम्प)</option>
                  <option value="fire">Fire (आगलागी)</option>
                  <option value="medical">Medical Emergency (चिकित्सा आपतकाल)</option>
                  <option value="other">Other Crisis</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                  Estimated People Affected
                </label>
                <input
                  type="number"
                  min="0"
                  value={peopleAffected}
                  onChange={(e) => setPeopleAffected(e.target.value)}
                  placeholder="e.g. 15"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {/* Immediate Needs Checkboxes */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                Immediate Needs
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {IMMEDIATE_NEEDS.map((need) => (
                  <button
                    type="button"
                    key={need.id}
                    onClick={() => toggleNeed(need.id)}
                    className={`p-3 min-h-[44px] rounded-xl border text-left text-xs font-semibold transition ${
                      immediateNeeds.includes(need.id)
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 ring-1 ring-brand-500"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {need.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Vulnerable Persons Checkboxes */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                Vulnerable Persons Present
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {VULNERABLE_GROUPS.map((vuln) => (
                  <button
                    type="button"
                    key={vuln.id}
                    onClick={() => toggleVulnerable(vuln.id)}
                    className={`p-3 min-h-[44px] rounded-xl border text-left text-xs font-semibold transition ${
                      vulnerableGroups.includes(vuln.id)
                        ? "border-amber-500 bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {vuln.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Media Upload */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                Photos / Videos <span className="text-xs text-slate-400 dark:text-slate-500 font-normal">(Optional evidence)</span>
              </label>
              <label className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-brand-500 dark:hover:border-brand-400 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition">
                <Upload className="w-8 h-8 text-slate-400 dark:text-slate-500 mb-2" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Click or drag files to upload</span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Photos (PNG, JPG) or short videos up to 10MB</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {/* Previews */}
              {mediaFiles.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                  {mediaFiles.map((m, idx) => (
                    <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 group">
                      {m.type === "image" ? (
                        <img src={m.preview} alt="Upload preview" className="w-full h-24 object-cover" />
                      ) : (
                        <div className="w-full h-24 flex items-center justify-center bg-slate-900 text-white text-xs font-semibold">
                          Video ({m.size})
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeMedia(idx)}
                        className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full opacity-80 hover:opacity-100 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Contact Phone */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                Contact Phone <span className="text-xs text-slate-400 dark:text-slate-500 font-normal">(For coordinator follow-up)</span>
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+977-98XXXXXXXX"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Step 1 Actions */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={saveDraftLocally}
                className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition"
              >
                <Save className="w-4 h-4" />
                <span>Save Draft</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center space-x-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-sm transition"
              >
                <span>Continue to Location</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Location */}
        {step === 2 && (
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Step 2: Emergency Location</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pinpoint the location on the map or describe nearest landmarks. GPS is optional.
              </p>
            </div>

            {/* GPS Pinpoint Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-brand-50/60 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800 rounded-xl">
              <div>
                <p className="text-xs font-bold text-brand-900 dark:text-brand-200">Current Device Coordinates</p>
                <p className="text-[11px] text-brand-700 dark:text-brand-300">
                  Latitude: {position[0].toFixed(5)}, Longitude: {position[1].toFixed(5)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl transition shadow-sm disabled:opacity-70"
              >
                <Navigation className="w-4 h-4" />
                <span>{locating ? "Locating..." : "Use My GPS Location"}</span>
              </button>
            </div>

            {/* Leaflet Map Picker */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                Click or Drag Pin on Map
              </label>
              <MapPicker position={position} setPosition={setPosition} height="340px" />
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                OpenStreetMap tile layer. You can drag the red pin directly to the affected neighborhood.
              </p>
            </div>

            {/* Address / Landmark text */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                Location Address & Landmarks <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <input
                type="text"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                placeholder="e.g. Ward 4 near Prakashpur Secondary School, next to Koshi river embankment"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* District dropdown */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5">
                District <span className="text-red-500 dark:text-red-400">*</span>
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d} District
                  </option>
                ))}
              </select>
            </div>

            {/* Step 2 Actions */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Details</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center space-x-2 px-6 py-2.5 min-h-[44px] bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white font-bold text-xs rounded-xl shadow-sm transition"
              >
                <span>Review & Submit</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Review & Submit */}
        {step === 3 && (
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Step 3: Review Your Report</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Verify all details before submitting to the coordination team.
              </p>
            </div>

            {/* Summary Review Card */}
            <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4 text-xs">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                <span className="text-slate-400 dark:text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                  Description
                </span>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">{description}</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-slate-200 dark:border-slate-700 pb-3">
                <div>
                  <span className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold">Crisis Type</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 capitalize mt-0.5">
                    {crisisType || "Auto-detect with AI"}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold">People Affected</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{peopleAffected || "Unspecified"}</p>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold">District</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{district}</p>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold">Contact Phone</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{contactPhone || "None"}</p>
                </div>
              </div>

              <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                <span className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold">Location & Landmarks</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{locationText}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  Coordinates: {position[0].toFixed(5)}, {position[1].toFixed(5)}
                </p>
              </div>

              {immediateNeeds.length > 0 && (
                <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                  <span className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold">Immediate Needs</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {immediateNeeds.map((n) => (
                      <span key={n} className="px-2 py-0.5 bg-brand-100 dark:bg-brand-950/70 text-brand-800 dark:text-brand-300 font-semibold rounded text-[11px] capitalize">
                        {n}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {vulnerableGroups.length > 0 && (
                <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                  <span className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold">Vulnerable Groups</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {vulnerableGroups.map((v) => (
                      <span key={v} className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 font-semibold rounded text-[11px] capitalize">
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {mediaFiles.length > 0 && (
                <div>
                  <span className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold">Attached Evidence</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{mediaFiles.length} file(s) attached</p>
                </div>
              )}
            </div>

            {/* Upload progress message */}
            {uploadProgress && (
              <div className="p-3 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 rounded-xl text-xs text-brand-800 dark:text-brand-300 flex items-center space-x-2">
                <div className="w-3.5 h-3.5 border-2 border-brand-600 dark:border-brand-400 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                <span>{uploadProgress}</span>
              </div>
            )}

            {/* Offline note */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start space-x-3 text-xs text-slate-600 dark:text-slate-300">
              <Info className="w-4 h-4 text-brand-600 dark:text-brand-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">Automatic Sync & Offline Resilience</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Offline? Your report is saved locally on your device and submitted automatically when internet connectivity resumes.
                </p>
              </div>
            </div>

            {/* Step 3 Actions */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handleBack}
                disabled={submitting}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Location</span>
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="inline-flex items-center space-x-2 px-6 sm:px-8 py-3 min-h-[44px] bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl shadow-md transition disabled:opacity-70"
              >
                {submitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Submit Emergency Report</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
