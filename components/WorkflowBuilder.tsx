"use client";

import { useState } from "react";
import type { Workflow, StepResult } from "@/lib/tools";

const EXAMPLES = [
  "Fetch https://api.github.com and tell me if it's reachable",
  "Calculate 12 * (7 + 3) and then notify me with the result",
  "Wait 2 seconds, then send a notification saying the job is done",
];

export default function WorkflowBuilder() {
  const [prompt, setPrompt] = useState("");
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [results, setResults] = useState<StepResult[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!prompt.trim()) return;
    setGenerating(true);
    setError(null);
    setWorkflow(null);
    setResults(null);
    try {
      const res = await fetch("/api/generate-workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to generate workflow");
      setWorkflow(data.workflow);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setGenerating(false);
    }
  }

  async function handleRun() {
    if (!workflow) return;
    setRunning(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch("/api/run-workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflow }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to run workflow");
      setResults(data.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
        <label className="block text-sm font-medium text-neutral-300 mb-2">
          Describe a task in plain English
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Fetch the GitHub API status and notify me of the result"
          rows={3}
          className="w-full rounded-lg bg-neutral-950 border border-neutral-800 text-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-white/20"
        />

        <div className="flex flex-wrap gap-2 mt-3">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => setPrompt(ex)}
              className="text-xs rounded-full border border-neutral-700 px-3 py-1 text-neutral-400 hover:text-white hover:border-neutral-500 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating || !prompt.trim()}
          className="mt-4 w-full rounded-lg bg-white text-neutral-900 font-medium py-2.5 disabled:opacity-40 hover:bg-neutral-200 transition-colors"
        >
          {generating ? "Generating workflow…" : "Generate workflow"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-900 bg-red-950 text-red-300 text-sm p-3">
          {error}
        </div>
      )}

      {workflow && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-semibold">{workflow.name}</h2>
            <button
              onClick={handleRun}
              disabled={running}
              className="rounded-lg bg-emerald-500 text-neutral-950 text-sm font-medium px-4 py-1.5 disabled:opacity-40 hover:bg-emerald-400 transition-colors"
            >
              {running ? "Running…" : "Run workflow"}
            </button>
          </div>

          <ol className="space-y-2">
            {workflow.steps.map((step, i) => {
              const result = results?.find((r) => r.id === step.id);
              return (
                <li
                  key={step.id}
                  className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-300">
                      <span className="text-neutral-500 mr-2">{i + 1}.</span>
                      {step.label}
                    </span>
                    <span className="text-xs uppercase tracking-wide text-neutral-500 border border-neutral-700 rounded px-2 py-0.5">
                      {step.tool}
                    </span>
                  </div>

                  {result && (
                    <div
                      className={`mt-2 rounded-md p-2 text-xs font-mono overflow-x-auto ${
                        result.status === "success"
                          ? "bg-emerald-950 text-emerald-300"
                          : "bg-red-950 text-red-300"
                      }`}
                    >
                      <div className="mb-1 opacity-70">
                        {result.status.toUpperCase()} · {result.durationMs}ms
                      </div>
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(result.output ?? result.error, null, 2)}
                      </pre>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
