"use client";

import React from "react";
import { Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { getPasswordStrength } from "@/lib/authValidation";

export default function PasswordStrength({ password = "" }) {
  const { t } = useI18n();
  const { score, checks, labelKey, barColor, textColor } =
    getPasswordStrength(password);

  const rules = [
    { key: "length", met: checks.length, label: t("auth.pw_rule_length") },
    { key: "caseMix", met: checks.caseMix, label: t("auth.pw_rule_case") },
    { key: "number", met: checks.number, label: t("auth.pw_rule_number") },
    { key: "symbol", met: checks.symbol, label: t("auth.pw_rule_symbol") },
  ];

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5" aria-live="polite">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            {t("auth.password_strength")}:
          </span>
          <span className={`font-semibold ${password ? textColor : "text-slate-400 dark:text-slate-500"}`}>
            {password ? t(labelKey) : "—"}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`h-full transition-colors ${
                password && step <= score
                  ? barColor
                  : "bg-slate-200 dark:bg-slate-700"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-xs">
        {rules.map((rule) => (
          <div
            key={rule.key}
            className={`flex items-center space-x-1.5 min-w-0 transition-colors ${
              rule.met
                ? "text-emerald-600 dark:text-emerald-400 font-medium"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                rule.met
                  ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
              }`}
            >
              <Check className="w-2.5 h-2.5" />
            </span>
            <span className="break-words">{rule.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
