"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  CreditCard,
  Building2,
  Lock,
  Sparkles,
} from "lucide-react";
import { processPaymentCallback, formatNPR } from "@/lib/fund";

export default function MockCheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">Loading checkout...</div>}>
      <MockCheckoutInner />
    </Suspense>
  );
}

function MockCheckoutInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const ref = searchParams.get("ref");
  const amountPaisa = parseInt(searchParams.get("amount_paisa") || "0", 10);
  const donorName = searchParams.get("donor") || "Well-wisher";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleAction(action) {
    if (!ref) {
      setError("Missing donation reference in checkout session.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      await processPaymentCallback("mock", {
        reference: ref,
        action: action,
        reason: action === "failed" ? "Simulated test decline by user" : undefined,
      });

      router.push(`/donate/result?ref=${ref}`);
    } catch (err) {
      setError(err.message || "Failed to process simulated callback.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-800 rounded-3xl border border-slate-700 shadow-2xl p-6 sm:p-8">
        {/* Simulator Badge */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-700/80 mb-6">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center font-black">
              S
            </div>
            <div>
              <div className="text-xs font-bold text-slate-300">Sahayog AI Gateway Simulator</div>
              <div className="text-[10px] text-brand-400 font-mono">Sandbox Test Environment</div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
            DEMO MODE
          </span>
        </div>

        {/* Payment Summary */}
        <div className="text-center my-6">
          <div className="text-xs text-slate-400">Total Due for Relief Contribution</div>
          <div className="text-4xl font-black text-emerald-400 font-mono mt-1">
            {formatNPR(amountPaisa)}
          </div>
          <div className="mt-3 inline-block px-3 py-1 bg-slate-900/60 rounded-xl border border-slate-700 text-xs font-mono text-slate-300">
            Order Ref: <span className="font-bold text-white">{ref || "N/A"}</span>
          </div>
        </div>

        <div className="bg-slate-900/40 rounded-2xl p-4 border border-slate-700/60 text-xs space-y-2 mb-6">
          <div className="flex justify-between">
            <span className="text-slate-400">Contributor:</span>
            <span className="font-bold text-white">{donorName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Settlement:</span>
            <span className="text-slate-300">Append-Only Fund Ledger</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Encryption:</span>
            <span className="text-emerald-400 flex items-center space-x-1">
              <Lock className="w-3 h-3" />
              <span>TLS / SHA-256</span>
            </span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-900/40 border border-red-700 text-red-200 text-xs">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={() => handleAction("success")}
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm flex items-center justify-center space-x-2 transition shadow-lg shadow-emerald-900/30 active:scale-95 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{loading ? "Authorizing..." : `Authorize & Pay ${formatNPR(amountPaisa)} (Simulate Success)`}</span>
          </button>

          <button
            onClick={() => handleAction("failed")}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-900/30 hover:bg-rose-900/50 border border-rose-700/50 text-rose-300 font-bold text-xs flex items-center justify-center space-x-2 transition active:scale-95 disabled:opacity-50"
          >
            <XCircle className="w-4 h-4" />
            <span>Simulate Gateway Payment Failure</span>
          </button>

          <button
            onClick={() => router.push("/donate")}
            disabled={loading}
            className="w-full py-2 px-4 rounded-xl text-slate-400 hover:text-white text-xs font-semibold flex items-center justify-center space-x-1 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Cancel Transaction</span>
          </button>
        </div>
      </div>
    </div>
  );
}
