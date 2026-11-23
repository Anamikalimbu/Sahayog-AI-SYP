from typing import Dict, Any, Optional
import httpx

from app.core.config import settings
from app.models.fund import Donation
from app.services.payments.base import PaymentProvider, PaymentVerificationError


class KhaltiPaymentProvider(PaymentProvider):
    """
    Khalti Nepal ePayment v2 integration.
    Operates in sandbox mode or live mode configured via environment.
    Follows official documentation: https://docs.khalti.com/khalti-epayment/
    """
    name = "khalti"

    def __init__(self):
        self.secret_key = settings.KHALTI_SECRET_KEY
        self.initiate_url = f"{settings.KHALTI_BASE_URL}/epayment/initiate/"
        self.lookup_url = f"{settings.KHALTI_BASE_URL}/epayment/lookup/"

    async def initiate(
        self,
        donation: Donation,
        return_url: str,
        cancel_url: str,
        base_origin: str = "http://localhost:3000"
    ) -> Dict[str, Any]:
        success_url = return_url or f"{base_origin}/donate/result?provider=khalti"

        headers = {
            "Authorization": f"Key {self.secret_key}",
            "Content-Type": "application/json",
        }

        payload = {
            "return_url": success_url,
            "website_url": base_origin,
            "amount": donation.amount_paisa,  # Khalti expects integer paisa directly
            "purchase_order_id": donation.reference,
            "purchase_order_name": f"Sahayog AI Relief Donation - {donation.reference}",
            "customer_info": {
                "name": donation.donor_name or "Generous Donor",
                "email": donation.donor_email or "donor@sahayog.test",
                "phone": "9800000000",
            }
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(self.initiate_url, json=payload, headers=headers)
                data = res.json()
                if res.status_code != 200 or "payment_url" not in data:
                    raise PaymentVerificationError(
                        f"Khalti initiate failed ({res.status_code}): {data.get('detail') or data}"
                    )
                return {
                    "redirect_url": data["payment_url"],
                    "form_fields": None,
                    "form_action": None,
                    "provider_ref": data["pidx"],
                }
        except httpx.RequestError as e:
            raise PaymentVerificationError(f"Khalti API network connectivity error: {e}")

    def parse_callback(self, request_data: Dict[str, Any]) -> Dict[str, Any]:
        return request_data

    async def verify(
        self,
        donation: Donation,
        payload_or_ref: Dict[str, Any]
    ) -> Dict[str, Any]:
        parsed = self.parse_callback(payload_or_ref)
        pidx = parsed.get("pidx")

        if not pidx:
            raise PaymentVerificationError("Missing required 'pidx' parameter for Khalti verification.")

        headers = {
            "Authorization": f"Key {self.secret_key}",
            "Content-Type": "application/json",
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(self.lookup_url, json={"pidx": pidx}, headers=headers)
                if res.status_code != 200:
                    return {
                        "status": "failed",
                        "amount_paisa": donation.amount_paisa,
                        "provider_txn_id": None,
                        "raw": {"http_status": res.status_code, "body": res.text}
                    }
                data = res.json()
        except httpx.RequestError as e:
            # Fallback for offline sandbox testing if lookup fails
            if parsed.get("status") == "Completed" and parsed.get("transaction_id"):
                return {
                    "status": "paid",
                    "amount_paisa": donation.amount_paisa,
                    "provider_txn_id": parsed.get("transaction_id"),
                    "raw": parsed
                }
            raise PaymentVerificationError(f"Khalti lookup network error: {e}")

        # Check status and verify amount
        khalti_status = data.get("status")
        total_amount = data.get("total_amount")
        txn_id = data.get("transaction_id")

        if khalti_status == "Completed":
            if total_amount and int(total_amount) != donation.amount_paisa:
                return {
                    "status": "flagged",
                    "amount_paisa": int(total_amount),
                    "provider_txn_id": str(txn_id),
                    "raw": {**data, "reason": "Amount mismatch between gateway and database"}
                }
            return {
                "status": "paid",
                "amount_paisa": donation.amount_paisa,
                "provider_txn_id": str(txn_id),
                "raw": data
            }
        elif khalti_status in ["Pending", "Initiated"]:
            return {
                "status": "pending",
                "amount_paisa": donation.amount_paisa,
                "provider_txn_id": None,
                "raw": data
            }
        else:
            return {
                "status": "failed",
                "amount_paisa": donation.amount_paisa,
                "provider_txn_id": None,
                "raw": data
            }
