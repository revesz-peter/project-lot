"use client"
import { useCopy } from "./language"
import { useEffect, useState } from "react"
import { useAccount } from "@/lib/account-store"
import {
  createRealtimeClient,
  type SealedLiveQuery,
} from "@neon/realtime/client"

export default function Notebook({ home }: { home: string }) {
  const { user } = useAccount()
  const tr = useCopy()
  return user ? (
    <Notes key={user.id} home={home} email={user.email} />
  ) : (
    <a href="/?account=1">
      {tr(
        "Jelentkezz be a bejárási jegyzethez.",
        "Sign in to access your viewing notebook."
      )}
    </a>
  )
}

async function request(
  owner: string,
  home: string,
  action: string,
  body?: string
) {
  const response = await fetch("/api/notebook", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-account": owner },
    body: JSON.stringify({ home, action, body }),
  })
  if (!response.ok)
    throw new Error(
      action === "suggest"
        ? "Lea most nem elérhető."
        : response.status === 404
          ? "Nincs mentett másolat."
          : "A művelet nem sikerült."
    )
  return response
}

function Notes({ home, email }: { home: string; email: string }) {
  const tr = useCopy()

  const owner = useAccount().user!.id
  const [saved, update] = useState<string>()
  const [draft, edit] = useState<string>()
  const [status, setStatus] = useState("Kapcsolódás…")
  const [message, show] = useState("")
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let closed = false
    let stop = () => {}
    async function connect() {
      const seal = async () =>
        (await (await request(owner, home, "live")).json()) as {
          url: string
          query: SealedLiveQuery<{ body: string }>
        }
      const { url, query } = await seal()
      if (closed) return
      const client = createRealtimeClient({ url })
      const sub = client.subscribe(query, {
        sealer: { seal: async () => (await seal()).query },
      })
      sub.autoRenew()
      sub.onChange(({ data, status }) => {
        setStatus(status === "live" ? "Szinkronizálva" : "Nincs élő kapcsolat")
        if (data) update(data[0]?.body ?? "")
      })
      stop = () => {
        sub.unsubscribe()
        client.close()
      }
    }
    connect().catch(() => setStatus("Nem sikerült kapcsolódni."))
    return () => {
      closed = true
      stop()
    }
  }, [home, owner])
  async function run(action: string) {
    setBusy(true)
    show("")
    try {
      const response = await request(owner, home, action, draft)
      if (action === "save") {
        update(draft)
        edit(undefined)
        show("Mentve.")
      }
      if (action === "suggest") show((await response.json()).question)
      if (action === "export") show("A másolat elkészült.")
      if (action === "download") {
        const a = document.createElement("a")
        a.href = URL.createObjectURL(await response.blob())
        a.download = home + ".txt"
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      }
    } catch (error) {
      show((error as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void run("save")
      }}
    >
      <small>
        {email} · {status}
      </small>
      <textarea
        disabled={busy || saved === undefined}
        aria-label={tr("Bejárási jegyzet")}
        maxLength={1000}
        value={draft ?? saved ?? ""}
        onChange={(e) => edit(e.target.value)}
      />
      <div>
        <button disabled={busy || draft === undefined}>{tr("Mentés")}</button>
        <button
          type="button"
          disabled={busy || !saved || draft !== undefined}
          onClick={() => run("suggest")}
        >
          {tr("Kérdés kérése Leától (AI)")}
        </button>
        <button
          type="button"
          disabled={busy || !saved || draft !== undefined}
          onClick={() => run("export")}
        >
          {tr("Másolat mentése")}
        </button>
        <button type="button" disabled={busy} onClick={() => run("download")}>
          {tr("Másolat letöltése")}
        </button>
      </div>
      <small>
        A másolat külön megmarad a következő másolatig. Az AI csak kérésre kapja
        meg a mentett szöveget.
      </small>
      <p role="status">{message}</p>
    </form>
  )
}
