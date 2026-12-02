"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api";
import {
  Bot,
  User,
  Sparkles,
  Send,
  Loader2,
  RefreshCw,
  Phone,
  AlertTriangle,
  ExternalLink,
  Shield,
  HelpCircle,
  MapPin,
  Clock,
} from "lucide-react";

export default function ChatPage() {
  const router = useRouter();
  const [messages, setMessages] = useState([
    {
      id: "welcome-full",
      role: "assistant",
      content:
        "### 🙏 Namaste! I am the Sahayog Crisis AI Assistant.\n\nI provide real-time survival guidance, Nepal emergency contacts, incident status updates, and platform navigation in English and नेपाली.\n\nHow can I help you stay safe today?",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      suggested_actions: [
        { label: "🚨 Report a Crisis Now", url: "/citizen/report" },
        { label: "🔍 Track Incident Status", url: "/citizen/track" },
        { label: "❤️ Emergency Relief Fund", url: "/fund" },
      ],
      emergency_contacts: [
        { name: "Nepal Police", number: "100" },
        { name: "Ambulance", number: "102" },
      ],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [starters, setStarters] = useState([]);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const fetchStarters = async () => {
      try {
        const res = await api.get("/chat/starters");
        if (Array.isArray(res)) setStarters(res);
        else if (Array.isArray(res?.data)) setStarters(res.data);
      } catch (err) {
        setStarters([
          { text: "What to do during rising floodwaters?", icon: "🌊" },
          { text: "Landslide warning signs in the hills", icon: "⛰️" },
          { text: "Nepal emergency phone numbers", icon: "📞" },
          { text: "How do I file an incident report?", icon: "🚨" },
          { text: "बाढी आउँदा ज्यान कसरी जोगाउने?", icon: "🇳🇵" },
        ]);
      }
    };
    fetchStarters();
  }, []);

  const handleSend = async (textToSend) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: "user",
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const historyPayload = newMessages
        .filter((m) => m.id !== "welcome-full")
        .slice(-6)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await api.post("/chat", {
        message: query,
        history: historyPayload,
      });

      const data = res.data || res;
      const aiMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.reply || "I am processing your query. Please prioritize life safety.",
        suggested_actions: data.suggested_actions || [],
        emergency_contacts: data.emergency_contacts || [],
        model_used: data.model_used,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          "⚠️ I encountered an issue connecting to the emergency assistant service. If this is a life-threatening crisis, please dial **Nepal Police (100)** or **Ambulance (102)** immediately.",
        emergency_contacts: [
          { name: "Nepal Police", number: "100" },
          { name: "Ambulance", number: "102" },
        ],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleReset = () => {
    setMessages([
      {
        id: "welcome-reset",
        role: "assistant",
        content:
          "### 🔄 Chat Reset\n\nI am ready for a fresh inquiry. How can I assist you with crisis safety or platform services in Nepal?",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        suggested_actions: [
          { label: "🚨 Report a Crisis Now", url: "/citizen/report" },
          { label: "🔍 Track Incident Status", url: "/citizen/track" },
          { label: "❤️ Emergency Relief Fund", url: "/fund" },
        ],
        emergency_contacts: [
          { name: "Nepal Police", number: "100" },
          { name: "Ambulance", number: "102" },
        ],
      },
    ]);
  };

  const formatInline = (str) => {
    return str
      .replace(/\*\*(.*?)\*\*/g, "<strong class='font-bold text-slate-900 dark:text-slate-100'>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em class='italic text-slate-600 dark:text-slate-400'>$1</em>")
      .replace(/`([^`]+)`/g, "<code class='bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-1 py-0.5 rounded font-mono text-xs'>$1</code>");
  };

  const renderFormattedText = (text) => {
    if (!text) return null;
    const lines = text.split("\n");

    return lines.map((line, idx) => {
      if (line.startsWith("### ")) {
        return (
          <h4 key={idx} className="font-bold text-slate-900 dark:text-slate-100 text-base mt-2 mb-1.5">
            {line.replace("### ", "")}
          </h4>
        );
      }
      if (line.startsWith("- ") || line.startsWith("* ")) {
        const bulletText = line.replace(/^[-*]\s+/, "");
        return (
          <li key={idx} className="ml-5 list-disc text-slate-700 dark:text-slate-300 leading-relaxed my-1 text-sm">
            <span dangerouslySetInnerHTML={{ __html: formatInline(bulletText) }} />
          </li>
        );
      }
      if (/^\d+\.\s/.test(line)) {
        return (
          <div key={idx} className="ml-3 font-medium text-slate-800 dark:text-slate-200 leading-relaxed my-1.5 text-sm">
            <span dangerouslySetInnerHTML={{ __html: formatInline(line) }} />
          </div>
        );
      }
      if (!line.trim()) {
        return <div key={idx} className="h-2" />;
      }
      return (
        <p key={idx} className="leading-relaxed my-1 text-slate-700 dark:text-slate-300 text-sm">
          <span dangerouslySetInnerHTML={{ __html: formatInline(line) }} />
        </p>
      );
    });
  };

  return (
    <AppLayout
      allowedRoles={["citizen", "volunteer", "coordinator", "admin"]}
      title="Sahayog AI Crisis Assistant"
    >
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Header Hero Banner */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white p-6 rounded-3xl shadow-md border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 flex items-center justify-center shadow-inner shrink-0">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2.5">
                <h1 className="text-xl font-bold tracking-tight">Sahayog Crisis AI</h1>
                <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 text-xs font-bold rounded-full border border-emerald-500/40">
                  Online 24/7
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Bilingual Disaster Guidance, Official Emergency Hotlines & Incident Intelligence (English / नेपाली)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={handleReset}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Chat</span>
            </button>
            <a
              href="tel:100"
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Police 100</span>
            </a>
          </div>
        </div>

        {/* Emergency Disclaimer */}
        <div className="p-3.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-2xl flex items-center space-x-2.5 text-xs text-amber-900 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            <strong>Official Protocol Reminder:</strong> Sahayog AI coordinates community intelligence and does not replace official Nepal Armed Police or National Emergency Operations. In immediate peril, call <strong>100</strong> (Police) or <strong>102</strong> (Ambulance).
          </span>
        </div>

        {/* Chat Window Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col h-[650px] overflow-hidden">
          {/* Scrollable Conversation Stream */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50/40 dark:bg-slate-950/40">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex items-start space-x-3 ${
                    isUser ? "flex-row-reverse space-x-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center font-bold text-sm ${
                      isUser
                        ? "bg-brand-600 text-white"
                        : "bg-gradient-to-br from-brand-600 to-brand-500 text-white shadow-xs"
                    }`}
                  >
                    {isUser ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                  </div>

                  <div className={`max-w-[80%] space-y-2.5`}>
                    <div
                      className={`p-4 rounded-2xl shadow-xs leading-relaxed ${
                        isUser
                          ? "bg-brand-600 text-white rounded-tr-none text-sm"
                          : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        renderFormattedText(msg.content)
                      )}
                    </div>

                    {/* Contacts */}
                    {!isUser && msg.emergency_contacts?.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.emergency_contacts.map((c, i) => (
                          <a
                            key={i}
                            href={`tel:${c.number}`}
                            className="inline-flex items-center space-x-1 px-3 py-1 bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 text-xs font-bold rounded-xl border border-red-200 dark:border-red-800 transition"
                          >
                            <Phone className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                            <span>{c.name}: {c.number}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Actions */}
                    {!isUser && msg.suggested_actions?.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {msg.suggested_actions.map((act, i) => (
                          <button
                            key={i}
                            onClick={() => router.push(act.url)}
                            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/60 dark:hover:bg-brand-900/60 text-brand-800 dark:text-brand-300 text-xs font-semibold rounded-xl border border-brand-200 dark:border-brand-800 transition shadow-2xs"
                          >
                            <span>{act.label}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 ml-0.5" />
                          </button>
                        ))}
                      </div>
                    )}

                    <div
                      className={`text-[10px] text-slate-400 dark:text-slate-500 ${
                        isUser ? "text-right" : "text-left"
                      }`}
                    >
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start space-x-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-brand-500 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-none shadow-xs flex items-center space-x-2.5 text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-brand-600 dark:text-brand-400" />
                  <span className="text-xs font-medium">Retrieving crisis intelligence and safety SOPs...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Starters */}
          {starters.length > 0 && (
            <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center space-x-2 overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider shrink-0">
                Suggested Prompts:
              </span>
              {starters.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(s.text)}
                  className="shrink-0 px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-brand-50 dark:hover:bg-brand-950/60 text-slate-700 dark:text-slate-300 hover:text-brand-700 dark:hover:text-brand-300 border border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 rounded-full text-xs transition shadow-2xs flex items-center space-x-1.5 font-medium"
                >
                  <span>{s.icon || "💡"}</span>
                  <span className="truncate max-w-[200px]">{s.text}</span>
                </button>
              ))}
            </div>
          )}

          {/* Input Form */}
          <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center space-x-3"
            >
              <input
                type="text"
                placeholder="Ask crisis survival advice, emergency contacts, report tracking (English / नेपाली)..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="px-5 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 disabled:opacity-40 text-white font-bold text-sm flex items-center space-x-1.5 shadow-sm transition shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Send</span>
                    <Send className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
