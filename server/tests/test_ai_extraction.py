import pytest
from app.services.ai.client import MockLLMClient, get_llm_client, normalize_nepali_digits


def test_normalize_nepali_digits():
    assert normalize_nepali_digits("१२३४५") == "12345"
    assert normalize_nepali_digits("बाढी १५ जना") == "बाढी 15 जना"
    assert normalize_nepali_digits("No digits") == "No digits"


def test_mock_client_english_extraction():
    client = MockLLMClient()
    text = (
        "Massive flood in Sunsari near Itahari. Around 25 people are trapped on rooftops. "
        "Urgent rescue boats and clean drinking water needed. There are children and elderly people."
    )
    res = client.extract_crisis_data(text)

    assert res["crisis_type"] == "flood"
    assert res["people_affected"] == 25
    assert "rescue" in res["immediate_needs"]
    assert "clean water" in res["immediate_needs"]
    assert "children" in res["vulnerable_groups"]
    assert "elderly" in res["vulnerable_groups"]
    assert res["district"] == "Sunsari"
    assert res["confidence_score"] >= 0.75
    assert res["urgency_level"] == "critical"
    assert len(res["normalized_summary"]) > 10


def test_mock_client_nepali_extraction():
    client = MockLLMClient()
    # Authentic Nepali crisis report
    text = "इटहरी-४ सुनसरीमा भीषण बाढी आएको छ, १५ जना बालबालिका र वृद्धहरू फसेका छन्, डुङ्गा र खानेपानी तुरुन्त चाहियो।"
    res = client.extract_crisis_data(text)

    assert res["crisis_type"] == "flood"
    assert res["people_affected"] == 15
    assert "rescue" in res["immediate_needs"]
    assert "clean water" in res["immediate_needs"]
    assert "children" in res["vulnerable_groups"]
    assert "elderly" in res["vulnerable_groups"]
    assert res["district"] == "Sunsari"
    assert res["confidence_score"] >= 0.75
    assert res["urgency_level"] == "critical"


def test_mock_client_low_confidence_on_vague_input():
    client = MockLLMClient()
    text = "Help us please"
    res = client.extract_crisis_data(text)

    # Very short, unspecific reports must have low confidence to trigger human review
    assert res["confidence_score"] < 0.60
    assert res["crisis_type"] == "other"


def test_get_llm_client_default():
    client = get_llm_client()
    assert client is not None
    assert isinstance(client, MockLLMClient)


def test_schema_validation_and_clamping():
    from app.services.ai.client import validate_and_sanitize_crisis_output, ALLOWED_KEYS

    # Clamping test
    raw = {
        "crisis_type": "flood",
        "people_affected": 20,
        "immediate_needs": ["rescue"],
        "vulnerable_groups": [],
        "confidence_score": 1.75,
        "unexpected_key": "hallucinated_data"
    }
    sanitized = validate_and_sanitize_crisis_output(raw)
    assert sanitized["confidence_score"] == 1.0
    assert "unexpected_key" not in sanitized
    assert set(sanitized.keys()).issubset(ALLOWED_KEYS)

    # Negative confidence clamping
    sanitized_neg = validate_and_sanitize_crisis_output(dict(raw, confidence_score=-0.25))
    assert sanitized_neg["confidence_score"] == 0.0

    # Invalid crisis type rejection
    with pytest.raises(ValueError, match="Invalid crisis_type"):
        validate_and_sanitize_crisis_output(dict(raw, crisis_type="cyber_attack"))

    # Invalid people affected rejection
    with pytest.raises(ValueError, match="out of range"):
        validate_and_sanitize_crisis_output(dict(raw, people_affected=-5))


def test_gemini_client_fallback_and_schema():
    from app.services.ai.client import GeminiLLMClient

    client = GeminiLLMClient(api_key="invalid_test_key")
    res = client.extract_crisis_data("Heavy landslide blocking highway in Sindhupalchok, 10 travelers trapped.")
    assert res["crisis_type"] == "landslide"
    assert res["people_affected"] == 10
    assert 0.0 <= res["confidence_score"] <= 1.0
    assert "Gemini-Fallback" in res["model_used"]
