import { readFile } from "node:fs/promises"
import { execFileSync } from "node:child_process"
import pg from "pg"
import { PGlite } from "@electric-sql/pglite"
const sql = async (name) =>
  (
    await readFile(
      new URL("../migrations/" + name + ".sql", import.meta.url),
      "utf8"
    )
  ).replace(/^BEGIN;|COMMIT;$/gm, "")
const migrations = [
  ["lot_listings", "005-public-listings"],
  ["lot_replies", "006-workflow"],
  ["lot_pairs", "007-sharing"],
  ["lot_offers", "008-seller-reach"],
  ["lot_sanctions", "009-safety"],
  ["lot_closed_accounts", "010-account-deletion"],
]
const mode = process.argv[2] ?? "local"
if (!["local", "branch", "apply"].includes(mode)) throw Error("Unknown target")
const local = mode === "local"
const apply = mode === "apply"
async function connect() {
  if (local) {
    const db = new PGlite()
    // The parts of Neon Auth that account deletion touches.
    await db.exec(`CREATE SCHEMA neon_auth;
      CREATE TABLE neon_auth."user"(id uuid PRIMARY KEY,name text,email text,"emailVerified" boolean,"createdAt" timestamptz DEFAULT now(),"updatedAt" timestamptz DEFAULT now());
      CREATE TABLE neon_auth.account(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),"accountId" text,"providerId" text,"userId" uuid REFERENCES neon_auth."user" ON DELETE CASCADE,"updatedAt" timestamptz);
      CREATE TABLE neon_auth.verification(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),identifier text,value text,"expiresAt" timestamptz);`)
    for (const name of [
      "001-notebook",
      "002-saved-homes",
      "003-onboarding",
      "004-account-state",
    ])
      await db.exec(await sql(name))
    return {
      exec: (q) => db.exec(q),
      query: async (...args) => {
        const r = await db.query(...args)
        return { ...r, rowCount: r.affectedRows || r.rows.length }
      },
      end: () => db.close(),
    }
  }
  const url = new URL(process.env.DATABASE_URL_UNPOOLED)
  if (mode === "branch") {
    const host = process.env.TEST_BRANCH_HOST
    if (
      !host ||
      !/^ep-[a-z0-9-]+\.c-\d+\.eu-central-1\.aws\.neon\.tech$/.test(host) ||
      host === url.hostname
    )
      throw Error("Supply a separate test branch host")
    url.hostname = host
  }
  if (url.hostname.includes("-pooler")) throw Error("Use a direct connection")
  url.searchParams.set("sslmode", "verify-full")
  const client = new pg.Client({
    connectionString: url.href,
    connectionTimeoutMillis: 10000,
  })
  await client.connect()
  client.exec = (q) => client.query(q)
  return client
}
const db = await connect()
try {
  await db.exec("BEGIN")
  const applied = []
  for (const [table, file] of migrations) {
    const { rows } = await db.query(
      "SELECT to_regclass($1) IS NOT NULL AS installed",
      ["public." + table]
    )
    if (rows[0].installed) continue
    await db.exec(await sql(file))
    applied.push(file)
  }
  if (apply) {
    await db.exec("SET LOCAL ROLE lot_account_app")
    await db.exec("SELECT id FROM public.lot_sanctions LIMIT 0")
    await db.exec("COMMIT")
    console.log("Applied", applied, "on", process.env.NEON_BRANCH)
  } else {
    execFileSync("node_modules/.bin/esbuild", [
      "scripts/tests/publication.ts",
      "--bundle",
      "--platform=node",
      "--packages=external",
      "--outfile=.turbo/listing-check.cjs",
    ])
    const { test } = await import("../.turbo/listing-check.cjs")
    await test(db)
    await db.exec("ROLLBACK")
    console.log("Rolled back test transaction on", mode)
  }
} catch (e) {
  await db.exec("ROLLBACK")
  throw e
} finally {
  await db.end()
}
