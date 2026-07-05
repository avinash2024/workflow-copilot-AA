# Workflow Copilot

A small, real, end-to-end app: describe a task in plain English, and it gets
turned into a structured, executable workflow that actually runs — with a
visible execution trace for each step (status, timing, output/error).

It's a deliberately small version of the "natural language -> agent workflow"
idea: a Copilot that generates workflows, and an orchestration layer that
executes them against a typed tool registry.

## Stack

- **Next.js 15** (App Router) + **TypeScript**
- **OpenAI API** (`gpt-4o-mini` by default) to turn natural language into a
  structured JSON workflow
- **NextAuth v5** with GitHub OAuth for authentication
- **Tailwind CSS v4** for styling
- Deploys to **Vercel**

## How it works

1. `lib/generateWorkflow.ts` — sends your prompt to the OpenAI API with a
   system prompt that constrains the model to return a strict JSON workflow
   made only of a small set of known tools (`http_fetch`, `calculate`,
   `delay`, `notify`).
2. `lib/tools.ts` — the orchestration layer. A typed registry of tool
   executors, plus a `runWorkflow()` function that runs each step in order,
   times it, catches errors, and stops on first failure (like most real
   workflow engines).
3. `components/WorkflowBuilder.tsx` — the UI: type a task, generate a
   workflow, run it, watch each step's real result stream into the page.
4. Everything is gated behind GitHub sign-in via NextAuth.

Two of the four tools do real work (`http_fetch` makes a real HTTP request;
`calculate` runs a real, sandboxed arithmetic evaluator — no `eval()`).
`delay` really waits. `notify` is intentionally simulated and clearly labeled
as such, since sending real email/Slack messages needs a provider + API keys
this project doesn't set up.

## Local setup

```bash
npm install
cp .env.local.example .env.local
# then fill in .env.local — see below
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Where to get it |
|---|---|
| `OPENAI_API_KEY` | https://platform.openai.com/api-keys |
| `AUTH_SECRET` | run `npx auth secret` and paste the output |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | Create a GitHub OAuth App at https://github.com/settings/developers — Homepage URL `http://localhost:3000`, Callback URL `http://localhost:3000/api/auth/callback/github` |

## Deploying to Vercel

1. Push this repo to GitHub.
2. Go to https://vercel.com/new and import the repo.
3. Add the same environment variables from `.env.local` in the Vercel
   project's **Settings → Environment Variables**.
4. Update your GitHub OAuth App's callback URL to
   `https://<your-vercel-domain>/api/auth/callback/github` (you can add a
   second OAuth app for production and keep the localhost one for dev).
5. Deploy. Vercel will build and host it automatically on every push.

## Possible next steps

- Add more tools (e.g. a real email provider via Resend, a real Slack
  webhook) to replace the simulated `notify` tool.
- Persist generated workflows per-user (e.g. with a Postgres/Vercel Postgres
  table) so people can save and re-run them.
- Stream the model's response instead of waiting for the full JSON payload.
- Add a visual node-graph editor instead of the linear step list.
