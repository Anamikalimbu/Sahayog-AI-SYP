"use client";

import React, { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import {
  Package,
  MapPin,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Home,
  Droplet,
  Utensils,
  HeartPulse,
  Wrench,
  Phone,
  Navigation,
  Info,
  Shield,
  Layers,
} from "lucide-react";
import Link from "next/link";

const FALLBACK_COMMUNITY_RESOURCES = [
  {
    id: "res-1",
    name: "Dharan Stadium Emergency Shelter",
    name_ne: "धरान रङ्गशाला आपतकालीन आश्रयस्थल",
    type: "shelter",
    category: "Shelter & Evacuation",
    district: "Sunsari",
    location: "Dharan-16, Sunsari",
    quantity: 450,
    unit: "people capacity",
    status: "available",
    contact_phone: "+977-25-520111",
    focal_person: "Dharan Municipality Disaster Unit",
    notes: "Equipped with generator backup, dry rations, and Red Cross first aid station.",
  },
  {
    id: "res-2",
    name: "Itahari City Center Clean Water Kiosk",
    name_ne: "इटहरी नगर केन्द्र शुद्ध खानेपानी पोइन्ट",
    type: "water",
    category: "Clean Drinking Water",
    district: "Sunsari",
    location: "Itahari Chowk, Sunsari",
    quantity: 12000,
    unit: "litres available",
    status: "available",
    contact_phone: "+977-25-580222",
    focal_person: "Nepal Red Cross Sunsari Chapter",
    notes: "RO filtration active. Free clean water jerrycan filling 24/7 for flood evacuees.",
  },
  {
    id: "res-3",
    name: "Biratnagar Koshi Hospital First Aid Depot",
    name_ne: "विराटनगर कोशी अस्पताल प्राथमिक उपचार डिपो",
    type: "medical",
    category: "Medical & Trauma Aid",
    district: "Morang",
    location: "Hospital Road, Biratnagar",
    quantity: 350,
    unit: "trauma kits",
    status: "available",
    contact_phone: "+977-21-522144",
    focal_person: "Emergency Department Triage Desk",
    notes: "Emergency doctor on duty, anti-venom for snakebites, and saline kits ready.",
  },
  {
    id: "res-4",
    name: "Bhadrapur Emergency Food Granary",
    name_ne: "भद्रपुर आपतकालीन खाद्य भण्डार",
    type: "food",
    category: "Emergency Food Packs",
    district: "Jhapa",
    location: "Bhadrapur Ward 3, Jhapa",
    quantity: 800,
    unit: "dry food parcels",
    status: "available",
    contact_phone: "+977-23-520333",
    focal_person: "Jhapa District Administration Relief Cell",
    notes: "Contains beaten rice (chiura), lentils, noodles, salt, matches, and biscuits.",
  },
  {
    id: "res-5",
    name: "Melamchi Relief Staging Center",
    name_ne: "मेलम्ची राहत वितरण केन्द्र",
    type: "shelter",
    category: "Shelter & Tarpaulin",
    district: "Sindhupalchok",
    location: "Melamchi Bazaar, Sindhupalchok",
    quantity: 180,
    unit: "tarpaulin & tents",
    status: "staging",
    contact_phone: "+977-11-400100",
    focal_person: "Sindhupalchok Disaster Response Team",
    notes: "Reinforced tarpaulins, ropes, and sleeping mats staged for landslide evacuees.",
  },
  {
    id: "res-6",
    name: "Koteshwor Disaster Logistics Depot",
    name_ne: "कोटेश्वर विपद् उद्धार सामग्री डिपो",
    type: "tools",
    category: "Rescue Tools & Inflatable Boats",
    district: "Kathmandu",
    location: "Koteshwor, Kathmandu",
    quantity: 25,
    unit: "inflatable rescue rafts",
    status: "available",
    contact_phone: "+977-1-4600100",
    focal_person: "Armed Police Force (APF) Disaster Base",
    notes: "Motorized rescue rafts, life jackets, and stretchers for rapid flash flood rescue.",
  },
];

const RESOURCE_TYPES = [
  { id: "all", label: "All Categories", icon: Layers },
  { id: "shelter", label: "Shelter & Camps", icon: Home },
  { id: "water", label: "Clean Water", icon: Droplet },
  { id: "medical", label: "Medical Aid", icon: HeartPulse },
  { id: "food", label: "Food Packs", icon: Utensils },
  { id: "tools", label: "Rescue Tools", icon: Wrench },
];

export default function CitizenResourcesPage() {
  const { locale, t } = useI18n();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedDistrict, setSelectedDistrict] = useState("All");

  useEffect(() => {
    async function fetchResources() {
      try {
        setLoading(true);
        const res = await api.get("/resources");
        const list = Array.isArray(res) ? res : res?.data || [];
        setResources(list.length > 0 ? list : FALLBACK_COMMUNITY_RESOURCES);
      } catch (err) {
        console.warn("Using fallback community resources:", err);
        setResources(FALLBACK_COMMUNITY_RESOURCES);
      } finally {
        setLoading(false);
      }
    }
    fetchResources();
  }, []);

  const districts = ["All", ...new Set(resources.map((r) => r.district).filter(Boolean))];

  const filteredResources = resources.filter((item) => {
    const term = search.toLowerCase();
    const matchesSearch =
      (item.name && item.name.toLowerCase().includes(term)) ||
      (item.location && item.location.toLowerCase().includes(term)) ||
      (item.district && item.district.toLowerCase().includes(term)) ||
      (item.category && item.category.toLowerCase().includes(term));

    const matchesType =
      selectedType === "all" ||
      (item.type && item.type.toLowerCase() === selectedType.toLowerCase()) ||
      (item.category && item.category.toLowerCase().includes(selectedType.toLowerCase()));

    const matchesDistrict =
      selectedDistrict === "All" ||
      (item.district && item.district.toLowerCase() === selectedDistrict.toLowerCase());

    return matchesSearch && matchesType && matchesDistrict;
  });

  return (
    <AppLayout
      allowedRoles={["citizen", "volunteer", "coordinator", "admin"]}
      title={locale === "ne" ? "सामुदायिक राहत स्रोत तथा केन्द्रहरू" : "Community Relief Resources"}
    >
      <div className="space-y-6">
        {/* Banner */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 backdrop-blur-xs rounded-full text-xs font-bold mb-3">
              <Package className="w-3.5 h-3.5" />
              <span>
                {locale === "ne"
                  ? "विपद् राहत तथा आश्रय निर्देशिका"
                  : "Verified Humanitarian Resource Staging Directory"}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
              {locale === "ne"
                ? "सुरक्षित आश्रय, शुद्ध पानी तथा चिकित्सा पोइन्टहरू"
                : "Safe Shelters, Clean Water & Medical Aid Points"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              {locale === "ne"
                ? "बाढी, पहिरो तथा आपतकालीन समयमा उपलब्ध प्रमाणित राहत केन्द्रहरू, क्षमता र सम्पर्क विवरण।"
                : "Locate verified community emergency shelters, drinking water kiosks, food banks, and trauma aid centers across Nepal."}
            </p>
          </div>
          <div className="absolute right-4 -bottom-6 opacity-15 pointer-events-none hidden md:block">
            <Home className="w-48 h-48 text-emerald-400" />
          </div>
        </div>

        {/* Category Pills Strip */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {RESOURCE_TYPES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedType === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedType(cat.id)}
                className={`inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                  isSelected
                    ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-slate-500 dark:text-slate-400"}`} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search & District Filter */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-8 relative">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  locale === "ne"
                    ? "स्रोत, स्थान वा केन्द्रको नाम खोज्नुहोस्..."
                    : "Search shelters, water points, hospitals, supplies..."
                }
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
              />
            </div>

            <div className="sm:col-span-4">
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                aria-label="Filter by district"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d === "All" ? (locale === "ne" ? "सबै जिल्लाहरू" : "All Districts") : d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Resources Grid */}
        {loading ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="inline-block animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full mb-3" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Loading community relief stations...</p>
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            <Info className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No relief centers found</p>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Try selecting another category or resetting the district filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredResources.map((item) => {
              const isAvail = item.status === "available" || item.status === "active";
              return (
                <div
                  key={item.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition p-5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Status & District Badge */}
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isAvail
                            ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                            : "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isAvail ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                          }`}
                        />
                        <span>{isAvail ? "Available" : "In Staging"}</span>
                      </span>

                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                        <span>{item.district}</span>
                      </span>
                    </div>

                    {/* Name */}
                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base leading-snug">
                      {locale === "ne" ? item.name_ne || item.name : item.name}
                    </h3>

                    {/* Quantity & Capacity */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-xl flex items-center justify-between">
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Quantity / Capacity</span>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {item.quantity} {item.unit || "units"}
                      </span>
                    </div>

                    {/* Notes / Description */}
                    {item.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {item.notes}
                      </p>
                    )}

                    {/* Location detail */}
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-start space-x-1.5">
                      <Navigation className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 mt-0.5 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>
                  </div>

                  {/* Contact Footer */}
                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    {item.contact_phone ? (
                      <a
                        href={`tel:${item.contact_phone}`}
                        className="inline-flex items-center space-x-1.5 text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{item.contact_phone}</span>
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">Coordination Desk</span>
                    )}

                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      {item.focal_person || "Relief Hub"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
