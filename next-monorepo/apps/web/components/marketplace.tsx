"use client"

import { useState, useEffect, useRef } from "react"
import { useSearchParams } from "next/navigation"
import { ListingPhoto, SearchScan } from "./tile-field"
import { useMotionPreference } from "./use-motion-preference"
import { MotionConfig, motion } from "motion/react"
import {
  Heart,
  HousePlus,
  UserRound,
  SlidersHorizontal,
  Search,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  X,
  Expand,
  DoorOpen,
  MapPin,
  Map as MapIcon,
  BellPlus,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { homes, price, photo, money, perMeter, type Home } from "@/lib/homes"
import {
  type Filters,
  withKind,
  parse,
  matches,
  labels,
  fromParams,
  searchUrl,
  searchNotice,
} from "@/lib/search"
import { useBoard, adoptGuest } from "@/lib/board"
import { useLocal } from "@/lib/local"
import { Logo, Orb, DotEmblem } from "./brand"
import { SearchOptions, type Alert, type SearchMode } from "./filters"
import Stats from "./stats-2"
import type { BuyerProfile } from "./profile"
import { Account, type AccountTab } from "./account"
import { Seller, adoptSellerDemo } from "./seller"
import { AreaExplorer } from "./area-explorer"
import { Detail } from "./detail"
import { useConversation } from "./conversation"
import { Guide, type Thread } from "./guide"
import { Comparison, Lea, BrowseLea } from "./lea"
import {
  story,
  priorities,
  rank,
  readPriority,
  relax,
  type Priority,
} from "@/lib/lea"

const navigate = (url: string, lea?: string) => {
  history.pushState({ market: true, lea }, "", url)
  window.scrollTo({ top: 0, behavior: "instant" })
}
type Panel = SearchMode | "compare"

export function Marketplace() {
  const params = useSearchParams()
  const home = homes.find((h) => h.id === params.get("home"))
  const isSaved = params.get("view") === "kedvencek"
  const results = params.get("view") === "kereses"
  const selling = params.get("view") === "elado"
  const map = params.get("view") === "terkep"
  const landing = !results && !isSaved && !selling && !map
  const [email, signIn] = useLocal("demo-session", "")
  const board = useBoard(email, params.has("account") ? undefined : home?.id)
  const { saved, recent } = board.state
  const { toggle } = board
  const suffix = email ? ":" + email : ""
  const [alerts, saveAlerts] = useLocal<Alert[]>("alerts:" + email, [])
  const account = params.has("account")
  const pending = params.get("watch")
  const requested = pending
    ? fromParams(new URLSearchParams(pending))
    : undefined
  function goToAccount(f?: Filters, a?: Alert) {
    show(null)
    const next = new URLSearchParams({ account: "1" })
    if (selling && !email && !f) next.set("seller", "1")
    if (f) next.set("watch", searchUrl(f))
    if (a) next.set("edit", a.id)
    navigate("?" + next)
  }
  function accountTab(view: AccountTab, selected?: string) {
    const next = new URLSearchParams({ account: "1" })
    if (view !== "board") next.set("tab", view)
    if (selected) next.set("preview", selected)
    if (selected) {
      history.replaceState(null, "", "?" + next)
      window.scrollTo(0, 0)
    } else navigate("?" + next)
  }
  const [panel, show] = useState<Panel | null>(null)
  const [draftFilters, edit] = useState<Filters>({})
  const [remembered, remember] = useLocal<Filters>("criteria" + suffix, {})
  const [storedProfile, storeProfile] = useLocal<BuyerProfile | null>(
    "profile" + suffix,
    null
  )
  const profile = email ? storedProfile : null
  const displayName = [profile?.name, email].filter(Boolean).join(" · ")
  const personal = profile?.filters ?? remembered
  const [recentPriority, setPriority] = useLocal<Priority>(
    "priority" + suffix,
    priorities[0]
  )
  const chat = useConversation()
  const priority = results
    ? (chat.current.thread?.priority ?? chat.current.priority ?? recentPriority)
    : (profile?.priority ?? recentPriority)
  const [draftPriority, prefer] = useState<Priority>(priorities[0])
  const [selection, select] = useState<[Home, Home]>()
  const [offset, setOffset] = useState(0)
  const [draftThread, saveThread] = useState<Thread>()
  const [conversation, restart] = useState(0)
  const [sort, setSort] = useState("suggested")
  const reduced = useMotionPreference(false)
  const [scanning, setLoading] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const editor =
    !home && !account && !isSaved && (panel === "filters" || panel === "guide")
      ? panel
      : null
  const loading = scanning && results && !editor && !home && !reduced
  const route =
    home?.id ??
    (account
      ? (params.get("tab") ?? "account")
      : selling
        ? "seller-" + params.get("tab")
        : results
          ? params.toString()
          : (params.get("view") ?? "home"))
  const previousRoute = useRef(route)
  useEffect(() => {
    if (previousRoute.current === route || loading) return
    previousRoute.current = route
    const title = document.querySelector<HTMLElement>("main h1")
    if (
      title &&
      (document.activeElement === document.body ||
        document.activeElement?.closest("header.top"))
    ) {
      title.tabIndex = -1
      title.focus({ preventScroll: true })
    }
  }, [route, loading])
  const order = editor ? draftPriority : priority
  const filters = editor ? draftFilters : fromParams(params)
  const fresh = landing && !editor
  const context =
    profile && filters.kind
      ? withKind(profile.filters, filters.kind)
      : profile?.filters
  const preferences =
    results && !params.has("all")
      ? profile
        ? {
            ...context,
            ...filters,
            strict:
              filters.max !== undefined
                ? filters.strict
                : profile.filters.strict,
          }
        : filters
      : personal
  const q = params.get("q") ?? ""
  const tags = labels(filters)
  const matchesNow = homes.filter((h) =>
    isSaved ? saved.includes(h.id) : matches(h, filters)
  )
  if (!fresh)
    matchesNow.sort((a, b) =>
      editor || isSaved || sort === "suggested"
        ? Number(matches(b, preferences)) - Number(matches(a, preferences)) ||
          rank(a, order) - rank(b, order)
        : sort === "low"
          ? a.price - b.price
          : sort === "high"
            ? b.price - a.price
            : sort === "size"
              ? b.size - a.size
              : 0
    )
  useEffect(() => {
    const clear = () => {
      show(null)
      restart((n) => n + 1)
      setLoading(false)
    }
    window.addEventListener("popstate", clear)
    return () => {
      window.removeEventListener("popstate", clear)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])
  function stopScan() {
    if (timer.current) clearTimeout(timer.current)
    setLoading(false)
  }
  function startScan(duration = 1850) {
    if (timer.current) clearTimeout(timer.current)
    setLoading(!reduced)
    if (!reduced) timer.current = setTimeout(() => setLoading(false), duration)
  }
  function refineResults(f: Filters, p: Priority) {
    stopScan()
    remember(f)
    setPriority(p)
    setSort("suggested")
    show(null)
    history.replaceState({ market: true, lea: chat.id }, "", searchUrl(f))
  }
  function search(
    f: Filters,
    text = "",
    selected?: Priority,
    continuing = false
  ) {
    restart((n) => n + 1)
    if (editor !== "guide") saveThread(undefined)
    remember(f)
    const preference = selected ?? readPriority(text) ?? profile?.priority
    if (preference) setPriority(preference)
    setSort("suggested")
    show(null)
    startScan(continuing ? 1250 : 1850)
    const key = chat.begin({
      ...(continuing ? chat.current : { query: text }),
      thread:
        continuing && chat.current.thread
          ? {
              ...chat.current.thread,
              filters: f,
              beforeEdit: undefined,
              draft: "",
            }
          : editor === "guide"
            ? draftThread
            : undefined,
      priority: preference ?? priority,
    })
    navigate(searchUrl(f, text), key)
  }
  function open(h: Home) {
    stopScan()
    show(null)
    const message = {
      at: Date.now(),
      area: h.area,
      homeId: h.id,
      reply: story(h, editor ? filters : preferences, order).intro,
    }
    if (account) {
      navigate(
        "?home=" + h.id,
        chat.begin({ listings: [{ ...message, after: 0 }] })
      )
      return
    }
    const guided = editor === "guide" ? draftThread : undefined
    const key =
      editor || (landing && !home)
        ? chat.begin({
            thread: guided,
            priority: order,
            listings: [{ ...message, after: guided?.turns.length ?? 0 }],
          })
        : chat.id
    if (!editor && (!landing || home)) chat.add(message)
    if (editor) {
      setPriority(order)
      remember(filters)
      navigate(searchUrl(filters), key)
    }
    const next = new URLSearchParams(
      editor ? searchUrl(filters) : params.toString()
    )
    next.set("home", h.id)
    navigate("?" + next, key)
  }
  function back() {
    if (history.state?.market) history.back()
    else {
      const next = new URLSearchParams(params.toString())
      next.delete("home")
      navigate("/?" + next)
    }
  }
  function setup(mode: SearchMode, f: Filters = {}) {
    stopScan()
    if (home || account || isSaved) {
      show(null)
      navigate(searchUrl(f) + "&lea=1", chat.begin())
      return
    }
    if (mode === "guide") saveThread(undefined)
    if (!editor) prefer(priority)
    edit(f)
    show(mode)
  }
  const close = () => show(null)
  const visible = fresh
    ? [...homes.slice(offset), ...homes.slice(0, offset)].slice(0, 4)
    : matchesNow
  const suggestion = results && !matchesNow.length ? relax(filters) : undefined
  const Title = landing ? "h2" : "h1"
  const companion = home && (
    <Lea
      h={home}
      filters={preferences}
      priority={priority}
      items={isSaved ? matchesNow : results ? matchesNow : homes}
      recent={recent}
      saved={saved}
      open={open}
      session={chat.current}
      add={chat.add}
      search={(f) => search(f, "", priority, true)}
      compare={(a, b) => {
        select([a, b])
        show("compare")
      }}
    />
  )
  return (
    <MotionConfig reducedMotion="user">
      <header className="top">
        <div className="shell">
          <button
            aria-label="ingatlan1 főoldal"
            onClick={() => {
              show(null)
              navigate("/")
            }}
          >
            <Logo />
          </button>
          <nav aria-label="Főmenü">
            <button
              className="navlink seller-link"
              aria-label="Eladóknak"
              title="Eladói felület"
              aria-current={selling ? "page" : undefined}
              onClick={() => {
                show(null)
                navigate("?view=elado")
              }}
            >
              <HousePlus />
              <span>Eladóknak</span>
            </button>
            <button
              className="navlink"
              aria-label="Térkép"
              title="Térkép"
              aria-current={map ? "page" : undefined}
              onClick={() => {
                show(null)
                if (map) window.scrollTo(0, 0)
                else navigate("?view=terkep")
              }}
            >
              <MapIcon />
              <span>Térkép</span>
            </button>

            <button
              className="navlink search-nav"
              aria-label="Keresés"
              title="Keresés"
              aria-current={results || (home && !isSaved) ? "page" : undefined}
              onClick={() => {
                if (results && !home) window.scrollTo(0, 0)
                else search(personal)
              }}
            >
              <Search />
              <span>Keresés</span>
            </button>
            <button
              className="navlink"
              title="Kedvencek"
              aria-current={isSaved ? "page" : undefined}
              aria-label={
                saved.length ? "Kedvencek " + saved.length : "Kedvencek"
              }
              onClick={() => {
                show(null)
                navigate("?view=kedvencek", chat.begin())
              }}
            >
              <Heart fill={isSaved ? "currentColor" : "none"} />
              <span>Kedvencek</span> {saved.length > 0 && <b>{saved.length}</b>}
            </button>
            {email ? (
              <Button
                className="action login signed-in"
                title={displayName + " · Fiókom"}
                aria-current={account ? "page" : undefined}
                onClick={() => goToAccount()}
              >
                <UserRound />
                <span>
                  {profile?.name && <strong>{profile.name}</strong>}
                  <span>{email}</span>
                  <span className="sr-only">Fiókom</span>
                </span>
              </Button>
            ) : (
              <Button
                className="action login"
                aria-current={account ? "page" : undefined}
                aria-label={
                  account ? "Bejelentkezés – ugrás az űrlaphoz" : undefined
                }
                onClick={() =>
                  account
                    ? document.getElementById("email")?.focus()
                    : goToAccount()
                }
              >
                <UserRound />
                Bejelentkezés
              </Button>
            )}
          </nav>
        </div>
      </header>
      {map ? (
        <main className="shell map-page">
          <h1>Környékek és árak</h1>
          <AreaExplorer
            initialLayer={params.get("layer")}
            initialScope={
              params.get("scope") === "hungary" ? "hungary" : "budapest"
            }
            filters={{ place: params.get("place") || undefined }}
            onSelect={(place) => search({ place: place || undefined })}
          />
        </main>
      ) : selling ? (
        <Seller key={email} email={email} navigate={navigate} />
      ) : account ? (
        <Account
          seller={params.has("seller") && !requested}
          email={email}
          pending={requested}
          editing={alerts.find((x) => x.id === params.get("edit"))}
          current={
            params.get("tab") === "profile"
              ? "profile"
              : params.get("tab") === "alerts"
                ? "alerts"
                : "board"
          }
          profile={profile}
          saveProfile={(next) => {
            if (!storeProfile(next)) return false
            setPriority(next.priority)
            saveThread(undefined)
            return true
          }}
          selected={params.get("preview")}
          board={board}
          filters={personal}
          priority={priority}
          open={open}
          search={search}
          alerts={alerts}
          tab={accountTab}
          save={saveAlerts}
          configure={goToAccount}
          back={() =>
            history.state?.market
              ? history.back()
              : navigate(email ? "?account=1" : "/")
          }
          logout={() => {
            chat.clear()
            signIn("")
            saveThread(undefined)
            navigate("/")
          }}
          finish={(address, register) => {
            if (signIn(address)) {
              chat.clear()
              adoptGuest(address)
              if (params.has("seller") && !requested) {
                adoptSellerDemo(address)
                navigate("?view=elado")
              } else if (register && !requested) accountTab("profile")
              saveThread(undefined)
              window.scrollTo(0, 0)
            }
          }}
        />
      ) : home ? (
        <Detail
          key={home.id}
          h={home}
          back={back}
          favorite={saved.includes(home.id)}
          toggle={() => toggle(home.id)}
          companion={companion}
        />
      ) : (
        <main className={landing ? "landing-page" : "browse-page shell"}>
          {!landing && (
            <BrowseLea
              key={(isSaved ? "saved" : "results") + conversation}
              expanded={chat.current.expanded ?? params.has("lea")}
              onExpand={(expanded) => chat.patch({ expanded })}
              filters={isSaved ? personal : filters}
              priority={order}
              favorites={isSaved ? matchesNow : undefined}
              open={open}
              guide={(f, p) => {
                setPriority(p)
                setup("guide", f)
              }}
            >
              <Guide
                key={editor ?? "chat"}
                sidebar
                profile={profile}
                session={editor ? undefined : chat.current}
                add={editor ? undefined : chat.add}
                resume={editor ? undefined : chat.current.thread}
                remember={
                  editor ? undefined : (thread) => chat.patch({ thread })
                }
                filters={filters}
                priority={order}
                change={(f, p) => {
                  if (editor) {
                    edit(f)
                    prefer(p)
                  } else refineResults(f, p)
                }}
                open={open}
              />
            </BrowseLea>
          )}
          <div className="browse-content">
            {!isSaved && (
              <SearchBox
                key={params.toString()}
                profile={profile}
                landing={landing}
                loading={loading}
                q={q}
                filters={fromParams(params)}
                editor={editor}
                draft={draftFilters}
                priority={order}
                prefer={prefer}
                saveThread={saveThread}
                open={open}
                edit={edit}
                cancel={close}
                setup={setup}
                alert={goToAccount}
                search={search}
              />
            )}
            {loading ? (
              <SearchScan key={chat.id} filters={filters} skip={stopScan} />
            ) : (
              <section
                className={
                  "inventory " +
                  (landing ? "shell " : "") +
                  (fresh ? "fresh" : "")
                }
              >
                {isSaved && (
                  <button
                    className="back inline"
                    onClick={() => {
                      show(null)
                      navigate("/")
                    }}
                  >
                    <ArrowLeft />
                    Főoldal
                  </button>
                )}

                {results && !editor && (
                  <div className="pills tags">
                    {tags.map(([k, label]) => (
                      <button
                        className="chip"
                        key={k}
                        onClick={() =>
                          search(
                            {
                              ...filters,
                              [k]: undefined,
                              ...(k === "max" ? { strict: false } : {}),
                            },
                            "",
                            priority,
                            true
                          )
                        }
                      >
                        {label}
                        <X size={14} />
                      </button>
                    ))}
                    {tags.length > 0 && (
                      <button className="textlink" onClick={() => search({})}>
                        Törlés
                      </button>
                    )}
                    {q && (
                      <p className="note basis-full">
                        {searchNotice(q) ||
                          (tags.length
                            ? "A keresés a fenti szűrőket veszi figyelembe."
                            : "Nem ismertünk fel szűrőt. Az összes mintahirdetést mutatjuk.")}
                      </p>
                    )}
                  </div>
                )}
                <div className="section-head">
                  <Title>
                    {fresh
                      ? "Friss hirdetések"
                      : isSaved
                        ? "Kedvencek"
                        : matchesNow.length + " találat"}
                  </Title>
                  {fresh ? (
                    <div className="controls">
                      <button
                        className="all inline"
                        onClick={() => {
                          startScan()
                          navigate("?view=kereses&all=1", chat.begin())
                        }}
                      >
                        Összes<span> megtekintése</span>
                        <ArrowRight />
                      </button>
                      <button
                        className="circle prev"
                        aria-label="Előző hirdetések"
                        onClick={() => {
                          setOffset((offset + homes.length - 1) % homes.length)
                        }}
                      >
                        <ChevronLeft />
                      </button>
                      <button
                        className="circle"
                        aria-label="Következő hirdetések"
                        onClick={() => {
                          setOffset((offset + 1) % homes.length)
                        }}
                      >
                        <ChevronRight />
                      </button>
                    </div>
                  ) : editor ? null : results ? (
                    <div className="controls">
                      <select
                        aria-label="Rendezés"
                        className="sort"
                        value={sort}
                        onChange={(e) => {
                          setSort(e.target.value)
                        }}
                      >
                        <option value="suggested">Ajánlott</option>
                        <option value="latest">Legfrissebb</option>
                        <option value="low">Ár szerint növekvő</option>
                        <option value="high">Ár szerint csökkenő</option>
                        <option value="size">Legnagyobb</option>
                      </select>
                      <Button
                        className="action"
                        onClick={() => goToAccount(filters)}
                      >
                        <BellPlus />
                        Figyelő beállítása
                      </Button>
                    </div>
                  ) : matchesNow.length >= 2 ? (
                    <Button
                      className="action"
                      onClick={() => {
                        select([matchesNow[0]!, matchesNow[1]!])
                        show("compare")
                      }}
                    >
                      Összehasonlítás
                    </Button>
                  ) : null}
                </div>
                {visible.length ? (
                  <div className="listing-grid">
                    {visible.map((h) => (
                      <Listing
                        landing={landing}
                        key={h.id}
                        h={h}
                        favorite={saved.includes(h.id)}
                        toggle={() => toggle(h.id)}
                        open={() => open(h)}
                      />
                    ))}
                    {!fresh && <Stats items={matchesNow} open={open} />}
                  </div>
                ) : (
                  <div className="empty">
                    <Orb />
                    <h2>
                      {isSaved
                        ? "Még nincs kedvenc ingatlanod"
                        : "Nincs ilyen mintahirdetés"}
                    </h2>
                    <p>
                      {isSaved
                        ? "A szív ikonra kattintva ide mentheted a hirdetéseket."
                        : editor
                          ? "Próbálj tágabb keresési feltételeket."
                          : "Módosítsd a szűrőket, vagy állíts be figyelőt az új találatokra."}
                    </p>
                    {suggestion && !editor && (
                      <button
                        className="chip"
                        onClick={() => search(suggestion.next)}
                      >
                        {suggestion.label} <X size={14} /> {suggestion.count}{" "}
                        találat
                      </button>
                    )}
                    {!editor && (
                      <Button
                        className="action"
                        onClick={() =>
                          isSaved ? search(personal) : setup("filters", filters)
                        }
                      >
                        {isSaved
                          ? "Hirdetések böngészése"
                          : "Szűrők módosítása"}
                      </Button>
                    )}
                  </div>
                )}
              </section>
            )}
          </div>
        </main>
      )}
      <footer className="shell">
        ingatlan1 · Interaktív demó, mintaadatokkal
      </footer>
      {panel === "compare" && selection && (
        <Comparison
          initial={selection}
          filters={preferences}
          priority={priority}
          open={open}
          close={close}
        />
      )}
    </MotionConfig>
  )
}

type SearchProps = {
  profile: BuyerProfile | null
  loading: boolean
  landing: boolean
  q: string
  filters: Filters
  editor: SearchMode | null
  draft: Filters
  priority: Priority
  prefer: (p: Priority) => void
  saveThread: (t: Thread) => void
  open: (h: Home) => void
  edit: (f: Filters) => void
  setup: (p: SearchMode, f: Filters) => void
  cancel: () => void
  alert: (f: Filters) => void
  search: (f: Filters, q?: string, p?: Priority, continuing?: boolean) => void
}
function SearchBox({
  profile,
  landing,
  loading,
  q,
  filters,
  editor,
  draft,
  priority,
  prefer,
  saveThread,
  open,
  edit,
  cancel,
  alert,
  setup,
  search,
}: SearchProps) {
  const [query, setQuery] = useState(q)
  const [draftQuery, setDraftQuery] = useState<string>()
  const text = editor ? (draftQuery ?? query) : query
  const guideButton = useRef<HTMLButtonElement>(null)
  const composer = useRef<HTMLDivElement>(null)
  const current = editor
    ? draft
    : text === q
      ? filters
      : { ...(q ? {} : filters), ...parse(text) }
  const guided = landing && editor === "guide"
  const expanded = !!editor
  useEffect(() => {
    if (!expanded) return
    const node = composer.current!
    const rect = node.getBoundingClientRect()
    if (rect.top < 0 || rect.bottom > window.innerHeight - 16)
      node.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      })
  }, [expanded, editor])
  function updateText(next: string) {
    if (editor) {
      // Keep choices made by hand when the user edits another part of the sentence.
      const before = parse(text)
      const after = parse(next)
      const updated = { ...draft }
      for (const key of Object.keys(before) as (keyof Filters)[]) {
        if (before[key] === draft[key] && after[key] === undefined)
          delete updated[key]
      }
      for (const key of Object.keys(after) as (keyof Filters)[]) {
        if (before[key] !== after[key])
          Object.assign(updated, { [key]: after[key] })
      }
      edit(updated)
      setDraftQuery(next)
    } else setQuery(next)
  }
  function dismiss() {
    setDraftQuery(undefined)
    cancel()
    requestAnimationFrame(() =>
      (guided
        ? guideButton.current
        : composer.current?.querySelector<HTMLButtonElement>(".filter")
      )?.focus({ preventScroll: true })
    )
  }
  function applyDraft() {
    // Drop the sentence if a manual choice supersedes one of its constraints.
    const parsed = parse(text)
    const agrees = (Object.keys(parsed) as (keyof Filters)[]).every(
      (key) => parsed[key] === draft[key]
    )
    setDraftQuery(undefined)
    search(draft, agrees ? text.trim() : "", priority, !landing)
  }
  const tags = labels(current)
  const submit = () => {
    if (editor)
      composer.current
        ?.querySelector<HTMLFormElement>("#search-options")
        ?.requestSubmit()
    else search(current, text.trim())
  }
  return (
    <section className={landing ? "hero" : "compact"}>
      <div className="composer-wrap">
        {landing && (
          <>
            <DotEmblem />
            <h1>Hol szeretnél élni?</h1>
          </>
        )}
        <div
          ref={composer}
          className="composer"
          onKeyDown={(e) => {
            if (expanded && e.key === "Escape") {
              e.preventDefault()
              dismiss()
            }
          }}
        >
          {guided ? (
            <Guide
              profile={profile}
              remember={saveThread}
              filters={draft}
              priority={priority}
              change={(f, p) => {
                edit(f)
                prefer(p)
              }}
              apply={applyDraft}

              alert={() => alert(draft)}
              cancel={dismiss}
              manual={() => setup("filters", draft)}
              open={open}
            />
          ) : (
            <>
              <form
                className="query-row"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault()
                  submit()
                }}
              >
                <textarea
                  aria-label="Ingatlan keresése"
                  placeholder={
                    q || !tags.length
                      ? "Írd le, milyen otthont keresel..."
                      : "Pontosítsd a keresést..."
                  }
                  value={text}
                  rows={2}
                  maxLength={500}
                  onChange={(e) => updateText(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault()
                      submit()
                    }
                  }}
                />
                {text && (
                  <button
                    className="erase"
                    type="button"
                    aria-label="Szöveg törlése"
                    onClick={() => updateText("")}
                  >
                    <X size={18} />
                  </button>
                )}
                <div className="toolbar">
                  <button
                    className="inline filter"
                    type="button"
                    aria-expanded={editor === "filters"}
                    aria-controls={expanded ? "search-options" : undefined}
                    onClick={() =>
                      editor === "filters"
                        ? dismiss()
                        : setup("filters", current)
                    }
                  >
                    <SlidersHorizontal />
                    Szűrők{tags.length > 0 && " (" + tags.length + ")"}
                  </button>
                  {landing && (
                    <button
                      ref={guideButton}
                      className="guide inline"
                      aria-label="Segíts választani"
                      type="button"
                      aria-expanded={false}
                      aria-controls={expanded ? "search-options" : undefined}
                      onClick={() => {
                        setup("guide", current)
                        prefer(readPriority(text) ?? priority)
                      }}
                    >
                      <Sparkles />
                      <span>Segíts választani</span>
                      <span className="short-guide">Segíts</span>
                    </button>
                  )}
                  {expanded ? (
                    <button
                      type="button"
                      className="cancel-search inline"
                      onClick={dismiss}
                    >
                      Mégse
                      <X />
                    </button>
                  ) : (
                    <Button className="action search" type="submit">
                      {loading ? <Orb size={18} loading /> : <Search />}
                      Keresés
                    </Button>
                  )}
                </div>
              </form>
              {editor && (
                <SearchOptions
                  filters={draft}
                  change={edit}
                  apply={applyDraft}
                />
              )}
            </>
          )}
        </div>
        {landing && !editor && text.trim() && (
          <div className="suggestions">
            {tags.length ? (
              tags.map(([k, v]) => (
                <button
                  className="chip"
                  key={k}
                  onClick={() => setup("filters", current)}
                >
                  {v}
                </button>
              ))
            ) : (
              <button
                className="note"
                onClick={() => setup("filters", current)}
              >
                Nem ismertem fel szűrőt. Feltételek megadása
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function Listing({
  landing,
  h,
  favorite,
  open,
  toggle,
}: {
  landing: boolean
  h: Home
  favorite: boolean
  open: () => void
  toggle: () => void
}) {
  const Heading = landing ? "h3" : "h2"
  const [index, move] = useState(0)
  return (
    <motion.article
      initial={{ y: 4 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.26 }}
      className="listing"
    >
      <div className="cover">
        <ListingPhoto
          key={index}
          src={photo(h.photos[index]!)}
          alt={h.area + " – " + h.kind}
          fill
          sizes="(max-width:620px) 90vw,(max-width:1000px) 46vw, 25vw"
          unoptimized
        />
        <button
          className="heart"
          aria-label={
            favorite ? "Eltávolítás a kedvencekből" : "Kedvencekhez adás"
          }
          aria-pressed={favorite}
          onClick={toggle}
        >
          <Heart fill={favorite ? "currentColor" : "none"} />
        </button>
        {h.photos.length > 1 && (
          <>
            <button
              className="flip left"
              aria-label="Előző kép"
              onClick={() =>
                move((index + h.photos.length - 1) % h.photos.length)
              }
            >
              <ChevronLeft />
            </button>
            <button
              className="flip right"
              aria-label="Következő kép"
              onClick={() => move((index + 1) % h.photos.length)}
            >
              <ChevronRight />
            </button>
            <div className="dots">
              {h.photos.map((id, i) => (
                <i key={id} data-active={index === i} />
              ))}
            </div>
          </>
        )}
      </div>
      <div className="price-line">
        <Heading>
          <button onClick={open} aria-label={h.area + ", " + price(h.price)}>
            {price(h.price)}
          </button>
        </Heading>
        <span>{money(perMeter(h))}/m²</span>
      </div>
      <p className="location">
        <MapPin />
        {h.city}
        {h.district ? " " + h.district + " kerület" : ""}, {h.area}
      </p>
      <div className="facts">
        <span>
          <Expand />
          {h.size} m²
        </span>
        <span>
          <DoorOpen />
          {h.rooms} szoba
        </span>
        <span>{h.kind}</span>
      </div>
    </motion.article>
  )
}
