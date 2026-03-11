export function buildJiraIssuePayload(issue, projectKey) {
  const acceptanceCriteria = (issue.acceptance_criteria || [])
    .map((criterion) => `- ${criterion}`)
    .join("\n");

  return {
    fields: {
      project: { key: projectKey },
      summary: issue.summary,
      issuetype: { name: issue.issue_type || "Story" },
      description: [issue.description, "", "Acceptance Criteria:", acceptanceCriteria]
        .filter(Boolean)
        .join("\n"),
      labels: issue.labels || [],
    },
  };
}

