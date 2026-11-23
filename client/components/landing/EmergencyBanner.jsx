"use client";

import React, { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { AlertTriangle, PhoneCall } from "lucide-react";
import EmergencyModal from "./EmergencyModal";
import { FALLBACK_EMERGENCY_CONTACTS } from "@/lib/fallbackData";

export default function EmergencyBanner({ emergencyContacts = [] }) {
  const { t } = useI18n();
  const [modalOpen, setModalOpen] = useState(false);

  const activeContacts =
    emergencyContacts && emergencyContacts.length > 0
      ? emergencyContacts
      : FALLBACK_EMERGENCY_CONTACTS;

  return (
    <>
      <div
        className="w-full bg-amber-500 text-slate-950 border-b border-amber-600 shadow-xs"
        role="alert"
        aria-label="Critical emergency disclaimer"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
            {/* Warning Message */}
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="p-1.5 bg-slate-950 text-amber-400 rounded-lg shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <p className="text-xs sm:text-xs font-bold leading-snug tracking-tight">
                {t("landing.emergency_banner_text")}
              </p>
            </div>

            {/* Emergency Numbers Button */}
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center justify-center space-x-1.5 px-3.5 py-1.5 bg-slate-950 hover:bg-slate-900 active:bg-slate-800 text-amber-400 text-xs font-extrabold rounded-xl shadow-xs transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2 focus:ring-offset-amber-500 min-h-[38px]"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>{t("app.emergency_numbers") || "Emergency Numbers"}</span>
            </button>
          </div>
        </div>
      </div>

      <EmergencyModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        contacts={activeContacts}
      />
    </>
  );
}
