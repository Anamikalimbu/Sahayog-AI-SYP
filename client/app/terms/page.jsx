"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import {
  ArrowLeft,
  FileText,
  AlertTriangle,
  ShieldCheck,
  Users,
  WifiOff,
  PhoneCall,
} from "lucide-react";

export default function TermsOfServicePage() {
  const { locale } = useI18n();
  const isNe = locale === "ne";

  return (
    <div className="min-h-screen bg-gradient-surface text-slate-800 dark:text-slate-200">
      {/* Top Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-4 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isNe ? "सहयोग एआई गृहपृष्ठमा फर्कनुहोस्" : "Back to Sahayog AI Home"}</span>
          </Link>

          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
            {isNe ? "सेवाका सर्तहरू" : "Terms of Service"}
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-bold uppercase tracking-wider">
            <FileText className="w-3.5 h-3.5" />
            <span>{isNe ? "सेवाका नियम तथा सर्तहरू" : "Terms of Service"}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 dark:text-slate-100 tracking-tight">
            {isNe
              ? "सहयोग एआई प्रयोगका नियम तथा सर्तहरू"
              : "Terms of Use & Community Crisis Guidelines"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isNe
              ? "पछिल्लो अद्यावधिक: डिसेम्बर २०२६ • सहयोग एआई प्लेटफर्म (शैक्षिक SYP प्रोटोटाइप)"
              : "Last Updated: December 2026 • Sahayog AI Platform (Academic SYP Prototype)"}
          </p>
        </div>

        {/* Emergency Disclaimer */}
        <div className="p-5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs sm:text-sm text-red-900 dark:text-red-200 space-y-2">
          <div className="flex items-center space-x-2 font-bold text-red-800 dark:text-red-300">
            <PhoneCall className="w-4 h-4 shrink-0" />
            <span>
              {isNe
                ? "महत्त्वपूर्ण आपतकालीन सूचना"
                : "Critical Emergency Disclaimer"}
            </span>
          </div>
          <p className="leading-relaxed">
            {isNe
              ? "तत्काल जीवन जोखिममा रहेको आपतकालीन अवस्थामा सधैं पहिले सरकारी आपतकालीन सेवाहरू (नेपाल प्रहरी १००, दमकल १०१, एम्बुलेन्स १०२) मा सम्पर्क गर्नुहोस्। सहयोग एआई समुदाय स्तरको समन्वय सहयोगी प्रणाली हो; यसले आधिकारिक उद्धार निकायलाई प्रतिस्थापन गर्दैन।"
              : "In any life-threatening emergency, always contact official emergency services first (Nepal Police: 100, Fire Service: 101, Ambulance: 102). Sahayog AI assists community crisis coordination and does not replace official emergency dispatchers."}
          </p>
        </div>

        {/* Section 1 */}
        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center space-x-2.5 text-brand-600 dark:text-brand-400">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {isNe ? "१. शैक्षिक प्रोटोटाइपको दायरा" : "1. Academic Prototype Scope"}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isNe
              ? "यो प्लेटफर्म इटहरी इन्टरनेसनल कलेज / लन्डन मेट्रोपोलिटन विश्वविद्यालयको दोस्रो वर्षको परियोजना (SYP) का रूपमा विकसित गरिएको हो। डेमो वातावरणमा देखाइएका घटनाहरू, राहत कोष कारोबार र नदी सतह नमुना डेटा केवल प्रदर्शन प्रयोजनका लागि हुन्।"
              : "Sahayog AI is developed as a Second Year Project (SYP) at Itahari International College / London Metropolitan University. Demo incidents, mock/sandbox relief fund checkouts, and simulated flood sensor feeds are provided for demonstration and evaluation purposes."}
          </p>
        </section>

        {/* Section 2 */}
        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center space-x-2.5 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {isNe ? "२. मानवीय प्रमाणीकरण र एआई सहायता" : "2. Human-in-the-Loop Verification & AI Assistance"}
            </h2>
          </div>
          <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5 leading-relaxed">
            <li>
              {isNe
                ? "एआईले घटनाको विवरण वर्गीकरण र प्राथमिकता सुझाव मात्र प्रदान गर्दछ; सबै प्रमाणीकरण, दोहोरिएका प्रतिवेदन समायोजन, कार्य खटन र सार्वजनिक चेतावनी प्रकाशन मानवीय संयोजक वा प्रशासकद्वारा अनुमोदित हुन्छन्।"
                : "AI models assist with multilingual extraction and priority scoring, but every verification, duplicate merge, task dispatch, and automated hazard alert publication requires explicit human coordinator or administrator approval."}
            </li>
            <li>
              {isNe
                ? "सबै प्रशासनिक र समन्वय कार्यहरू अपरिवर्तनीय अडिट लगमा अभिलेख गरिन्छन्।"
                : "All administrative and coordination actions are recorded in an append-only audit trail for accountability."}
            </li>
          </ul>
        </section>

        {/* Section 3 */}
        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center space-x-2.5 text-brand-600 dark:text-brand-400">
            <Users className="w-5 h-5" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {isNe ? "३. प्रयोगकर्ता भूमिका र जिम्मेवारी" : "3. User Roles & Responsible Conduct"}
            </h2>
          </div>
          <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 space-y-1.5 leading-relaxed">
            <li>
              {isNe
                ? "नागरिक र स्वयंसेवकहरूले सत्य र जिम्मेवार विपद् विवरण मात्र पेश गर्नुपर्दछ। झूटा वा भ्रामक प्रतिवेदन निषेधित छन्।"
                : "Citizens and volunteers agree to submit truthful crisis reports. Submitting fabricated emergencies or spam disrupts relief prioritization and may result in account suspension."}
            </li>
            <li>
              {isNe
                ? "स्वयंसेवक खाताहरूलाई कार्यभार स्वीकार गर्नुअघि प्रशासकीय स्वीकृति आवश्यक पर्न सक्छ। संयोजक र प्रशासक भूमिकाहरू संस्थाका प्रशासकहरूले मात्र प्रदान गर्दछन्।"
                : "Volunteer accounts may require administrator approval before accepting dispatch tasks. Coordinator and Administrator roles are provisioned exclusively by system administrators."}
            </li>
          </ul>
        </section>

        {/* Section 4 */}
        <section className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center space-x-2.5 text-amber-600 dark:text-amber-400">
            <WifiOff className="w-5 h-5" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {isNe ? "४. अफलाइन ड्राफ्ट र गोपनीयता" : "4. Offline Queueing & Privacy"}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isNe
              ? "इन्टरनेट नभएको अवस्थामा तयार गरिएका प्रतिवेदनहरू तपाईंको यन्त्रमै सुरक्षित भई जडान पुनःस्थापना हुँदा स्वचालित रूपमा पठाइन्छन्। लगआउट गर्दा प्रयोगकर्ता-विशिष्ट क्यास हटाइन्छ। थप विवरणका लागि हाम्रो गोपनीयता नीति हेर्नुहोस्।"
              : "Reports submitted while offline are queued locally on your device and synchronized automatically when connectivity returns. Logging out clears user-specific cached data. See our Privacy Policy for full data governance details."}
          </p>
          <div className="pt-1">
            <Link
              href="/privacy"
              className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline"
            >
              {isNe ? "गोपनीयता नीति पढ्नुहोस् →" : "Read Privacy Policy →"}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
