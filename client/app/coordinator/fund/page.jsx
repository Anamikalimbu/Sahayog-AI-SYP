"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  HeartHandshake,
  ShieldCheck,
  Plus,
  RefreshCw,
  Building,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  AlertCircle,
  FileText,
} from "lucide-react";
import {
  getPublicFundSummary,
  getPublicFundCampaigns,
  getDisbursements,
  proposeDisbursement,
  formatNPR,
  toPaisa,
} from "@/lib/fund";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export default function CoordinatorFundPage() {
  const { user } = useAuth();
  const { locale } = useI18n();

  const [summary, setSummary] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [disbursements, setDisbursements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);

  const [form, setForm] = useState({
    campaign_id: "",
    amount_rupees: 25000,
    category: "water",
    purpose: "",
    recipient_description: "",
  });

  async function loadData() {
    try {
      const [sumData, campData, disbData] = await Promise.all([
        getPublicFundSummary(),
        getPublicFundCampaigns(),
        getDisbursements(),
      ]);
      setSummary(sumData);
      setCampaigns(campData);
      setDisbursements(disbData);
      if (campData.length > 0 && !form.campaign_id) {
        setForm((f) => ({ ...f, campaign_id: campData[0].id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleProposeSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await proposeDisbursement({
        campaign_id: form.campaign_id,
        amount_paisa: toPaisa(form.amount_rupees),
        category: form.category,
        purpose: form.purpose,
        recipient_description: form.recipient_description,
      });
      setShowModal(false);
      setSuccessMsg("Disbursement proposal submitted for Administrator review.");
      loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20">
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white py-8 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold mb-2">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>Crisis Coordination & Field Disbursements</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Relief Fund Field Dispatch Portal
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Field coordinators can review available campaign reserves and propose emergency disbursements.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-black shadow-md flex items-center space-x-2 transition self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Propose Emergency Disbursement</span>
          </button>
        </div>

        {/* Quick Figures */}
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700">
            <div className="text-[11px] text-slate-400 font-medium">Available Fund Balance</div>
            <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
              {summary ? formatNPR(summary.balance_paisa) : "..."}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700">
            <div className="text-[11px] text-slate-400 font-medium">Verified Total Raised</div>
            <div className="text-2xl font-black text-sky-400 font-mono mt-1">
              {summary ? formatNPR(summary.total_raised_paisa) : "..."}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700">
            <div className="text-[11px] text-slate-400 font-medium">Disbursed to Date</div>
            <div className="text-2xl font-black text-red-400 font-mono mt-1">
              {summary ? formatNPR(summary.total_disbursed_paisa) : "..."}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg(null)}>&times;</button>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">Disbursement Proposals & Status</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Separation of Duties enforced</span>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {disbursements.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100 max-w-xs">{d.purpose}</td>
                    <td className="px-4 py-3 uppercase text-[10px] font-bold text-slate-600 dark:text-slate-300">{d.category}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{d.campaign_title}</td>
                    <td className="px-4 py-3 font-mono font-black text-red-600 dark:text-red-400">{formatNPR(d.amount_paisa)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          d.status === "paid"
                            ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                            : d.status === "proposed"
                            ? "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{d.proposed_by_name || "Field Staff"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Propose Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleProposeSubmit}
            className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h3 className="font-black text-lg text-slate-900 dark:text-slate-100">Propose Emergency Relief Disbursement</h3>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Select Relief Campaign</label>
              <select
                value={form.campaign_id}
                onChange={(e) => setForm({ ...form, campaign_id: e.target.value })}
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
                value={form.amount_rupees}
                onChange={(e) => setForm({ ...form, amount_rupees: parseInt(e.target.value, 10) })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Relief Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="water">Water / Purification</option>
                <option value="food">Emergency Rations</option>
                <option value="medicine">Medical Supplies / Cold-chain</option>
                <option value="shelter">Tarpaulins & Tents</option>
                <option value="transport">Boat / Transport Mobilization</option>
                <option value="equipment">Heavy Machinery & Excavators</option>
                <option value="other">Other Crisis Logistics</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Purpose & Urgent Justification</label>
              <textarea
                rows={2}
                placeholder="Explain the critical field necessity..."
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                required
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Recipient Organization / Depot</label>
              <input
                type="text"
                placeholder="e.g. Sunsari Red Cross Depot"
                value={form.recipient_description}
                onChange={(e) => setForm({ ...form, recipient_description: e.target.value })}
                required
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-xs transition"
              >
                {submitting ? "Submitting..." : "Submit Proposal"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
