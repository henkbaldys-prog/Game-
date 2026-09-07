from __future__ import annotations

import secrets
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Any, ClassVar


class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


HIGH_RISK_ACTIONS = {
    "delete_files",
    "send_message",
    "purchase",
    "change_credentials",
    "system_config",
    "terminal_dangerous",
}


@dataclass
class ApprovalRequest:
    id: str
    action: str
    risk: RiskLevel
    detail: str
    created_at: str
    status: str = "pending"
    replay: dict[str, Any] | None = None  # {"tool": name, "args": {...}}


@dataclass
class EnsureResult:
    allowed: bool
    request_id: str | None = None


@dataclass
class ApprovalGate:
    require_high: bool = True
    auto_approve_low: bool = True
    pending: dict[str, ApprovalRequest] = field(default_factory=dict)
    approved_tokens: set[str] = field(default_factory=set)

    _instance: ClassVar[ApprovalGate | None] = None

    @classmethod
    def get(cls) -> ApprovalGate:
        if cls._instance is None:
            from jarvis_app.config import get_settings

            s = get_settings()
            cls._instance = ApprovalGate(
                require_high=s.jarvis_require_approval_high,
                auto_approve_low=s.jarvis_auto_approve_low,
            )
        return cls._instance

    @classmethod
    def reset(cls) -> None:
        cls._instance = None

    def list_pending(self) -> list[dict[str, Any]]:
        return [
            {
                "id": r.id,
                "action": r.action,
                "risk": r.risk.value,
                "detail": r.detail,
                "created_at": r.created_at,
                "status": r.status,
                "has_replay": bool(r.replay),
            }
            for r in self.pending.values()
            if r.status == "pending"
        ]

    def get_request(self, request_id: str) -> ApprovalRequest | None:
        return self.pending.get(request_id)

    def approve(self, request_id: str) -> bool:
        req = self.pending.get(request_id)
        if not req or req.status != "pending":
            return False
        req.status = "approved"
        self.approved_tokens.add(request_id)
        return True

    def deny(self, request_id: str) -> bool:
        req = self.pending.get(request_id)
        if not req or req.status != "pending":
            return False
        req.status = "denied"
        return True

    async def ensure(
        self,
        *,
        action: str,
        risk: RiskLevel,
        detail: str,
        token: str | None = None,
        replay: dict[str, Any] | None = None,
    ) -> EnsureResult:
        if token and token in self.approved_tokens:
            return EnsureResult(True, token)

        if risk == RiskLevel.LOW and self.auto_approve_low:
            return EnsureResult(True)

        if risk == RiskLevel.MEDIUM and self.auto_approve_low and action not in HIGH_RISK_ACTIONS:
            return EnsureResult(True)

        if risk == RiskLevel.HIGH or action in HIGH_RISK_ACTIONS:
            req_id = token or secrets.token_hex(8)
            if req_id in self.approved_tokens:
                return EnsureResult(True, req_id)
            self.pending[req_id] = ApprovalRequest(
                id=req_id,
                action=action,
                risk=risk,
                detail=detail,
                created_at=datetime.now(timezone.utc).isoformat(),
                replay=replay,
            )
            return EnsureResult(False, req_id)

        return EnsureResult(True)


def requires_approval(action: str, risk: RiskLevel) -> bool:
    return risk == RiskLevel.HIGH or action in HIGH_RISK_ACTIONS
