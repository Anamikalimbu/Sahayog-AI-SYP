"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Printer,
  HeartHandshake,
  ArrowRight,
  ShieldCheck,
  FileText,
  Building2,
  Download,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import {
  getDonationByRef,
  processPaymentCallback,
  getDonationReceipt,
  formatNPR,
} from "@/lib/fund";
import { useI18n } from "@/lib/i18n";

export default function DonationResultPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-500 dark:text-slate-400">Verifying payment...</div>}>
      <DonationResultInner />
    </Suspense>
  );
}

function DonationResultInner() {
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref");
  const provider = searchParams.get("provider");
  const dataParam = searchParams.get("data"); // eSewa v2 base64 payload
  const pidx = searchParams.get("pidx"); // Khalti v2 pidx
  const statusParam = searchParams.get("status");

  const { locale } = useI18n();

  const [donation, setDonation] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  useEffect(() => {
    async function verifyAndLoad() {
      if (!ref && !dataParam && !pidx) {
        setError("No payment reference detected in callback.");
        setLoading(false);
        return;
      }

      try {
        // If gateway redirected with payload parameters, perform backend verification
        if (provider === "esewa" && dataParam) {
          await processPaymentCallback("esewa", { data: dataParam });
        } else if (provider === "khalti" && pidx) {
          await processPaymentCallback("khalti", { pidx, ref });
        }

        // Fetch authoritative donation record
        const don = await getDonationByRef(ref);
        setDonation(don);

        // Preload receipt if succeeded
        if (don.status === "succeeded") {
          try {
            const rData = await getDonationReceipt(don.reference);
            setReceipt(rData);
          } catch (e) {
            // receipt optional
          }
        }
      } catch (err) {
        console.error("Verification error:", err);
        setError(err.message || "Unable to confirm payment status.");
        // Try fetching record anyway to show current state
        if (ref) {
          try {
            const don = await getDonationByRef(ref);
            setDonation(don);
          } catch (e) {}
        }
      } finally {
        setLoading(false);
      }
    }

    verifyAndLoad();
  }, [ref, provider, dataParam, pidx]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-full border-4 border-brand-200 dark:border-brand-900 border-t-brand-600 dark:border-t-brand-400 animate-spin mb-4" />
        <h2 className="text-base font-bold text-slate-800 dark:text-slate-200">Verifying payment with gateway...</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Authoritative server-to-server confirmation in progress</p>
      </div>
    );
  }

  const isSuccess = donation?.status === "succeeded";
  const isPending = donation?.status === "pending" || donation?.status === "initiated";
  const isFailed = !isSuccess && !isPending;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-xl w-full">
        {/* Status Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm p-6 sm:p-8 text-center">
          {/* SUCCESS STATE */}
          {isSuccess && (
            <div>
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4 shadow-sm animate-bounce">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                PAYMENT CONFIRMED & CREDITED
              </span>
              <h1 className="mt-3 text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {locale === "ne" ? "सहयोगका लागि धन्यवाद!" : "Thank You For Your Support!"}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                {locale === "ne"
                  ? "तपाईंको सहयोग रकम सफलतापूर्वक विपद् राहत कोषको अपरिवर्तनीय लेजरमा दर्ता भएको छ।"
                  : "Your contribution has been authoritatively verified and credited to the relief fund transparency ledger."}
              </p>

              {/* Amount Highlight */}
              <div className="my-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 font-mono">
                <div className="text-xs text-slate-400 dark:text-slate-500 uppercase font-semibold">Verified Contribution</div>
                <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  {formatNPR(donation.amount_paisa)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Reference: <span className="font-bold text-slate-800 dark:text-slate-200">{donation.reference}</span>
                </div>
              </div>

              {/* Details Breakdown */}
              <div className="text-xs text-left divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-950/50 space-y-2 mb-6">
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Campaign:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{donation.campaign_title || "General Relief"}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Donor Name:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{donation.donor_name}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Payment Gateway:</span>
                  <span className="font-bold uppercase text-slate-800 dark:text-slate-200">{donation.provider}</span>
                </div>
                {donation.provider_txn_id && (
                  <div className="flex justify-between py-1 font-mono">
                    <span className="text-slate-500 dark:text-slate-400">Transaction ID:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{donation.provider_txn_id}</span>
                  </div>
                )}
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Completed:</span>
                  <span className="text-slate-800 dark:text-slate-200">
                    {donation.completed_at ? new Date(donation.completed_at).toLocaleString() : "Just now"}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => setShowReceiptModal(true)}
                  className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 transition shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>{locale === "ne" ? "आधिकारिक रसिद हेर्नुहोस् / प्रिन्ट" : "View / Print Official Receipt"}</span>
                </button>

                <Link
                  href="/fund"
                  className="w-full py-2.5 px-4 rounded-xl bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/60 dark:hover:bg-brand-900/60 text-brand-700 dark:text-brand-300 font-bold text-xs flex items-center justify-center space-x-2 transition border border-brand-200 dark:border-brand-800"
                >
                  <span>{locale === "ne" ? "प्रत्यक्ष सार्वजनिक लेजरमा हेर्नुहोस्" : "Inspect Live Transparency Ledger"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* PENDING STATE */}
          {isPending && (
            <div>
              <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
                <Clock className="w-9 h-9 animate-spin" />
              </div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Payment Verification Pending</h1>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                Gateway transaction is still settling. The backend background job will recheck this payment.
              </p>
              <div className="mt-6">
                <Link
                  href="/fund"
                  className="py-2.5 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-500 text-white font-bold text-xs inline-block"
                >
                  Return to Relief Fund
                </Link>
              </div>
            </div>
          )}

          {/* FAILED STATE */}
          {isFailed && (
            <div>
              <div className="w-16 h-16 rounded-3xl bg-red-100 dark:bg-red-950/70 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-9 h-9" />
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800">
                PAYMENT NOT COMPLETED
              </span>
              <h1 className="mt-3 text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Donation Unsuccessful</h1>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                {donation?.failure_reason || error || "The transaction could not be verified with the payment gateway."}
              </p>

              <div className="mt-6 flex items-center justify-center space-x-3">
                <Link
                  href="/donate"
                  className="py-3 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white font-bold text-xs transition shadow-xs"
                >
                  Try Again
                </Link>
                <Link
                  href="/fund"
                  className="py-3 px-6 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition"
                >
                  Public Ledger
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Official Receipt Printable Modal */}
      {showReceiptModal && receipt && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 relative print:p-0 print:border-none print:shadow-none">
            {/* Header */}
            <div className="border-b border-slate-200 dark:border-slate-800 pb-4 mb-4 flex items-start justify-between">
              <div>
                <div className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">Sahayog AI</div>
                <div className="text-xs text-brand-700 dark:text-brand-400 font-bold">Community Crisis Intelligence Platform</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">Government of Nepal Non-profit Relief Demonstration</div>
              </div>
              <div className="text-right font-mono text-[11px]">
                <div className="font-bold text-slate-800 dark:text-slate-200">{receipt.receipt_number}</div>
                <div className="text-slate-400 dark:text-slate-500">{new Date(receipt.date).toLocaleDateString()}</div>
              </div>
            </div>

            {/* Receipt Body */}
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Contribution Reference:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{receipt.reference}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Donor Name:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{receipt.donor_name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Campaign Beneficiary:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{receipt.campaign}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Payment Channel:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{receipt.payment_gateway}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800 font-mono">
                <span className="text-slate-500 dark:text-slate-400">Gateway Txn ID:</span>
                <span className="text-slate-700 dark:text-slate-300">{receipt.gateway_transaction_id}</span>
              </div>

              {/* Amount Box */}
              <div className="my-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex justify-between items-center">
                <span className="font-bold text-emerald-900 dark:text-emerald-200">Total Verified Donation:</span>
                <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono">
                  {formatNPR(receipt.amount_paisa)}
                </span>
              </div>

              <div className="text-[10px] text-slate-400 dark:text-slate-500 text-center italic mt-2">
                This official receipt confirms direct credit to the immutable Sahayog AI relief fund ledger.
              </div>
            </div>

            {/* Modal Actions */}
            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end space-x-2 print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={() => setShowReceiptModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
