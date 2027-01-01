"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import ContactForm from "./ContactForm";
import { Globe, Heart, Shield } from "lucide-react";

export default function Footer() {
  const { t } = useI18n();

  const handleSmoothScroll = (e, href) => {
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <footer
      id="contact"
      className="bg-slate-950 text-white border-t border-slate-800 pt-14 pb-10"
      aria-labelledby="footer-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id="footer-heading" className="sr-only">
          Footer & Contact Information
        </h2>

        {/* Top Section matching wireframe layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pb-12 border-b border-slate-800/80">
          {/* Brand & Mission Statement (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <Link href="/" className="inline-flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-md bg-gradient-brand flex items-center justify-center font-bold text-xl text-white shadow-md">
                S
              </div>
              <span className="text-xl font-semibold text-white tracking-tight">
                Sahayog <span className="text-brand-400">AI</span>
              </span>
            </Link>

            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
              {t("landing.footer_desc")}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-400">
              <a
                href="#about"
                onClick={(e) => handleSmoothScroll(e, "#about")}
                className="hover:text-white transition"
              >
                {t("landing.nav_about")}
              </a>
              <span className="text-slate-700">•</span>
              <a
                href="#features"
                onClick={(e) => handleSmoothScroll(e, "#features")}
                className="hover:text-white transition"
              >
                {t("landing.nav_features")}
              </a>
              <span className="text-slate-700">•</span>
              <Link href="/privacy" className="hover:text-white transition">
                {t("landing.footer_privacy")}
              </Link>
              <span className="text-slate-700">•</span>
              <Link href="/terms" className="hover:text-white transition">
                {t("landing.footer_terms")}
              </Link>
            </div>
          </div>

          {/* Contact Us Form Block (7 cols) matching wireframe */}
          <div className="lg:col-span-7 bg-slate-900/50 p-6 sm:p-7 rounded-lg border border-slate-800">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase">
                {t("landing.contact_title")}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Reach the Koshi Provincial disaster coordination cell or provide technical feedback.
              </p>
            </div>

            <ContactForm />
          </div>
        </div>

        {/* Bottom Bar: Copyright & Simulated Prototype Note */}
        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            <span>© {new Date().getFullYear()} Sahayog AI. All rights reserved.</span>
          </div>

          <div className="flex items-center space-x-2 text-[11px] text-slate-400">
            <Shield className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{t("landing.footer_prototype")}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
