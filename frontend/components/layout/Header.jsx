"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldAlert, Menu, X, Globe, User, LogOut, ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";

export default function Header() {
  const { locale, setLocale, t } = useI18n();
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getDashboardHref = () => {
    if (!user) return "/citizen";
    switch (user.role) {
      case "admin":
        return "/admin";
      case "coordinator":
        return "/coordinator";
      case "volunteer":
        return "/volunteer";
      default:
        return "/citizen";
    }
  };

  const navLinks = [
    { href: "/#home", label: t("nav.home") },
    { href: "/#about", label: t("nav.about") },
    { href: "/#features", label: t("nav.features") },
    { href: "/#contact", label: t("nav.contact") },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-crimson-600 flex items-center justify-center text-white shadow-md shadow-crimson-600/20 group-hover:bg-crimson-700 transition">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold text-slate-900 leading-tight tracking-tight">
              Sahayog <span className="text-crimson-600">AI</span>
            </span>
            <span className="text-[10px] uppercase font-medium tracking-wider text-slate-500">
              {locale === "ne" ? "आपतकालीन सहयोग" : "Crisis Intelligence Nepal"}
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main Navigation">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-600 hover:text-crimson-600 transition"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right Section: Language Toggle & Auth Buttons */}
        <div className="hidden md:flex items-center gap-4">
          {/* Language Toggle */}
          <div className="flex items-center bg-slate-100 rounded-lg p-1 border border-slate-200">
            <button
              onClick={() => setLocale("en")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition ${
                locale === "en"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              aria-label="Switch to English"
            >
              EN
            </button>
            <button
              onClick={() => setLocale("ne")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition ${
                locale === "ne"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              aria-label="Switch to Nepali"
            >
              नेपाली
            </button>
          </div>

          {/* Auth State */}
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <Link
                href={getDashboardHref()}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium transition"
              >
                <User className="w-4 h-4 text-slate-500" />
                <span>{user.full_name?.split(" ")[0]}</span>
                <span className="text-[11px] px-1.5 py-0.5 rounded bg-crimson-100 text-crimson-800 font-semibold uppercase">
                  {user.role}
                </span>
              </Link>
              <button
                onClick={logout}
                className="p-2 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                title={t("nav.logout")}
                aria-label={t("nav.logout")}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-crimson-600 border border-slate-300 rounded-lg hover:border-crimson-400 transition"
              >
                {t("nav.login")}
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 text-sm font-semibold text-white bg-crimson-600 hover:bg-crimson-700 rounded-lg shadow-sm transition"
              >
                {t("nav.register")}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 md:hidden">
          {/* Mobile Language Toggle */}
          <button
            onClick={() => setLocale(locale === "en" ? "ne" : "en")}
            className="flex items-center gap-1 px-2 py-1 text-xs font-semibold text-slate-700 bg-slate-100 rounded border border-slate-200"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{locale === "en" ? "ने" : "EN"}</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <div className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 text-base font-medium text-slate-700 hover:text-crimson-600 hover:bg-slate-50 rounded-lg"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200">
            {isAuthenticated && user ? (
              <div className="space-y-2">
                <Link
                  href={getDashboardHref()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2 text-sm font-semibold text-slate-900 bg-slate-100 rounded-lg"
                >
                  <span className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-600" />
                    {user.full_name}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                </Link>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <LogOut className="w-4 h-4" />
                  {t("nav.logout")}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-crimson-600 rounded-lg"
                >
                  {t("nav.register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
