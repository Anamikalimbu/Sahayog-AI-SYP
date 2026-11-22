"use client";

import React, { useState } from "react";
import { Mail, Send, CheckCircle2, AlertCircle, PhoneCall, Building2, MapPin } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function ContactSection() {
  const { t } = useI18n();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
    website_url: "", // Honeypot field
  });
  const [status, setStatus] = useState({ state: "idle", message: "" });

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ state: "submitting", message: "" });

    try {
      const res = await fetch("/api/v1/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || data.error?.message || "Failed to deliver message.");
      }

      setStatus({
        state: "success",
        message: data.message || t("contact.success"),
      });
      setFormData({ name: "", email: "", message: "", website_url: "" });
    } catch (err) {
      setStatus({
        state: "error",
        message: err.message || "Unable to send message. Please try again later.",
      });
    }
  };

  return (
    <section id="contact" className="scroll-mt-20">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Info Column */}
          <div className="space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-crimson-600 bg-crimson-50 px-2.5 py-1 rounded-full border border-crimson-200">
                Get In Touch
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-3">
                {t("contact.title")}
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Reach out for humanitarian partnership, system integration, academic inquiries, or feedback.
              </p>
            </div>

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
              <PhoneCall className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <span className="font-bold">Life-Threatening Emergency?</span> Do not wait for a contact reply. Dial official national dispatch lines immediately: Nepal Police (100), Fire (101), or Ambulance (102).
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-600">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-slate-900">Project Development Center</div>
                  <div className="text-xs text-slate-500">Itahari International College, Sunsari, Nepal</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-medium text-slate-900">Academic & Project Email</div>
                  <div className="text-xs text-slate-500">sahayog-ai@iic.edu.np</div>
                </div>
              </div>
            </div>
          </div>

          {/* Form Column */}
          <div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Status messages */}
              {status.state === "success" && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-3 text-xs">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Message Sent: </span>
                    {status.message}
                  </div>
                </div>
              )}

              {status.state === "error" && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-xs">
                  <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Error: </span>
                    {status.message}
                  </div>
                </div>
              )}

              {/* Honeypot Field - Hidden from humans */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website_url">Website URL (leave blank)</label>
                <input
                  type="text"
                  id="website_url"
                  name="website_url"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.website_url}
                  onChange={handleChange}
                />
              </div>

              <div>
                <label htmlFor="contact_name" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t("contact.name_label")} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  id="contact_name"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Ramesh Thapa"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition"
                />
              </div>

              <div>
                <label htmlFor="contact_email" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t("contact.email_label")} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  id="contact_email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition"
                />
              </div>

              <div>
                <label htmlFor="contact_message" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t("contact.message_label")} <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="contact_message"
                  name="message"
                  required
                  rows={4}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="How can Sahayog AI help your organization or district?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition"
                />
              </div>

              <button
                type="submit"
                disabled={status.state === "submitting"}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition shadow-sm disabled:opacity-50"
              >
                {status.state === "submitting" ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>{t("contact.sending")}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{t("contact.send_button")}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
