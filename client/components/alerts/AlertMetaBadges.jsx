"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { getAlertSourceLabel, isAdminVerifiedAlert } from "@/lib/alertSource";

export default function AlertMetaBadges({ alert }) {
  const { locale, t } = useI18n();
  const sourceLabel = getAlertSourceLabel(alert?.source, locale);
  const verified = isAdminVerifiedAlert(alert);

  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px]">
      <span className="inline-flex items-center px-2 py-0.5 rounded-md font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
        {t("alerts.source_prefix")}: {sourceLabel}
      </span>
      {verified && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          <ShieldCheck className="w-3 h-3" />
          <span>{t("alerts.verified_by_admin")}</span>
        </span>
      )}
    </div>
  );
}
