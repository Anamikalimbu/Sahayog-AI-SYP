"use client";

import React, { useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import {
  PhoneCall,
  ShieldAlert,
  X,
  AlertTriangle,
  Flame,
  Ambulance,
  ExternalLink,
} from "lucide-react";

export default function EmergencyModal({ isOpen, onClose, contacts = [] }) {
  const { locale, t } = useI18n();
  const modalRef = useRef(null);

  // Accessible Esc key and focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    // Focus close button on mount
    const timer = setTimeout(() => {
      const closeBtn = modalRef.current?.querySelector("button[data-close-btn]");
      closeBtn?.focus();
    }, 50);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(timer);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getContactIcon = (number) => {
    if (number === "100") return <ShieldAlert className="w-5 h-5 text-brand-600 dark:text-brand-400" />;
    if (number === "101") return <Flame className="w-5 h-5 text-red-600 dark:text-red-400" />;
    if (number === "102") return <Ambulance className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    return <PhoneCall className="w-5 h-5 text-amber-700 dark:text-amber-400" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transform transition-all"
      >
        {/* Modal Header */}
        <div className="bg-amber-500 text-slate-950 p-6 flex items-start justify-between relative overflow-hidden">
          <div className="flex items-start space-x-3.5 pr-6">
            <div className="p-2.5 bg-slate-950 text-amber-400 rounded-2xl shadow-sm shrink-0">
              <PhoneCall className="w-6 h-6" />
            </div>
            <div>
              <h3 id="emergency-modal-title" className="text-lg font-black tracking-tight leading-snug">
                {t("landing.emergency_modal_title")}
              </h3>
              <p className="text-xs font-semibold text-slate-900/80 mt-1">
                {t("landing.emergency_modal_subtitle")}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-close-btn
            onClick={onClose}
            aria-label="Close emergency contacts dialog"
            className="p-2 bg-slate-900/10 hover:bg-slate-900/20 text-slate-900 rounded-xl transition focus:outline-none focus:ring-2 focus:ring-slate-950 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Banner inside modal */}
        <div className="p-4 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200/80 dark:border-amber-800/70 flex items-start space-x-3 text-xs text-amber-950 dark:text-amber-200 font-medium">
          <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {t("landing.emergency_modal_warning")}
          </p>
        </div>

        {/* Contacts List */}
        <div className="p-6 space-y-3.5 max-h-[60vh] overflow-y-auto">
          {contacts.map((contact) => (
            <div
              key={contact.id || contact.number}
              className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 bg-slate-50/60 dark:bg-slate-800/60 hover:bg-brand-50/30 dark:hover:bg-brand-950/30 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start space-x-3.5">
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 shadow-xs border border-slate-100 dark:border-slate-700 shrink-0 mt-0.5">
                  {getContactIcon(contact.number)}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                      {locale === "ne" ? contact.name_ne : contact.name_en}
                    </span>
                    {contact.is_toll_free && (
                      <span className="px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold rounded">
                        {t("landing.toll_free")}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {locale === "ne" ? contact.description_ne : contact.description_en}
                  </p>
                </div>
              </div>

              <a
                href={`tel:${contact.number}`}
                className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-slate-900 dark:bg-brand-600 hover:bg-brand-600 dark:hover:bg-brand-500 active:bg-brand-700 text-white font-mono font-bold text-sm rounded-xl transition shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 shrink-0"
              >
                <PhoneCall className="w-4 h-4 text-emerald-400 dark:text-emerald-200" />
                <span>{contact.number}</span>
              </a>
            </div>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Official Government of Nepal Dispatch Directory</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs"
          >
            {t("common.cancel") || "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
