"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { Users, Shield, HeartHandshake, Building2, ArrowRight } from "lucide-react";

export default function WhoItsFor() {
  const { t } = useI18n();

  const roles = [
    {
      id: "citizens",
      title: t("landing.who_citizens_title"),
      desc: t("landing.who_citizens_desc"),
      actionLabel: t("landing.who_citizens_action"),
      href: "/register",
      icon: <Users className="w-6 h-6 text-brand-600 dark:text-brand-400" />,
      badge: "Public Access",
      badgeColor: "bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800",
      isLink: true,
    },
    {
      id: "coordinators",
      title: t("landing.who_coordinators_title"),
      desc: t("landing.who_coordinators_desc"),
      actionLabel: t("landing.who_coordinators_action"),
      href: "/login",
      icon: <Shield className="w-6 h-6 text-sky-600 dark:text-sky-400" />,
      badge: "Verified Staff",
      badgeColor: "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
      isLink: false,
    },
    {
      id: "volunteers",
      title: t("landing.who_volunteers_title"),
      desc: t("landing.who_volunteers_desc"),
      actionLabel: t("landing.who_volunteers_action"),
      href: "/register",
      icon: <HeartHandshake className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
      badge: "Field Responders",
      badgeColor: "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
      isLink: true,
    },
    {
      id: "ngos",
      title: t("landing.who_ngos_title"),
      desc: t("landing.who_ngos_desc"),
      actionLabel: t("landing.who_ngos_action"),
      href: "/login",
      icon: <Building2 className="w-6 h-6 text-amber-700 dark:text-amber-400" />,
      badge: "Supply Partners",
      badgeColor: "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
      isLink: false,
    },
  ];

  return (
    <section
      id="who-its-for"
      className="py-14 sm:py-20 bg-slate-50/50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800"
      aria-labelledby="who-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <span className="text-xs font-bold text-brand-600 dark:text-brand-400 tracking-wider uppercase">
            Platform Roles
          </span>
          <h2
            id="who-heading"
            className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white mt-1.5 tracking-tight"
          >
            {t("landing.who_title")}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
            {t("landing.who_subtitle")}
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {roles.map((role) => (
            <div
              key={role.id}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-2xs">
                    {role.icon}
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${role.badgeColor}`}
                  >
                    {role.badge}
                  </span>
                </div>

                <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                  {role.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed min-h-[48px]">
                  {role.desc}
                </p>
              </div>

              <div className="pt-6 mt-4 border-t border-slate-100 dark:border-slate-800">
                {role.isLink ? (
                  <Link
                    href={role.href}
                    className="inline-flex items-center space-x-1.5 text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
                  >
                    <span>{role.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {role.actionLabel}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
