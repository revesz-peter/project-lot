import { useState } from "react"
import { Download, Trash2 } from "lucide-react"
import { useAccount } from "@/lib/account-store"
import { useCopy } from "./language"

export function AccountClosing() {
  const tr = useCopy()
  const store = useAccount()
  const [confirming, confirm] = useState(false)
  const [email, write] = useState("")
  const [busy, wait] = useState(false)
  const [error, warn] = useState("")
  const user = store.user
  if (!user) return null
  const matches = email.trim().toLowerCase() === user.email

  async function run(work: () => Promise<void>) {
    wait(true)
    warn("")
    try {
      await work()
    } catch {
      warn(
        tr(
          "Nem sikerült. Próbáld újra később.",
          "That failed. Try again later."
        )
      )
    }
    wait(false)
  }
  const download = () =>
    run(async () => {
      if (!(await store.flush())) throw Error()
      const res = await fetch("/api/account", {
        headers: { "x-account": user.id },
      })
      if (!res.ok) throw Error()
      const data = {
        ...(await res.json()),
        workspace: Object.fromEntries(store.values),
      }
      const link = document.createElement("a")
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
      )
      link.download = "ingatlan1-adataim.json"
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    })
  const remove = () =>
    run(async () => {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", "x-account": user.id },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) throw Error()
      store.closed()
    })
  return (
    <section className="account-closing">
      <h2>{tr("Adataid és fiókod", "Your data and account")}</h2>
      <div>
        <button
          className="chip"
          type="button"
          disabled={busy}
          onClick={download}
        >
          <Download size={15} /> {tr("Adataim letöltése", "Download my data")}
        </button>
        {!confirming && (
          <button
            className="chip"
            type="button"
            disabled={busy}
            onClick={() => confirm(true)}
          >
            <Trash2 size={15} /> {tr("Fiók törlése", "Delete account")}
          </button>
        )}
      </div>
      {confirming && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (matches && !busy) void remove()
          }}
        >
          <p>
            {tr(
              "A törlés végleges. Eltűnnek a hirdetéseid, a fotóid, a mentéseid, a közös listád és a keresési profilod. Akikkel leveleztél, az üzeneteidet név és e-mail-cím nélkül továbbra is látják.",
              "This is permanent. Your listings, photos, saved homes, shared board and search profile are removed. People you wrote to keep your messages without your name or email address."
            )}
          </p>
          <label>
            {tr("A megerősítéshez írd be", "To confirm, type")} {user.email}
            <input
              type="email"
              autoComplete="off"
              required
              value={email}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <div>
            <button className="danger" disabled={!matches || busy}>
              {busy
                ? tr("Törlés…", "Deleting…")
                : tr("Fiók végleges törlése", "Delete permanently")}
            </button>
            <button
              className="chip"
              type="button"
              disabled={busy}
              onClick={() => {
                confirm(false)
                write("")
              }}
            >
              {tr("Mégse", "Cancel")}
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
