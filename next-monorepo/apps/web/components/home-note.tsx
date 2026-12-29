import { useCopy } from "./language"
import dynamic from "next/dynamic"
import { useState } from "react"
import { NotebookPen } from "lucide-react"

const Notebook = dynamic(() => import("./notebook"), { ssr: false })
import { useStored, useAccount } from "@/lib/account-store"

export function HomeNote({ id }: { id: string }) {
  const tr = useCopy()

  const { user } = useAccount()
  const [note, save] = useStored("note:" + id, "")
  const [draft, edit] = useState<string>()
  const [open, toggle] = useState(false)
  return (
    <div className="home-note">
      {draft === undefined ? (
        <button type="button" onClick={() => edit(note)}>
          <span className="inline">
            <NotebookPen size={15} />
            {note ? tr("Saját jegyzet szerkesztése") : tr("Jegyzet hozzáadása")}
          </span>
          {note && <span className="note-body">{note}</span>}
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (save(draft.trim())) edit(undefined)
          }}
        >
          <textarea
            autoFocus
            aria-label={tr("Saját jegyzet")}
            placeholder={tr("Mire kérdeznél rá a bejáráson?")}
            rows={3}
            maxLength={1000}
            value={draft}
            onChange={(e) => edit(e.target.value)}
          />
          <small>
            {user
              ? tr(
                  "Privát jegyzet a fiókodban.",
                  "Private note in your account."
                )
              : tr(
                  "Jelentkezz be a végleges mentéshez.",
                  "Sign in to keep your notes."
                )}
          </small>
          <div>
            <button type="button" onClick={() => edit(undefined)}>
              {tr("Mégse")}
            </button>
            <button type="submit" disabled={!note && !draft.trim()}>
              {note && !draft.trim()
                ? tr("Jegyzet törlése")
                : tr("Jegyzet mentése")}
            </button>
          </div>
        </form>
      )}
      <details onToggle={(e) => toggle(e.currentTarget.open)}>
        <summary style={{ cursor: "pointer" }}>
          {tr("Felhőben mentett bejárási jegyzet")}
        </summary>
        {open && <Notebook key={id} home={id} />}
      </details>
    </div>
  )
}
