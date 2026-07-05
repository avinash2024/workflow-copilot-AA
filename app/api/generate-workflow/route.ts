import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateWorkflow } from "@/lib/generateWorkflow";

export async function POST(req: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prompt } = await req.json();
  if (!prompt || typeof prompt !== "string") {
    return NextResponse.json({ error: "Missing 'prompt' string" }, { status: 400 });
  }

  try {
    const workflow = await generateWorkflow(prompt);
    return NextResponse.json({ workflow });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
