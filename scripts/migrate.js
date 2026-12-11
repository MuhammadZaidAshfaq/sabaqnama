// Runs before `next build` on Vercel so the database tables always match the code.
import path from "node:path";

const url = process.env.DATABASE_URL;
if (!url || url.startsWith("pglite:")) {
  console.log("[migrate] No hosted DATABASE_URL set; skipping (local PGlite migrates itself).");
  process.exit(0);
}

const { default: postgres } = await import("postgres");
const { drizzle } = await import("drizzle-orm/postgres-js");
const { migrate } = await import("drizzle-orm/postgres-js/migrator");

const client = postgres(url, { prepare: false, max: 1 });
try {
  await migrate(drizzle(client), { migrationsFolder: path.join(process.cwd(), "db/migrations") });
  console.log("[migrate] Database is up to date.");
} finally {
  await client.end();
}
