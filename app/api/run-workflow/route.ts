import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { runWorkflow, type Workflow } from "@/lib/tools";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { workflow } = (await req.json()) as { workflow: Workflow };
  if (!workflow || !Array.isArray(workflow.steps)) {
    return NextResponse.json({ error: "Missing or invalid 'workflow'" }, { status: 400 });
  }

  try {
    const results = await runWorkflow(workflow);
    return NextResponse.json({ results });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
