import pytest
from app.services.scoring import compute_priority_score
from app.models.incident import PriorityLabelEnum


def test_compute_priority_score_bounds():
    # Test boundary limits
    score_low, label_low, factors_low = compute_priority_score(
        crisis_type="other",
        people_affected=0,
        immediate_needs=[],
        vulnerable_groups=[],
        verification_state="rejected",
        ai_confidence=0.1,
        hours_elapsed=0.0
    )
    assert 0.0 <= score_low <= 100.0
    assert label_low == PriorityLabelEnum.LOW.value

    score_high, label_high, factors_high = compute_priority_score(
        crisis_type="earthquake",
        people_affected=500,
        immediate_needs=["rescue", "medical", "shelter"],
        vulnerable_groups=["children", "elderly", "pregnant", "disabled"],
        verification_state="verified",
        ai_confidence=0.99,
        hours_elapsed=5.0
    )
    assert 0.0 <= score_high <= 100.0
    assert score_high >= 80.0
    assert label_high == PriorityLabelEnum.CRITICAL.value


def test_people_affected_log_monotonicity():
    score_10, _, _ = compute_priority_score(
        crisis_type="flood",
        people_affected=10,
        immediate_needs=[],
        vulnerable_groups=[]
    )
    score_100, _, _ = compute_priority_score(
        crisis_type="flood",
        people_affected=100,
        immediate_needs=[],
        vulnerable_groups=[]
    )
    assert score_100 > score_10


def test_vulnerability_points():
    _, _, factors_0 = compute_priority_score("flood", 10, [], [])
    _, _, factors_2 = compute_priority_score("flood", 10, [], ["children", "elderly"])

    assert factors_0["vulnerability"]["contribution"] == 0.0
    assert factors_2["vulnerability"]["contribution"] == 10.0


def test_verification_state_contributions():
    _, _, f_unverif = compute_priority_score("flood", 10, [], [], verification_state="unverified")
    _, _, f_review = compute_priority_score("flood", 10, [], [], verification_state="needs_review")
    _, _, f_verif = compute_priority_score("flood", 10, [], [], verification_state="verified")
    _, _, f_reject = compute_priority_score("flood", 10, [], [], verification_state="rejected")

    assert f_reject["verification"]["contribution"] == 0.0
    assert f_unverif["verification"]["contribution"] == 3.0
    assert f_review["verification"]["contribution"] == 5.0
    assert f_verif["verification"]["contribution"] == 10.0


def test_explainable_factors_structure():
    score, label, factors = compute_priority_score(
        crisis_type="landslide",
        people_affected=15,
        immediate_needs=["rescue"],
        vulnerable_groups=["children"],
        verification_state="verified",
        ai_confidence=0.88,
        hours_elapsed=1.5
    )
    expected_keys = ["severity", "people_affected", "vulnerability", "verification", "ai_confidence", "time_elapsed"]
    for k in expected_keys:
        assert k in factors
        assert "weight" in factors[k]
        assert "contribution" in factors[k]
        assert "value" in factors[k]
        assert "explanation" in factors[k]

    # Verify sum of contributions matches total_score
    contrib_sum = sum(factors[k]["contribution"] for k in expected_keys)
    assert abs(round(contrib_sum, 1) - score) <= 0.1
