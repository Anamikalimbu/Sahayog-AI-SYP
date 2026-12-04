"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { Zap, MapPin, Radio, ShieldCheck, WifiOff, Globe } from "lucide-react";
import DemoCredentials from "@/components/auth/DemoCredentials";

export default function AuthSidePanel({
  variant = "login",
  showDemoCredentials = false,
  onFillDemo,
  onLocaleChange,
}) {
  const { locale, setLocale, t } = useI18n();

  const handleLanguageSwitch = (lang) => {
    setLocale(lang);
    if (onLocaleChange) {
      onLocaleChange(lang);
    }
  };

  return (
    <div className="hidden lg:flex lg:w-5/12 lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden bg-gradient-hero text-white p-8 lg:p-10 xl:p-12 flex-col justify-between relative">
      {/* Subtle background glow */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10">
        {/* Logo & Lang Switcher */}
        <div className="flex items-center justify-between gap-3 mb-7 xl:mb-9">
          <Link href="/" className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-brand flex items-center justify-center font-black text-white text-xl shadow-md shrink-0">
              S
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-xl tracking-tight text-white block truncate">
                Sahayog AI
              </span>
              <span className="text-[10px] text-brand-300 font-semibold tracking-wider uppercase block truncate">
                {t("auth.panel_caption")}
              </span>
            </div>
          </Link>

          {/* Language Toggle */}
          <div className="inline-flex rounded-lg border border-slate-700 bg-slate-800/80 p-0.5 text-xs font-medium shrink-0">
            <button
              type="button"
              onClick={() => handleLanguageSwitch("en")}
              className={`px-2.5 py-1.5 rounded-md transition ${
                locale === "en"
                  ? "bg-brand-600 text-white font-bold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch("ne")}
              className={`px-2.5 py-1.5 rounded-md transition ${
                locale === "ne"
                  ? "bg-brand-600 text-white font-bold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              नेपाली
            </button>
          </div>
        </div>

        {/* Heading */}
        <div className="mb-6 xl:mb-8">
          <h2 className="text-2xl xl:text-3xl font-extrabold text-white mb-2.5 leading-snug break-words">
            {t("auth.panel_headline")}
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed break-words">
            {t("auth.panel_subtext")}
          </p>
        </div>

        {/* 3 Value Proposition Bullets */}
        <div className="space-y-3.5">
          <div className="flex items-start space-x-3.5">
            <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700/60 text-brand-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-white break-words">
                {t("auth.panel_feature1_title")}
              </h4>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed break-words">
                {t("auth.panel_feature1_desc")}
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3.5">
            <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700/60 text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-white break-words">
                {t("auth.panel_feature2_title")}
              </h4>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed break-words">
                {t("auth.panel_feature2_desc")}
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3.5">
            <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700/60 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Radio className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-white break-words">
                {t("auth.panel_feature3_title")}
              </h4>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed break-words">
                {t("auth.panel_feature3_desc")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Area: Demo Credentials ONLY on login, verified trust points ONLY on register */}
      <div className="relative z-10 mt-6">
        {variant === "login" && showDemoCredentials ? (
          <DemoCredentials onFill={onFillDemo} />
        ) : variant === "register" ? (
          <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
            <p className="text-xs font-semibold text-slate-200 leading-relaxed break-words">
              {t("auth.panel_network_line")}
            </p>
            <div className="grid grid-cols-1 gap-2">
              <div className="flex items-center space-x-2.5 text-xs text-slate-300">
                <div className="w-6 h-6 rounded-md bg-slate-800 border border-slate-700/60 text-brand-400 flex items-center justify-center shrink-0">
                  <Globe className="w-3.5 h-3.5" />
                </div>
                <span className="break-words">{t("auth.trust_bilingual")}</span>
              </div>
              <div className="flex items-center space-x-2.5 text-xs text-slate-300">
                <div className="w-6 h-6 rounded-md bg-slate-800 border border-slate-700/60 text-amber-400 flex items-center justify-center shrink-0">
                  <WifiOff className="w-3.5 h-3.5" />
                </div>
                <span className="break-words">{t("auth.trust_offline_drafts")}</span>
              </div>
              <div className="flex items-center space-x-2.5 text-xs text-slate-300">
                <div className="w-6 h-6 rounded-md bg-slate-800 border border-slate-700/60 text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
                <span className="break-words">{t("auth.trust_verified_alerts")}</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function AuthMobileHeader({ onLocaleChange }) {
  const { locale, setLocale } = useI18n();

  const handleLanguageSwitch = (lang) => {
    setLocale(lang);
    if (onLocaleChange) {
      onLocaleChange(lang);
    }
  };

  return (
    <div className="flex lg:hidden items-center justify-between max-w-md w-full mb-6">
      <Link href="/" className="flex items-center space-x-2.5 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-brand flex items-center justify-center font-black text-white text-lg shadow-sm shrink-0">
          S
        </div>
        <span className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-white truncate">
          Sahayog AI
        </span>
      </Link>

      {/* Language Switcher */}
      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5 text-xs font-medium shadow-sm shrink-0">
        <button
          type="button"
          onClick={() => handleLanguageSwitch("en")}
          className={`min-h-[40px] px-2.5 py-1 rounded-md transition ${
            locale === "en"
              ? "bg-brand-600 text-white font-bold"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => handleLanguageSwitch("ne")}
          className={`min-h-[40px] px-2.5 py-1 rounded-md transition ${
            locale === "ne"
              ? "bg-brand-600 text-white font-bold"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          नेपाली
        </button>
      </div>
    </div>
  );
}
