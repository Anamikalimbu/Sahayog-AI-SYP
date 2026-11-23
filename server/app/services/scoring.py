import math
from typing import Dict, Any, List, Optional, Tuple

from app.models.incident import PriorityLabelEnum


def compute_priority_score(
    crisis_type: str,
    people_affected: Optional[int],
    immediate_needs: List[str],
    vulnerable_groups: List[str],
    verification_state: str = "unverified",
    ai_confidence: float = 0.85,
    hours_elapsed: float = 0.0
) -> Tuple[float, str, Dict[str, Any]]:
    """Compute transparent, explainable multi-factor crisis priority score.
    
    Formula:
      Total (100 max) = Severity (30) + People Affected (20) + Vulnerability (15) 
                        + Verification (10) + AI Confidence (10) + Time Escalation (15)
    
    Returns:
      (total_score, priority_label, factor_breakdown)
    """
    # 1. Severity & Urgency Factor (30 pts max)
    base_severity = {
        "earthquake": 30.0,
        "flood": 26.0,
        "landslide": 26.0,
        "fire": 24.0,
        "medical": 22.0,
        "other": 12.0,
    }.get(crisis_type.lower(), 15.0)

    # Needs multiplier/bonus
    needs_bonus = 0.0
    for need in immediate_needs:
        n = need.lower()
        if "rescue" in n or "trapped" in n or "boat" in n:
            needs_bonus = max(needs_bonus, 4.0)
        elif "medical" in n:
            needs_bonus = max(needs_bonus, 2.0)

    severity_contrib = round(min(30.0, base_severity + needs_bonus), 1)

    # 2. People Affected Factor (20 pts max)
    # Logarithmic scaling: 1 person -> ~6 pts, 10 -> 10.4 pts, 50 -> 17 pts, 100+ -> 20 pts
    people = max(1, people_affected if people_affected is not None else 1)
    people_ratio = min(1.0, math.log10(people + 1) / 2.0)
    people_contrib = round(people_ratio * 20.0, 1)

    # 3. Vulnerability Factor (15 pts max)
    # 5 points per recognized vulnerable demographic (children, elderly, pregnant, disabled)
    vuln_count = len(vulnerable_groups)
    vuln_contrib = round(min(15.0, vuln_count * 5.0), 1)

    # 4. Verification State (10 pts max)
    v_state = verification_state.lower()
    if v_state == "verified":
        verif_contrib = 10.0
    elif v_state == "needs_review":
        verif_contrib = 5.0
    elif v_state == "rejected":
        verif_contrib = 0.0
    else:  # unverified
        verif_contrib = 3.0

    # 5. AI Confidence (10 pts max)
    conf_clamped = max(0.0, min(1.0, ai_confidence))
    conf_contrib = round(conf_clamped * 10.0, 1)

    # 6. Time Escalation / Decay (15 pts max)
    # Critical unaddressed reports gain urgency over time (+3.0 pts per hour unattended)
    if v_state != "rejected" and hours_elapsed > 0:
        time_contrib = round(min(15.0, hours_elapsed * 3.0), 1)
    else:
        time_contrib = 0.0

    # Total Score computation
    raw_total = severity_contrib + people_contrib + vuln_contrib + verif_contrib + conf_contrib + time_contrib
    total_score = round(max(0.0, min(100.0, raw_total)), 1)

    # Categorical Priority Label
    if total_score >= 75.0:
        label = PriorityLabelEnum.CRITICAL.value
    elif total_score >= 55.0:
        label = PriorityLabelEnum.HIGH.value
    elif total_score >= 35.0:
        label = PriorityLabelEnum.MEDIUM.value
    else:
        label = PriorityLabelEnum.LOW.value

    factors = {
        "severity": {
            "weight": 30,
            "contribution": severity_contrib,
            "value": crisis_type,
            "explanation": f"Base severity for {crisis_type} ({base_severity} pts) + needs bonus ({needs_bonus} pts)."
        },
        "people_affected": {
            "weight": 20,
            "contribution": people_contrib,
            "value": people,
            "explanation": f"Log-scaled impact for {people} reported individuals."
        },
        "vulnerability": {
            "weight": 15,
            "contribution": vuln_contrib,
            "value": vuln_count,
            "explanation": f"{vuln_count} vulnerable demographic categories identified."
        },
        "verification": {
            "weight": 10,
            "contribution": verif_contrib,
            "value": v_state,
            "explanation": f"Operational confidence weight for status '{v_state}'."
        },
        "ai_confidence": {
            "weight": 10,
            "contribution": conf_contrib,
            "value": round(conf_clamped, 2),
            "explanation": f"NLP model certainty score of {round(conf_clamped * 100)}%."
        },
        "time_elapsed": {
            "weight": 15,
            "contribution": time_contrib,
            "value": f"{round(hours_elapsed, 1)}h",
            "explanation": f"Urgency escalation for {round(hours_elapsed, 1)} hours elapsed."
        }
    }

    return total_score, label, factors
