// lib/tools.ts
//
// This is the "orchestration layer" of the app: a small, typed registry of
// tools that a generated workflow can call, plus a runner that executes a
// list of steps in sequence and records a trace (status, output, timing)
// for each one. This mirrors — at a much smaller scale — the kind of
// tool-using agent runtime described in the job posting.

export type ToolName = "http_fetch" | "calculate" | "delay" | "notify";

export interface WorkflowStep {
  id: string;
  tool: ToolName;
  label: string;
  input: Record<string, unknown>;
}

export interface Workflow {
  name: string;
  steps: WorkflowStep[];
}

export interface StepResult {
  id: string;
  label: string;
  tool: ToolName;
  status: "success" | "error";
  output?: unknown;
  error?: string;
  durationMs: number;
}

/**
 * Very small, dependency-free arithmetic evaluator.
 * Supports + - * / ( ) and decimal numbers only — intentionally NOT using
 * eval()/Function() so arbitrary code can't be injected through a workflow
 * step that came from a model response.
 */
function safeCalculate(expression: string): number {
  const tokens = expression.match(/(\d+(\.\d+)?|[+\-*/()])/g);
  if (!tokens || tokens.join("") !== expression.replace(/\s+/g, "")) {
    throw new Error(`Invalid characters in expression: ${expression}`);
  }

  let pos = 0;

  function parseExpr(): number {
    let value = parseTerm();
    while (tokens![pos] === "+" || tokens![pos] === "-") {
      const op = tokens![pos++];
      const rhs = parseTerm();
      value = op === "+" ? value + rhs : value - rhs;
    }
    return value;
  }

  function parseTerm(): number {
    let value = parseFactor();
    while (tokens![pos] === "*" || tokens![pos] === "/") {
      const op = tokens![pos++];
      const rhs = parseFactor();
      value = op === "*" ? value * rhs : value / rhs;
    }
    return value;
  }

  function parseFactor(): number {
    const tok = tokens![pos];
    if (tok === "(") {
      pos++;
      const value = parseExpr();
      if (tokens![pos] !== ")") throw new Error("Mismatched parentheses");
      pos++;
      return value;
    }
    pos++;
    return parseFloat(tok);
  }

  const result = parseExpr();
  if (pos !== tokens.length) throw new Error("Unexpected trailing tokens");
  return result;
}

type ToolExecutor = (input: Record<string, unknown>) => Promise<unknown>;

export const toolRegistry: Record<ToolName, ToolExecutor> = {
  async http_fetch(input) {
    const url = String(input.url ?? "");
    if (!/^https?:\/\//.test(url)) {
      throw new Error(`http_fetch requires a valid http(s) url, got: ${url}`);
    }
    const res = await fetch(url, { method: "GET" });
    const text = await res.text();
    return {
      status: res.status,
      ok: res.ok,
      bodyPreview: text.slice(0, 500),
    };
  },

  async calculate(input) {
    const expression = String(input.expression ?? "");
    return { expression, result: safeCalculate(expression) };
  },

  async delay(input) {
    const ms = Math.min(Number(input.ms ?? 500), 5000); // capped for safety
    await new Promise((resolve) => setTimeout(resolve, ms));
    return { waitedMs: ms };
  },

  async notify(input) {
    // NOTE: this is intentionally simulated. In a production version this
    // would call a real email/Slack/webhook provider. It's logged here so
    // the execution trace still shows what *would* have been sent.
    const message = String(input.message ?? "");
    return { simulated: true, channel: input.channel ?? "log", message };
  },
};

export async function runWorkflow(workflow: Workflow): Promise<StepResult[]> {
  const results: StepResult[] = [];

  for (const step of workflow.steps) {
    const start = Date.now();
    try {
      const executor = toolRegistry[step.tool];
      if (!executor) throw new Error(`Unknown tool: ${step.tool}`);
      const output = await executor(step.input);
      results.push({
        id: step.id,
        label: step.label,
        tool: step.tool,
        status: "success",
        output,
        durationMs: Date.now() - start,
      });
    } catch (err) {
      results.push({
        id: step.id,
        label: step.label,
        tool: step.tool,
        status: "error",
        error: err instanceof Error ? err.message : String(err),
        durationMs: Date.now() - start,
      });
      // Stop on first failure, same as most real workflow engines would
      // unless the step is explicitly marked as best-effort.
      break;
    }
  }

  return results;
}
