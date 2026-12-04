"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { Menu, X, Shield, Radio, ChevronRight, User, HeartHandshake, Sun, Moon } from "lucide-react";

export default function Header() {
  const { locale, setLocale, t } = useI18n();
  const { user } = useAuth();
  const { isDark, toggleTheme, mounted } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [scrolled, setScrolled] = useState(false);

  // Nav links matching wireframe: Home, About, Features, Contact
  const navItems = [
    { id: "home", label: t("landing.nav_home"), href: "#home" },
    { id: "about", label: t("landing.nav_about"), href: "#about" },
    { id: "features", label: t("landing.nav_features"), href: "#features" },
    { id: "fund", label: "Relief Fund", href: "/fund", external: true },
    { id: "contact", label: t("landing.nav_contact"), href: "#contact" },
  ];

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      // Scroll spy
      const sections = ["home", "how-it-works", "about", "who-its-for", "features", "map", "safety-alerts", "contact"];
      const scrollPos = window.scrollY + 120;

      for (const sectionId of ["contact", "features", "about", "home"]) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSmoothScroll = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (href === "#home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setActiveSection("home");
      return;
    }
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-200 ${
        scrolled
          ? "bg-white/95 dark:bg-slate-950/95 backdrop-blur-md shadow-sm border-b border-slate-200 dark:border-slate-800"
          : "bg-white dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800/80"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Logo / Wordmark */}
          <Link
            href="/"
            className="flex items-center space-x-3 group focus:outline-none focus:ring-2 focus:ring-brand-500 rounded-xl p-1"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-brand flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition-transform">
              <span>S</span>
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-extrabold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                  Sahayog <span className="text-brand-600 dark:text-brand-400">AI</span>
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border border-brand-200/60 dark:border-brand-800 uppercase tracking-wider">
                  Nepal
                </span>
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium block -mt-0.5">
                {locale === "ne" ? "सामुदायिक विपद् प्रतिकार्य" : "Community Crisis Intelligence"}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2" aria-label="Main Navigation">
            {navItems.map((item) =>
              item.external ? (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-xs lg:text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                    activeSection === item.id
                      ? "text-brand-700 dark:text-brand-300 bg-brand-50/80 dark:bg-brand-950/60 font-bold shadow-xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleSmoothScroll(e, item.href)}
                  className={`px-3.5 py-2 rounded-xl text-xs lg:text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                    activeSection === item.id
                      ? "text-brand-700 dark:text-brand-300 bg-brand-50/80 dark:bg-brand-950/60 font-bold shadow-xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-900"
                  }`}
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          {/* Header Controls (Language Toggle, Theme Toggle, Auth Buttons, Mobile Trigger) */}
          <div className="flex items-center space-x-2.5 sm:space-x-3">
            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={mounted && isDark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={mounted && isDark ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={mounted ? isDark : false}
              className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-all focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {mounted && isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              )}
            </button>

            {/* EN | NP Language Toggle Segmented Control */}
            <div
              className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-0.5 text-xs font-bold"
              role="group"
              aria-label="Language selection"
            >
              <button
                type="button"
                onClick={() => setLocale("en")}
                aria-pressed={locale === "en"}
                className={`px-2.5 py-1 rounded-lg transition-all focus:outline-none focus:ring-1 focus:ring-brand-500 ${
                  locale === "en"
                    ? "bg-white dark:bg-slate-800 text-brand-700 dark:text-brand-300 shadow-xs font-black"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("ne")}
                aria-pressed={locale === "ne"}
                className={`px-2.5 py-1 rounded-lg transition-all focus:outline-none focus:ring-1 focus:ring-brand-500 ${
                  locale === "ne"
                    ? "bg-white dark:bg-slate-800 text-brand-700 dark:text-brand-300 shadow-xs font-black"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                नेपाली
              </button>
            </div>

            {/* Login & Register Buttons (Desktop) */}
            <div className="hidden sm:flex items-center space-x-2.5">
              {/* Donate CTA - always visible */}
              <Link
                href="/donate"
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 active:bg-emerald-800 transition shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
              >
                <HeartHandshake className="w-3.5 h-3.5" />
                <span>Donate</span>
              </Link>
              {user ? (
                <Link
                  href={`/${user.role}`}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 hover:bg-brand-100 dark:hover:bg-brand-900/60 transition shadow-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Dashboard ({user.role})</span>
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-brand-700 dark:hover:text-brand-300 border border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700 bg-white dark:bg-slate-900 hover:bg-brand-50/40 dark:hover:bg-brand-950/40 transition shadow-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {t("landing.login_btn")}
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-brand hover:bg-gradient-brand-strong active:bg-gradient-brand-strong transition shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
                  >
                    {t("landing.register_btn")}
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Hamburger Trigger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xl animate-in fade-in duration-150">
          <div className="px-4 pt-3 pb-6 space-y-2">
            <nav className="space-y-1" aria-label="Mobile Navigation">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleSmoothScroll(e, item.href)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition ${
                    activeSection === item.id
                      ? "text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 font-bold"
                      : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-900"
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                </a>
              ))}
              {/* Relief Fund page link */}
              <Link
                href="/fund"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
              >
                <span>Relief Fund</span>
                <ChevronRight className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
              </Link>
            </nav>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              {/* Donate CTA in mobile */}
              <Link
                href="/donate"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 shadow-sm w-full"
              >
                <HeartHandshake className="w-4 h-4" />
                <span>Donate to Relief Fund</span>
              </Link>
              <div className="grid grid-cols-2 gap-2">
              {user ? (
                <Link
                  href={`/${user.role}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="col-span-2 text-center py-2.5 px-4 rounded-xl text-xs font-bold bg-brand-600 text-white shadow-sm"
                >
                  Go to Dashboard ({user.role})
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {t("landing.login_btn")}
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 shadow-sm"
                  >
                    {t("landing.register_btn")}
                  </Link>
                </>
              )}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
