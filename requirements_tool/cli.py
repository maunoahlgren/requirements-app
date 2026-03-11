from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from requirements_tool.ai_client import OpenAICompatibleClient
from requirements_tool.config import AppConfig
from requirements_tool.jira_client import JiraClient
from requirements_tool.models import RequirementDocument
from requirements_tool.service import (
    RequirementsService,
    document_to_jira_payloads,
    format_requirement_document,
    summarize_created_issues,
)


def read_brief(args: argparse.Namespace) -> str:
    if args.brief_text:
        return args.brief_text
    if args.brief_file:
        return Path(args.brief_file).read_text(encoding="utf-8")
    raise SystemExit("Provide either --brief-text or --brief-file")


def build_ai_client(config: AppConfig) -> OpenAICompatibleClient:
    if not config.openai_api_key:
        raise SystemExit("OPENAI_API_KEY is required for drafting requirements")
    return OpenAICompatibleClient(
        api_key=config.openai_api_key,
        model=config.openai_model,
        base_url=config.openai_base_url,
    )


def build_jira_client(config: AppConfig) -> JiraClient:
    missing = [
        name
        for name, value in [
            ("JIRA_BASE_URL", config.jira_base_url),
            ("JIRA_EMAIL", config.jira_email),
            ("JIRA_API_TOKEN", config.jira_api_token),
        ]
        if not value
    ]
    if missing:
        raise SystemExit(f"Missing Jira settings: {', '.join(missing)}")
    return JiraClient(config.jira_base_url, config.jira_email, config.jira_api_token)


def write_output(path: str | None, content: str) -> None:
    if path:
        Path(path).write_text(content + "\n", encoding="utf-8")
        return
    print(content)


def run_draft(args: argparse.Namespace, config: AppConfig) -> int:
    brief = read_brief(args)
    service = RequirementsService(build_ai_client(config))
    document = service.draft_requirements(brief)
    content = format_requirement_document(document)
    write_output(args.output, content)
    return 0


def load_requirements(path: str) -> RequirementDocument:
    try:
        content = Path(path).read_text(encoding="utf-8")
    except FileNotFoundError as exc:
        raise SystemExit(f"Requirements file not found: {path}") from exc

    try:
        payload = json.loads(content)
    except json.JSONDecodeError as exc:
        raise SystemExit(f"Requirements file is not valid JSON: {path}") from exc

    return RequirementDocument.from_dict(payload)


def run_sync(args: argparse.Namespace, config: AppConfig) -> int:
    document = load_requirements(args.requirements_file)
    project_key = args.project_key or config.jira_project_key
    if not project_key:
        raise SystemExit("Provide --project-key or set JIRA_PROJECT_KEY")

    payloads = document_to_jira_payloads(document, project_key)
    if not args.apply:
        write_output(args.output, json.dumps(payloads, indent=2))
        return 0

    jira_client = build_jira_client(config)
    created = [jira_client.create_issue(payload) for payload in payloads]
    write_output(args.output, summarize_created_issues(created))
    return 0


def run_draft_and_sync(args: argparse.Namespace, config: AppConfig) -> int:
    brief = read_brief(args)
    service = RequirementsService(build_ai_client(config))
    document = service.draft_requirements(brief)
    requirements_output = args.requirements_output
    if requirements_output:
        Path(requirements_output).write_text(format_requirement_document(document) + "\n", encoding="utf-8")

    project_key = args.project_key or config.jira_project_key
    if not project_key:
        raise SystemExit("Provide --project-key or set JIRA_PROJECT_KEY")

    payloads = document_to_jira_payloads(document, project_key)
    if not args.apply:
        print(json.dumps(payloads, indent=2))
        return 0

    jira_client = build_jira_client(config)
    created = [jira_client.create_issue(payload) for payload in payloads]
    print(summarize_created_issues(created))
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="AI-assisted requirements drafting and Jira sync")
    subparsers = parser.add_subparsers(dest="command", required=True)

    draft_parser = subparsers.add_parser("draft", help="Draft a requirements document from input text")
    draft_parser.add_argument("--brief-text")
    draft_parser.add_argument("--brief-file")
    draft_parser.add_argument("--output")

    sync_parser = subparsers.add_parser("sync", help="Convert a requirements document to Jira issues")
    sync_parser.add_argument("--requirements-file", required=True)
    sync_parser.add_argument("--project-key")
    sync_parser.add_argument("--apply", action="store_true", help="Create the issues in Jira")
    sync_parser.add_argument("--output")

    full_parser = subparsers.add_parser("draft-and-sync", help="Run the full draft to Jira flow")
    full_parser.add_argument("--brief-text")
    full_parser.add_argument("--brief-file")
    full_parser.add_argument("--project-key")
    full_parser.add_argument("--requirements-output")
    full_parser.add_argument("--apply", action="store_true", help="Create the issues in Jira")

    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    config = AppConfig.from_env()

    if args.command == "draft":
        return run_draft(args, config)
    if args.command == "sync":
        return run_sync(args, config)
    if args.command == "draft-and-sync":
        return run_draft_and_sync(args, config)

    parser.error(f"Unknown command: {args.command}")
    return 2


if __name__ == "__main__":
    sys.exit(main())
