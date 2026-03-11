# Requirements Studio

Requirements Studio is a Vercel-friendly demo app for software development teams. It takes a rough feature brief, generates a structured requirement pack with AI, proposes Jira Epics, Stories, and Tasks, and can create selected issues in an Atlassian Cloud project.

The original Python CLI MVP is still included under `requirements_tool/` for reference, but the main product direction is now the web app.

## Product Direction

The app is designed around four goals:

1. software-project-specific requirement drafting
2. visually modern and engaging presentation for demos
3. simple Atlassian Cloud trial setup
4. deployment on Vercel with minimal infrastructure

## Web App Features

- single-screen workflow for brief input, requirement review, and Jira sync
- editable review step for generated Jira issues before creation
- AI prompt tuned for software delivery work
- fallback requirement generation when `OPENAI_API_KEY` is not configured
- direct Jira Cloud issue creation using site name, email, API token, and project key
- Jira connection test endpoint to validate an Atlassian Cloud trial before issue creation
- responsive UI built with Next.js App Router

## Project Layout

- `app/page.js`: main demo UI
- `app/api/generate/route.js`: AI-powered requirement generation endpoint
- `app/api/jira/create/route.js`: Jira issue creation endpoint
- `lib/prompts.js`: software requirements prompt design and fallback document
- `lib/jira.js`: Jira payload mapping
- `app/globals.css`: visual system and layout
- `requirements_tool/`: original Python MVP

## Environment Variables

The app can use either values entered in the UI or environment variables.

AI:

- `OPENAI_API_KEY`
- `OPENAI_MODEL` optional, defaults to `gpt-4.1-mini`
- `OPENAI_BASE_URL` optional, defaults to `https://api.openai.com/v1`

Atlassian:

- `ATLASSIAN_SITE_NAME`
- `ATLASSIAN_EMAIL`
- `ATLASSIAN_API_TOKEN`
- `ATLASSIAN_PROJECT_KEY`

## Local Development

Install dependencies:

```bash
npm install
```

Run the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Vercel Deployment

1. Import the repository into Vercel.
2. Add the environment variables listed above.
3. Deploy with the default Next.js settings.

If you want the demo to be self-contained, you can leave the Atlassian variables unset and enter them directly in the UI during the demo.

## Atlassian Trial Setup

For an Atlassian Cloud trial, the UI asks for:

- site name: the subdomain before `.atlassian.net`
- account email
- API token
- Jira project key

Create an API token from your Atlassian account settings, then use the project key from the target Jira project.

## Legacy Python MVP

The earlier CLI flow remains available:

```bash
python3 -m requirements_tool.cli sync \
  --requirements-file examples/sample_requirements.json \
  --project-key PROJ
```
