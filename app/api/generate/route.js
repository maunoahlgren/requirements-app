import { NextResponse } from "next/server";

import { buildSoftwareRequirementsPrompt, fallbackSoftwareDocument, systemPrompt } from "../../../lib/prompts";
import { parseJsonDocument } from "../../../lib/parse";

export async function POST(request) {
  try {
    const { brief } = await request.json();

    if (!brief || !brief.trim()) {
      return NextResponse.json({ error: "A software project brief is required." }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { document: fallbackSoftwareDocument(brief), mode: "fallback" },
        { status: 200 }
      );
    }

    const response = await fetch(`${process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: buildSoftwareRequirementsPrompt(brief) },
        ],
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { error: payload.error?.message || "OpenAI request failed." },
        { status: response.status }
      );
    }

    const content = payload.choices?.[0]?.message?.content;
    const document = parseJsonDocument(content);
    return NextResponse.json({ document, mode: "ai" });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to generate requirements." },
      { status: 500 }
    );
  }
}

