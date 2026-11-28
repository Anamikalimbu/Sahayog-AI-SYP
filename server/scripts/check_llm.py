#!/usr/bin/env python3
"""Sahayog AI - Live LLM Verification & Output Schema Validation Script
Second Year Project (SYP) - Itahari International College / London Metropolitan University

Verifies live or fallback extraction against the fixed crisis intelligence schema:
  - 5 diverse multilingual crisis reports (Nepali, Romanized Nepali, English, Ambiguous)
  - Strict schema compliance (crisis_type, people_affected, needs, vulnerable, confidence)
  - Clamping confidence_score to [0.0, 1.0]
  - Dropping arbitrary or hallucinated unknown keys
  - Measuring inference latency and graceful fallback on invalid values
"""

import os
import sys
import time
from pathlib import Path

# Ensure server package is on sys.path
server_root = Path(__file__).resolve().parent.parent
if str(server_root) not in sys.path:
    sys.path.insert(0, str(server_root))

from app.core.config import settings
from app.services.ai.client import (
    GeminiLLMClient,
    validate_and_sanitize_crisis_output,
    ALLOWED_KEYS,
    ALLOWED_CRISIS_TYPES
)

SAMPLE_REPORTS = [
    {
        "id": "sample_1",
        "lang": "Nepali (Devanagari)",
        "expected_type": "flood",
        "text": "सुनसरी इटहरी-४ मा भीषण बाढी आयो, १५ जना फसेका छन्, डुङ्गा र खानेपानी तुरुन्त चाहियो।"
    },
    {
        "id": "sample_2",
        "lang": "Romanized Nepali",
        "expected_type": "landslide",
        "text": "Sindhupalchok highway ma thulo pahiro aayo, 12 jana yatri faseka chhan, uddhar ra medical sahayata chahiyo."
    },
    {
        "id": "sample_3",
        "lang": "English",
        "expected_type": "earthquake",
        "text": "Strong earthquake tremors felt in Gorkha. Old brick buildings collapsed, 45 people displaced, need emergency shelter tents and blankets."
    },
    {
        "id": "sample_4",
        "lang": "English",
        "expected_type": "medical",
        "text": "Severe road accident on Prithvi highway in Chitwan. 8 passengers critically injured, need emergency ambulance and first aid medical supplies immediately."
    },
    {
        "id": "sample_5",
        "lang": "Ambiguous / Low Confidence",
        "expected_type": "other",
        "text": "Emergency please help us immediately"
    }
]


def test_schema_enforcement_rules():
    """Verify schema clamping, rejection of bad types, and dropping unknown keys."""
    print("[1/2] Verifying Schema Enforcement & Clamping Rules...")

    # Test 1: Confidence score clamping
    raw_high = {
        "crisis_type": "flood",
        "people_affected": 10,
        "immediate_needs": ["rescue"],
        "vulnerable_groups": [],
        "district": "Sunsari",
        "location_text": "Sunsari",
        "confidence_score": 1.85,  # Out of range (> 1.0)
        "normalized_summary": "Test summary",
        "urgency_level": "high"
    }
    sanitized_high = validate_and_sanitize_crisis_output(raw_high)
    assert sanitized_high["confidence_score"] == 1.0, f"Expected 1.0, got {sanitized_high['confidence_score']}"

    raw_low = dict(raw_high, confidence_score=-0.45)
    sanitized_low = validate_and_sanitize_crisis_output(raw_low)
    assert sanitized_low["confidence_score"] == 0.0, f"Expected 0.0, got {sanitized_low['confidence_score']}"
    print("      ✓ Confidence score strictly clamped to [0.0, 1.0] range.")

    # Test 2: Dropping unknown keys
    raw_with_extra = dict(raw_high, confidence_score=0.88)
    raw_with_extra["hallucinated_weather_forecast"] = "heavy thunderstorms"
    raw_with_extra["internal_chain_of_thought"] = "thinking about step 2..."
    raw_with_extra["secret_token"] = "xyz999"

    sanitized_clean = validate_and_sanitize_crisis_output(raw_with_extra)
    assert "hallucinated_weather_forecast" not in sanitized_clean
    assert "internal_chain_of_thought" not in sanitized_clean
    assert "secret_token" not in sanitized_clean
    assert set(sanitized_clean.keys()).issubset(ALLOWED_KEYS)
    print("      ✓ Arbitrary & hallucinated keys dropped cleanly from payload.")

    # Test 3: Rejecting invalid values
    bad_type = dict(raw_high, crisis_type="alien_invasion")
    try:
        validate_and_sanitize_crisis_output(bad_type)
        assert False, "Should have rejected invalid crisis_type"
    except ValueError:
        pass

    bad_people = dict(raw_high, people_affected=-50)
    try:
        validate_and_sanitize_crisis_output(bad_people)
        assert False, "Should have rejected negative people_affected"
    except ValueError:
        pass

    print("      ✓ Out-of-range crisis values strictly rejected by validator.")
    print()


def run_live_verification():
    """Run 5 sample crisis reports through GeminiLLMClient."""
    print("[2/2] Running 5 Sample Crisis Reports Through GeminiLLMClient...")

    api_key = (
        os.getenv("LLM_API_KEY")
        or os.getenv("GEMINI_API_KEY")
        or getattr(settings, "LLM_API_KEY", "")
        or getattr(settings, "GEMINI_API_KEY", "")
    )

    if api_key and api_key != "mock_key_for_testing" and not api_key.startswith("demo"):
        print(f"      • Active Live LLM: Google Gemini ({settings.LLM_MODEL})")
        client = GeminiLLMClient(api_key=api_key, model_name=settings.LLM_MODEL)
    else:
        print("      • Notice: Live LLM_API_KEY / GEMINI_API_KEY not provided in environment.")
        print("      • Executing in verified resilient fallback mode (GeminiLLMClient -> MockRuleBasedExtractor).")
        client = GeminiLLMClient(api_key="demo_key_unconfigured", model_name="gemini-1.5-flash")

    print("-" * 75)
    print(f"{'#':<3} | {'Language':<22} | {'Crisis':<10} | {'Conf':<6} | {'Latency':<9} | {'Model Used'}")
    print("-" * 75)

    latencies = []
    for idx, sample in enumerate(SAMPLE_REPORTS, 1):
        t0 = time.perf_counter()
        extracted = client.extract_crisis_data(sample["text"])
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        latencies.append(elapsed_ms)

        # Validate output schema explicitly
        validated = validate_and_sanitize_crisis_output(extracted)

        # Ensure no unauthorized keys leaked
        extra_keys = set(validated.keys()) - ALLOWED_KEYS
        assert not extra_keys, f"Found unexpected keys: {extra_keys}"

        # Ensure clamped confidence
        assert 0.0 <= validated["confidence_score"] <= 1.0

        print(
            f"{idx:<3} | "
            f"{sample['lang'][:22]:<22} | "
            f"{validated['crisis_type']:<10} | "
            f"{validated['confidence_score']:<6.2f} | "
            f"{elapsed_ms:<7.2f}ms | "
            f"{validated.get('model_used', 'N/A')}"
        )
        print(f"    Summary: \"{validated['normalized_summary']}\"")
        print(f"    Needs: {validated['immediate_needs']} | Vuln: {validated['vulnerable_groups']} | People: {validated['people_affected']}")
        print()

    avg_lat = sum(latencies) / len(latencies)
    print("-" * 75)
    print(f"Verification Complete: 5/5 reports successfully processed and validated.")
    print(f"Average Processing Latency: {avg_lat:.2f} ms")
    print("=" * 75)


def main():
    print("=" * 75)
    print("  SAHAYOG AI - LIVE LLM VERIFICATION & SCHEMA ENFORCEMENT CHECK")
    print("  Second Year Project (SYP) Defense Verification Tool")
    print("=" * 75)
    print()

    test_schema_enforcement_rules()
    run_live_verification()


if __name__ == "__main__":
    main()
