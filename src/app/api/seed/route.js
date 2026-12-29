import { handler, ok, readJson, forbidden } from "@/lib/server/api";
import { runSeed } from "@/lib/server/seed";

export const dynamic = "force-dynamic";

/**
 * POST /api/seed  { token }
 * Wipes and reseeds the database from the JSON fixtures.
 * Guarded by SEED_TOKEN; blocked entirely in production unless the token is set.
 */
export const POST = handler(async (req) => {
  const expected = process.env.SEED_TOKEN;
  const { token } = await readJson(req);
  const headerToken = req.headers.get("x-seed-token");

  if (!expected) throw forbidden("Seeding is disabled (SEED_TOKEN is not set)");
  if (token !== expected && headerToken !== expected)
    throw forbidden("Invalid seed token");

  const result = await runSeed();
  return ok({ seeded: true, ...result });
});
