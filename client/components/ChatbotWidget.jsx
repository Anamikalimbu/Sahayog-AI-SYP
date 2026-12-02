"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import {
  MessageSquare,
  Sparkles,
  X,
  Send,
  Loader2,
  RefreshCw,
  Phone,
  AlertTriangle,
  ChevronDown,
  ExternalLink,
  Bot,
  User,
  Shield,
  HelpCircle,
} from "lucide-react";

export default function ChatbotWidget() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "welcome",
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
  const [showStarters, setShowStarters] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Load starter questions
  useEffect(() => {
    const fetchStarters = async () => {
      try {
        const res = await api.get("/chat/starters");
        if (Array.isArray(res)) setStarters(res);
        else if (Array.isArray(res?.data)) setStarters(res.data);
      } catch (err) {
        // Fallback starters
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
    setShowStarters(false);

    try {
      // Build conversation history payload
      const historyPayload = newMessages
        .filter((m) => m.id !== "welcome")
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
    setShowStarters(true);
  };

  // Simple Markdown renderer for bullet points, bolding, headings
  const renderFormattedText = (text) => {
    if (!text) return null;
    const lines = text.split("\n");

    return lines.map((line, idx) => {
      // Heading 3
      if (line.startsWith("### ")) {
        return (
          <h4 key={idx} className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-2 mb-1">
            {line.replace("### ", "")}
          </h4>
        );
      }
      // Bullet point
      if (line.startsWith("- ") || line.startsWith("* ")) {
        const bulletText = line.replace(/^[-*]\s+/, "");
        return (
          <li key={idx} className="ml-4 list-disc text-slate-700 dark:text-slate-300 leading-relaxed my-0.5">
            <span dangerouslySetInnerHTML={{ __html: formatInline(bulletText) }} />
          </li>
        );
      }
      // Numbered step
      if (/^\d+\.\s/.test(line)) {
        return (
          <div key={idx} className="ml-2 font-medium text-slate-800 dark:text-slate-200 leading-relaxed my-1">
            <span dangerouslySetInnerHTML={{ __html: formatInline(line) }} />
          </div>
        );
      }
      // Empty line
      if (!line.trim()) {
        return <div key={idx} className="h-1.5" />;
      }
      // Normal paragraph
      return (
        <p key={idx} className="leading-relaxed my-0.5 text-slate-700 dark:text-slate-300">
          <span dangerouslySetInnerHTML={{ __html: formatInline(line) }} />
        </p>
      );
    });
  };

  const formatInline = (str) => {
    return str
      .replace(/\*\*(.*?)\*\*/g, "<strong class='font-bold text-slate-900 dark:text-white'>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em class='italic text-slate-600 dark:text-slate-400'>$1</em>")
      .replace(/`([^`]+)`/g, "<code class='bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-1 py-0.5 rounded font-mono text-[11px]'>$1</code>");
  };

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-2">
          <button
            onClick={() => setIsOpen(true)}
            className="group flex items-center space-x-2.5 px-4 py-3 bg-gradient-to-br from-brand-600 to-brand-500 hover:from-brand-700 hover:to-brand-600 dark:hover:from-brand-500 dark:hover:to-brand-400 text-white rounded-full shadow-xl shadow-brand-600/30 border border-brand-400/40 transition-all transform hover:-translate-y-0.5 active:scale-95"
            aria-label="Open Sahayog AI Crisis Assistant"
          >
            <div className="relative">
              <Bot className="w-5 h-5 text-white" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-white animate-pulse" />
            </div>
            <span className="text-xs font-bold tracking-wide">
              AI Crisis Bot
            </span>
          </button>
        </div>
      )}

      {/* Chat Window Panel */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[420px] max-h-[640px] h-[85vh] sm:h-[600px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/90 dark:border-slate-800 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200 font-sans">
          {/* Header */}
          <div className="px-5 py-3.5 bg-gradient-to-r from-slate-900 via-slate-800 to-brand-950 text-white flex items-center justify-between shadow-md shrink-0">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-brand-500 flex items-center justify-center shadow-inner">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-bold tracking-tight">Sahayog Crisis AI</h3>
                  <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold rounded-md border border-emerald-500/30">
                    Online
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Nepal Crisis Intelligence • English & नेपाली
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 text-slate-300">
              <button
                onClick={handleReset}
                title="Restart conversation"
                className="p-1.5 hover:bg-white/10 rounded-lg transition"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-1.5 hover:bg-white/10 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Emergency Notice Ribbon */}
          <div className="px-3.5 py-1.5 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200/80 dark:border-amber-800/70 flex items-center justify-between text-[11px] text-amber-900 dark:text-amber-200 shrink-0">
            <div className="flex items-center space-x-1.5 font-medium">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>Life danger? Dial Nepal Police <strong>100</strong> / Ambulance <strong>102</strong></span>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs bg-slate-50/50 dark:bg-slate-950/60">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex items-start space-x-2.5 ${
                    isUser ? "flex-row-reverse space-x-reverse" : "flex-row"
                  }`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs ${
                      isUser
                        ? "bg-brand-600 text-white"
                        : "bg-gradient-to-br from-brand-600 to-brand-500 text-white shadow-xs"
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  {/* Bubble */}
                  <div className={`max-w-[85%] space-y-2`}>
                    <div
                      className={`p-3.5 rounded-2xl shadow-xs leading-relaxed ${
                        isUser
                          ? "bg-brand-600 text-white rounded-tr-none"
                          : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        renderFormattedText(msg.content)
                      )}
                    </div>

                    {/* Emergency Contacts Chips */}
                    {!isUser && msg.emergency_contacts?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.emergency_contacts.map((c, i) => (
                          <a
                            key={i}
                            href={`tel:${c.number}`}
                            className="inline-flex items-center space-x-1 px-2.5 py-1 bg-red-50 dark:bg-red-950/70 hover:bg-red-100 dark:hover:bg-red-900/70 text-red-700 dark:text-red-300 text-[11px] font-bold rounded-lg border border-red-200 dark:border-red-800 transition"
                          >
                            <Phone className="w-3 h-3 text-red-600 dark:text-red-400" />
                            <span>{c.name}: {c.number}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Suggested Action Buttons */}
                    {!isUser && msg.suggested_actions?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.suggested_actions.map((act, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              router.push(act.url);
                              setIsOpen(false);
                            }}
                            className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-brand-50 dark:bg-brand-950/70 hover:bg-brand-100 dark:hover:bg-brand-900/70 text-brand-700 dark:text-brand-300 text-[11px] font-semibold rounded-lg border border-brand-200 dark:border-brand-800 transition shadow-2xs"
                          >
                            <span>{act.label}</span>
                            <ExternalLink className="w-3 h-3 text-brand-600 dark:text-brand-400 ml-0.5" />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Timestamp */}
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

            {/* Loading Indicator */}
            {loading && (
              <div className="flex items-start space-x-2.5">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-600 to-brand-500 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-none shadow-xs flex items-center space-x-2 text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600 dark:text-brand-400" />
                  <span className="text-[11px] font-medium">Analyzing crisis query & guidelines...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Starters Bar */}
          {showStarters && starters.length > 0 && (
            <div className="px-3.5 py-2 bg-slate-100/70 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 overflow-x-auto shrink-0 flex items-center space-x-1.5 no-scrollbar">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider shrink-0 mr-1">
                Suggested:
              </span>
              {starters.slice(0, 5).map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(s.text)}
                  className="shrink-0 px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-brand-50 dark:hover:bg-brand-950/60 text-slate-700 dark:text-slate-200 hover:text-brand-700 dark:hover:text-brand-300 border border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700 rounded-full text-[11px] transition shadow-2xs flex items-center space-x-1"
                >
                  <span>{s.icon || "💡"}</span>
                  <span className="truncate max-w-[170px]">{s.text}</span>
                </button>
              ))}
            </div>
          )}

          {/* Input Box Footer */}
          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center space-x-2"
            >
              <input
                type="text"
                placeholder="Ask crisis safety, contacts, report steps (English/नेपाली)..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white dark:focus:bg-slate-900 transition"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="w-9 h-9 rounded-xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 disabled:opacity-40 text-white flex items-center justify-center shadow-xs transition shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
            <div className="flex items-center justify-between mt-1.5 px-1 text-[10px] text-slate-500 dark:text-slate-400">
              <span>Sahayog AI Assistant • Bilingual NLP</span>
              <button
                type="button"
                onClick={() => setShowStarters(!showStarters)}
                className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
              >
                {showStarters ? "Hide Prompts" : "Show Prompts"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
