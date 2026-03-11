import json
import unittest

from requirements_tool.models import RequirementDocument, RequirementIssue
from requirements_tool.service import RequirementsService, document_to_jira_payloads


class FakeAIClient:
    def __init__(self, response: str) -> None:
        self.response = response

    def create_chat_completion(self, system_prompt: str, user_prompt: str) -> str:
        return self.response


class RequirementsServiceTests(unittest.TestCase):
    def test_draft_requirements_parses_json_wrapped_in_text(self) -> None:
        response = """
        Here is the draft:
        {
          "title": "Requirements Copilot",
          "summary": "Drafts requirements and syncs Jira work items.",
          "business_goal": "Speed up requirement creation.",
          "users": ["Product Managers"],
          "scope": ["Generate structured requirements"],
          "non_goals": ["Replace Jira"],
          "assumptions": ["Jira Cloud is used"],
          "risks": ["Low-quality source material"],
          "acceptance_criteria": ["A PM can review the generated requirement"],
          "issues": [
            {
              "summary": "Create drafting workflow",
              "description": "Implement AI drafting.",
              "issue_type": "Story",
              "labels": ["requirements-copilot"],
              "acceptance_criteria": ["The draft is returned as JSON"]
            }
          ]
        }
        """
        service = RequirementsService(FakeAIClient(response))

        document = service.draft_requirements("brief")

        self.assertEqual(document.title, "Requirements Copilot")
        self.assertEqual(len(document.issues), 1)
        self.assertEqual(document.issues[0].summary, "Create drafting workflow")

    def test_document_to_jira_payloads_maps_issue_fields(self) -> None:
        document = RequirementDocument(
            title="Req Copilot",
            summary="Summary",
            business_goal="Goal",
            issues=[
                RequirementIssue(
                    summary="Implement review screen",
                    description="Build a review UI for requirement drafts.",
                    issue_type="Story",
                    labels=["requirements-copilot", "productivity"],
                    acceptance_criteria=["Users can approve a draft before Jira sync"],
                )
            ],
        )

        payloads = document_to_jira_payloads(document, "PROJ")

        self.assertEqual(payloads[0]["fields"]["project"]["key"], "PROJ")
        self.assertEqual(payloads[0]["fields"]["summary"], "Implement review screen")
        self.assertIn("Acceptance Criteria:", payloads[0]["fields"]["description"])
        self.assertEqual(payloads[0]["fields"]["labels"], ["requirements-copilot", "productivity"])


if __name__ == "__main__":
    unittest.main()

