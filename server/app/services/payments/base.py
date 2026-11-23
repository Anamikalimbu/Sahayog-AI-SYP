from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from app.models.fund import Donation


class PaymentProviderException(Exception):
    """Base exception for payment provider errors."""
    pass


class PaymentVerificationError(PaymentProviderException):
    """Raised when signature, amount, or reference validation fails."""
    pass


class PaymentProvider(ABC):
    """
    Abstract provider-agnostic payment gateway interface.
    Allows swappable implementations (eSewa, Khalti, MockProvider)
    without coupling business logic or database state to gateway idiosyncrasies.
    """
    name: str

    @abstractmethod
    async def initiate(
        self,
        donation: Donation,
        return_url: str,
        cancel_url: str,
        base_origin: str = "http://localhost:3000"
    ) -> Dict[str, Any]:
        """
        Initiates a payment session with the gateway.
        Returns:
            {
                "redirect_url": Optional[str],
                "form_fields": Optional[Dict[str, Any]],
                "form_action": Optional[str],
                "provider_ref": str
            }
        """
        pass

    @abstractmethod
    async def verify(
        self,
        donation: Donation,
        payload_or_ref: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Performs authoritative server-to-server payment verification.
        Returns:
            {
                "status": "paid" | "failed" | "pending",
                "amount_paisa": int,
                "provider_txn_id": str,
                "raw": Dict[str, Any]
            }
        """
        pass

    @abstractmethod
    def parse_callback(self, request_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Parses and extracts gateway callback or webhook payload.
        Returns normalized dictionary.
        """
        pass

    async def refund(
        self,
        donation: Donation,
        amount_paisa: int,
        reason: str
    ) -> Dict[str, Any]:
        """
        Issues a refund if supported by the provider.
        Default implementation raises NotImplementedError.
        """
        raise NotImplementedError(f"Refund is not supported by {self.name} provider.")
