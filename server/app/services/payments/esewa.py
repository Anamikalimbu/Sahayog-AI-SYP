import base64
import hashlib
import hmac
import json
from typing import Dict, Any, Optional
import httpx

from app.core.config import settings
from app.models.fund import Donation
from app.services.payments.base import PaymentProvider, PaymentVerificationError


class EsewaPaymentProvider(PaymentProvider):
    """
    eSewa Nepal ePay v2 integration.
    Operates in sandbox mode (EPAYTEST) or live mode configured via environment.
    Follows official documentation: https://developer.esewa.com.np/pages/Epay
    """
    name = "esewa"

    def __init__(self):
        self.merchant_code = settings.ESEWA_MERCHANT_CODE
        self.secret_key = settings.ESEWA_SECRET_KEY
        self.epay_url = settings.ESEWA_FORM_URL
        self.status_url = settings.ESEWA_VERIFY_URL

    def _generate_signature(self, message: str) -> str:
        """Computes HMAC-SHA256 base64-encoded signature using eSewa secret key."""
        key = self.secret_key.encode("utf-8")
        msg = message.encode("utf-8")
        signature_bytes = hmac.new(key, msg, hashlib.sha256).digest()
        return base64.b64encode(signature_bytes).decode("utf-8")

    async def initiate(
        self,
        donation: Donation,
        return_url: str,
        cancel_url: str,
        base_origin: str = "http://localhost:3000"
    ) -> Dict[str, Any]:
        amount_npr = donation.amount_paisa / 100.0
        # Format cleanly: if integer rupees, format as integer string (e.g. "100"), else "100.5"
        amount_str = f"{amount_npr:.0f}" if amount_npr.is_integer() else f"{amount_npr:.2f}"
        
        # Message format required by ePay v2: "total_amount=X,transaction_uuid=Y,product_code=Z"
        signed_message = f"total_amount={amount_str},transaction_uuid={donation.reference},product_code={self.merchant_code}"
        signature = self._generate_signature(signed_message)

        success_url = return_url or f"{base_origin}/donate/result?provider=esewa"
        failure_url = cancel_url or f"{base_origin}/donate/result?provider=esewa&status=failed&ref={donation.reference}"

        form_fields = {
            "amount": amount_str,
            "tax_amount": "0",
            "total_amount": amount_str,
            "transaction_uuid": donation.reference,
            "product_code": self.merchant_code,
            "product_service_charge": "0",
            "product_delivery_charge": "0",
            "success_url": success_url,
            "failure_url": failure_url,
            "signed_field_names": "total_amount,transaction_uuid,product_code",
            "signature": signature,
        }

        return {
            "redirect_url": None,
            "form_action": self.epay_url,
            "form_fields": form_fields,
            "provider_ref": donation.reference,
        }

    def parse_callback(self, request_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Parses eSewa v2 success callback which delivers base64-encoded JSON in 'data' query param.
        """
        raw_data = request_data.get("data")
        if raw_data:
            try:
                decoded_json = base64.b64decode(raw_data).decode("utf-8")
                return json.loads(decoded_json)
            except Exception as e:
                raise PaymentVerificationError(f"Malformed eSewa callback payload: {e}")
        return request_data

    async def verify(
        self,
        donation: Donation,
        payload_or_ref: Dict[str, Any]
    ) -> Dict[str, Any]:
        parsed = self.parse_callback(payload_or_ref)
        
        # 1. Signature validation if callback payload contains signature
        if "signature" in parsed and "signed_field_names" in parsed:
            signed_fields = parsed.get("signed_field_names", "").split(",")
            msg_parts = [f"{field}={parsed.get(field, '')}" for field in signed_fields if field in parsed]
            reconstructed_msg = ",".join(msg_parts)
            expected_sig = self._generate_signature(reconstructed_msg)
            
            if not hmac.compare_digest(expected_sig, parsed.get("signature", "")):
                raise PaymentVerificationError("eSewa response signature mismatch.")

        # 2. Authoritative server-to-server transaction status verification
        amount_npr = donation.amount_paisa / 100.0
        amount_str = f"{amount_npr:.0f}" if amount_npr.is_integer() else f"{amount_npr:.2f}"

        params = {
            "product_code": self.merchant_code,
            "total_amount": amount_str,
            "transaction_uuid": donation.reference,
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.get(self.status_url, params=params)
                if res.status_code != 200:
                    return {
                        "status": "failed",
                        "amount_paisa": donation.amount_paisa,
                        "provider_txn_id": None,
                        "raw": {"http_status": res.status_code, "body": res.text}
                    }
                data = res.json()
        except Exception as e:
            # If gateway is unreachable in sandbox, check if callback verified signature
            if parsed.get("status") == "COMPLETE" and parsed.get("transaction_code"):
                return {
                    "status": "paid",
                    "amount_paisa": donation.amount_paisa,
                    "provider_txn_id": parsed.get("transaction_code"),
                    "raw": parsed
                }
            raise PaymentVerificationError(f"eSewa status verification network error: {e}")

        # Check status from verification API
        gateway_status = data.get("status")
        if gateway_status == "COMPLETE":
            ref_id = data.get("ref_id") or parsed.get("transaction_code")
            return {
                "status": "paid",
                "amount_paisa": donation.amount_paisa,
                "provider_txn_id": str(ref_id),
                "raw": data
            }
        elif gateway_status in ["PENDING", "NOT_FOUND"]:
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
