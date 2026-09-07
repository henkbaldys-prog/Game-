"""Permission / approval stubs — full enforcement in Phase 6."""

from __future__ import annotations

from enum import Enum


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
}


def requires_approval(action: str, risk: RiskLevel) -> bool:
    return risk == RiskLevel.HIGH or action in HIGH_RISK_ACTIONS
