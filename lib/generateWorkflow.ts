// lib/generateWorkflow.ts
//
// This is the "Copilot" half of the app: it takes a natural-language
// description of a task and turns it into a structured, executable
// Workflow (see lib/tools.ts) using the OpenAI API.

import OpenAI from "openai";
import type { Workflow } from "./tools";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You convert a user's plain-English task description into a strict JSON workflow.

Available tools (use ONLY these):
- "http_fetch": { url: string } — makes a real GET request and returns status + a body preview
- "calculate": { expression: string } — evaluates a numeric expression like "12 * (3 + 4)"
- "delay": { ms: number } — waits for the given number of milliseconds (max 5000)
- "notify": { message: string, channel?: string } — simulates sending a notification (email/Slack/etc.)

Respond with ONLY valid JSON matching this exact TypeScript type, no prose, no markdown fences:
{
  "name": string,
  "steps": Array<{
    "id": string,           // short unique id, e.g. "step-1"
    "tool": "http_fetch" | "calculate" | "delay" | "notify",
    "label": string,        // short human-readable description of this step
    "input": object          // matches the shape for the chosen tool above
  }>
}

Keep workflows to 2-6 steps. If the task requires something outside these four
tools, approximate it as closely as possible (e.g. "send an email" -> "notify").`;

export async function generateWorkflow(userPrompt: string): Promise<Workflow> {
  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";

  let parsed: Workflow;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Model returned invalid JSON for the workflow.");
  }

  if (!parsed.name || !Array.isArray(parsed.steps)) {
    throw new Error("Model response did not match the expected workflow shape.");
  }

  return parsed;
}
