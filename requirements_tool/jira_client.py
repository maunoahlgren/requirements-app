from __future__ import annotations

import base64
import json
import urllib.error
import urllib.request


class JiraClientError(RuntimeError):
    pass


class JiraClient:
    def __init__(self, base_url: str, email: str, api_token: str) -> None:
        self.base_url = base_url.rstrip("/")
        raw_token = f"{email}:{api_token}".encode("utf-8")
        self.auth_header = base64.b64encode(raw_token).decode("utf-8")

    def create_issue(self, payload: dict) -> dict:
        request = urllib.request.Request(
            f"{self.base_url}/rest/api/3/issue",
            data=json.dumps(payload).encode("utf-8"),
            method="POST",
            headers={
                "Authorization": f"Basic {self.auth_header}",
                "Accept": "application/json",
                "Content-Type": "application/json",
            },
        )

        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            raise JiraClientError(f"Jira request failed with {exc.code}: {detail}") from exc
        except urllib.error.URLError as exc:
            raise JiraClientError(f"Jira request failed: {exc.reason}") from exc

