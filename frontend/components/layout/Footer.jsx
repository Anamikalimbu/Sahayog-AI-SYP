"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, Heart, PhoneCall, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function Footer() {
  const { t } = useI18n();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-crimson-600 flex items-center justify-center text-white">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold text-white tracking-tight">
                Sahayog <span className="text-crimson-500">AI</span>
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              {t("footer.description")}
            </p>
            <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-950/40 border border-amber-900/50 p-2.5 rounded-lg">
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              <span>Human in the loop: AI assists, human responders verify.</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Platform
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/#about" className="hover:text-white transition">
                  About Sahayog AI
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-white transition">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-white transition">
                  Key Features
                </Link>
              </li>
              <li>
                <Link href="/#map-section" className="hover:text-white transition">
                  Live Crisis Map
                </Link>
              </li>
            </ul>
          </div>

          {/* Crisis Protocol */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Emergency Protocol
            </h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-crimson-400" />
                <span>Nepal Police: 100</span>
              </li>
              <li className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-crimson-400" />
                <span>Fire Brigade: 101</span>
              </li>
              <li className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-crimson-400" />
                <span>Ambulance Service: 102</span>
              </li>
              <li className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-crimson-400" />
                <span>Red Cross Relief: 1130</span>
              </li>
            </ul>
          </div>

          {/* Legal & Academic */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Governance & Academic
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/privacy" className="hover:text-white transition">
                  {t("footer.privacy")}
                </Link>
              </li>
              <li>
                <Link href="/dev/outbox" className="hover:text-white transition text-xs text-slate-400">
                  Dev Email Outbox
                </Link>
              </li>
            </ul>
            <div className="pt-2">
              <p className="text-[11px] text-slate-400 leading-tight">
                {t("footer.prototype_notice")}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>{t("footer.copyright")}</span>
          <span className="flex items-center gap-1">
            Built with <Heart className="w-3.5 h-3.5 text-crimson-500 fill-crimson-500" /> for Nepal Communities
          </span>
        </div>
      </div>
    </footer>
  );
}
