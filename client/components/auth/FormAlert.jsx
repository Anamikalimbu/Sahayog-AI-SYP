"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function FormAlert({
  message,
  showSignInLink = false,
  onDismiss,
}) {
  const { t } = useI18n();

  if (!message) return null;

  return (
    <div
      role="alert"
      className="mb-6 p-4 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-xl flex items-start justify-between gap-3 text-sm text-red-700 dark:text-red-300"
    >
      <div className="flex items-start space-x-3 min-w-0">
        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500 dark:text-red-400" />
        <div className="min-w-0 space-y-1">
          <p className="leading-snug break-words">{message}</p>
          {showSignInLink && (
            <Link
              href="/login"
              className="inline-block text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 underline focus:outline-none focus:ring-2 focus:ring-brand-500 rounded"
            >
              {t("auth.sign_in_here")}
            </Link>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t("auth.dismiss_error")}
          className="text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-200 p-1 -m-1 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
