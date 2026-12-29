import { readFile } from "node:fs/promises"
import assert from "node:assert/strict"
import { PGlite } from "@electric-sql/pglite"
import pg from "pg"

const files = ["002-saved-homes", "003-onboarding", "004-account-state"]
const sql = (
  await Promise.all(
    files.map(async (name) =>
      (
        await readFile(
          new URL("../migrations/" + name + ".sql", import.meta.url),
          "utf8"
        )
      ).replace(/^BEGIN;|COMMIT;$/gm, "")
    )
  )
).join("\n")
const test = new PGlite()
try {
  await test.exec(sql)
  await test.exec(
    "BEGIN; SET LOCAL ROLE lot_account_app; SET LOCAL lot.owner_id='a'; INSERT INTO public.lot_account_state (owner_id,item_key,value) VALUES ('a','board','{}'); SET LOCAL lot.owner_id='b';"
  )
  assert.equal(
    (await test.query("select * from public.lot_account_state")).rows.length,
    0
  )
  await assert.rejects(
    test.query(
      "insert into public.lot_account_state(owner_id,item_key,value) values ('a','profile','{}')"
    ),
    { code: "42501" }
  )
  await test.exec("ROLLBACK;")
  for (const name of ["saved-homes", "onboarding"])
    await test.exec(
      await readFile(
        new URL("./tests/" + name + ".sql", import.meta.url),
        "utf8"
      )
    )
  console.log(
    "PASS local migrations, isolation, saved homes, joint ratings and onboarding"
  )
} finally {
  await test.close()
}

if (process.argv.includes("--apply")) {
  const url = new URL(process.env.DATABASE_URL_UNPOOLED)
  url.searchParams.set("sslmode", "verify-full")
  const db = new pg.Client({
    connectionString: url.href,
    connectionTimeoutMillis: 10000,
  })
  await db.connect()
  try {
    await db.query("BEGIN")
    await db.query("SET LOCAL lock_timeout='5s'")
    await db.query(sql)
    await db.query("SET LOCAL ROLE lot_account_app")
    const { rows } = await db.query(
      "select current_user, rolbypassrls from pg_roles where rolname=current_user"
    )
    assert.equal(rows[0].rolbypassrls, false)
    await db.query("COMMIT")
    console.log("Applied 002–004 on", process.env.NEON_BRANCH, rows[0])
  } catch (error) {
    await db.query("ROLLBACK")
    throw error
  } finally {
    await db.end()
  }
}
