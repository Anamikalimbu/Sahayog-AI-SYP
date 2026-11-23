"use client";

import React, { useState } from "react";
import { useI18n } from "@/lib/i18n";
import api from "@/lib/api";
import { contactFormSchema } from "@/lib/schemas/public";
import { Send, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function ContactForm() {
  const { t } = useI18n();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState(""); // hidden spam trap

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: '' }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFeedback(null);

    const validation = contactFormSchema.safeParse({
      name,
      email,
      message,
      honeypot: honeypot || undefined,
    });

    if (!validation.success) {
      const fieldErrors = {};
      validation.error.errors.forEach((err) => {
        fieldErrors[err.path[0]] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post("/public/contact", {
        name,
        email,
        message,
        honeypot: honeypot || undefined,
      });

      setFeedback({
        type: "success",
        text: res?.message || t("landing.contact_success"),
      });
      setName("");
      setEmail("");
      setMessage("");
      setHoneypot("");
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to submit message. Please try again later.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl flex items-start space-x-2 text-xs font-semibold ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
              : "bg-red-50 text-red-900 border border-red-200"
          }`}
          role="status"
          aria-live="polite"
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Honeypot hidden input for anti-spam bots */}
      <div style={{ display: "none" }} aria-hidden="true">
        <label htmlFor="hp_field">Do not fill this field</label>
        <input
          id="hp_field"
          type="text"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      {/* Name and Email side-by-side or stacked on mobile matching wireframe */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="contact_name" className="sr-only">
            {t("landing.contact_name")}
          </label>
          <input
            id="contact_name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("landing.contact_name") + " *"}
            disabled={submitting}
            className={`w-full px-4 py-2.5 rounded-xl border text-xs bg-slate-900/60 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition ${
              errors.name ? "border-red-500" : "border-slate-700"
            }`}
          />
          {errors.name && (
            <p className="text-[11px] text-red-400 mt-1 font-medium">{errors.name}</p>
          )}
        </div>

        <div>
          <label htmlFor="contact_email" className="sr-only">
            {t("landing.contact_email")}
          </label>
          <input
            id="contact_email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("landing.contact_email") + " *"}
            disabled={submitting}
            className={`w-full px-4 py-2.5 rounded-xl border text-xs bg-slate-900/60 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition ${
              errors.email ? "border-red-500" : "border-slate-700"
            }`}
          />
          {errors.email && (
            <p className="text-[11px] text-red-400 mt-1 font-medium">{errors.email}</p>
          )}
        </div>
      </div>

      {/* Message Textarea */}
      <div>
        <label htmlFor="contact_msg" className="sr-only">
          {t("landing.contact_message")}
        </label>
        <textarea
          id="contact_msg"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("landing.contact_message") + " *"}
          disabled={submitting}
          className={`w-full px-4 py-2.5 rounded-xl border text-xs bg-slate-900/60 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition resize-none ${
            errors.message ? "border-red-500" : "border-slate-700"
          }`}
        />
        {errors.message && (
          <p className="text-[11px] text-red-400 mt-1 font-medium">{errors.message}</p>
        )}
      </div>

      {/* Submit Button matching wireframe "SEND" */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 active:bg-brand-700 text-white font-extrabold text-xs transition shadow-sm flex items-center justify-center space-x-2 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand-500"
      >
        {submitting ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{t("landing.contact_sending")}</span>
          </>
        ) : (
          <>
            <span>{t("landing.contact_send_btn")}</span>
            <Send className="w-3.5 h-3.5" />
          </>
        )}
      </button>
    </form>
  );
}
