import { NextResponse } from "next/server";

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
    const { connection: rawConnection } = await request.json();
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
    const response = await fetch(`${siteUrl}/rest/api/3/project/${connection.projectKey}`, {
      method: "GET",
      headers: {
        Authorization: `Basic ${authHeader}`,
        Accept: "application/json",
      },
    });

    const payload = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            payload.errorMessages?.join(" ") ||
            payload.errors?.projectKey ||
            "Jira connection test failed.",
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      ok: true,
      siteUrl,
      projectKey: payload.key,
      projectName: payload.name,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to verify Jira connection." },
      { status: 500 }
    );
  }
}
