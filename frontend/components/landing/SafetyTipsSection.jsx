"use client";

import React, { useState, useEffect } from "react";
import { CheckSquare, Square, Shield, AlertTriangle, Flame, Droplets, Mountain, Waves } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const DEFAULT_TIPS = [
  {
    id: "tip-flood-1",
    hazard: "flood",
    title_en: "Move to Higher Ground",
    title_ne: "उचाई भएको सुरक्षित ठाउँमा जानुहोस्",
    description_en: "Never attempt to walk or drive through flowing water. Even 15 cm of moving water can knock you down.",
    description_ne: "बगिरहेको पानीमा कहिल्यै नहिँड्नुहोस् वा गाडी नचलाउनुहोस्। १५ सेमी बग्ने पानीले पनि लडाउन सक्छ।",
  },
  {
    id: "tip-flood-2",
    hazard: "flood",
    title_en: "Turn Off Main Utilities",
    title_ne: "मुख्य बिजुली र ग्यास बन्द गर्नुहोस्",
    description_en: "Disconnect electrical appliances and shut off main circuit breakers to prevent electrocution before evacuating.",
    description_ne: "बाढी पस्नु अघि घरको मुख्य बिजुलीको स्विच र ग्यास सिलिन्डर बन्द गर्नुहोस्।",
  },
  {
    id: "tip-flood-3",
    hazard: "flood",
    title_en: "Prepare Emergency Go-Bag",
    title_ne: "आपतकालीन झोला तयार राख्नुहोस्",
    description_en: "Keep drinking water, dry rations, flashlight, essential medicines, and waterproof identification papers ready.",
    description_ne: "पिउने पानी, सुक्खा खाना, टर्च, औषधि र महत्त्वपूर्ण कागजातहरू प्लास्टिकको झोलामा सुरक्षित राख्नुहोस्।",
  },
  {
    id: "tip-landslide-1",
    hazard: "landslide",
    title_en: "Listen for Unusual Rumbling",
    title_ne: "असामान्य आवाज वा गडगडाहट सुन्नुहोस्",
    description_en: "A faint rumbling sound that increases in volume is noticeable as a landslide nears. Watch for sudden muddy stream flow.",
    description_ne: "पहिरो आउनुअघि जमिनबाट आउने गडगडाहट वा रुख भाँचिएको आवाज ध्यान दिएर सुन्नुहोस्।",
  },
  {
    id: "tip-landslide-2",
    hazard: "landslide",
    title_en: "Evacuate Slope Paths Immediately",
    title_ne: "भिरालो जमिनको बाटोबाट तुरुन्तै हट्नुहोस्",
    description_en: "If near steep slopes or drainage ways during heavy monsoon rainfall, evacuate laterally away from the debris path.",
    description_ne: "धेरै वर्षा हुँदा भिरालो ठाउँबाट पर जानुहोस् र सुरक्षित खुला स्थानमा जानुहोस्।",
  },
  {
    id: "tip-earthquake-1",
    hazard: "earthquake",
    title_en: "Drop, Cover, and Hold On",
    title_ne: "निहुरिनुहोस्, ओत लाग्नुहोस् र समात्नुहोस् (Drop, Cover, Hold)",
    description_en: "Drop to your hands and knees. Cover your head and neck under a sturdy table. Hold on until the shaking stops.",
    description_ne: "मजबुत टेबलमुनि ओत लाग्नुहोस्, टाउको र घाँटी छोप्नुहोस् र कम्पन नरोकिउन्जेल समातिराख्नुहोस्।",
  },
  {
    id: "tip-earthquake-2",
    hazard: "earthquake",
    title_en: "Stay Clear of Brick Walls and Windows",
    title_ne: "झ्याल र पर्खालबाट टाढा रहनुहोस्",
    description_en: "Stay away from glass windows, exterior walls, and unreinforced masonry partitions which collapse first.",
    description_ne: "झ्यालको सिसा र कमजोर पर्खालबाट टाढा रहनुहोस् ताकि चोटपटक नलागोस्।",
  },
  {
    id: "tip-fire-1",
    hazard: "fire",
    title_en: "Crawl Low Under Smoke",
    title_ne: "धुवाँबाट बच्न भुइँतिर झुकेर हिँड्नुहोस्",
    description_en: "Smoke and toxic gases rise. If caught in a burning room, drop to the floor where the cleanest air is located.",
    description_ne: "धुवाँ माथि उठ्ने भएकाले सफा हावा पाउन भुइँ नजिकै घिस्रिएर बाहिर निस्कनुहोस्।",
  },
  {
    id: "tip-fire-2",
    hazard: "fire",
    title_en: "Check Doors for Heat Before Opening",
    title_ne: "ढोका खोल्नुअघि तातो छ कि छैन छाम्नुहोस्",
    description_en: "Use the back of your hand to feel the door. If it is hot, do not open it; find an alternate exit.",
    description_ne: "हातको पछाडिको भागले ढोका छाम्नुहोस्। ढोका तातो भएमा नखोल्नुहोस् र अर्को निकास खोज्नुहोस्।",
  },
];

export default function SafetyTipsSection() {
  const { locale, t } = useI18n();
  const [tips, setTips] = useState(DEFAULT_TIPS);
  const [activeHazard, setActiveHazard] = useState("flood");
  const [checkedItems, setCheckedItems] = useState({});

  // Load completed items from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sahayog_safety_checklist");
      if (saved) {
        setCheckedItems(JSON.parse(saved));
      }
    } catch {
      // LocalStorage unavailable in restricted environment
    }
  }, []);

  // Fetch updated tips from API if available
  useEffect(() => {
    async function fetchTips() {
      try {
        const res = await fetch("/api/v1/public/safety-tips");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setTips(data);
          }
        }
      } catch {
        // Fallback default tips
      }
    }
    fetchTips();
  }, []);

  const toggleCheck = (id) => {
    const updated = { ...checkedItems, [id]: !checkedItems[id] };
    setCheckedItems(updated);
    try {
      localStorage.setItem("sahayog_safety_checklist", JSON.stringify(updated));
    } catch {
      // Fallback
    }
  };

  const hazards = [
    { id: "flood", label: locale === "ne" ? "बाढी" : "Flood", icon: Waves, color: "text-blue-600 bg-blue-50" },
    { id: "landslide", label: locale === "ne" ? "पहिरो" : "Landslide", icon: Mountain, color: "text-amber-700 bg-amber-50" },
    { id: "earthquake", label: locale === "ne" ? "भूकम्प" : "Earthquake", icon: AlertTriangle, color: "text-rose-600 bg-rose-50" },
    { id: "fire", label: locale === "ne" ? "आगलागी" : "Fire", icon: Flame, color: "text-orange-600 bg-orange-50" },
  ];

  const currentTips = tips.filter((t) => t.hazard.toLowerCase() === activeHazard.toLowerCase());
  const completedCount = currentTips.filter((t) => checkedItems[t.id]).length;
  const progressPercent = currentTips.length > 0 ? Math.round((completedCount / currentTips.length) * 100) : 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      {/* Header with Title & Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-xl font-bold text-slate-900">
            {t("tips_alerts.tips_title")}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {t("tips_alerts.tips_subtitle")} ({locale === "ne" ? "नेपालको भूगोल अनुकूल" : "Nepal Geographic Context"})
          </p>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center gap-3 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
          <div className="text-right">
            <div className="text-xs font-semibold text-slate-700">
              {completedCount} / {currentTips.length} Completed
            </div>
            <div className="text-[10px] text-slate-400">Personal Readiness</div>
          </div>
          <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Hazard Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {hazards.map((h) => {
          const Icon = h.icon;
          const isActive = activeHazard === h.id;
          return (
            <button
              key={h.id}
              onClick={() => setActiveHazard(h.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                isActive
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-amber-400" : ""}`} />
              <span>{h.label}</span>
            </button>
          );
        })}
      </div>

      {/* Checklist items */}
      <div className="space-y-3">
        {currentTips.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400">
            No safety tips found for this disaster category.
          </div>
        ) : (
          currentTips.map((tip) => {
            const isChecked = !!checkedItems[tip.id];
            const title = locale === "ne" ? (tip.text_ne || tip.title_ne) : (tip.text_en || tip.title_en);
            const desc = (locale === "ne" ? tip.description_ne : tip.description_en) || "";

            return (
              <div
                key={tip.id}
                onClick={() => toggleCheck(tip.id)}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                  isChecked
                    ? "bg-emerald-50/50 border-emerald-200"
                    : "bg-slate-50/50 border-slate-200 hover:bg-slate-100/50"
                }`}
                role="checkbox"
                aria-checked={isChecked}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    toggleCheck(tip.id);
                  }
                }}
              >
                <div className="mt-0.5 flex-shrink-0 text-emerald-600">
                  {isChecked ? (
                    <CheckSquare className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 space-y-1">
                  <h4
                    className={`text-sm font-semibold ${
                      isChecked ? "text-emerald-900 line-through decoration-emerald-500/50" : "text-slate-900"
                    }`}
                  >
                    {title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
