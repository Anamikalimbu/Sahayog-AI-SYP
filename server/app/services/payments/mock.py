import uuid
from typing import Dict, Any
from app.models.fund import Donation
from app.services.payments.base import PaymentProvider


class MockPaymentProvider(PaymentProvider):
    """
    Built-in simulated checkout provider.
    Permits end-to-end testing, offline development, and live demos
    without requiring external sandbox gateway credentials or active internet.
    """
    name = "mock"

    async def initiate(
        self,
        donation: Donation,
        return_url: str,
        cancel_url: str,
        base_origin: str = "http://localhost:3000"
    ) -> Dict[str, Any]:
        mock_checkout_url = (
            f"{base_origin}/donate/mock-checkout?"
            f"ref={donation.reference}&amount_paisa={donation.amount_paisa}"
            f"&donor={donation.donor_name}&provider=mock"
        )
        return {
            "redirect_url": mock_checkout_url,
            "provider_ref": f"MOCK-REF-{donation.reference}",
            "form_fields": None,
            "form_action": None,
        }

    async def verify(
        self,
        donation: Donation,
        payload_or_ref: Dict[str, Any]
    ) -> Dict[str, Any]:
        action = payload_or_ref.get("action", "success").lower()
        if action in ["success", "paid", "complete"]:
            return {
                "status": "paid",
                "amount_paisa": donation.amount_paisa,
                "provider_txn_id": payload_or_ref.get("provider_txn_id") or f"MOCK-TXN-{uuid.uuid4().hex[:10].upper()}",
                "raw": {
                    "provider": "mock",
                    "action": action,
                    "simulated": True,
                    "reference": donation.reference,
                }
            }
        elif action in ["failed", "fail"]:
            return {
                "status": "failed",
                "amount_paisa": donation.amount_paisa,
                "provider_txn_id": None,
                "raw": {
                    "provider": "mock",
                    "action": action,
                    "reason": payload_or_ref.get("reason", "Simulated user payment failure"),
                }
            }
        else:
            return {
                "status": "pending",
                "amount_paisa": donation.amount_paisa,
                "provider_txn_id": None,
                "raw": {"provider": "mock", "action": "pending"}
            }

    def parse_callback(self, request_data: Dict[str, Any]) -> Dict[str, Any]:
        return request_data
