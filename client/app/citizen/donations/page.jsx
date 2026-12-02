"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import AppLayout from "@/components/AppLayout";
import {
  HeartHandshake,
  Receipt,
  Printer,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
} from "lucide-react";
import { getMyDonations, formatNPR, getDonationReceipt } from "@/lib/fund";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export default function CitizenDonationsPage() {
  const { user } = useAuth();
  const { locale } = useI18n();

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeReceipt, setActiveReceipt] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getMyDonations();
        setDonations(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleViewReceipt(ref) {
    try {
      const r = await getDonationReceipt(ref);
      setActiveReceipt(r);
    } catch (e) {
      alert("Receipt could not be loaded: " + e.message);
    }
  }

  const totalDonatedPaisa = donations
    .filter((d) => d.status === "succeeded")
    .reduce((sum, d) => sum + d.amount_paisa, 0);

  return (
    <AppLayout allowedRoles={["citizen", "volunteer", "coordinator", "admin"]} title="My Relief Contributions">
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 text-xs font-bold mb-2">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>Citizen Relief Impact</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              My Relief Contributions
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Your verified contributions supporting disaster recovery and crisis resilience in Nepal.
            </p>
          </div>

          <Link
            href="/donate"
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold shadow-xs flex items-center space-x-2 self-start sm:self-auto transition"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Make a Contribution</span>
          </Link>
        </div>

        {/* Total Impact Card */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-brand-950 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-400 font-medium">Your Total Verified Contributions</div>
            <div className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono mt-1">
              {formatNPR(totalDonatedPaisa)}
            </div>
          </div>
          <div className="text-xs text-slate-300">
            <div>Verified on Append-Only Ledger</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {donations.filter((d) => d.status === "succeeded").length} Successful Contributions
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">Donation History & Receipts</h3>
            <Link href="/fund" className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline">
              Inspect Public Ledger &rarr;
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Campaign</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Gateway</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {donations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                      {loading ? "Loading your contributions..." : "You have not made any relief donations yet."}
                    </td>
                  </tr>
                ) : (
                  donations.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">{d.reference}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                        {new Date(d.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">{d.campaign_title || "General Fund"}</td>
                      <td className="px-4 py-3 font-mono font-black text-emerald-600 dark:text-emerald-400">
                        {formatNPR(d.amount_paisa)}
                      </td>
                      <td className="px-4 py-3 uppercase font-bold text-slate-700 dark:text-slate-300">{d.provider}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            d.status === "succeeded"
                              ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {d.status === "succeeded" && (
                          <button
                            onClick={() => handleViewReceipt(d.reference)}
                            className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-lg text-[11px] inline-flex items-center space-x-1 transition"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>Receipt</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Receipt Modal */}
        {activeReceipt && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
                <div>
                  <h4 className="font-black text-slate-900 dark:text-slate-100">Sahayog AI Relief Fund Receipt</h4>
                  <div className="text-[11px] text-brand-700 dark:text-brand-400 font-mono font-bold">{activeReceipt.receipt_number}</div>
                </div>
                <button
                  onClick={() => setActiveReceipt(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-lg"
                >
                  &times;
                </button>
              </div>

              <div className="space-y-2 text-xs text-slate-900 dark:text-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Date:</span>
                  <span>{new Date(activeReceipt.date).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Beneficiary:</span>
                  <span className="font-semibold">{activeReceipt.campaign}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Amount:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">{formatNPR(activeReceipt.amount_paisa)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Channel:</span>
                  <span className="uppercase font-bold">{activeReceipt.payment_gateway}</span>
                </div>
                <div className="flex justify-between font-mono text-[10px]">
                  <span className="text-slate-500 dark:text-slate-400">Gateway Txn:</span>
                  <span>{activeReceipt.gateway_transaction_id}</span>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold flex items-center space-x-1 transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  onClick={() => setActiveReceipt(null)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
