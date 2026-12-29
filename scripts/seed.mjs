/**
 * Seed the MongoDB database through the running app.
 *
 *   node scripts/seed.mjs                      # http://localhost:3000
 *   BASE_URL=https://my-app node scripts/seed.mjs
 *
 * Requires the Next.js server to be running and SEED_TOKEN set in .env.
 */
import { readFileSync } from "node:fs";

function loadDotEnv() {
  try {
    return Object.fromEntries(
      readFileSync(new URL("../.env", import.meta.url), "utf8")
        .split("\n")
        .filter((l) => l.trim() && !l.startsWith("#"))
        .map((l) => {
          const i = l.indexOf("=");
          return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
        })
    );
  } catch {
    return {}; // no .env file — rely on process.env / BASE_URL only
  }
}
const env = loadDotEnv();

const BASE = process.env.BASE_URL || "http://localhost:3000";
const token = process.env.SEED_TOKEN || env.SEED_TOKEN;

const res = await fetch(`${BASE}/api/seed`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ token }),
});

const body = await res.json();
if (!res.ok || !body.success) {
  console.error("Seed failed:", body.message || res.status);
  process.exit(1);
}

console.log("Seeded:", body.data.counts);
console.log("\nDemo logins");
for (const [role, cred] of Object.entries(body.data.logins))
  console.log(`  ${role.padEnd(10)} ${cred.email} / ${cred.password}`);
