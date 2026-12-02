"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  HeartHandshake,
  TrendingUp,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownLeft,
  Users,
  Building,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle2,
  Filter,
  Eye,
  FileSpreadsheet,
  Globe,
  Sparkles,
} from "lucide-react";
import {
  getPublicFundSummary,
  getPublicFundCampaigns,
  getPublicRecentDonations,
  getPublicFundLedger,
  formatNPR,
} from "@/lib/fund";
import { useI18n } from "@/lib/i18n";

export default function PublicFundPortalPage() {
  const { locale } = useI18n();

  // State
  const [summary, setSummary] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [recentDonations, setRecentDonations] = useState([]);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("ledger"); // 'ledger' | 'campaigns' | 'recent'
  const [ledgerPage, setLedgerPage] = useState(1);

  async function loadData(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    try {
      const [sumData, campData, recentData, ledgerData] = await Promise.all([
        getPublicFundSummary(selectedCampaign),
        getPublicFundCampaigns(),
        getPublicRecentDonations(15, selectedCampaign),
        getPublicFundLedger(ledgerPage, 25, selectedCampaign),
      ]);
      setSummary(sumData);
      setCampaigns(campData);
      setRecentDonations(recentData);
      setLedgerEntries(ledgerData);
    } catch (err) {
      console.error("Failed to load fund data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadData();

    // Setup live SSE stream with 10s fallback polling
    const sseUrl = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/public/fund/stream`;
    let eventSource = null;

    try {
      eventSource = new EventSource(sseUrl);
      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.event === "summary_update" || parsed.event === "donation_succeeded") {
            loadData();
          }
        } catch (e) {
          // ignore keepalive pings
        }
      };
      eventSource.onerror = () => {
        if (eventSource) eventSource.close();
      };
    } catch (e) {
      console.warn("SSE not available, falling back to interval polling");
    }

    // Interval fallback polling (10s)
    const interval = setInterval(() => {
      loadData(false);
    }, 10000);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(interval);
    };
  }, [selectedCampaign, ledgerPage]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20">
      {/* Top Banner: Transparency & Prototype notice */}
      {summary?.demo_mode && (
        <div className="bg-amber-500/10 border-b border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300 px-4 py-2 text-xs font-semibold flex items-center justify-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
          <span>
            {locale === "ne"
              ? "प्रदर्शन मोड (Prototype Mode): कुनै वास्तविक रकम काटिँदैन। सम्पूर्ण भुक्तानी गेटवे परीक्षण मोडमा छन्।"
              : "Demo Mode: No real money is charged. Gateways run in sandbox/test mode with append-only ledger audit."}
          </span>
        </div>
      )}

      {/* Hero Header */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white pt-10 pb-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-500/20 border border-brand-400/30 text-brand-300 text-xs font-bold mb-3">
                <ShieldCheck className="w-4 h-4 text-brand-400" />
                <span>
                  {locale === "ne" ? "प्रत्यक्ष राहत कोष र पारदर्शी लेजर" : "Live Crisis Relief Fund & Public Ledger"}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
                {locale === "ne" ? "पारदर्शी विपद् राहत कोष" : "Crisis Relief Transparency Portal"}
              </h1>
              <p className="mt-2 text-slate-300 max-w-2xl text-sm sm:text-base">
                {locale === "ne"
                  ? "प्रत्येक रुपैयाँको हिसाब सार्वजनिक। डिजिटल भुक्तानी गेटवेबाट सिधै प्रभावित समुदायसम्म पारदर्शी रूपमा पुग्ने कोष।"
                  : "Every paisa accounted for. Real-time, immutable public ledger displaying verified donations and direct disaster relief disbursements across Nepal."}
              </p>
            </div>

            <div className="flex items-center space-x-3 shrink-0">
              <button
                onClick={() => loadData(true)}
                disabled={refreshing}
                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition shadow-xs"
                title="Refresh live fund telemetry"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-brand-400" : ""}`} />
                <span>{locale === "ne" ? "अद्यावधिक" : "Live Sync"}</span>
              </button>

              <Link
                href="/donate"
                className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-black text-sm shadow-lg shadow-brand-600/30 transition transform active:scale-95"
              >
                <HeartHandshake className="w-4 h-4" />
                <span>{locale === "ne" ? "राहत सहयोग गर्नुहोस्" : "Donate Now"}</span>
              </Link>
            </div>
          </div>

          {/* KPI Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
            {/* Total Raised */}
            <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/80 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>{locale === "ne" ? "कुल संकलित रकम" : "Total Verified Raised"}</span>
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-tight">
                {summary ? formatNPR(summary.total_raised_paisa) : "..."}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>{summary?.donors_count || 0} {locale === "ne" ? "दाताहरू" : "Generous Donors"}</span>
                <span className="text-emerald-400 font-bold">100% Verified</span>
              </div>
            </div>

            {/* Total Disbursed */}
            <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/80 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>{locale === "ne" ? "प्रभावित क्षेत्रमा खर्च" : "Disbursed for Relief"}</span>
                <div className="p-2 bg-red-500/20 text-red-400 rounded-xl">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-black text-red-400 font-mono tracking-tight">
                {summary ? formatNPR(summary.total_disbursed_paisa) : "..."}
              </div>
              <div className="mt-2 text-[11px] text-slate-400">
                <span>{locale === "ne" ? "उद्धार, खाद्यान्न र स्वास्थ्य सामग्री" : "Food, medical, rescue operations"}</span>
              </div>
            </div>

            {/* Remaining Live Balance */}
            <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/80 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>{locale === "ne" ? "हाल बाँकी मौज्दात" : "Current Emergency Balance"}</span>
                <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl sm:text-3xl font-black text-sky-300 font-mono tracking-tight">
                {summary ? formatNPR(summary.balance_paisa) : "..."}
              </div>
              <div className="mt-2 text-[11px] text-slate-400">
                <span>{locale === "ne" ? "तत्काल परिचालन योग्य रकम" : "Readily available for dispatch"}</span>
              </div>
            </div>

            {/* Goal Progress */}
            <div className="bg-slate-800/60 backdrop-blur-md border border-slate-700/80 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span>{locale === "ne" ? "राष्ट्रिय लक्ष्य प्रगति" : "National Goal Target"}</span>
                <span className="text-brand-400 font-black text-sm">{summary?.progress_pct || 0}%</span>
              </div>
              <div className="mt-3 w-full bg-slate-700 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-brand-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, summary?.progress_pct || 0)}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                <span>{locale === "ne" ? "लक्ष्य:" : "Goal:"} {summary ? formatNPR(summary.goal_paisa) : "..."}</span>
                <span className="text-slate-400">NPR Paisa Precision</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Navigation Tabs */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-2 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={() => setActiveTab("ledger")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center space-x-2 ${
                activeTab === "ledger"
                  ? "bg-brand-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{locale === "ne" ? "पारदर्शी लेजर (Ledger)" : "Transparency Ledger"}</span>
            </button>

            <button
              onClick={() => setActiveTab("campaigns")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center space-x-2 ${
                activeTab === "campaigns"
                  ? "bg-brand-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Building className="w-4 h-4" />
              <span>{locale === "ne" ? "सक्रिय अभियानहरू" : "Active Campaigns"}</span>
              <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-bold ${
                activeTab === "campaigns"
                  ? "bg-white/20 text-white"
                  : "bg-brand-100 dark:bg-brand-950/80 text-brand-800 dark:text-brand-300"
              }`}>
                {campaigns.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("recent")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center space-x-2 ${
                activeTab === "recent"
                  ? "bg-brand-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <HeartHandshake className="w-4 h-4" />
              <span>{locale === "ne" ? "पछिल्ला दानहरू" : "Recent Donations"}</span>
            </button>
          </div>

          {/* Campaign Filter Pill */}
          <div className="flex items-center space-x-2 text-xs font-semibold">
            <Filter className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
            <select
              value={selectedCampaign || ""}
              onChange={(e) => setSelectedCampaign(e.target.value || null)}
              className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
            >
              <option value="">{locale === "ne" ? "सबै अभियानहरू (All Campaigns)" : "All Relief Campaigns"}</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title_en}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* TAB 1: TRANSPARENCY LEDGER */}
        {activeTab === "ledger" && (
          <div className="mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-base">
                  {locale === "ne" ? "अपरिवर्तनीय सार्वजनिक लेजर (Append-Only Ledger)" : "Immutable Public Fund Ledger"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {locale === "ne"
                    ? "प्रत्येक आम्दानी र खर्चको अभिलेख। डाटाबेस ट्रिगरद्वारा सुरक्षित (UPDATE / DELETE निषेधित)।"
                    : "Single source of truth. Cryptographically protected at database level with zero UPDATE or DELETE allowed."}
                </p>
              </div>
              <div className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Audited Balance</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 uppercase font-bold tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-6 py-3.5">{locale === "ne" ? "मिति / समय" : "Date & Time"}</th>
                    <th className="px-6 py-3.5">{locale === "ne" ? "प्रकार" : "Type"}</th>
                    <th className="px-6 py-3.5">{locale === "ne" ? "अभियान" : "Campaign"}</th>
                    <th className="px-6 py-3.5">{locale === "ne" ? "विवरण / प्रयोजन" : "Purpose / Note"}</th>
                    <th className="px-6 py-3.5 text-right">{locale === "ne" ? "रकम (NPR)" : "Amount (NPR)"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ledgerEntries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                        {loading ? "Loading live ledger..." : "No ledger transactions recorded yet."}
                      </td>
                    </tr>
                  ) : (
                    ledgerEntries.map((entry) => {
                      const isCredit = entry.amount_paisa > 0;
                      return (
                        <tr key={entry.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-6 py-3.5 text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                            {new Date(entry.created_at).toLocaleString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="px-6 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                isCredit
                                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                  : "bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                              }`}
                            >
                              {isCredit ? (
                                <>
                                  <ArrowDownLeft className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                  <span>Donation</span>
                                </>
                              ) : (
                                <>
                                  <ArrowUpRight className="w-3 h-3 text-red-600 dark:text-red-400" />
                                  <span>{entry.category ? entry.category.toUpperCase() : "Disbursement"}</span>
                                </>
                              )}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {entry.campaign_title || "General Relief"}
                          </td>
                          <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400 max-w-md truncate">
                            {entry.disbursement_purpose || entry.note || (entry.donation_reference ? `Donation Ref: ${entry.donation_reference}` : "Relief transaction")}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono font-bold whitespace-nowrap">
                            <span className={isCredit ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>
                              {isCredit ? "+" : "-"}
                              {formatNPR(Math.abs(entry.amount_paisa))}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Showing Page {ledgerPage}</span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setLedgerPage((p) => Math.max(1, p - 1))}
                  disabled={ledgerPage === 1}
                  className="px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg font-bold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Previous
                </button>
                <button
                  onClick={() => setLedgerPage((p) => p + 1)}
                  disabled={ledgerEntries.length < 25}
                  className="px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg font-bold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ACTIVE CAMPAIGNS */}
        {activeTab === "campaigns" && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {campaigns.map((camp) => (
              <div
                key={camp.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    {camp.is_default && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                        DEFAULT RESERVE
                      </span>
                    )}
                    {camp.district && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {camp.district}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 uppercase">
                      {camp.status}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
                    {locale === "ne" && camp.title_ne ? camp.title_ne : camp.title_en}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                    {locale === "ne" && camp.description_ne ? camp.description_ne : camp.description_en}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Progress</span>
                    <span className="font-extrabold text-brand-700 dark:text-brand-400">{camp.progress_pct || 0}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-brand-600 h-full rounded-full"
                      style={{ width: `${Math.min(100, camp.progress_pct || 0)}%` }}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs font-mono">
                    <div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 uppercase">Raised</div>
                      <div className="font-black text-emerald-600 dark:text-emerald-400">{formatNPR(camp.raised_paisa)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 uppercase">Goal</div>
                      <div className="font-bold text-slate-700 dark:text-slate-300">{formatNPR(camp.goal_paisa)}</div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <Link
                      href={`/donate?campaign=${camp.slug}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold flex items-center justify-center space-x-2 transition shadow-xs"
                    >
                      <HeartHandshake className="w-4 h-4" />
                      <span>{locale === "ne" ? "यस कोषमा सहयोग गर्नुहोस्" : "Support This Campaign"}</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: RECENT DONATIONS FEED */}
        {activeTab === "recent" && (
          <div className="mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                {locale === "ne" ? "पछिल्ला प्रमाणित दानहरू" : "Live Donor Contributions"}
              </h3>
              <span className="text-xs text-slate-400 dark:text-slate-500">Verified through Nepal Digital Gateways</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentDonations.map((d) => (
                <div
                  key={d.reference}
                  className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 hover:bg-white dark:hover:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{d.display_name}</span>
                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                      {formatNPR(d.amount_paisa)}
                    </span>
                  </div>
                  <div className="text-[11px] text-brand-700 dark:text-brand-400 font-semibold mt-1 truncate">
                    {d.campaign_title}
                  </div>
                  {d.donor_message && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 italic mt-2 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                      &ldquo;{d.donor_message}&rdquo;
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                    <span>{d.reference}</span>
                    <span>{new Date(d.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
