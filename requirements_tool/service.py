from __future__ import annotations

import json
from typing import Iterable

from requirements_tool.models import RequirementDocument, RequirementIssue
from requirements_tool.prompts import REQUIREMENTS_SYSTEM_PROMPT, build_requirements_prompt


class RequirementsService:
    def __init__(self, ai_client) -> None:
        self.ai_client = ai_client

    def draft_requirements(self, brief: str) -> RequirementDocument:
        raw_response = self.ai_client.create_chat_completion(
            REQUIREMENTS_SYSTEM_PROMPT,
            build_requirements_prompt(brief),
        )
        payload = self._parse_json(raw_response)
        return RequirementDocument.from_dict(payload)

    @staticmethod
    def _parse_json(raw_response: str) -> dict:
        raw_response = raw_response.strip()
        try:
            return json.loads(raw_response)
        except json.JSONDecodeError:
            start = raw_response.find("{")
            end = raw_response.rfind("}")
            if start == -1 or end == -1 or end <= start:
                raise ValueError("AI response did not contain parseable JSON")
            return json.loads(raw_response[start : end + 1])


def issue_to_jira_payload(issue: RequirementIssue, project_key: str) -> dict:
    description_lines = [issue.description.strip(), "", "Acceptance Criteria:"]
    description_lines.extend(f"- {criterion}" for criterion in issue.acceptance_criteria)

    return {
        "fields": {
            "project": {"key": project_key},
            "summary": issue.summary,
            "issuetype": {"name": issue.issue_type},
            "description": "\n".join(description_lines).strip(),
            "labels": issue.labels,
        }
    }


def document_to_jira_payloads(document: RequirementDocument, project_key: str) -> list[dict]:
    return [issue_to_jira_payload(issue, project_key) for issue in document.issues]


def format_requirement_document(document: RequirementDocument) -> str:
    return json.dumps(document.to_dict(), indent=2)


def summarize_created_issues(results: Iterable[dict]) -> str:
    lines = []
    for result in results:
        key = result.get("key", "<unknown>")
        self_link = result.get("self", "")
        lines.append(f"{key} {self_link}".strip())
    return "\n".join(lines)

