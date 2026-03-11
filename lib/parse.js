export function parseJsonDocument(content) {
  if (!content || typeof content !== "string") {
    throw new Error("The AI response did not include a JSON document.");
  }

  try {
    return JSON.parse(content);
  } catch {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
      throw new Error("The AI response could not be parsed as JSON.");
    }

    return JSON.parse(content.slice(start, end + 1));
  }
}

