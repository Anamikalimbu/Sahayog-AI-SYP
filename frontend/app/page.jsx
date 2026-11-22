"use client";

import React from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import EmergencyBanner from "@/components/layout/EmergencyBanner";
import Footer from "@/components/layout/Footer";
import HeroIllustration from "@/components/landing/HeroIllustration";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import AboutSection from "@/components/landing/AboutSection";
import WhoItsForSection from "@/components/landing/WhoItsForSection";
import KeyFeaturesSection from "@/components/landing/KeyFeaturesSection";
import StatsCounters from "@/components/landing/StatsCounters";
import LiveMap from "@/components/landing/LiveMap";
import SafetyTipsSection from "@/components/landing/SafetyTipsSection";
import RecentAlertsSection from "@/components/landing/RecentAlertsSection";
import PwaInstallBanner from "@/components/landing/PwaInstallBanner";
import ContactSection from "@/components/landing/ContactSection";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { Clock, Radio, Users, Zap, ArrowRight, ChevronDown } from "lucide-react";

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();

  const reportCrisisHref = isAuthenticated ? "/citizen/report" : "/login?next=/citizen/report";

  const featureChips = [
    {
      icon: Clock,
      title: t("chips.monitoring_title"),
      desc: t("chips.monitoring_desc"),
    },
    {
      icon: Radio,
      title: t("chips.alerts_title"),
      desc: t("chips.alerts_desc"),
    },
    {
      icon: Users,
      title: t("chips.community_title"),
      desc: t("chips.community_desc"),
    },
    {
      icon: Zap,
      title: t("chips.faster_title"),
      desc: t("chips.faster_desc"),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Sticky Top Header */}
      <Header />

      {/* Emergency Disclaimer Banner with Modal */}
      <EmergencyBanner />

      <main id="main-content" className="flex-1 space-y-16 sm:space-y-24 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-24">
          {/* Hero Section */}
          <section id="home" className="pt-2 sm:pt-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Column: Heading, Subtitle & CTAs */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-crimson-50 border border-crimson-200 text-crimson-700 text-xs font-bold tracking-wide uppercase">
                  <span className="w-2 h-2 rounded-full bg-crimson-600 animate-pulse"></span>
                  <span>Human-in-the-Loop Crisis Coordination</span>
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                  {t("hero.title")}
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  {t("hero.subtitle")}
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                  <Link
                    href={reportCrisisHref}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-crimson-600 hover:bg-crimson-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-crimson-600/25 transition transform active:scale-95"
                  >
                    <span>{t("hero.report_cta")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <a
                    href="#how-it-works"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm rounded-xl border border-slate-300 shadow-sm transition"
                  >
                    <span>{t("hero.learn_more")}</span>
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  </a>
                </div>
              </div>

              {/* Right Column: Original SVG Graphic Slot */}
              <div className="lg:col-span-5 flex justify-center">
                <HeroIllustration />
              </div>
            </div>
          </section>

          {/* Feature Chips Strip */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featureChips.map((chip, idx) => {
                const Icon = chip.icon;
                return (
                  <div key={idx} className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-brand-900 flex-shrink-0">
                      <Icon className="w-5 h-5 text-crimson-600" />
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-bold text-slate-900">
                        {chip.title}
                      </h4>
                      <p className="text-xs text-slate-500 leading-snug">
                        {chip.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* How It Works Section */}
          <HowItWorksSection />

          {/* About Section */}
          <AboutSection />

          {/* Who It's For Section */}
          <WhoItsForSection />

          {/* Key Features Section */}
          <KeyFeaturesSection />

          {/* Live Incident Map & Situational Overview */}
          <section id="map-section" className="scroll-mt-20 space-y-6">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-crimson-600 bg-crimson-50 px-2.5 py-1 rounded-full border border-crimson-200">
                Situational Awareness
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {t("map_stats.section_title")}
              </h2>
              <p className="text-sm text-slate-600">
                Live aggregated incident counters and verified crisis reports visualized across Nepal
              </p>
            </div>

            {/* Aggregated Counters */}
            <StatsCounters />

            {/* Leaflet Incident Map */}
            <LiveMap />
          </section>

          {/* Safety Checklists & Recent Hazard Alerts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <SafetyTipsSection />
            <RecentAlertsSection />
          </section>

          {/* PWA Home Screen Banner */}
          <PwaInstallBanner />

          {/* Public Contact Section */}
          <ContactSection />
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
