import "server-only";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema.js";

// One connection per serverless instance, reused across requests (guide §11.6).
const cached = globalThis._sabaqnamaDb || (globalThis._sabaqnamaDb = { promise: null });

async function create() {
  const url = process.env.DATABASE_URL || "pglite:memory";

  if (url.startsWith("pglite:")) {
    // Local development and tests: real Postgres compiled to WebAssembly, no account needed.
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const location = url.slice("pglite:".length);
    if (location !== "memory") fs.mkdirSync(path.resolve(location), { recursive: true });
    const client = location === "memory" ? new PGlite() : new PGlite(path.resolve(location));
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "db/migrations") });
    return db;
  }

  // Production: Neon / Supabase Postgres. prepare:false keeps it compatible with poolers.
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const client = postgres(url, { prepare: false, max: 5, idle_timeout: 20 });
  return drizzle(client, { schema });
}

export function getDb() {
  if (!cached.promise) {
    cached.promise = create().catch((err) => {
      cached.promise = null; // don't keep a failed connection cached; retry on the next request
      throw err;
    });
  }
  return cached.promise;
}

export { schema };
