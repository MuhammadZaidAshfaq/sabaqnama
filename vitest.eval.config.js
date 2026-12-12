import { defineConfig } from "vitest/config";
import path from "node:path";

// Runs the REAL AI provider against the evaluation sets. Needs one of GROQ_API_KEY, NVIDIA_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
      "server-only": path.resolve(import.meta.dirname, "tests/stubs/server-only.js"),
    },
  },
  test: { include: ["evals/**/*.eval.js"], testTimeout: 600_000, env: { AI_PROVIDER: "auto" } },
});
