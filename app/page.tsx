import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import WorkflowBuilder from "@/components/WorkflowBuilder";

export default async function Home() {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen bg-neutral-950 py-10 px-4">
      <div className="max-w-2xl mx-auto flex items-center justify-between mb-8">
        <div>
          <h1 className="text-white font-semibold text-lg">Workflow Copilot</h1>
          <p className="text-neutral-500 text-sm">
            Signed in as {session.user?.name ?? session.user?.email}
          </p>
        </div>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <button
            type="submit"
            className="text-sm text-neutral-400 hover:text-white border border-neutral-800 rounded-lg px-3 py-1.5 transition-colors"
          >
            Sign out
          </button>
        </form>
      </div>

      <WorkflowBuilder />
    </div>
  );
}
