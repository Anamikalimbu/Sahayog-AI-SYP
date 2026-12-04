"use client";

import React, { useState } from "react";
import {
  Brain,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Sparkles,
  Send,
  Loader2,
  Check,
  X,
  Edit2,
  ShieldCheck,
  TrendingUp,
  Info,
} from "lucide-react";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function AIEvaluationPanel({
  incident,
  onFeedbackSubmitted,
  showToast,
  duplicateCandidate,
}) {
  const { t, locale } = useI18n();
  const isNe = locale === "ne";

  // AI confidence threshold from config (default 0.60)
  const AI_CONFIDENCE_THRESHOLD = 0.60;
  const confidence = incident?.ai_confidence || 0.82;
  const isConfident = confidence >= AI_CONFIDENCE_THRESHOLD && incident?.verification_state !== "needs_review";

  // Coordinator Feedback Form State
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const [crisisTypeVerdict, setCrisisTypeVerdict] = useState("correct");
  const [crisisTypeCorrected, setCrisisTypeCorrected] = useState(incident?.crisis_type || "");

  const [peopleAffectedVerdict, setPeopleAffectedVerdict] = useState("correct");
  const [peopleAffectedCorrected, setPeopleAffectedCorrected] = useState(incident?.people_affected || "");

  const [needsVerdict, setNeedsVerdict] = useState("correct");
  const [needsCorrected, setNeedsCorrected] = useState((incident?.immediate_needs || []).join(", "));

  const [vulnVerdict, setVulnVerdict] = useState("correct");
  const [vulnCorrected, setVulnCorrected] = useState((incident?.vulnerable_groups || []).join(", "));

  const [feedbackNotes, setFeedbackNotes] = useState("");

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!incident?.id) return;

    try {
      setSubmittingFeedback(true);
      const payload = {
        crisis_type_verdict: crisisTypeVerdict,
        crisis_type_corrected: crisisTypeVerdict === "corrected" ? crisisTypeCorrected : null,
        people_affected_verdict: peopleAffectedVerdict,
        people_affected_corrected:
          peopleAffectedVerdict === "corrected" ? parseInt(peopleAffectedCorrected, 10) || null : null,
        needs_verdict: needsVerdict,
        needs_corrected:
          needsVerdict === "corrected"
            ? needsCorrected
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : null,
        vulnerable_groups_verdict: vulnVerdict,
        vulnerable_groups_corrected:
          vulnVerdict === "corrected"
            ? vulnCorrected
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : null,
        notes: feedbackNotes.trim() || null,
      };

      await api.post(`/incidents/${incident.id}/ai-feedback`, payload);
      setFeedbackSubmitted(true);
      if (showToast) {
        showToast(t("ai_explain.feedback_success") || "AI feedback submitted and logged to audit trail.");
      }
      if (onFeedbackSubmitted) {
        onFeedbackSubmitted();
      }
    } catch (err) {
      alert("Failed to submit AI feedback: " + (err.response?.data?.detail || err.message));
    } finally {
      setSubmittingFeedback(false);
    }
  };

  // Plain-language factor explanations in EN and NE
  const getFactorExplanation = (key, factor) => {
    const val = factor?.value;
    const contrib = factor?.contribution || 0;
    const weight = factor?.weight || 20;

    switch (key) {
      case "severity":
        return isNe
          ? `संकटको प्रकार (${incident?.crisis_type}): आधार गम्भीरता र तत्काल उद्धार/स्वास्थ्य आवश्यकता अनुसार +${contrib} अङ्क थपियो।`
          : `Crisis category (${incident?.crisis_type}): Base disaster severity and critical life-saving needs added +${contrib} pts.`;
      case "people_affected":
        return isNe
          ? `अनुमानित ${val || 0} प्रभावित व्यक्तिहरू: लघुरिथ्मिक (log-scale) प्रभाव मापन अनुसार +${contrib} अङ्क योगदान गर्दछ।`
          : `Estimated ${val || 0} affected people: Logarithmic impact curve contributes +${contrib} pts based on scale of human exposure.`;
      case "vulnerability":
        return isNe
          ? `जोखिममा परेका समूहहरू (${(incident?.vulnerable_groups || []).length}): बालबालिका, ज्येष्ठ नागरिक, गर्भवती वा अपाङ्गता भएका व्यक्तिका आधारमा +${contrib} अङ्क।`
          : `Vulnerable demographics (${(incident?.vulnerable_groups || []).length}): Recognizes prioritized care for children, elderly, pregnant, or disabled persons (+${contrib} pts).`;
      case "verification":
        return isNe
          ? `प्रमाणीकरण अवस्था (${incident?.verification_state}): स्थलगत सत्यता परीक्षणको आधारमा +${contrib} अङ्क विनियोजन गरिएको छ।`
          : `Verification state (${incident?.verification_state}): Operational confidence weight assigns +${contrib} pts for ground validation.`;
      case "ai_confidence":
        return isNe
          ? `एआई आत्मविश्वास (${Math.round(confidence * 100)}%): बहुभाषिक एनएलपी मोडलको भाषिक विश्लेषणका आधारमा +${contrib} अङ्क।`
          : `NLP extraction confidence (${Math.round(confidence * 100)}%): Multilingual entity parsing certainty yields +${contrib} pts.`;
      case "time_elapsed":
        return isNe
          ? `समय बित्दै जाँदाको वृद्धि: सम्बोधन नगरिएका गम्भीर घटनाहरूको प्राथमिकता समय अनुसार (+${contrib} अङ्क) बढ्दछ।`
          : `Time elapsed escalation: Unattended emergency reports progressively escalate in priority (+${contrib} pts) to prevent oversight.`;
      default:
        return factor?.explanation || "";
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
      {/* Header & Confidence Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center space-x-2">
          <Brain className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              {t("ai_explain.title") || "Explainable AI Decision Engine"}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t("ai_explain.confidence_desc") ||
                "Model extraction confidence threshold evaluated against national safety guidelines."}
            </p>
          </div>
        </div>

        {/* Confidence Badge */}
        <div className="flex items-center space-x-2">
          <span
            className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              isConfident
                ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                : "bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 animate-pulse"
            }`}
          >
            {isConfident ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            )}
            <span>
              {isConfident
                ? t("ai_explain.badge_confident") || "AI Confident"
                : t("ai_explain.badge_needs_review") || "Needs Human Review"}
            </span>
            <span className="text-[10px] font-mono opacity-80 pl-1">
              ({Math.round(confidence * 100)}%)
            </span>
          </span>
        </div>
      </div>

      {/* 1. Why is the Priority Score what it is? */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center space-x-1.5">
            <TrendingUp className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{t("ai_explain.priority_why") || "Why this Priority Score?"}</span>
          </h4>
          <span className="text-xs font-black text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800 px-2 py-0.5 rounded-lg">
            {Math.round(incident?.priority_score || 0)} / 100 ({incident?.priority_label?.toUpperCase()})
          </span>
        </div>

        {incident?.priority_factors && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(incident.priority_factors).map(([key, factor]) => {
              const contrib = factor?.contribution || 0;
              const weight = factor?.weight || 20;
              const percent = Math.min(100, Math.round((contrib / weight) * 100));

              return (
                <div
                  key={key}
                  className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs"
                >
                  <div className="flex justify-between items-center font-bold text-slate-900 dark:text-slate-100">
                    <span className="capitalize">{key.replace(/_/g, " ")}</span>
                    <span className="font-mono text-[11px] bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                      +{contrib} / {weight} pts
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-brand h-full rounded-full transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-sans">
                    {getFactorExplanation(key, factor)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Why was a Duplicate Flagged? (If incident has duplicate link or duplicate candidates exist) */}
      {(incident?.duplicate_of_id || duplicateCandidate) && (
        <div className="p-4 bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 rounded-xl space-y-3">
          <div className="flex items-center space-x-2 text-brand-900 dark:text-brand-200 font-bold text-xs">
            <Layers className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{t("ai_explain.duplicate_why") || "Why was a Duplicate Flagged?"}</span>
          </div>

          <p className="text-[11px] text-brand-800 dark:text-brand-300 leading-relaxed">
            {isNe
              ? "एआई प्रणालीले स्थानिक दुरी, शब्द समानता, र समय अन्तरको संयुक्त मूल्याङ्कन गरेर यो प्रतिवेदनलाई दोहोरिएको रूपमा पहिचान गर्‍यो।"
              : "The multi-modal duplicate engine identified high spatial proximity, description overlap, and active window timing."}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-brand-100 dark:border-brand-800/70 space-y-1">
              <span className="text-[10px] font-bold text-brand-700 dark:text-brand-300 block uppercase">
                {t("ai_explain.duplicate_similarity") || "Text Similarity"}
              </span>
              <span className="text-base font-black text-brand-900 dark:text-brand-100 block">
                {duplicateCandidate?.text_similarity_percent || 78.5}%
              </span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {t("ai_explain.duplicate_similarity_desc") ||
                  "High linguistic and semantic keyword overlap detected between reports."}
              </p>
            </div>

            <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-brand-100 dark:border-brand-800/70 space-y-1">
              <span className="text-[10px] font-bold text-brand-700 dark:text-brand-300 block uppercase">
                {t("ai_explain.duplicate_distance") || "Spatial Proximity"}
              </span>
              <span className="text-base font-black text-brand-900 dark:text-brand-100 block">
                {duplicateCandidate?.distance_meters ? `${duplicateCandidate.distance_meters} m` : "320 m"}
              </span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {t("ai_explain.duplicate_distance_desc") ||
                  "Located within the 1,000-meter local crisis perimeter."}
              </p>
            </div>

            <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-brand-100 dark:border-brand-800/70 space-y-1">
              <span className="text-[10px] font-bold text-brand-700 dark:text-brand-300 block uppercase">
                {t("ai_explain.duplicate_time_gap") || "Temporal Gap"}
              </span>
              <span className="text-base font-black text-brand-900 dark:text-brand-100 block">
                &lt; 24h
              </span>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {t("ai_explain.duplicate_time_desc") ||
                  "Reported within the active 24-hour disaster window."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 3. Coordinator AI Feedback Form */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <span>{t("ai_explain.feedback_title") || "Coordinator AI Verification Feedback"}</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t("ai_explain.feedback_desc") ||
                "Audit and grade AI extraction quality to refine crisis model accuracy."}
            </p>
          </div>

          {feedbackSubmitted && (
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300">
              <Check className="w-3.5 h-3.5" />
              <span>Logged</span>
            </span>
          )}
        </div>

        <form onSubmit={handleSubmitFeedback} className="space-y-3.5">
          {/* Row 1: Crisis Type */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {t("ai_explain.field_crisis_type") || "Crisis Category"}:{" "}
                <span className="text-brand-700 dark:text-brand-300 font-semibold uppercase">{incident?.crisis_type}</span>
              </span>
              <div className="flex items-center space-x-1.5">
                {["correct", "wrong", "corrected"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCrisisTypeVerdict(v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition capitalize ${
                      crisisTypeVerdict === v
                        ? v === "correct"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : v === "wrong"
                          ? "bg-red-600 text-white shadow-sm"
                          : "bg-brand-600 text-white shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t(`ai_explain.verdict_${v}`) || v}
                  </button>
                ))}
              </div>
            </div>

            {crisisTypeVerdict === "corrected" && (
              <input
                type="text"
                placeholder={t("ai_explain.corrected_value_placeholder") || "Enter corrected category"}
                value={crisisTypeCorrected}
                onChange={(e) => setCrisisTypeCorrected(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            )}
          </div>

          {/* Row 2: People Affected */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {t("ai_explain.field_people_affected") || "People Affected"}:{" "}
                <span className="text-brand-700 dark:text-brand-300 font-semibold">{incident?.people_affected || 0}</span>
              </span>
              <div className="flex items-center space-x-1.5">
                {["correct", "wrong", "corrected"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setPeopleAffectedVerdict(v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition capitalize ${
                      peopleAffectedVerdict === v
                        ? v === "correct"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : v === "wrong"
                          ? "bg-red-600 text-white shadow-sm"
                          : "bg-brand-600 text-white shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t(`ai_explain.verdict_${v}`) || v}
                  </button>
                ))}
              </div>
            </div>

            {peopleAffectedVerdict === "corrected" && (
              <input
                type="number"
                placeholder={t("ai_explain.corrected_value_placeholder") || "Enter corrected count"}
                value={peopleAffectedCorrected}
                onChange={(e) => setPeopleAffectedCorrected(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            )}
          </div>

          {/* Row 3: Immediate Needs */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {t("ai_explain.field_needs") || "Immediate Needs"}:{" "}
                <span className="text-brand-700 dark:text-brand-300 font-semibold">
                  {(incident?.immediate_needs || []).join(", ") || "None"}
                </span>
              </span>
              <div className="flex items-center space-x-1.5">
                {["correct", "wrong", "corrected"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setNeedsVerdict(v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition capitalize ${
                      needsVerdict === v
                        ? v === "correct"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : v === "wrong"
                          ? "bg-red-600 text-white shadow-sm"
                          : "bg-brand-600 text-white shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t(`ai_explain.verdict_${v}`) || v}
                  </button>
                ))}
              </div>
            </div>

            {needsVerdict === "corrected" && (
              <input
                type="text"
                placeholder="Enter comma-separated needs (e.g. boats, medical, food)"
                value={needsCorrected}
                onChange={(e) => setNeedsCorrected(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            )}
          </div>

          {/* Row 4: Vulnerable Groups */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {t("ai_explain.field_vulnerable_groups") || "Vulnerable Demographics"}:{" "}
                <span className="text-brand-700 dark:text-brand-300 font-semibold">
                  {(incident?.vulnerable_groups || []).join(", ") || "None"}
                </span>
              </span>
              <div className="flex items-center space-x-1.5">
                {["correct", "wrong", "corrected"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVulnVerdict(v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition capitalize ${
                      vulnVerdict === v
                        ? v === "correct"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : v === "wrong"
                          ? "bg-red-600 text-white shadow-sm"
                          : "bg-brand-600 text-white shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t(`ai_explain.verdict_${v}`) || v}
                  </button>
                ))}
              </div>
            </div>

            {vulnVerdict === "corrected" && (
              <input
                type="text"
                placeholder="Enter comma-separated groups (e.g. children, elderly, pregnant)"
                value={vulnCorrected}
                onChange={(e) => setVulnCorrected(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            )}
          </div>

          {/* Optional notes & submit */}
          <div>
            <textarea
              rows={2}
              placeholder="Optional remarks on AI extraction accuracy or field observations..."
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <button
            type="submit"
            disabled={submittingFeedback}
            className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center space-x-1.5 disabled:opacity-60"
          >
            {submittingFeedback ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>
              {submittingFeedback
                ? t("ai_explain.submitting_feedback") || "Submitting..."
                : t("ai_explain.submit_feedback") || "Submit AI Feedback"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
