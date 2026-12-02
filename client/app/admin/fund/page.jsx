"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Building,
  HeartHandshake,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Plus,
  Download,
  AlertTriangle,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Flag,
  RotateCcw,
  Sliders,
  DollarSign,
  Search,
} from "lucide-react";
import {
  getPublicFundSummary,
  getAdminCampaigns,
  createAdminCampaign,
  updateAdminCampaign,
  getAdminDonations,
  flagDonation,
  markDonationRefunded,
  recheckDonation,
  getDisbursements,
  proposeDisbursement,
  reviewDisbursement,
  getFundReconciliation,
  formatNPR,
  toPaisa,
} from "@/lib/fund";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export default function AdminFundManagementPage() {
  const { user } = useAuth();
  const { locale } = useI18n();

  // Active Tab
  const [activeTab, setActiveTab] = useState("donations"); // 'donations' | 'campaigns' | 'disbursements' | 'reconciliation'

  // Data state
  const [summary, setSummary] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [donations, setDonations] = useState([]);
  const [disbursements, setDisbursements] = useState([]);
  const [reconciliation, setReconciliation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  // Filters for donations
  const [donationStatusFilter, setDonationStatusFilter] = useState("");
  const [donationProviderFilter, setDonationProviderFilter] = useState("");

  // Modals
  const [showCreateCampaignModal, setShowCreateCampaignModal] = useState(false);
  const [showProposeDisbursementModal, setShowProposeDisbursementModal] = useState(false);

  // Form states
  const [campaignForm, setCampaignForm] = useState({
    slug: "",
    title_en: "",
    title_ne: "",
    description_en: "",
    description_ne: "",
    goal_rupees: 500000,
    district: "",
    is_default: false,
    status: "active",
  });

  const [disbursementForm, setDisbursementForm] = useState({
    campaign_id: "",
    amount_rupees: 50000,
    purpose: "",
    category: "water",
    recipient_description: "",
  });

  async function loadAllData() {
    setLoading(true);
    try {
      const [sumData, campData, donData, disbData, reconData] = await Promise.all([
        getPublicFundSummary(),
        getAdminCampaigns(),
        getAdminDonations({ status: donationStatusFilter, provider: donationProviderFilter }),
        getDisbursements(),
        getFundReconciliation().catch(() => null),
      ]);
      setSummary(sumData);
      setCampaigns(campData);
      setDonations(donData);
      setDisbursements(disbData);
      setReconciliation(reconData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData();
  }, [donationStatusFilter, donationProviderFilter]);

  // Actions
  async function handleFlag(id) {
    const reason = prompt("Enter reason for flagging this donation:");
    if (!reason) return;
    try {
      await flagDonation(id, reason);
      setStatusMessage("Donation flagged successfully.");
      loadAllData();
    } catch (e) {
      alert(e.message);
    }
  }

  async function handleRefund(id) {
    const reason = prompt("Enter reason for refunding this donation (writes compensating ledger entry):");
    if (!reason) return;
    try {
      await markDonationRefunded(id, reason);
      setStatusMessage("Donation marked refunded and ledger updated.");
      loadAllData();
    } catch (e) {
      alert(e.message);
    }
  }

  async function handleRecheck(id) {
    try {
      const res = await recheckDonation(id);
      alert(`Gateway Recheck Result: ${res.status} - ${res.message}`);
      loadAllData();
    } catch (e) {
      alert(e.message);
    }
  }

  async function handleReviewDisbursement(id, decision) {
    try {
      await reviewDisbursement(id, decision);
      setStatusMessage(`Disbursement successfully ${decision}.`);
      loadAllData();
    } catch (e) {
      alert(e.message);
    }
  }

  async function handleCreateCampaignSubmit(e) {
    e.preventDefault();
    setActionLoading(true);
    try {
      await createAdminCampaign({
        ...campaignForm,
        goal_paisa: toPaisa(campaignForm.goal_rupees),
      });
      setShowCreateCampaignModal(false);
      setStatusMessage("Campaign created successfully.");
      loadAllData();
    } catch (e) {
      alert(e.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleProposeDisbursementSubmit(e) {
    e.preventDefault();
    setActionLoading(true);
    try {
      await proposeDisbursement({
        campaign_id: disbursementForm.campaign_id,
        amount_paisa: toPaisa(disbursementForm.amount_rupees),
        purpose: disbursementForm.purpose,
        category: disbursementForm.category,
        recipient_description: disbursementForm.recipient_description,
      });
      setShowProposeDisbursementModal(false);
      setStatusMessage("Disbursement proposed successfully.");
      loadAllData();
    } catch (e) {
      alert(e.message);
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20">
      {/* Top Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white py-8 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin & Command Operations</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Relief Fund & Payment Administration
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Append-only ledger control, disbursement approvals with separation of duties, and reconciliation.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            {reconciliation && (
              <div
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center space-x-1.5 ${
                  reconciliation.is_balanced
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-red-500/10 border-red-500/30 text-red-300"
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>LEDGER AUDIT: {reconciliation.status}</span>
              </div>
            )}

            <button
              onClick={loadAllData}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Figures */}
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700">
            <div className="text-[11px] text-slate-400 font-medium">Total Verified Raised</div>
            <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
              {summary ? formatNPR(summary.total_raised_paisa) : "..."}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700">
            <div className="text-[11px] text-slate-400 font-medium">Total Paid Disbursements</div>
            <div className="text-2xl font-black text-red-400 font-mono mt-1">
              {summary ? formatNPR(summary.total_disbursed_paisa) : "..."}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700">
            <div className="text-[11px] text-slate-400 font-medium">Audited Fund Balance</div>
            <div className="text-2xl font-black text-sky-400 font-mono mt-1">
              {summary ? formatNPR(summary.balance_paisa) : "..."}
            </div>
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {statusMessage && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex justify-between items-center">
            <span>{statusMessage}</span>
            <button onClick={() => setStatusMessage(null)}>&times;</button>
          </div>
        )}

        {/* Tab Controls */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 gap-3">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab("donations")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === "donations"
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Donations & Ledger ({donations.length})
            </button>
            <button
              onClick={() => setActiveTab("campaigns")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === "campaigns"
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Campaigns ({campaigns.length})
            </button>
            <button
              onClick={() => setActiveTab("disbursements")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === "disbursements"
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Disbursements ({disbursements.length})
            </button>
            <button
              onClick={() => setActiveTab("reconciliation")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === "reconciliation"
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Reconciliation Audit
            </button>
          </div>

          <div className="flex items-center space-x-2">
            {activeTab === "donations" && (
              <a
                href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/admin/donations?format=csv`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center space-x-1.5 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </a>
            )}
            {activeTab === "campaigns" && (
              <button
                onClick={() => setShowCreateCampaignModal(true)}
                className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-xs transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Campaign</span>
              </button>
            )}
            {activeTab === "disbursements" && (
              <button
                onClick={() => {
                  if (campaigns.length > 0) {
                    setDisbursementForm((f) => ({ ...f, campaign_id: campaigns[0].id }));
                  }
                  setShowProposeDisbursementModal(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold flex items-center space-x-1.5 shadow-xs transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Propose Disbursement</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: DONATIONS TABLE */}
        {activeTab === "donations" && (
          <div className="mt-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {/* Filters */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold text-slate-600 dark:text-slate-300">Filters:</span>
              <select
                value={donationStatusFilter}
                onChange={(e) => setDonationStatusFilter(e.target.value)}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-800 dark:text-slate-100"
              >
                <option value="">All Statuses</option>
                <option value="succeeded">Succeeded</option>
                <option value="pending">Pending</option>
                <option value="initiated">Initiated</option>
                <option value="flagged">Flagged</option>
                <option value="refunded">Refunded</option>
                <option value="failed">Failed</option>
              </select>

              <select
                value={donationProviderFilter}
                onChange={(e) => setDonationProviderFilter(e.target.value)}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-800 dark:text-slate-100"
              >
                <option value="">All Providers</option>
                <option value="esewa">eSewa</option>
                <option value="khalti">Khalti</option>
                <option value="mock">Mock</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Donor</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Gateway</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {donations.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">{d.reference}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                        {new Date(d.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800 dark:text-slate-100">{d.donor_name}</div>
                        {d.donor_email && <div className="text-[10px] text-slate-400 dark:text-slate-500">{d.donor_email}</div>}
                      </td>
                      <td className="px-4 py-3 font-mono font-black text-emerald-600 dark:text-emerald-400">
                        {formatNPR(d.amount_paisa)}
                      </td>
                      <td className="px-4 py-3 uppercase font-bold text-slate-700 dark:text-slate-300">{d.provider}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            d.status === "succeeded"
                              ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                              : d.status === "flagged"
                              ? "bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                              : d.status === "refunded"
                              ? "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        {d.status === "succeeded" && (
                          <button
                            onClick={() => handleRefund(d.id)}
                            className="px-2 py-1 bg-amber-50 dark:bg-amber-950/70 hover:bg-amber-100 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-300 font-bold rounded text-[10px] border border-amber-200 dark:border-amber-800"
                            title="Refund donation with compensating ledger entry"
                          >
                            Refund
                          </button>
                        )}
                        {d.status !== "flagged" && (
                          <button
                            onClick={() => handleFlag(d.id)}
                            className="px-2 py-1 bg-red-50 dark:bg-red-950/70 hover:bg-red-100 dark:hover:bg-red-900 text-red-700 dark:text-red-300 font-bold rounded text-[10px] border border-red-200 dark:border-red-800"
                            title="Flag suspicious"
                          >
                            Flag
                          </button>
                        )}
                        <button
                          onClick={() => handleRecheck(d.id)}
                          className="px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded text-[10px]"
                          title="Re-verify with gateway"
                        >
                          Recheck
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: CAMPAIGNS */}
        {activeTab === "campaigns" && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {campaigns.map((c) => (
              <div key={c.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase">
                    {c.status}
                  </span>
                  {c.is_default && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300">
                      DEFAULT
                    </span>
                  )}
                </div>
                <h3 className="font-extrabold text-slate-900 dark:text-slate-100 mt-2">{c.title_en}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{c.description_en}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-mono space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400 dark:text-slate-500">Raised:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatNPR(c.raised_paisa)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 dark:text-slate-500">Disbursed:</span>
                    <span className="font-bold text-red-600 dark:text-red-400">{formatNPR(c.disbursed_paisa)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 dark:text-slate-500">Goal:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{formatNPR(c.goal_paisa)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: DISBURSEMENTS WORKFLOW */}
        {activeTab === "disbursements" && (
          <div className="mt-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">Relief Spending & Approvals</h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Separation of duties enforced: Proposer cannot approve their own disbursement.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase">
                  <tr>
                    <th className="px-4 py-3">Purpose</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Campaign</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Proposed By</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {disbursements.map((disb) => (
                    <tr key={disb.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100 max-w-xs">{disb.purpose}</td>
                      <td className="px-4 py-3 uppercase text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        {disb.category}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{disb.campaign_title}</td>
                      <td className="px-4 py-3 font-mono font-black text-red-600 dark:text-red-400">
                        {formatNPR(disb.amount_paisa)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            disb.status === "paid"
                              ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                              : disb.status === "proposed"
                              ? "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {disb.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{disb.proposed_by_name || "Staff"}</td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        {disb.status === "proposed" && (
                          <>
                            <button
                              onClick={() => handleReviewDisbursement(disb.id, "paid")}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[11px]"
                            >
                              Approve & Pay
                            </button>
                            <button
                              onClick={() => handleReviewDisbursement(disb.id, "rejected")}
                              className="px-2.5 py-1 bg-red-50 dark:bg-red-950/70 hover:bg-red-100 dark:hover:bg-red-900 text-red-700 dark:text-red-300 font-bold rounded text-[11px]"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {disb.receipt_file_path && (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">Receipt Attached</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: RECONCILIATION AUDIT */}
        {activeTab === "reconciliation" && reconciliation && (
          <div className="mt-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-black text-base text-slate-900 dark:text-slate-100">
                  Append-Only Ledger Mathematical Consistency Audit
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Inspected at {new Date(reconciliation.inspected_at).toLocaleString()}
                </p>
              </div>
              <div
                className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                  reconciliation.is_balanced
                    ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                    : "bg-red-100 dark:bg-red-950/70 text-red-800 dark:text-red-300"
                }`}
              >
                {reconciliation.status}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="text-slate-500 dark:text-slate-400 font-bold uppercase text-[10px]">1. Append-Only Ledger Totals</div>
                <div className="flex justify-between">
                  <span>Ledger Net Balance:</span>
                  <span className="font-black text-slate-900 dark:text-slate-100">{formatNPR(reconciliation.ledger_balance_paisa)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Ledger Verified Raised:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">{formatNPR(reconciliation.ledger_raised_paisa)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Ledger Paid Disbursed:</span>
                  <span className="text-red-600 dark:text-red-400 font-bold">{formatNPR(reconciliation.ledger_disbursed_paisa)}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="text-slate-500 dark:text-slate-400 font-bold uppercase text-[10px]">2. Source Tables Totals</div>
                <div className="flex justify-between">
                  <span>Succeeded Donations Sum:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">{formatNPR(reconciliation.donations_succeeded_sum_paisa)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Paid Disbursements Sum:</span>
                  <span className="text-red-600 dark:text-red-400 font-bold">{formatNPR(reconciliation.disbursements_paid_sum_paisa)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span className="font-bold">Calculated Balance:</span>
                  <span className="font-black text-slate-900 dark:text-slate-100">{formatNPR(reconciliation.calculated_balance_paisa)}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white font-mono text-xs flex justify-between items-center border border-slate-800">
              <span>Discrepancy Difference:</span>
              <span className={`text-base font-black ${reconciliation.difference_paisa === 0 ? "text-emerald-400" : "text-red-400"}`}>
                {formatNPR(reconciliation.difference_paisa)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* CREATE CAMPAIGN MODAL */}
      {showCreateCampaignModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCampaignSubmit}
            className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h3 className="font-black text-lg text-slate-900 dark:text-slate-100">Create Relief Campaign</h3>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Slug (URL identifier)</label>
              <input
                type="text"
                placeholder="e.g. terai-coldwave-aid"
                value={campaignForm.slug}
                onChange={(e) => setCampaignForm({ ...campaignForm, slug: e.target.value })}
                required
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Title (English)</label>
              <input
                type="text"
                placeholder="e.g. Terai Cold Wave Emergency Blanket Drive"
                value={campaignForm.title_en}
                onChange={(e) => setCampaignForm({ ...campaignForm, title_en: e.target.value })}
                required
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Title (Nepali)</label>
              <input
                type="text"
                placeholder="तराई शितलहर आपतकालीन कम्बल राहत कोष"
                value={campaignForm.title_ne}
                onChange={(e) => setCampaignForm({ ...campaignForm, title_ne: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Goal (NPR)</label>
              <input
                type="number"
                value={campaignForm.goal_rupees}
                onChange={(e) => setCampaignForm({ ...campaignForm, goal_rupees: parseInt(e.target.value, 10) })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">District</label>
              <input
                type="text"
                placeholder="e.g. Rautahat"
                value={campaignForm.district}
                onChange={(e) => setCampaignForm({ ...campaignForm, district: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowCreateCampaignModal(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-xs transition"
              >
                {actionLoading ? "Creating..." : "Save Campaign"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PROPOSE DISBURSEMENT MODAL */}
      {showProposeDisbursementModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleProposeDisbursementSubmit}
            className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h3 className="font-black text-lg text-slate-900 dark:text-slate-100">Propose Relief Disbursement</h3>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Campaign</label>
              <select
                value={disbursementForm.campaign_id}
                onChange={(e) => setDisbursementForm({ ...disbursementForm, campaign_id: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title_en} (Balance: {formatNPR(c.balance_paisa)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Amount (NPR)</label>
              <input
                type="number"
                value={disbursementForm.amount_rupees}
                onChange={(e) => setDisbursementForm({ ...disbursementForm, amount_rupees: parseInt(e.target.value, 10) })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Category</label>
              <select
                value={disbursementForm.category}
                onChange={(e) => setDisbursementForm({ ...disbursementForm, category: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="water">Water / Purification</option>
                <option value="food">Food Rations</option>
                <option value="medicine">Medicine / First Aid</option>
                <option value="shelter">Tarpaulins / Shelter</option>
                <option value="transport">Rescue Transport / Boat</option>
                <option value="equipment">Heavy Equipment / Fuel</option>
                <option value="other">Other Emergency Needs</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Purpose & Description</label>
              <textarea
                rows={2}
                placeholder="Specific breakdown of goods/services procured..."
                value={disbursementForm.purpose}
                onChange={(e) => setDisbursementForm({ ...disbursementForm, purpose: e.target.value })}
                required
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Recipient / Depot Description</label>
              <input
                type="text"
                placeholder="e.g. Sunsari Red Cross Emergency Depot"
                value={disbursementForm.recipient_description}
                onChange={(e) => setDisbursementForm({ ...disbursementForm, recipient_description: e.target.value })}
                required
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowProposeDisbursementModal(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-xs transition"
              >
                {actionLoading ? "Submitting..." : "Submit Proposal"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
