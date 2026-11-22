"use client";

import React, { useState, useEffect } from "react";
import { AlertTriangle, PhoneCall, X, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function EmergencyBanner() {
  const { locale, t } = useI18n();
  const [modalOpen, setModalOpen] = useState(false);
  const [contacts, setContacts] = useState([
    { name_en: "Nepal Police", name_ne: "नेपाल प्रहरी", number: "100" },
    { name_en: "Fire Brigade", name_ne: "दमकल (अग्निनियन्त्रक)", number: "101" },
    { name_en: "Ambulance Service", name_ne: "एम्बुलेन्स सेवा", number: "102" },
    { name_en: "Nepal Red Cross Blood & Relief", name_ne: "नेपाल रेडक्रस", number: "1130" },
    { name_en: "Armed Police Disaster Relief", name_ne: "सशस्त्र प्रहरी बल", number: "1114" },
  ]);

  // Fetch verified emergency numbers from public API if available
  useEffect(() => {
    async function fetchContacts() {
      try {
        const res = await fetch("/api/v1/public/emergency-contacts");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setContacts(data);
          }
        }
      } catch {
        // Fallback to static numbers if API is unreachable
      }
    }
    fetchContacts();
  }, []);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && modalOpen) {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  return (
    <>
      {/* Top Warning Banner */}
      <div
        role="alert"
        aria-label="National Emergency Protocol Banner"
        className="bg-amber-500 text-slate-950 border-b border-amber-600/30 px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-medium"
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-slate-950 flex-shrink-0 animate-pulse" />
            <span className="leading-snug">
              {t("emergency.banner_text")}
            </span>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1 bg-slate-950 text-white hover:bg-slate-900 rounded-md text-xs font-semibold shadow-sm transition"
          >
            <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
            <span>{t("emergency.button_label")} (100 / 101 / 102)</span>
          </button>
        </div>
      </div>

      {/* Accessible Emergency Numbers Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="emergency-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-crimson-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-crimson-700 rounded-lg">
                  <PhoneCall className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 id="emergency-modal-title" className="text-base font-bold">
                    {t("emergency.modal_title")}
                  </h2>
                  <p className="text-xs text-crimson-100">
                    {t("emergency.modal_subtitle")}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-crimson-100 hover:text-white rounded-lg hover:bg-crimson-700 transition"
                aria-label={t("emergency.close")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Emergency Contacts List */}
            <div className="p-6 space-y-3 max-h-[60vh] overflow-y-auto">
              {contacts.map((contact, idx) => {
                const displayName =
                  locale === "ne" ? contact.name_ne || contact.name_en : contact.name_en;
                return (
                  <a
                    key={idx}
                    href={`tel:${contact.number}`}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-crimson-50 hover:border-crimson-300 transition group"
                  >
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-900 group-hover:text-crimson-900 text-sm">
                        {displayName}
                      </span>
                      <span className="text-xs text-slate-500">
                        {locale === "ne" ? contact.name_en : contact.name_ne}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black tracking-wider text-crimson-600 bg-white px-3 py-1 rounded-lg border border-crimson-200 shadow-sm">
                        {contact.number}
                      </span>
                      <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-crimson-600" />
                    </div>
                  </a>
                );
              })}
            </div>

            {/* Note & Footer */}
            <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
              <span>{t("emergency.verify_notice")}</span>
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition"
              >
                {t("emergency.close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
