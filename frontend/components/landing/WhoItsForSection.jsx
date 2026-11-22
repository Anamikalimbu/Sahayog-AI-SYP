"use client";

import React from "react";
import Link from "next/link";
import { Users, HeartHandshake, UserCheck, Building2, ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function WhoItsForSection() {
  const { t } = useI18n();

  const stakeholders = [
    {
      title: t("who_its_for.citizens_title"),
      desc: t("who_its_for.citizens_desc"),
      icon: Users,
      badge: "Open Signup",
      ctaLabel: t("who_its_for.citizens_cta"),
      ctaHref: "/register",
      primary: true,
      color: "bg-blue-50 text-blue-700 border-blue-200",
    },
    {
      title: t("who_its_for.volunteers_title"),
      desc: t("who_its_for.volunteers_desc"),
      icon: HeartHandshake,
      badge: "Review Required",
      ctaLabel: t("who_its_for.volunteers_cta"),
      ctaHref: "/register",
      primary: true,
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      title: t("who_its_for.coordinators_title"),
      desc: t("who_its_for.coordinators_desc"),
      icon: UserCheck,
      badge: "Role Assigned",
      ctaLabel: t("who_its_for.coordinators_cta"),
      ctaHref: "/login",
      primary: false,
      color: "bg-purple-50 text-purple-700 border-purple-200",
    },
    {
      title: t("who_its_for.ngos_title"),
      desc: t("who_its_for.ngos_desc"),
      icon: Building2,
      badge: "Institutional",
      ctaLabel: t("who_its_for.ngos_cta"),
      ctaHref: "/login",
      primary: false,
      color: "bg-amber-50 text-amber-700 border-amber-200",
    },
  ];

  return (
    <section className="space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-crimson-600 bg-crimson-50 px-2.5 py-1 rounded-full border border-crimson-200">
          Stakeholders
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {t("who_its_for.section_title")}
        </h2>
        <p className="text-sm text-slate-600">
          Tailored interfaces and strict permission roles for community members and crisis personnel
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stakeholders.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.title}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-xl border ${s.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase">
                    {s.badge}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">
                  {s.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {s.desc}
                </p>
              </div>

              <div className="pt-6">
                <Link
                  href={s.ctaHref}
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    s.primary
                      ? "bg-slate-900 hover:bg-slate-800 text-white shadow-sm"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  <span>{s.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
