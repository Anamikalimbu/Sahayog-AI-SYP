"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { EMAIL_REGEX, formatAuthError } from "@/lib/authValidation";
import { AlertCircle, ArrowRight, PhoneCall } from "lucide-react";
import AuthSidePanel, { AuthMobileHeader } from "@/components/auth/AuthSidePanel";
import FormAlert from "@/components/auth/FormAlert";
import PasswordField from "@/components/auth/PasswordField";
import GoogleAuthModal, { GoogleLogoIcon } from "@/components/auth/GoogleAuthModal";
import {
  AUTH_CARD_CLASS,
  AUTH_ERROR_SLOT,
  AUTH_ERROR_TEXT,
  AUTH_GOOGLE_BTN,
  AUTH_INPUT_BASE,
  AUTH_INPUT_ERROR,
  AUTH_INPUT_NORMAL,
  AUTH_LABEL_CLASS,
  AUTH_PAGE_WRAPPER,
  AUTH_PRIMARY_BTN,
  AUTH_RIGHT_COL,
} from "@/components/auth/authStyles";

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const { t } = useI18n();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrors({});
    setServerError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const cleanEmail = email.trim().toLowerCase();
    const nextErrors = {};
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      nextErrors.email = t("auth.err_email");
    }
    if (!password) {
      nextErrors.password = t("auth.err_password_required");
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await login(cleanEmail, password, rememberMe);
    } catch (err) {
      const formatted = formatAuthError(err, t);
      setServerError(formatted.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={AUTH_PAGE_WRAPPER}>
      {/* Top Banner: Emergency notice */}
      <div className="lg:hidden bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold text-center flex items-center justify-center space-x-1">
        <PhoneCall className="w-3.5 h-3.5" />
        <span>In emergency call 100 / 101 / 102 first</span>
      </div>

      {/* Left Brand Panel */}
      <AuthSidePanel
        variant="login"
        showDemoCredentials={true}
        onFillDemo={fillDemo}
      />

      {/* Right Login Form */}
      <div className={AUTH_RIGHT_COL}>
        <div className="my-auto w-full flex flex-col items-center">
          <AuthMobileHeader />

          <div className={AUTH_CARD_CLASS}>
            <div className="mb-7">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {t("auth.login_title")}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t("auth.login_subtitle")}
              </p>
            </div>

            <FormAlert
              message={serverError}
              onDismiss={() => setServerError("")}
            />

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Email Field */}
              <div>
                <label htmlFor="login-email" className={AUTH_LABEL_CLASS}>
                  {t("auth.email")}
                </label>
                <input
                  ref={emailRef}
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  disabled={loading}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: "" }));
                  }}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "login-email-error" : undefined}
                  placeholder="name@example.com"
                  className={`${AUTH_INPUT_BASE} ${
                    errors.email ? AUTH_INPUT_ERROR : AUTH_INPUT_NORMAL
                  }`}
                />
                <div className={AUTH_ERROR_SLOT}>
                  {errors.email && (
                    <p id="login-email-error" className={AUTH_ERROR_TEXT}>
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Password Field */}
              <PasswordField
                id="login-password"
                inputRef={passwordRef}
                label={t("auth.password")}
                labelRight={
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
                  >
                    {t("auth.forgot_password")}
                  </Link>
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: "" }));
                }}
                error={errors.password}
                autoComplete="current-password"
                disabled={loading}
                showLabel={t("auth.show_password")}
                hideLabel={t("auth.hide_password")}
              />

              {/* Remember Me */}
              <div className="flex items-center">
                <input
                  id="remember_me"
                  type="checkbox"
                  disabled={loading}
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-brand-600 border-slate-300 dark:border-slate-700 rounded focus:ring-brand-500"
                />
                <label
                  htmlFor="remember_me"
                  className="ml-2 text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {t("auth.remember_me")}
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className={AUTH_PRIMARY_BTN}
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{t("auth.signing_in")}</span>
                  </>
                ) : (
                  <>
                    <span>{t("auth.sign_in_btn")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* OAuth Row */}
              <div className="pt-2">
                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  <span className="flex-shrink mx-4 text-xs font-medium text-slate-400 dark:text-slate-500 uppercase">
                    {t("auth.or_continue_with")}
                  </span>
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                </div>

                <div className="mt-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setShowGoogleModal(true)}
                    className={AUTH_GOOGLE_BTN}
                  >
                    <GoogleLogoIcon />
                    <span>{t("auth.google_login_btn")}</span>
                  </button>
                </div>
              </div>
            </form>

            <GoogleAuthModal
              isOpen={showGoogleModal}
              onClose={() => setShowGoogleModal(false)}
              initialEmail={email.trim()}
              onSubmitGoogle={loginWithGoogle}
              title="Sign in with Google"
              description="Enter your Gmail address to sign in or instantly register as a Citizen responder."
              submitLabel="Continue"
            />

            {/* Register Link */}
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t("auth.need_account")}{" "}
                <Link
                  href="/register"
                  className="font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
                >
                  {t("auth.register_btn")}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
