import { useCopy } from "./language"
import { useCatalog } from "@/lib/board"
import { LeaInput } from "./lea-input"
import { useRef, useState } from "react"
import {
  ChevronRight,
  ArrowRight,
  UserRound,
  ArrowUpRight,
  BellPlus,
  SlidersHorizontal,
  Undo2,
  X,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { motion } from "motion/react"
import { ChoiceCard, HomeFeatures, Progress, SpaceFields } from "./onboarding"
import {
  ConversationLog,
  messageHistory,
  type Conversation,
  type ListingMessage,
} from "./conversation"
import { Orb } from "./brand"
import { LeaPause } from "./tile-field"
import { useTyping } from "./typing"
import {
  guideSteps,
  interpret,
  promptFor,
  type Choice,
  type Brief,
} from "@/lib/guide"
import { listingAnswer } from "@/lib/listing-answer"
import { labels, normalize, matches, type Filters } from "@/lib/search"
import { perMeter, money, type Home } from "@/lib/homes"
import { monthly, priorities, type Priority } from "@/lib/lea"

import type { BuyerProfile } from "./profile"

type Props = {
  profile?: BuyerProfile | null
  session?: Conversation
  add?: (message: ListingMessage) => void
  resume?: Thread
  remember?: (t: Thread) => void
  filters: Filters
  priority: Priority
  change: (f: Filters, p: Priority) => void
  open: (h: Home) => void
} & (
  | {
      sidebar: true
      apply?: never
      alert?: never
      cancel?: never
      manual?: never
    }
  | {
      sidebar?: false
      apply: () => void
      alert: () => void
      cancel: () => void
      manual: () => void
    }
)
type Turn = Brief & { message: string; answer: string }
export type Thread = Brief & {
  turns: Turn[]
  beforeEdit?: Filters
  draft?: string
  unclear?: boolean
}

function signature(filters: Filters) {
  return labels(filters)
    .map(([, s]) => s)
    .join(" · ")
}

function Question({ message }: { message: string }) {
  const [length, finish] = useTyping(message.length, 1850)
  return (
    <p className="lea-prompt" aria-live="polite">
      <span className="sr-only">{message}</span>
      <span className="typed" aria-hidden="true" onClick={finish}>
        {message.slice(0, length)}
        {length < message.length && <i />}
        <span style={{ visibility: "hidden" }}>{message.slice(length)}</span>
      </span>
    </p>
  )
}

function Highlights({ items, open }: { items: Home[]; open: Props["open"] }) {
  const best = (score: (home: Home) => number) =>
    items.reduce((a, b) => (score(a) <= score(b) ? a : b))
  const rows = [
    [
      "Legkisebb havi kiadás",
      best(monthly),
      (h: Home) => money(monthly(h)) + "/hó",
    ],
    [
      "Legnagyobb alapterület",
      best((h) => -h.size),
      (h: Home) => h.size + " m²",
    ],
    [
      "Legalacsonyabb négyzetméterár",
      best(perMeter),
      (h: Home) => money(perMeter(h)) + "/m²",
    ],
  ] as const
  return (
    <div className="match-highlights">
      {rows.map(([label, home, value]) => (
        <button key={label} type="button" onClick={() => open(home)}>
          <small>{label}</small>
          <strong>{home.area}</strong>
          <span>{value(home)}</span>
          <ArrowUpRight size={15} />
        </button>
      ))}
    </div>
  )
}

export function Guide({
  profile,
  filters,
  priority,
  change,
  cancel,
  manual,
  open,
  apply,
  alert,
  sidebar,
  resume,
  session,
  add,
  remember,
}: Props) {
  const tr = useCopy()

  const prior =
    resume &&
    signature(resume.filters) === signature(filters) &&
    resume.priority === priority
      ? resume
      : undefined
  const [askedAt, think] = useState<number>()
  const [history, record] = useState<Turn[]>(prior?.turns ?? [])
  const [skipped, skip] = useState<Brief["skipped"]>(prior?.skipped ?? [])
  const [input, write] = useState(prior?.draft ?? "")
  const [unclear, clarify] = useState(prior?.unclear ?? false)
  const area = useRef<HTMLDivElement>(null)
  // Keep the current question stable while its fields update the live results.
  const [beforeEdit, freeze] = useState<Filters | undefined>(prior?.beforeEdit)
  const current = { filters: beforeEdit ?? filters, skipped, priority }
  function changeFields(next: Filters) {
    freeze(current.filters)
    clarify(false)
    remember?.({
      ...current,
      filters: next,
      turns: history,
      beforeEdit: current.filters,
      draft: input,
    })
    change(next, priority)
  }
  const { items: homes } = useCatalog()
  const prompt = promptFor(current, homes)
  const step = guideSteps.findIndex((topic) => topic === prompt.topic)
  const grouped = prompt.topic === "space" || prompt.topic === "features"
  const title = [
    "Környék",
    "Ingatlan típusa",
    "Keret",
    "Méret és szobák",
    "Kialakítás",
  ][step]
  const message = unclear
    ? "Ezt még nem értem pontosan. Írhatsz például környéket, árat vagy szobaszámot, de választhatsz az alábbiak közül is."
    : prompt.message
  const items = homes.filter((h) => matches(h, filters))
  const count = items.length
  const tags = labels(filters)
  function focusQuestion() {
    requestAnimationFrame(() => {
      const node = area.current
      if (!node) return
      node.scrollTop = 0
      node.focus({ preventScroll: true })
      if (node.getBoundingClientRect().top < 0)
        node.scrollIntoView({ block: "start" })
    })
  }
  function update(next: Thread) {
    freeze(undefined)
    focusQuestion()
    write("")
    record(next.turns)
    skip(next.skipped)
    remember?.(next)
    change(next.filters, next.priority)
  }
  function reply(answer: string, choice?: Choice) {
    think(Date.now())
    const turns = [...history, { ...current, message, answer }]
    clarify(!choice)
    if (!choice) {
      focusQuestion()
      record(turns)
      remember?.({ ...current, filters, turns, beforeEdit, unclear: true })
      write("")
      return
    }
    update({
      turns,
      filters: choice.filters ?? filters,
      skipped: choice.restart
        ? []
        : choice.skip ||
            (grouped &&
              choice.filters &&
              signature(choice.filters) !== signature(current.filters))
          ? [...skipped, prompt.topic]
          : skipped,
      priority: choice.restart ? priorities[0] : (choice.priority ?? priority),
    })
  }
  const lastHome = homes.find(
    (h) =>
      h.id ===
      session?.listings
        ?.slice()
        .reverse()
        .find((m) => m.homeId)?.homeId
  )
  function submitAnswer(text: string) {
    // A follow-up about a home should not silently add a search filter.
    if (
      lastHome &&
      add &&
      /[?]$|^(van |milyen |mekkora |mennyibe |mennyi |mikor |hany |ebben |ott |es a )/.test(
        normalize(text)
      ) &&
      !/^(mutass|keress|szeretnek)/.test(normalize(text))
    ) {
      const previous = session?.listings
        ?.slice()
        .reverse()
        .find((m) => m.homeId && m.homeId !== lastHome.id)
      const other = homes.find((h) => h.id === previous?.homeId)
      add({
        homeId: lastHome.id,
        area: lastHome.area,
        question: text,
        reply: listingAnswer(text, lastHome, other, filters, priority),
      })
      write("")
      remember?.({ ...current, filters, turns: history, beforeEdit, draft: "" })
      focusQuestion()
      return
    }
    reply(text, interpret(text, prompt, filters))
  }
  function advance() {
    const changed = labels(filters).filter(
      ([k]) => filters[k] !== current.filters[k]
    )
    const answer =
      changed.map(([, label]) => label).join(" · ") ||
      (beforeEdit ? "Feltételek módosítva" : "Nincs további feltétel")
    reply(answer, { label: answer, filters, skip: true })
  }
  function undo() {
    const last = history.at(-1)
    if (!last) return
    clarify(false)
    update({
      filters: last.filters,
      priority: last.priority,
      skipped: last.skipped,
      turns: history.slice(0, -1),
    })
  }
  return (
    <section
      id={sidebar ? "lea-helper" : "search-options"}
      className="guide-chat"
      aria-label={tr("Beszélgetés Leával")}
    >
      {!sidebar && (
        <header>
          <h2>
            <Orb size={30} />
            Lea
          </h2>
          <button type="button" className="inline" onClick={manual}>
            <SlidersHorizontal /> {tr("Szűrők")}
            {tags.length > 0 ? " (" + tags.length + ")" : ""}
          </button>
          <button
            type="button"
            className="circle"
            aria-label={tr("Beszélgetés bezárása")}
            onClick={cancel}
          >
            <X />
          </button>
        </header>
      )}
      <div className="question-area" ref={area} tabIndex={-1}>
        {step >= 0 && (
          <>
            <div className="guide-stage">
              <span>{title}</span>
              <span>
                {step + 1} / {guideSteps.length}
              </span>
            </div>
            <Progress step={step} total={guideSteps.length} />
          </>
        )}
        {sidebar && session && <ConversationLog session={session} />}
        {!sidebar && history.length > 0 && (
          <details className="past-answers" key={history.length}>
            <summary>
              {history.length} válasz · {history.at(-1)?.answer}
            </summary>
            <div
              className="guide-log"
              tabIndex={0}
              role="log"
              aria-label={tr("Korábbi válaszok")}
            >
              {history.map(({ message, answer }, i) => (
                <div className="past-turn" key={i}>
                  <p>{message}</p>
                  <p className="buyer-reply">{answer}</p>
                </div>
              ))}
            </div>
          </details>
        )}
        <LeaPause
          key={askedAt}
          at={askedAt}
          reserve
          label={
            count
              ? tr("Találatok összevetése")
              : tr("Más lehetőségeket keresek…")
          }
        >
          <motion.div
            key={prompt.topic}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.18 }}
            className="guide-stage-body"
          >
            <Question key={history.length + message} message={message} />
            {prompt.insight && !unclear && (
              <p className="choice-insight">{prompt.insight}</p>
            )}
            {profile &&
              !history.length &&
              !tags.length &&
              labels(profile.filters).length > 0 && (
                <button
                  type="button"
                  className="profile-answer"
                  onClick={() =>
                    reply("A profilom alapján", {
                      label: "A profilom alapján",
                      filters: profile.filters,
                      priority: profile.priority,
                    })
                  }
                >
                  <UserRound size={17} />
                  <span>
                    <b>{tr("A profilom alapján")}</b>
                    <small>{signature(profile.filters)}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              )}
            {grouped ? (
              <>
                {prompt.topic === "space" ? (
                  <SpaceFields filters={filters} change={changeFields} />
                ) : (
                  <HomeFeatures
                    filters={filters}
                    kind={prompt.kind}
                    change={changeFields}
                  />
                )}
                <div className="stage-actions">
                  <span role="status">
                    {count
                      ? sidebar
                        ? count + tr(" jelenlegi találat")
                        : tr("A kérdés kihagyható.")
                      : "Nincs találat. Lea javasolhat más feltételt."}
                  </span>
                  <Button className="action" type="button" onClick={advance}>
                    {!count ? tr("Javaslatok") : tr("Tovább")} <ArrowRight />
                  </Button>
                </div>
              </>
            ) : (
              <div
                className="replies setup-choices"
                role="group"
                aria-label={tr("Válaszlehetőségek")}
              >
                {prompt.pick && (
                  <button
                    className="chip pick"
                    onClick={() => open(prompt.pick!)}
                  >
                    {prompt.pick.area} {tr("megnyitása")} <ArrowUpRight />
                  </button>
                )}
                {prompt.choices.map((c) => (
                  <ChoiceCard
                    key={c.label}
                    label={c.label}
                    description={
                      c.count === undefined ? undefined : c.count + " találat"
                    }
                    onSelect={() => reply(c.label, c)}
                  />
                ))}
              </div>
            )}
          </motion.div>
        </LeaPause>
        {sidebar && !history.length && count > 1 && (
          <Highlights items={items} open={open} />
        )}
      </div>
      <LeaInput
        history={
          session ? messageHistory(session) : history.map((t) => t.answer)
        }
        reply
        value={input}
        send={submitAnswer}
        placeholder={
          lastHome
            ? tr("Kérdés vagy új feltétel…")
            : sidebar
              ? tr("Saját válasz…")
              : prompt.hint
        }
        onChange={(draft) => {
          write(draft)
          remember?.({
            ...current,
            filters,
            turns: history,
            beforeEdit,
            draft,
            unclear,
          })
        }}
      />
      <div className="guide-tools">
        {history.length > 0 && (
          <button
            type="button"
            className="inline"
            onClick={undo}
            aria-label={tr("Vissza – utolsó válasz visszavonása")}
          >
            <Undo2 />
            {tr("Vissza")}
          </button>
        )}
        <span className="sample-note">{tr("Mintaadatok")}</span>
        {!sidebar && tags.length > 0 && (
          <button
            type="button"
            className="inline"
            onClick={alert}
            aria-label={tr("Figyelő beállítása")}
          >
            <BellPlus />
            <span>{tr("Figyelő")}</span>
          </button>
        )}
        {!sidebar && (
          <Button
            className="action"
            variant={grouped ? "outline" : "default"}
            onClick={apply}
          >
            <span aria-live="polite">
              {count} {tr("találat")}
            </span>
          </Button>
        )}
      </div>
    </section>
  )
}
