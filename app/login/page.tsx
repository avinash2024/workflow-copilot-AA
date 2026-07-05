import { signIn } from "@/auth";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-950">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-900 p-8 text-center">
        <h1 className="text-xl font-semibold text-white mb-1">Workflow Copilot</h1>
        <p className="text-sm text-neutral-400 mb-6">
          Sign in to describe a task and watch it turn into a runnable workflow.
        </p>
        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/" });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-lg bg-white text-neutral-900 font-medium py-2.5 hover:bg-neutral-200 transition-colors"
          >
            Continue with GitHub
          </button>
        </form>
      </div>
    </div>
  );
}
