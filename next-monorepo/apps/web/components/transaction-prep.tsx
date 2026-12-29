"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { FileDown, Check, ArrowRight } from "lucide-react"
import { Modal } from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { useStored, useAccount } from "@/lib/account-store"
import { money } from "@/lib/homes"
import { normalize } from "@/lib/search"
import { useCopy } from "./language"

type Mode = "offer" | "agreement"
type Notes = {
  amount: string
  payment: string
  handover: string
  conditions: string
}
const empty: Notes = { amount: "", payment: "", handover: "", conditions: "" }

function topic(text: string): Mode | null {
  const q = normalize(text).replace(/[-–]/g, " ")
  if (
    /adas\s*vetel|szerzodes|ugyved|birtokbaadas|purchase agreement|sale agreement|contract|handover|lawyer/.test(
      q
    )
  )
    return "agreement"
  if (/(hany|mennyi|how many).*ajanlat/.test(q)) return null
  if (
    /ajanlat(tetel|ot|om|i)|veteli ajanlat|irasos ajanlat|^ajanlat[?.! ]*$|\boffer\b/.test(
      q
    )
  )
    return "offer"
  return null
}

export function useTransactionPrep(listing: {
  id: string
  label: string
  asking: string
  seller?: boolean
  rent?: boolean
}) {
  const params = useSearchParams()
  const start = params.get("prep")
  const [mode, open] = useState<Mode | null>(
    !listing.rent && (start === "offer" || start === "agreement") ? start : null
  )
  function close() {
    open(null)
    if (start) {
      const url = new URL(location.href)
      url.searchParams.delete("prep")
      history.replaceState(
        { market: history.state?.market, lea: history.state?.lea },
        "",
        url
      )
    }
  }
  return {
    open,
    handle(text: string) {
      const next = topic(text)
      if (listing.rent || !next) return false
      open(next)
      return true
    },
    dialog:
      mode && !listing.rent ? (
        <Preparation
          key={listing.id}
          {...listing}
          mode={mode}
          change={open}
          close={close}
        />
      ) : null,
  }
}

function Preparation({
  id,
  label,
  asking,
  seller,
  mode,
  change,
  close,
}: {
  id: string
  label: string
  asking: string
  seller?: boolean
  mode: Mode
  change: (mode: Mode) => void
  close: () => void
}) {
  const t = useCopy()
  const store = useAccount()
  const [saved, save] = useStored<Notes>(
    (seller ? "sale-prep:" : "buy-prep:") + id,
    empty
  )
  const [notes, set] = useState(saved)
  const [review, showReview] = useState(false)
  const [busy, wait] = useState(false)
  const [confirmed, confirm] = useState(false)
  const offer = mode === "offer"
  const heading = offer
    ? t("Írásos vételi ajánlat · vázlat", "Written offer · notes")
    : t("Adásvétel · egyeztetési lista", "Sale agreement · discussion list")
  const amount = notes.amount.replace(/\s/g, "")
  const valid = !amount || (/^[0-9]{1,14}$/.test(amount) && Number(amount) > 0)
  const fields = [
    [
      "amount",
      seller
        ? t("Kapott ajánlat (Ft)", "Offer received (Ft)")
        : t("Tervezett vételár (Ft)", "Proposed price (Ft)"),
      t("Milyen összegről egyeztetnétek?", "What amount is under discussion?"),
    ],
    [
      "payment",
      t("Fizetési terv", "Payment plan"),
      t(
        "Mikor és milyen részletekben fizetne a vevő?",
        "When would the buyer pay each instalment?"
      ),
    ],
    [
      "handover",
      t("Birtokbaadás", "Handover"),
      t("Mikor történne a kulcsátadás?", "When would the keys change hands?"),
    ],
    [
      "conditions",
      offer
        ? t("Feltételek és határidők", "Conditions and deadlines")
        : t("Berendezés és egyéb feltételek", "Fixtures and other terms"),
      offer
        ? t(
            "Meddig vártok választ? Mi függ a hiteltől?",
            "When is a reply expected? What depends on a loan?"
          )
        : t(
            "Mi marad a lakásban? Mit kell még tisztázni?",
            "What stays in the home? What is still open?"
          ),
    ],
  ] as const
  const hints = {
    amount: t("Pl. 82 000 000", "e.g. 82 000 000"),
    payment: t("Pl. két részletben", "e.g. two instalments"),
    handover: t("Pl. június végén", "e.g. late June"),
    conditions: offer
      ? t("Pl. hitelbírálat", "e.g. loan approval")
      : t("Pl. marad a konyhabútor", "e.g. fitted kitchen stays"),
  }
  const questions = offer
    ? [
        t(
          "Milyen következménye lenne az ajánlat elküldésének vagy elfogadásának?",
          "What would sending or accepting the offer mean for each party?"
        ),
        t(
          "Mi történne, ha csúszna a finanszírozás?",
          "What if financing is delayed?"
        ),
      ]
    : [
        t(
          "Milyen tulajdoni és teheradatokat kell ellenőrizni?",
          "Which ownership details and encumbrances should be checked?"
        ),
        t(
          "Hogyan kapcsolódjon a fizetési ütemezés a birtokbaadáshoz?",
          "How should payments and handover be coordinated?"
        ),
        t(
          "Mit rögzítsünk az átadáskor a kulcsokról és a mérőórákról?",
          "What should we record about keys and meter readings at handover?"
        ),
      ]
  const summary = fields.map(
    ([name, field, question]) =>
      [
        field,
        name === "amount" && valid && amount
          ? money(+amount)
          : notes[name].trim() || question,
      ] as const
  )
  const disclaimer = t(
    "Személyes jegyzet ügyvédi egyeztetéshez. Lea nem küld ajánlatot és nem készít aláírható szerződést.",
    "Private notes for a lawyer consultation. Lea does not submit offers or create a contract for signature."
  )
  const introduction = offer
    ? seller
      ? t(
          "A kapott vételi ajánlatot szeretném ügyvéddel átbeszélni, mielőtt válaszolok.",
          "I’d like to review the offer I received with a lawyer before replying."
        )
      : t(
          "Írásos vételi ajánlatot szeretnék előkészíteni az alábbi elképzelések alapján. Kérem, segítsen tisztázni a nyitott kérdéseket.",
          "I’d like help preparing a written offer based on the following plans and resolving the open questions."
        )
    : t(
        "Az adásvételi szerződés előkészítéséhez szeretném átbeszélni az alábbi részleteket.",
        "I’d like to discuss these details before preparing the sale agreement."
      )
  const subtitle = t("Kérdések az ügyvédhez", "Questions for your lawyer")
  function download() {
    const text = [
      heading,
      disclaimer,
      label + " · " + id,
      introduction,
      ...summary.map(([key, value]) => key + " – " + value),
      subtitle,
      ...questions.map((s) => "• " + s),
    ].join("\n\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" })
    )
    a.download = "lea-" + mode + "-" + id + ".txt"
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  async function persist() {
    wait(true)
    const result = save(notes) && (await store.flush())
    confirm(result)
    wait(false)
  }
  return (
    <Modal
      title={t("Lea · Adásvétel", "Lea · Buying and selling")}
      onClose={close}
    >
      <div className="prep">
        <div>
          <b>{label}</b> · {t("Irányár", "Asking price")} {asking}
        </div>
        <div
          className="preview-choices"
          role="group"
          aria-label={t("Téma", "Topic")}
        >
          {(["offer", "agreement"] as const).map((item) => (
            <button
              type="button"
              key={item}
              aria-pressed={mode === item}
              onClick={() => change(item)}
            >
              {item === "offer"
                ? t("Vételi ajánlat", "Written offer")
                : t("Adásvételi szerződés", "Sale agreement")}
            </button>
          ))}
        </div>
        <p>{disclaimer}</p>
        {review ? (
          <section className="prep-review">
            <h3>{heading}</h3>
            <div>{introduction}</div>
            <dl>
              {summary.map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <h3>{subtitle}</h3>
            <ul>
              {questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </section>
        ) : (
          <form
            id="deal-fields"
            onSubmit={(event) => {
              event.preventDefault()
              if (valid) showReview(true)
            }}
          >
            {fields.map(([name, field]) => (
              <label key={name}>
                {field}
                <input
                  value={notes[name]}
                  inputMode={name === "amount" ? "numeric" : "text"}
                  maxLength={name === "amount" ? 18 : 300}
                  placeholder={hints[name]}
                  readOnly={busy}
                  aria-invalid={name === "amount" && !valid}
                  onChange={(event) => {
                    confirm(false)
                    set({ ...notes, [name]: event.target.value })
                  }}
                />
                {name === "amount" && !valid && (
                  <span role="alert">
                    {t(
                      "Pozitív, egész összeget írj be forintban.",
                      "Enter a positive whole amount in forints."
                    )}
                  </span>
                )}
              </label>
            ))}
            <small>
              {t(
                "Amit üresen hagysz, kérdésként kerül a listára.",
                "Blank fields become questions for your lawyer."
              )}
            </small>
          </form>
        )}
        <div className="prep-actions">
          {review ? (
            <>
              <Button variant="outline" onClick={() => showReview(false)}>
                {t("Szerkesztés", "Edit")}
              </Button>
              <Button onClick={download}>
                <FileDown />
                {t("Letöltés", "Download")}
              </Button>
            </>
          ) : (
            <Button type="submit" form="deal-fields" disabled={!valid}>
              {t("Összefoglaló", "Review notes")} <ArrowRight />
            </Button>
          )}
          <Button
            variant="outline"
            disabled={!valid || busy || confirmed}
            onClick={persist}
          >
            {confirmed ? (
              <>
                <Check />
                {t("Mentve", "Saved")}
              </>
            ) : store.user ? (
              t("Mentés a fiókba", "Save to account")
            ) : (
              t("Mentés erre a lapra", "Save in tab")
            )}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
