"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { User, ShieldAlert, Activity, Sliders, Loader2, ArrowRight, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";

export default function TryTheDemo() {
  const { t } = useI18n();
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState(null);
  const [error, setError] = useState(null);

  const roles = [
    {
      id: "citizen",
      title: t("demo.role_citizen"),
      desc: t("demo.role_citizen_desc"),
      btnText: t("demo.btn_citizen"),
      route: "/citizen",
      icon: User,
      color: "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800 hover:border-sky-400",
      btnColor: "bg-sky-600 hover:bg-sky-700 dark:hover:bg-sky-500 text-white",
    },
    {
      id: "volunteer",
      title: t("demo.role_volunteer"),
      desc: t("demo.role_volunteer_desc"),
      btnText: t("demo.btn_volunteer"),
      route: "/volunteer",
      icon: ShieldAlert,
      color: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:border-emerald-400",
      btnColor: "bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white",
    },
    {
      id: "coordinator",
      title: t("demo.role_coordinator"),
      desc: t("demo.role_coordinator_desc"),
      btnText: t("demo.btn_coordinator"),
      route: "/coordinator",
      icon: Activity,
      color: "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:border-amber-400",
      btnColor: "bg-amber-600 hover:bg-amber-700 dark:hover:bg-amber-500 text-white",
    },
    {
      id: "admin",
      title: t("demo.role_admin"),
      desc: t("demo.role_admin_desc"),
      btnText: t("demo.btn_admin"),
      route: "/admin",
      icon: Sliders,
      color: "bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800 hover:border-brand-400",
      btnColor: "bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white",
    },
  ];

  const handleDemoLogin = async (role) => {
    try {
      setLoadingRole(role.id);
      setError(null);

      const res = await api.post("/auth/demo-login", { role: role.id });
      const data = res.data || res;

      if (data?.access_token) {
        localStorage.setItem("sahayog_token", data.access_token);
        if (data.user) {
          localStorage.setItem("sahayog_user", JSON.stringify(data.user));
        }

        // Set demo tour markers
        sessionStorage.setItem("sahayog_demo_mode", "true");
        sessionStorage.setItem("sahayog_demo_role", role.id);
        sessionStorage.removeItem("sahayog_demo_tour_dismissed");

        // Navigate to role home
        window.location.href = role.route;
      } else {
        throw new Error("Invalid response from demo login");
      }
    } catch (err) {
      console.error("Demo login error:", err);
      const msg = err.response?.data?.detail || err.message || "Failed to launch demo session.";
      setError(msg);
      setLoadingRole(null);
    }
  };

  return (
    <section id="demo" className="py-12 bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900 border-y border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t("demo.try_demo_title")}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {t("demo.try_demo_title")}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
            {t("demo.try_demo_subtitle")}
          </p>
        </div>

        {error && (
          <div className="max-w-md mx-auto mb-6 p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs rounded-xl text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {roles.map((r) => {
            const Icon = r.icon;
            const isLoading = loadingRole === r.id;

            return (
              <div
                key={r.id}
                className="flex flex-col justify-between p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm hover:shadow-md transition duration-200"
              >
                <div className="space-y-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${r.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{r.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{r.desc}</p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => handleDemoLogin(r)}
                    disabled={loadingRole !== null}
                    className={`w-full py-2.5 px-3.5 font-semibold text-xs rounded-xl shadow-sm transition flex items-center justify-center space-x-1.5 disabled:opacity-50 min-h-[44px] ${r.btnColor}`}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{t("demo.signing_in")}</span>
                      </>
                    ) : (
                      <>
                        <span>{r.btnText}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
