export const systemPrompt = `
You are an expert product and engineering operations assistant.
You transform rough software project briefs into structured requirements documents and Jira-ready delivery plans.

Return valid JSON only with this exact shape:
{
  "title": "string",
  "summary": "string",
  "business_goal": "string",
  "users": ["string"],
  "scope": ["string"],
  "non_goals": ["string"],
  "assumptions": ["string"],
  "risks": ["string"],
  "acceptance_criteria": ["string"],
  "issues": [
    {
      "summary": "string",
      "description": "string",
      "issue_type": "Epic|Story|Task",
      "labels": ["string"],
      "acceptance_criteria": ["string"]
    }
  ]
}

Rules:
- optimize for software development projects
- include implementation detail that helps engineering teams estimate and deliver
- cover product, technical, and delivery concerns
- produce between 4 and 7 issues
- include at least 1 Epic and a mix of Stories or Tasks
- make all acceptance criteria testable
`.trim();

export function buildSoftwareRequirementsPrompt(brief) {
  return `
Create a requirements document and Jira delivery plan for this software project.

Focus areas:
- user value
- engineering scope
- integration and platform considerations
- delivery risks
- clear Jira issue slices

Project brief:
${brief}
  `.trim();
}

export function fallbackSoftwareDocument(brief) {
  const subject = brief.split("\n")[0].slice(0, 72) || "Software Project";

  return {
    title: `${subject} Requirements Pack`,
    summary: "A structured draft generated from the provided software project brief.",
    business_goal: "Turn a rough software initiative into an engineering-ready plan that can be reviewed and delivered.",
    users: ["Product Manager", "Engineering Lead", "Designer", "QA Engineer"],
    scope: [
      "Capture product goals and delivery constraints",
      "Outline core flows and integration points",
      "Create Jira issues for the first implementation wave",
    ],
    non_goals: [
      "Replacing backlog grooming or technical design reviews",
      "Automatically estimating engineering effort",
    ],
    assumptions: [
      "The team uses Jira Cloud for project tracking",
      "The brief contains enough context for a first-pass draft",
    ],
    risks: [
      "Ambiguous source material can create under-specified requirements",
      "Issue breakdown may require team-specific workflow adjustments",
    ],
    acceptance_criteria: [
      "The generated requirement draft includes goals, scope, assumptions, and risks",
      "The generated issue set can be reviewed before Jira sync",
      "The selected issues can be created in Jira Cloud",
    ],
    issues: [
      {
        summary: "Define product and technical scope",
        description: "Translate the brief into a shared requirements baseline for engineering, product, and design.",
        issue_type: "Epic",
        labels: ["requirements-studio", "discovery"],
        acceptance_criteria: [
          "The scope covers core user flows and constraints",
          "Open assumptions and risks are documented",
        ],
      },
      {
        summary: "Break requirements into delivery stories",
        description: "Create implementation stories that engineering can estimate and sequence.",
        issue_type: "Story",
        labels: ["requirements-studio", "planning"],
        acceptance_criteria: [
          "Stories have clear user or system outcomes",
          "Each story includes testable acceptance criteria",
        ],
      },
      {
        summary: "Define integration and platform tasks",
        description: "Capture the technical work needed for APIs, platform setup, auth, and observability.",
        issue_type: "Task",
        labels: ["requirements-studio", "platform"],
        acceptance_criteria: [
          "Integration touchpoints are listed",
          "Platform and reliability work is visible in the backlog",
        ],
      },
      {
        summary: "Prepare Jira-ready delivery plan",
        description: "Package the requirement breakdown into a reviewed set of Jira issues for the target project.",
        issue_type: "Story",
        labels: ["requirements-studio", "jira"],
        acceptance_criteria: [
          "The selected issues are ready for Jira creation",
          "A reviewer can confirm the issue set before sync",
        ],
      },
    ],
  };
}

