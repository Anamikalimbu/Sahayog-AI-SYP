"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { EMAIL_REGEX } from "@/lib/authValidation";
import { useI18n } from "@/lib/i18n";
import { AUTH_INPUT_BASE, AUTH_INPUT_NORMAL } from "@/components/auth/authStyles";

export function GoogleLogoIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
      />
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
      />
      <path
        fill="#FBBC05"
        d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.1-2.1.4-2.8L1.9 6.3C.7 8.7 0 11.2 0 14s.7 5.3 1.9 7.7l3.7-2.9z"
      />
      <path
        fill="#34A853"
        d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"
      />
    </svg>
  );
}

export default function GoogleAuthModal({
  isOpen,
  onClose,
  initialEmail = "",
  initialName = "",
  onSubmitGoogle,
  title = "Google Registration",
  description = "Enter your Gmail address to instantly register as a verified Citizen responder.",
  submitLabel = "Register",
}) {
  const { t } = useI18n();
  const [googleEmail, setGoogleEmail] = useState(initialEmail);
  const [googleName, setGoogleName] = useState(initialName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setGoogleEmail(initialEmail);
      setGoogleName(initialName);
      setError("");
    }
  }, [isOpen, initialEmail, initialName]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const targetEmail = googleEmail.trim().toLowerCase();
    if (!targetEmail || !EMAIL_REGEX.test(targetEmail)) {
      setError(t("auth.err_email"));
      return;
    }

    setLoading(true);
    try {
      await onSubmitGoogle({
        email: targetEmail,
        full_name: googleName.trim() || undefined,
      });
    } catch (err) {
      setError(err?.message || "Google authentication failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <GoogleLogoIcon />
            </div>
            <h3
              id="google-modal-title"
              className="text-sm font-bold text-slate-900 dark:text-white"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 p-2 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
          {description}
        </p>

        {error && (
          <div
            role="alert"
            className="mb-3 p-2.5 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="google-auth-email"
              className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
            >
              Gmail Address
            </label>
            <input
              id="google-auth-email"
              type="email"
              required
              disabled={loading}
              value={googleEmail}
              onChange={(e) => setGoogleEmail(e.target.value)}
              placeholder="e.g. yourname@gmail.com"
              className={`${AUTH_INPUT_BASE} ${AUTH_INPUT_NORMAL} text-xs`}
            />
          </div>

          <div>
            <label
              htmlFor="google-auth-name"
              className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
            >
              Full Name (Optional)
            </label>
            <input
              id="google-auth-name"
              type="text"
              disabled={loading}
              value={googleName}
              onChange={(e) => setGoogleName(e.target.value)}
              placeholder="e.g. Anamika Limbu"
              className={`${AUTH_INPUT_BASE} ${AUTH_INPUT_NORMAL} text-xs`}
            />
          </div>

          <div className="pt-2 flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="w-1/2 min-h-[44px] py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-1/2 min-h-[44px] py-2 bg-gradient-brand hover:bg-gradient-brand-strong text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 disabled:opacity-70"
            >
              {loading ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>{submitLabel}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
