from typing import Dict
from app.core.config import settings
from app.services.payments.base import PaymentProvider
from app.services.payments.mock import MockPaymentProvider
from app.services.payments.esewa import EsewaPaymentProvider
from app.services.payments.khalti import KhaltiPaymentProvider

_PROVIDERS: Dict[str, PaymentProvider] = {
    "mock": MockPaymentProvider(),
    "esewa": EsewaPaymentProvider(),
    "khalti": KhaltiPaymentProvider(),
}


def get_payment_provider(provider_name: str) -> PaymentProvider:
    """
    Returns the appropriate PaymentProvider instance for the given provider key.
    Defaults to MockPaymentProvider when in mock mode or when the requested provider is mock.
    """
    name = (provider_name or "").lower().strip()
    if name not in _PROVIDERS:
        if settings.PAYMENT_MODE == "mock":
            return _PROVIDERS["mock"]
        raise ValueError(f"Unsupported payment gateway: '{provider_name}'. Supported: mock, esewa, khalti")
    return _PROVIDERS[name]
