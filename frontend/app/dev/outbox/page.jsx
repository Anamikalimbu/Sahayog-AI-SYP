"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Mail,
  Trash2,
  RefreshCw,
  ExternalLink,
  ArrowLeft,
  Clock,
  ShieldAlert,
  Send,
} from "lucide-react";

export default function DevOutboxPage() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const fetchOutbox = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/dev/outbox");
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch {
      setMessages([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOutbox();
  }, [fetchOutbox]);

  const handleClear = async () => {
    try {
      await fetch("/dev/outbox/clear", { method: "POST" });
      setMessages([]);
      setNotice("Development email outbox cleared.");
      setTimeout(() => setNotice(""), 3000);
    } catch {}
  };

  // Helper to extract links from email body text
  const extractUrls = (text) => {
    if (!text) return [];
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.match(urlRegex) || [];
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between font-sans">
      <header className="border-b border-slate-800 bg-slate-950/80 px-4 sm:px-8 py-4 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">
                Development Transactional Email Outbox
              </h1>
              <p className="text-[11px] text-slate-400 font-mono">
                Inspect simulated password resets, invite links, and notifications
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchOutbox}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleClear}
            className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/60 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Outbox</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 w-full flex-1 space-y-4">
        {notice && (
          <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-xs rounded-xl">
            {notice}
          </div>
        )}

        <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl text-xs text-amber-300/90 flex items-start gap-2.5">
          <Clock className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
          <span>
            <strong>Local Dev Simulator:</strong> In development mode, transactional emails (invitations, password resets, volunteer notices) are printed to the console and stored here so you can test complete end-to-end user journeys without an external SMTP server.
          </span>
        </div>

        {isLoading ? (
          <div className="py-20 text-center text-slate-500 text-sm">
            Loading simulated emails...
          </div>
        ) : messages.length === 0 ? (
          <div className="py-24 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-500 flex items-center justify-center mx-auto">
              <Mail className="w-6 h-6" />
            </div>
            <p className="text-sm text-slate-400 font-medium">Outbox is currently empty</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Trigger a password reset at <Link href="/forgot-password" className="text-crimson-400 underline">/forgot-password</Link> or send an invitation from the Admin Panel to view messages here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => {
              const urls = extractUrls(msg.text);
              return (
                <div
                  key={msg.id}
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800/80 gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-400">To:</span>
                        <span className="text-sm font-bold text-white font-mono">{msg.to}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-amber-400 mt-1">
                        {msg.subject}
                      </h3>
                    </div>

                    <span className="text-[11px] font-mono text-slate-500">
                      {new Date(msg.sent_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-xl font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed border border-slate-800">
                    {msg.text}
                  </div>

                  {urls.length > 0 && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-400">
                        Action Links:
                      </span>
                      {urls.map((u, i) => (
                        <a
                          key={i}
                          href={u}
                          className="px-3 py-1 bg-crimson-600 hover:bg-crimson-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
                        >
                          <span>Open Link</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        Sahayog AI • Development Email Inspection
      </footer>
    </div>
  );
}
