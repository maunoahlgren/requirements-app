from __future__ import annotations

from dataclasses import asdict, dataclass, field


@dataclass
class RequirementIssue:
    summary: str
    description: str
    issue_type: str = "Story"
    labels: list[str] = field(default_factory=list)
    acceptance_criteria: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class RequirementDocument:
    title: str
    summary: str
    business_goal: str
    users: list[str] = field(default_factory=list)
    scope: list[str] = field(default_factory=list)
    non_goals: list[str] = field(default_factory=list)
    assumptions: list[str] = field(default_factory=list)
    risks: list[str] = field(default_factory=list)
    acceptance_criteria: list[str] = field(default_factory=list)
    issues: list[RequirementIssue] = field(default_factory=list)

    def to_dict(self) -> dict:
        payload = asdict(self)
        payload["issues"] = [issue.to_dict() for issue in self.issues]
        return payload

    @classmethod
    def from_dict(cls, payload: dict) -> "RequirementDocument":
        return cls(
            title=payload["title"],
            summary=payload["summary"],
            business_goal=payload["business_goal"],
            users=list(payload.get("users", [])),
            scope=list(payload.get("scope", [])),
            non_goals=list(payload.get("non_goals", [])),
            assumptions=list(payload.get("assumptions", [])),
            risks=list(payload.get("risks", [])),
            acceptance_criteria=list(payload.get("acceptance_criteria", [])),
            issues=[RequirementIssue(**issue) for issue in payload.get("issues", [])],
        )

