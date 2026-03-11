import { NextResponse } from "next/server";

import { buildJiraIssuePayload } from "../../../../lib/jira";

function resolveConnection(bodyConnection = {}) {
  return {
    siteName: bodyConnection.siteName || process.env.ATLASSIAN_SITE_NAME || "",
    email: bodyConnection.email || process.env.ATLASSIAN_EMAIL || "",
    apiToken: bodyConnection.apiToken || process.env.ATLASSIAN_API_TOKEN || "",
    projectKey: bodyConnection.projectKey || process.env.ATLASSIAN_PROJECT_KEY || "",
  };
}

function validateConnection(connection) {
  const missing = [];

  if (!connection.siteName) missing.push("siteName");
  if (!connection.email) missing.push("email");
  if (!connection.apiToken) missing.push("apiToken");
  if (!connection.projectKey) missing.push("projectKey");

  return missing;
}

export async function POST(request) {
  try {
    const { connection: rawConnection, document } = await request.json();
    if (!document?.issues?.length) {
      return NextResponse.json({ error: "At least one issue is required for Jira sync." }, { status: 400 });
    }

    const connection = resolveConnection(rawConnection);
    const missing = validateConnection(connection);
    if (missing.length) {
      return NextResponse.json(
        { error: `Missing Atlassian settings: ${missing.join(", ")}` },
        { status: 400 }
      );
    }

    const authHeader = Buffer.from(`${connection.email}:${connection.apiToken}`).toString("base64");
    const siteUrl = `https://${connection.siteName}.atlassian.net`;
    const created = [];

    for (const issue of document.issues) {
      const response = await fetch(`${siteUrl}/rest/api/3/issue`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildJiraIssuePayload(issue, connection.projectKey)),
      });

      const payload = await response.json();
      if (!response.ok) {
        return NextResponse.json(
          { error: payload.errorMessages?.join(" ") || payload.errors?.summary || "Jira issue creation failed." },
          { status: response.status }
        );
      }

      created.push({
        key: payload.key,
        url: `${siteUrl}/browse/${payload.key}`,
      });
    }

    return NextResponse.json({ created });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to create Jira issues." },
      { status: 500 }
    );
  }
}

