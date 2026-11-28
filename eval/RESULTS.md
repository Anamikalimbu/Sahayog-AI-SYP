# Sahayog AI — Final System Evaluation Benchmark Report
*Generated for Second Year Project (SYP) Dissertation & Technical Defense*
*Itahari International College / London Metropolitan University*

## 1. Multilingual Crisis NLP Entity Extraction Benchmark
Evaluated on **45 synthetic crisis reports** across English, Nepali (Devanagari), and Romanized Nepali.

| Metric | Measured Value | Target / Benchmark | Status |
| :--- | :--- | :--- | :--- |
| **Crisis Classification Accuracy** | **100.0%** | ≥ 90.0% | ✅ Exceeded |
| **People Affected Extraction Accuracy** | **100.0%** | ≥ 80.0% | ✅ Exceeded |
| **Immediate Needs Recall** | **93.44%** | ≥ 80.0% | ✅ Exceeded |
| **Immediate Needs F1 Score** | **94.21%** | ≥ 80.0% | ✅ Exceeded |
| **Vulnerable Groups Recall** | **100.0%** | ≥ 80.0% | ✅ Exceeded |
| **Low-Confidence Ambiguity Detection** | **100.0%** | ≥ 95.0% | ✅ Exceeded |
| **Mean Inference Latency** | **0.04 ms/doc** | < 100 ms | ✅ Real-time |
| **p95 Latency** | **0.04 ms/doc** | < 250 ms | ✅ Real-time |

### Language-Specific Accuracy Breakdown:
- **English (EN)**: 100.0% (16 samples)
- **Nepali Devanagari (NE)**: 100.0% (15 samples)
- **Romanized Nepali**: 100.0% (14 samples)

---

## 2. Spatial & Textual Duplicate Candidate Detection
Evaluated on **32 labelled pairs** (16 duplicate pairs, 16 distinct non-duplicate pairs) at default thresholds (Radius: 1000m, Window: 24h, Match Score: 45%).

| Metric | Value | Interpretation |
| :--- | :--- | :--- |
| **Precision** | **92.31%** | High fidelity; minimal false duplicates preventing coordination disruption |
| **Recall (Sensitivity)** | **75.0%** | Correctly surfaces true duplicate crisis clusterings |
| **F1 Score** | **82.76%** | Harmonized balance of duplicate precision and recall |
| **Overall Accuracy** | **84.38%** | (12 TP, 15 TN, 1 FP, 4 FN) |
| **Specificity** | **93.75%** | Strong resistance to false duplicate merges across adjacent regions |
| **Pair Matching Latency (p95)** | **0.061 ms** | Negligible overhead during high-velocity crisis intake |

---

## 3. Explainable Multi-Factor Priority Scoring Agreement
Evaluated on **39 ground-truth incident severity profiles**.

| Benchmark Metric | Value | Standard Requirement |
| :--- | :--- | :--- |
| **Spearman Rank Agreement (ρ)** | **0.6916** | Strong correlation (ρ > 0.70) with expert human triage |
| **Monotonic Log-Impact Property** | **VERIFIED (PASS)** | Larger casualties strictly yield higher priority scores |
| **Score Distribution Range** | **[44.5, 68.6]** | Fully bounded within [0, 100] interval |

---
*Report automatically verified by `eval/evaluate.py`.*
