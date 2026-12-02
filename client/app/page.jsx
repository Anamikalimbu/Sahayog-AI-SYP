"use client";

import React, { useState, useEffect } from "react";
import api from "@/lib/api";
import { FALLBACK_EMERGENCY_CONTACTS } from "@/lib/fallbackData";

// Landing components matching wireframe section by section
import Header from "@/components/landing/Header";
import EmergencyBanner from "@/components/landing/EmergencyBanner";
import Hero from "@/components/landing/Hero";
import TryTheDemo from "@/components/landing/TryTheDemo";
import FeatureChips from "@/components/landing/FeatureChips";
import HowItWorks from "@/components/landing/HowItWorks";
import AboutSection from "@/components/landing/AboutSection";
import WhoItsFor from "@/components/landing/WhoItsFor";
import KeyFeatures from "@/components/landing/KeyFeatures";
import LiveMapSection from "@/components/landing/LiveMapSection";
import SafetyAndAlerts from "@/components/landing/SafetyAndAlerts";
import ReliefFundSection from "@/components/landing/ReliefFundSection";
import PwaInstallBand from "@/components/landing/PwaInstallBand";
import Footer from "@/components/landing/Footer";

export default function LandingPage() {
  const [emergencyContacts, setEmergencyContacts] = useState(FALLBACK_EMERGENCY_CONTACTS);

  // Fetch official emergency contacts on mount
  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const res = await api.get("/public/emergency-contacts");
        if (Array.isArray(res) && res.length > 0) {
          setEmergencyContacts(res);
        }
      } catch (err) {
        // Safe fallback already seeded
      }
    };
    fetchContacts();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-brand-500 selection:text-white">
      {/* Skip to Content for Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-brand-600 focus:text-white focus:rounded-xl focus:shadow-lg focus:outline-none"
      >
        Skip to main content
      </a>

      {/* 2.1 Header (Sticky) */}
      <Header />

      {/* 2.2 Emergency Banner (Directly under header) */}
      <EmergencyBanner emergencyContacts={emergencyContacts} />

      {/* Main Content Landmark */}
      <main id="main-content" className="flex-grow">
        {/* 2.3 Hero */}
        <Hero />

        {/* 2.3b Try the Demo (Guided Role Walkthrough) */}
        <TryTheDemo />

        {/* 2.4 Feature Chips Strip */}
        <FeatureChips />

        {/* 2.5 How It Works (#how-it-works) */}
        <HowItWorks />

        {/* 2.5b About Section (#about) */}
        <AboutSection />

        {/* 2.6 Who It's For */}
        <WhoItsFor />

        {/* 2.7 Key Features (#features) */}
        <KeyFeatures />

        {/* 2.8 Live Incident Map & Stats */}
        <LiveMapSection />

        {/* 2.9 Safety Tips and Recent Alerts (Two Columns) */}
        <SafetyAndAlerts />

        {/* 2.10 Relief Fund Section */}
        <ReliefFundSection />

        {/* 2.11 Install on Your Phone (PWA Band) */}
        <PwaInstallBand />
      </main>

      {/* 2.11 Footer (#contact) */}
      <Footer />
    </div>
  );
}
