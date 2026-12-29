import assert from "node:assert/strict"
import { createRealtimeClient } from "@neon/realtime/client"

const base = "http://localhost:3117"
const cookies = new Map()
async function call(path, body, expected = 200) {
  const response = await fetch(base + "/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      origin: base,
      "content-type": "application/json",
      cookie: Array.from(cookies, ([k, v]) => k + "=" + v).join("; "),
    },
    body: JSON.stringify(body),
  })
  for (const line of response.headers.getSetCookie()) {
    const [name, value] = line.split(";")[0].split(/=(.*)/)
    if (value) cookies.set(name, value)
    else cookies.delete(name)
  }
  if (response.status !== expected) {
    const error = await response.json().catch(() => ({}))
    throw Error(
      path +
        " " +
        response.status +
        " " +
        (error.code || error.error || "") +
        " " +
        (error.gatewayStatus || "")
    )
  }
  return response
}
const home = "lagymanyos"
const visit = (action, body) => call("notebook", { home, action, body })
const credentials = {
  email: "lot-" + crypto.randomUUID() + "@example.com",
  password: crypto.randomUUID(),
}
assert.equal((await fetch(base)).status, 200)
await call("notebook", { action: "live", home }, 401)
console.log("PASS homepage 200, anonymous notebook 401")
await call("auth/sign-up/email", { ...credentials, name: "Notebook test" })
console.log("PASS Auth registration")
await call("auth/sign-out", {})
await call("auth/sign-in/email", credentials)
assert.equal(
  (await (await call("auth/get-session")).json()).user.email,
  credentials.email
)
console.log("PASS Auth sign-in and session")
const { url, query } = await (await visit("live")).json()
const client = createRealtimeClient({ url })
const sub = client.subscribe(query)
const body = "Van lift? " + crypto.randomUUID()
function waitForRow(expected) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Realtime timeout")), 20000)
    const stop = sub.onChange(({ status, data, error }) => {
      if (
        error ||
        (status === "live" && (!expected || data?.[0]?.body === expected))
      ) {
        clearTimeout(timer)
        queueMicrotask(() => stop())
        if (error) reject(Error("Realtime " + error.message))
        else resolve()
      }
    })
  })
}
try {
  await waitForRow()
  console.log("PASS Realtime initial snapshot")
  const change = waitForRow(body)
  await visit("save", body)
  await change
  console.log("PASS Postgres write and Realtime update")
  await visit("export")
  const file = await (await visit("download")).text()
  assert(
    file.startsWith("Bejárási jegyzet\n" + home + "\n") && file.endsWith(body)
  )
  console.log("PASS Function formatted note and private S3 round trip")
  const result = await (await visit("suggest")).json()
  assert(result.question?.length)
  console.log("PASS AI Gateway question")
} finally {
  sub.unsubscribe()
  client.close()
  await call("auth/sign-out", {})
  await call("notebook", { home, action: "live" }, 401)
  console.log("PASS sign-out, anonymous access denied")
}
