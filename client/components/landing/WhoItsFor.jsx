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
      icon: <Users className="w-6 h-6 text-brand-600" />,
      badge: "Public Access",
      badgeColor: "bg-brand-50 text-brand-700 border-brand-200",
      isLink: true,
    },
    {
      id: "coordinators",
      title: t("landing.who_coordinators_title"),
      desc: t("landing.who_coordinators_desc"),
      actionLabel: t("landing.who_coordinators_action"),
      href: "/login",
      icon: <Shield className="w-6 h-6 text-purple-600" />,
      badge: "Verified Staff",
      badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
      isLink: false,
    },
    {
      id: "volunteers",
      title: t("landing.who_volunteers_title"),
      desc: t("landing.who_volunteers_desc"),
      actionLabel: t("landing.who_volunteers_action"),
      href: "/register",
      icon: <HeartHandshake className="w-6 h-6 text-emerald-600" />,
      badge: "Field Responders",
      badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
      isLink: true,
    },
    {
      id: "ngos",
      title: t("landing.who_ngos_title"),
      desc: t("landing.who_ngos_desc"),
      actionLabel: t("landing.who_ngos_action"),
      href: "/login",
      icon: <Building2 className="w-6 h-6 text-amber-600" />,
      badge: "Supply Partners",
      badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
      isLink: false,
    },
  ];

  return (
    <section
      id="who-its-for"
      className="py-14 sm:py-20 bg-slate-50/50 border-b border-slate-200"
      aria-labelledby="who-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <span className="text-xs font-bold text-brand-600 tracking-wider uppercase">
            Platform Roles
          </span>
          <h2
            id="who-heading"
            className="text-2xl sm:text-4xl font-black text-slate-950 mt-1.5 tracking-tight"
          >
            {t("landing.who_title")}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            {t("landing.who_subtitle")}
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {roles.map((role) => (
            <div
              key={role.id}
              className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 shadow-2xs">
                    {role.icon}
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${role.badgeColor}`}
                  >
                    {role.badge}
                  </span>
                </div>

                <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  {role.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed min-h-[48px]">
                  {role.desc}
                </p>
              </div>

              <div className="pt-6 mt-4 border-t border-slate-100">
                {role.isLink ? (
                  <Link
                    href={role.href}
                    className="inline-flex items-center space-x-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 transition"
                  >
                    <span>{role.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">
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
