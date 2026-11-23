"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  HeartHandshake,
  ShieldCheck,
  CreditCard,
  Building,
  User,
  Mail,
  MessageSquare,
  Lock,
  ArrowRight,
  AlertCircle,
  Sparkles,
  CheckCircle,
} from "lucide-react";
import {
  getPublicFundCampaigns,
  createDonation,
  toPaisa,
  formatRupees,
} from "@/lib/fund";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

const PRESET_AMOUNTS = [500, 1000, 2500, 5000, 10000];

export default function DonatePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-slate-500">Loading donation form...</div>}>
      <DonateInner />
    </Suspense>
  );
}

function DonateInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const campaignSlugParam = searchParams.get("campaign");
  const { user } = useAuth();
  const { locale } = useI18n();

  // Form State
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [amountRupees, setAmountRupees] = useState(1000);
  const [customAmount, setCustomAmount] = useState("");
  const [donorName, setDonorName] = useState(user?.full_name || "");
  const [donorEmail, setDonorEmail] = useState(user?.email || "");
  const [donorMessage, setDonorMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState("mock"); // 'mock' | 'esewa' | 'khalti'

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Hidden eSewa form submission ref
  const esewaFormRef = useRef(null);
  const [esewaFormData, setEsewaFormData] = useState(null);

  useEffect(() => {
    async function loadCampaigns() {
      try {
        const data = await getPublicFundCampaigns();
        setCampaigns(data);
        if (data.length > 0) {
          if (campaignSlugParam) {
            const matched = data.find((c) => c.slug === campaignSlugParam);
            setSelectedCampaignId(matched ? matched.id : data[0].id);
          } else {
            const defaultCamp = data.find((c) => c.is_default) || data[0];
            setSelectedCampaignId(defaultCamp.id);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadCampaigns();
  }, [campaignSlugParam]);

  // Set user data when auth loaded
  useEffect(() => {
    if (user) {
      if (!donorName) setDonorName(user.full_name || "");
      if (!donorEmail) setDonorEmail(user.email || "");
    }
  }, [user]);

  // Handle Preset vs Custom Amount selection
  function handlePresetSelect(amt) {
    setAmountRupees(amt);
    setCustomAmount("");
  }

  function handleCustomChange(e) {
    const val = e.target.value.replace(/[^0-9]/g, "");
    setCustomAmount(val);
    setAmountRupees(val ? parseInt(val, 10) : 0);
  }

  // Submit Donation Initiation
  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const numericAmount = Number(amountRupees);
    if (!numericAmount || numericAmount < 10) {
      setError(locale === "ne" ? "न्यूनतम दान रकम रू १० हुनुपर्छ।" : "Minimum donation amount is NPR 10.");
      return;
    }
    if (numericAmount > 500000) {
      setError(locale === "ne" ? "अधिकतम दान रकम रू ५००,००० हो।" : "Maximum single donation is NPR 500,000.");
      return;
    }

    setLoading(true);

    try {
      const paisa = toPaisa(numericAmount);
      const payload = {
        campaign_id: selectedCampaignId || undefined,
        amount_paisa: paisa,
        provider: selectedProvider,
        donor_name: isAnonymous ? "Anonymous" : donorName.trim() || "Well-wisher",
        is_anonymous: isAnonymous,
        donor_email: donorEmail.trim() || undefined,
        donor_message: donorMessage.trim() || undefined,
      };

      const result = await createDonation(payload);

      // Handle Provider Redirections
      if (selectedProvider === "esewa" && result.form_fields && result.form_action) {
        // eSewa ePay v2 form auto-submission
        setEsewaFormData(result);
        setTimeout(() => {
          if (esewaFormRef.current) {
            esewaFormRef.current.submit();
          }
        }, 100);
      } else if (result.redirect_url) {
        // Khalti or Mock checkout redirection
        window.location.href = result.redirect_url;
      } else {
        router.push(`/donate/result?ref=${result.reference}`);
      }
    } catch (err) {
      setError(err.message || "Failed to initialize donation.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      {/* Hidden eSewa auto-post form */}
      {esewaFormData && (
        <form
          ref={esewaFormRef}
          action={esewaFormData.form_action}
          method="POST"
          className="hidden"
        >
          {Object.entries(esewaFormData.form_fields || {}).map(([key, val]) => (
            <input key={key} type="hidden" name={key} value={String(val)} />
          ))}
        </form>
      )}

      <div className="max-w-3xl mx-auto">
        {/* Top Header */}
        <div className="text-center mb-8">
          <Link
            href="/fund"
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 mb-2 transition"
          >
            <span>&larr;</span>
            <span>{locale === "ne" ? "सार्वजनिक लेजरमा फर्कनुहोस्" : "Back to Public Transparency Ledger"}</span>
          </Link>
          <div className="inline-flex p-3 rounded-2xl bg-red-100 text-red-600 mb-3 shadow-2xs">
            <HeartHandshake className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            {locale === "ne" ? "विपद् राहत कोषमा सहयोग गर्नुहोस्" : "Support the Crisis Relief Fund"}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto">
            {locale === "ne"
              ? "तपाईंको सहयोग सिधै नेपालका बाढी, पहिरो तथा आपतकालीन क्षेत्रका पीडित परिवारहरूमा पारदर्शी रूपमा पुग्नेछ।"
              : "Your contribution directly empowers rapid food, clean water, medical triage, and emergency shelter operations across Nepal."}
          </p>

          {/* Prototype Notice */}
          <div className="mt-4 inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-300 text-amber-900 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>
              {locale === "ne"
                ? "परीक्षण मोड (Demo Mode): कुनै वास्तविक रकम काटिँदैन।"
                : "Prototype Mode: No real money is charged. Gateways run in test sandbox."}
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Main Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-8"
        >
          {/* STEP 1: CAMPAIGN SELECTION */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              {locale === "ne" ? "१. राहत अभियान छान्नुहोस्" : "1. Choose Relief Campaign"}
            </label>
            <div className="space-y-2">
              {campaigns.map((camp) => (
                <label
                  key={camp.id}
                  className={`flex items-start justify-between p-4 rounded-2xl border cursor-pointer transition ${
                    selectedCampaignId === camp.id
                      ? "border-brand-600 bg-brand-50/40 ring-1 ring-brand-500"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <input
                      type="radio"
                      name="campaign"
                      value={camp.id}
                      checked={selectedCampaignId === camp.id}
                      onChange={() => setSelectedCampaignId(camp.id)}
                      className="mt-1 text-brand-600 focus:ring-brand-500"
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold text-sm text-slate-900">
                          {locale === "ne" && camp.title_ne ? camp.title_ne : camp.title_en}
                        </span>
                        {camp.is_default && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-brand-100 text-brand-800">
                            NATIONAL
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {locale === "ne" && camp.description_ne ? camp.description_ne : camp.description_en}
                      </p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* STEP 2: AMOUNT SELECTION */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              {locale === "ne" ? "२. दान रकम चयन गर्नुहोस् (NPR)" : "2. Select Donation Amount (NPR)"}
            </label>

            {/* Presets Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 mb-3">
              {PRESET_AMOUNTS.map((amt) => {
                const isSelected = amountRupees === amt && !customAmount;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handlePresetSelect(amt)}
                    className={`py-3 px-2 rounded-xl text-xs sm:text-sm font-black transition border ${
                      isSelected
                        ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                    }`}
                  >
                    {formatRupees(amt)}
                  </button>
                );
              })}
            </div>

            {/* Custom Amount Field */}
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                NPR
              </span>
              <input
                type="text"
                placeholder={locale === "ne" ? "वा अन्य रकम प्रविष्ट गर्नुहोस् (रू १० - ५००,०००)" : "Or enter custom amount (NPR 10 - 500,000)"}
                value={customAmount}
                onChange={handleCustomChange}
                className="w-full pl-14 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 flex items-center justify-between">
              <span>{locale === "ne" ? "न्यूनतम रकम: रू १०" : "Minimum: NPR 10"}</span>
              <span className="font-mono font-bold text-brand-700">
                Selected: {formatRupees(amountRupees)}
              </span>
            </p>
          </div>

          {/* STEP 3: DONOR DETAILS */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              {locale === "ne" ? "३. दाताको विवरण" : "3. Donor Information"}
            </label>

            <div className="space-y-4">
              {/* Anonymous Checkbox */}
              <label className="flex items-center space-x-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                />
                <span className="text-xs font-bold text-slate-700">
                  {locale === "ne"
                    ? "म मेरो नाम गोप्य राख्न चाहन्छु (सार्वजनिक लेजरमा 'Anonymous' देखिनेछ)"
                    : "Make my donation anonymous (Name hidden on public ledger & recent feed)"}
                </span>
              </label>

              {!isAnonymous && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {locale === "ne" ? "तपाईंको पूरा नाम" : "Full Name"}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="e.g. Suman Adhikari"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {locale === "ne" ? "इमेल ठेगाना (रसिदका लागि मात्र, सार्वजनिक हुँदैन)" : "Email Address (For receipt delivery only, never public)"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    placeholder="donor@example.com"
                    value={donorEmail}
                    onChange={(e) => setDonorEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {locale === "ne" ? "प्रभावित समुदायका लागि सन्देश (वैकल्पिक)" : "Words of Encouragement / Note (Optional)"}
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <textarea
                    rows={2}
                    placeholder={locale === "ne" ? "जस्तै: कोशीका दाजुभाइ दिदीबहिनीलाई सानो सहयोग..." : "e.g. Praying for fast recovery in Sunsari..."}
                    value={donorMessage}
                    onChange={(e) => setDonorMessage(e.target.value)}
                    maxLength={500}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* STEP 4: PAYMENT GATEWAY SELECTION */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              {locale === "ne" ? "४. भुक्तानी माध्यम छान्नुहोस्" : "4. Select Payment Gateway"}
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Mock Provider */}
              <label
                className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                  selectedProvider === "mock"
                    ? "border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-extrabold text-sm text-slate-900">Mock Checkout</span>
                  <input
                    type="radio"
                    name="provider"
                    value="mock"
                    checked={selectedProvider === "mock"}
                    onChange={() => setSelectedProvider("mock")}
                    className="text-brand-600 focus:ring-brand-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Built-in simulator: test success/fail states instantly without keys.
                </p>
                <span className="mt-3 inline-flex items-center text-[10px] font-bold text-brand-700">
                  Recommended for Testing
                </span>
              </label>

              {/* eSewa */}
              <label
                className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                  selectedProvider === "esewa"
                    ? "border-emerald-600 bg-emerald-50/40 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="font-extrabold text-sm text-emerald-800">eSewa ePay</span>
                  </div>
                  <input
                    type="radio"
                    name="provider"
                    value="esewa"
                    checked={selectedProvider === "esewa"}
                    onChange={() => setSelectedProvider("esewa")}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Nepal ePay v2 official sandbox checkout.
                </p>
                <span className="mt-3 inline-flex items-center text-[10px] font-bold text-emerald-700">
                  eSewa Test Mode
                </span>
              </label>

              {/* Khalti */}
              <label
                className={`p-4 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                  selectedProvider === "khalti"
                    ? "border-purple-600 bg-purple-50/40 ring-2 ring-purple-500/20"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                    <span className="font-extrabold text-sm text-purple-900">Khalti ePayment</span>
                  </div>
                  <input
                    type="radio"
                    name="provider"
                    value="khalti"
                    checked={selectedProvider === "khalti"}
                    onChange={() => setSelectedProvider("khalti")}
                    className="text-purple-600 focus:ring-purple-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Khalti v2 sandbox e-payment gateway.
                </p>
                <span className="mt-3 inline-flex items-center text-[10px] font-bold text-purple-700">
                  Khalti Test Mode
                </span>
              </label>
            </div>
          </div>

          {/* STEP 5: CONFIRMATION & SUBMIT */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">Total Contribution:</div>
              <div className="text-2xl font-black text-slate-900 font-mono">
                {formatRupees(amountRupees)}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !amountRupees}
              className="py-3.5 px-8 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-brand-600 hover:from-red-500 hover:to-brand-500 text-white font-black text-sm shadow-md shadow-red-600/30 transition transform active:scale-95 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <span>{loading ? "Initializing Gateway..." : `Proceed to Pay ${formatRupees(amountRupees)}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
