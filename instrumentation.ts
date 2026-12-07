export async function register() {
  // The scan worker must run as a dedicated, persistent Node.js process.
  // Never start it implicitly inside Vercel/serverless web instances.
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.RUNNER_ENABLED === "true"
  ) {
    const { startRunner } = await import("@/server/runner");
    await startRunner();
  }
}
