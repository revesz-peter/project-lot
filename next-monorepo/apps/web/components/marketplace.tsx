"use client"
import { activity, type RentalWatch } from "@/lib/watch"
import { listingId, listingUrl } from "@/lib/publication"
import { pageTitle } from "@/lib/page-title"
import { useCatalogue } from "@/lib/public-catalogue"
import { RentalBrowser, useRentalCatalog } from "./rentals"
import { ShowRest } from "./show-rest"
import { Go } from "./go"
import { BetaBadge } from "./beta-badge"
import { SiteFooter } from "./site-footer"
import Pricing from "./pricing-1"
import dynamic from "next/dynamic"
import { Join, type Preferences } from "./join"
import { useNewOffers } from "./reach"
import { Navigation } from "./navigation"
import { useCopy } from "./language"
import { DealSwitch } from "./lease"
import {
  catalogHome,
  fitsRental,
  readRent,
  parseRent,
  rentUrl,
  sharedFilters,
} from "@/lib/rentals"
import { FreshControls, Listing } from "./listing"
import { Board, UnavailableSaves } from "./board"
import { SharedBoard } from "./shared-board"

import {
  startTransition,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react"
import { useSearchParams } from "next/navigation"
import { SearchScan } from "./tile-field"
import { useMotionPreference } from "./use-motion-preference"
import { MotionConfig } from "motion/react"
import {
  Bookmark,
  EyeOff,
  Undo2,
  HousePlus,
  Tags,
  UserRound,
  SlidersHorizontal,
  Search,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  X,
  Map as MapIcon,
  BellPlus,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { price, type Home } from "@/lib/homes"
import {
  type Filters,
  withKind,
  parse,
  matches,
  labels,
  fromParams,
  searchUrl,
  searchNotice,
  rentalQuery,
  enteredBudget,
} from "@/lib/search"
import { SearchChat } from "./search-chat"
import { useCatalog, useBoard } from "@/lib/board"
import { useAccount, useStored } from "@/lib/account-store"
import { Logo, Orb, DotEmblem } from "./brand"
import { SearchOptions, type Alert, type SearchMode } from "./filters"
import Stats from "./stats-2"
import type { BuyerProfile } from "./profile"
import { Account, type AccountTab } from "./account"
import { AreaExplorer, preloadArea } from "./area-explorer-lazy"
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

type Panel = SearchMode | "compare"

const loadSeller = () => import("./seller").then((m) => m.Seller)
const Seller = dynamic(loadSeller)
const ImportSaves = dynamic(() => import("./import-saves"), { ssr: false })

export function Marketplace({ pricing = false }: { pricing?: boolean }) {
  const tr = useCopy()

  const feed = useCatalogue()
  const t = tr
  const params = useSearchParams()
  // pushState changes location immediately. Scroll only after Next has
  // committed the destination, so a scrolled guide never jumps to its top.
  const scrollTarget = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (scrollTarget.current !== params.toString()) return
    scrollTarget.current = null
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [params])

  function navigate(url: string, lea?: string) {
    if (location.pathname === "/pricing") {
      location.assign(url.startsWith("?") ? "/" + url : url)
      return
    }
    history.pushState({ market: true, lea }, "", url)
    const target = new URLSearchParams(location.search).toString()
    if (target === params.toString()) {
      scrollTarget.current = null
      window.scrollTo({ top: 0, behavior: "instant" })
    } else scrollTarget.current = target
  }

  const { all, items: inventory, hidden, hide, restore } = useCatalog()
  const [rentChat, setRentChat] = useState<
    import("./conversation").Conversation
  >({})
  const previewRent =
    params.get("view") === "kiado" &&
    params.has("hero") &&
    !params.has("listing") &&
    !params.has("map")
  const [freshRent, setFreshRent] = useState(previewRent)
  const renting = params.get("view") === "kiado" && !previewRent
  const isSaved =
    params.get("view") === "kedvencek" || (renting && params.has("saved"))
  const kanban = isSaved && params.has("kanban")
  const rentMode = renting || params.get("rent") === "1"
  const results = params.get("view") === "kereses"
  const legacyPro = params.get("join") === "pro"
  const selling = params.get("view") === "elado" || legacyPro
  const map = params.get("view") === "terkep"
  const landing = !results && !isSaved && !selling && !map
  const store = useAccount()
  const email = store.user?.email ?? ""
  const rentalAds = useRentalCatalog()
  const rentals = rentalAds.map(catalogHome)
  const rentalHomes = renting ? rentals : undefined
  const catalog = rentMode ? rentals : all
  const home = renting
    ? rentalHomes?.find((h) => h.id === params.get("listing"))
    : all.find((h) => h.id === params.get("home"))
  const documentTitle = pageTitle(
    params,
    tr("hu", "en") === "en",
    home,
    pricing
  )
  useEffect(() => {
    document.title = documentTitle
  }, [documentTitle])
  const rentalMap = map && params.get("rent") === "1"
  const rentFilters = readRent(params)
  const board = useBoard(params.has("account") ? undefined : home?.id)
  const { saved, recent } = board.state
  const saleCount = all.filter((h) => saved.includes(h.id)).length
  const rentCount = rentals.filter((h) => saved.includes(h.id)).length
  const savedCount = saleCount + rentCount
  const browseSaved = () => (rentMode ? navigate(rentUrl()) : search(personal))
  function savedPage(rent: boolean, columns: boolean) {
    navigate(
      (rent ? rentUrl({}, "", true) : "?view=kedvencek") +
        (columns ? "&kanban=1" : "")
    )
  }
  const { toggle } = board
  const [alerts, saveAlerts] = useStored<Alert[]>("alerts", [])
  const [rentalWatches] = useStored<RentalWatch[]>("rent-alerts", [])
  const [ignored] = useStored<string[]>("hidden", [])
  const newOffers = useNewOffers().fresh.length
  const alertCount = email
    ? activity(feed, [...alerts, ...rentalWatches], ignored).length + newOffers
    : 0
  const [seen] = useStored<Record<string, number>>("seen-threads", {})
  const unread = Object.entries(feed?.incoming ?? {}).filter(
    ([id, n]) => (seen[id] ?? 0) < n
  ).length
  const account = params.has("account") || (params.has("join") && !legacyPro)
  const [intent] = useStored<Preferences | null>("intent", null)
  const [onboarded, complete] = useState(!!intent)
  const contact = params.get("contact") ?? ""
  const returnToListing =
    account && email && params.has("welcome") && listingId(contact)
      ? listingUrl(contact)
      : null
  useEffect(() => {
    if (onboarded && returnToListing) location.replace(returnToListing)
  }, [onboarded, returnToListing])
  const editingIntent = onboarded && params.has("preferences")
  const joining = account && !!email && (!onboarded || editingIntent)
  useEffect(() => {
    if (
      account &&
      onboarded &&
      params.has("welcome") &&
      params.has("seller") &&
      !params.has("watch")
    ) {
      history.replaceState(null, "", "/?view=elado&welcome=1")
    }
  }, [account, onboarded, params])
  const pending = params.get("watch")
  const requested = pending
    ? fromParams(new URLSearchParams(pending))
    : undefined
  function goToAccount(f?: Filters, a?: Alert) {
    show(null)
    const next = new URLSearchParams({ account: "1" })
    if (rentMode && !f) next.set("rent", "1")
    if (selling && !email && !f) next.set("seller", "1")
    if (f) next.set("watch", searchUrl(f))
    if (a) next.set("edit", a.id)
    navigate("?" + next)
  }
  function accountTab(view: AccountTab, selected?: string) {
    const next = new URLSearchParams({ account: "1" })
    if (rentMode) next.set("rent", "1")
    if (view !== "board") next.set("tab", view)
    if (selected) next.set("preview", selected)
    if (selected) {
      history.replaceState(null, "", "?" + next)
      window.scrollTo(0, 0)
    } else navigate("?" + next)
  }
  const [panel, show] = useState<Panel | null>(null)
  const [draftFilters, edit] = useState<Filters>({})
  const [remembered, remember] = useStored<Filters>("criteria", {})
  const [storedProfile, storeProfile] = useStored<BuyerProfile | null>(
    "profile",
    null
  )
  const profile = email ? storedProfile : null
  const displayName = [profile?.name ?? intent?.name, email]
    .filter(Boolean)
    .join(" · ")
  const personal = profile?.filters ?? remembered
  const [recentPriority, setPriority] = useStored<Priority>(
    "priority",
    priorities[0]
  )
  const chat = useConversation()
  const priority = results
    ? (chat.current.thread?.priority ?? chat.current.priority ?? recentPriority)
    : (profile?.priority ?? recentPriority)
  const [draftPriority, prefer] = useState<Priority>(priorities[0])
  const [selection, select] = useState<[Home, Home]>()
  const [offset, setOffset] = useState(0)
  // Fetch the larger screens once the page is idle, so opening them is instant.
  useEffect(() => {
    const load = () =>
      void Promise.all([loadSeller(), preloadArea()]).catch(() => {})
    const timer = setTimeout(load, 4000)
    return () => clearTimeout(timer)
  }, [])
  // Kept here so returning from a listing restores the same list length.
  const listParams = new URLSearchParams(params)
  listParams.delete("home")
  listParams.delete("listing")
  const listKey = listParams.toString()
  const [fullList, setFullList] = useState<string>()
  const short = fullList !== listKey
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
  const matchesNow = (isSaved ? catalog : inventory).filter((h) =>
    isSaved ? saved.includes(h.id) : matches(h, filters)
  )
  if (!fresh)
    matchesNow.sort((a, b) =>
      rentMode
        ? saved.indexOf(a.id) - saved.indexOf(b.id)
        : editor || isSaved || sort === "suggested"
          ? Number(matches(b, preferences)) - Number(matches(a, preferences)) ||
            rank(a, order) - rank(b, order)
          : sort === "low"
            ? a.price - b.price
            : sort === "high"
              ? b.price - a.price
              : sort === "size"
                ? b.size - a.size
                : a.details.listedDays - b.details.listedDays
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
    chat.patch({ priority: p })
    history.replaceState({ market: true, lea: chat.id }, "", searchUrl(f))
  }
  // Commit guide dismissal, conversation changes and the URL together.
  // Otherwise the old URL briefly renders the unfiltered homepage.
  function search(
    f: Filters,
    text = "",
    selected?: Priority,
    continuing = false
  ) {
    startTransition(() => {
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
    })
  }
  function open(h: Home, shot?: number) {
    startTransition(() => {
      stopScan()
      show(null)
      const message = {
        at: Date.now(),
        area: h.area,
        homeId: h.id,
        reply: story(h, editor ? filters : preferences, order).intro,
      }
      if (h.lease) {
        setRentChat({
          ...rentChat,
          listings: [...(rentChat.listings ?? []), { ...message, after: 0 }],
        })
        const next = new URLSearchParams(
          renting ? params.toString() : rentUrl()
        )
        next.set("listing", h.id)
        if (shot) next.set("photo", String(shot))
        else next.delete("photo")
        navigate("?" + next)
        return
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
        // Preserve the filtered Back destination without scrolling to it.
        history.pushState({ market: true, lea: key }, "", searchUrl(filters))
      }
      const next = new URLSearchParams(
        editor ? searchUrl(filters) : params.toString()
      )
      next.set("home", h.id)
      if (shot) next.set("photo", String(shot))
      else next.delete("photo")
      navigate("?" + next, key)
    })
  }
  function back() {
    if (history.state?.market) history.back()
    else {
      const next = new URLSearchParams(params.toString())
      next.delete("home")
      next.delete("listing")
      next.delete("photo")
      navigate("/?" + next)
    }
  }
  function setup(mode: SearchMode, f: Filters = {}) {
    stopScan()
    if (home || account || isSaved) {
      show(null)
      navigate(searchUrl(f), chat.begin({ guided: true, expanded: true }))
      return
    }
    if (mode === "guide") saveThread(undefined)
    if (!editor) prefer(priority)
    edit(f)
    show(mode)
  }
  const close = () => show(null)
  const latest = (freshRent ? rentals : inventory)
    .slice()
    .sort(
      (a, b) =>
        Number(!!b.featured) - Number(!!a.featured) ||
        a.details.listedDays - b.details.listedDays
    )
  const visible = fresh
    ? [...latest.slice(offset), ...latest.slice(0, offset)].slice(0, 4)
    : matchesNow
  const suggestion =
    results && !matchesNow.length ? relax(filters, inventory) : undefined
  const Title = landing ? "h2" : "h1"
  const detailFilters = home?.lease ? sharedFilters(rentFilters) : preferences
  const companion = home && (
    <Lea
      h={home}
      filters={detailFilters}
      priority={home.lease ? priorities[0] : priority}
      items={rentalHomes ?? (isSaved || results ? matchesNow : inventory)}
      recent={recent}
      saved={saved}
      open={open}
      session={home.lease ? rentChat : chat.current}
      add={
        home.lease
          ? (m) =>
              setRentChat((prev) => ({
                ...prev,
                listings: [
                  ...(prev.listings ?? []),
                  { ...m, at: Date.now(), after: 0 },
                ],
              }))
          : chat.add
      }
      search={(f) =>
        home.lease
          ? navigate(rentUrl({ ...rentFilters, ...sharedFilters(f) }))
          : search(f, "", priority, true)
      }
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
          <div className="brand-row">
            <Go
              href="/"
              aria-label={tr("ingatlan1 főoldal")}
              go={() => {
                show(null)
                navigate("/")
              }}
            >
              <Logo />
            </Go>
            <BetaBadge />
          </div>
          <Navigation
            saved={
              <button
                className="navlink saved-link"
                title={tr("Mentések")}
                aria-current={
                  isSaved || (renting && params.has("saved"))
                    ? "page"
                    : undefined
                }
                aria-label={
                  savedCount ? tr("Mentések ") + savedCount : tr("Mentések")
                }
                onClick={() => {
                  show(null)
                  navigate(
                    rentMode || (!saleCount && rentCount)
                      ? rentUrl({}, "", true)
                      : "?view=kedvencek",
                    chat.begin()
                  )
                }}
              >
                <Bookmark
                  fill={
                    isSaved || (renting && params.has("saved"))
                      ? "currentColor"
                      : "none"
                  }
                />
                <span>{tr("Mentések")}</span>{" "}
                {savedCount > 0 && <b>{savedCount}</b>}
              </button>
            }
            account={
              email ? (
                <Button
                  className="action login signed-in"
                  title={displayName + tr(" · Fiókom")}
                  aria-current={account ? "page" : undefined}
                  onClick={() =>
                    unread
                      ? accountTab("messages")
                      : alertCount
                        ? accountTab("alerts")
                        : goToAccount()
                  }
                >
                  {alertCount + unread > 0 && (
                    <b
                      className="alert-dot"
                      aria-label={tr("Új értesítések", "New alerts")}
                    >
                      {alertCount + unread}
                    </b>
                  )}
                  <UserRound />
                  <span className="account-name">
                    <span className="sr-only">
                      {tr("Fiókom", "My account")}{" "}
                    </span>
                    {profile?.name && <strong>{profile.name}</strong>}
                    <span>{email}</span>
                  </span>
                  <span className="account-short">
                    {tr("Fiókom", "Account")}
                  </span>
                </Button>
              ) : (
                <Button
                  className="action login"
                  aria-current={account ? "page" : undefined}
                  aria-label={
                    account
                      ? tr("Bejelentkezés – ugrás az űrlaphoz")
                      : undefined
                  }
                  onClick={() => {
                    if (!account) return goToAccount()
                    if (params.has("join") || params.has("signup")) {
                      const next = new URLSearchParams(params.toString())
                      next.delete("signup")
                      next.delete("join")
                      next.set("account", "1")
                      navigate("?" + next)
                    } else document.getElementById("email")?.focus()
                  }}
                >
                  <UserRound />
                  {tr("Bejelentkezés")}
                </Button>
              )
            }
          >
            <Go
              href="/?view=elado"
              className="navlink seller-link"
              aria-label={tr("Eladóknak")}
              title={tr("Eladói felület")}
              aria-current={selling ? "page" : undefined}
              go={() => {
                show(null)
                navigate("?view=elado")
              }}
            >
              <HousePlus />
              <span>{tr("Eladóknak")}</span>
            </Go>
            <Go
              href="/?view=terkep"
              className="navlink map-link"
              aria-label={tr("Térkép")}
              title={tr("Térkép")}
              aria-current={map ? "page" : undefined}
              go={() => {
                show(null)
                if (map) window.scrollTo(0, 0)
                else if (renting) {
                  const next = new URLSearchParams(rentUrl(rentFilters))
                  next.set("view", "terkep")
                  next.set("rent", "1")
                  if (home?.lease) {
                    if (home.district)
                      next.set("place", home.district + " kerület")
                  }
                  navigate("?" + next)
                } else navigate("?view=terkep")
              }}
            >
              <MapIcon />
              <span>{tr("Térkép")}</span>
            </Go>

            <Go
              href="/?view=kereses&all=1"
              className="navlink search-nav"
              aria-label={tr("Keresés")}
              title={tr("Keresés")}
              aria-current={
                (renting && !params.has("hero") && !params.has("saved")) ||
                results ||
                (home && !isSaved)
                  ? "page"
                  : undefined
              }
              go={() => {
                if (
                  renting &&
                  !params.has("hero") &&
                  !params.has("listing") &&
                  !params.has("saved") &&
                  !params.has("map")
                )
                  window.scrollTo(0, 0)
                else if (renting || rentalMap)
                  navigate(rentUrl(rentalMap ? rentFilters : {}))
                else if (results && !home) window.scrollTo(0, 0)
                else search(personal)
              }}
            >
              <Search />
              <span>{tr("Keresés")}</span>
            </Go>
            <a
              href="/pricing"
              aria-current={pricing ? "page" : undefined}
              className="navlink prices-link"
              aria-label={t("Árak", "Pricing")}
            >
              <Tags />
              <span>{t("Árak", "Pricing")}</span>
            </a>
          </Navigation>
        </div>
      </header>
      {!feed && !pricing && (
        <p role="status" className="shell sample-note">
          {tr(
            "A nyilvános hirdetések átmenetileg nem érhetők el. Csak mintákat mutatunk.",
            "Live listings are temporarily unavailable. Showing examples only."
          )}
        </p>
      )}
      {email && (account || params.has("welcome")) && !pricing && (
        <ImportSaves
          key={params.get("tab") ?? "board"}
          profile={params.get("tab") === "profile"}
        />
      )}
      {pricing ? (
        <Pricing />
      ) : joining ? (
        <Join
          key={params.toString()}
          initial={editingIntent && intent ? intent : undefined}
          profile={profile}
          seller={params.has("seller") || params.get("join") === "seller"}
          renting={rentMode}
          filters={requested ?? (rentMode ? rentFilters : fromParams(params))}
          back={() => (editingIntent ? accountTab("profile") : navigate("/"))}
          finish={(destination) => {
            if (editingIntent) return accountTab("profile")
            complete(true)
            chat.clear()
            setRentChat({})
            if (returnToListing) location.replace(returnToListing)
            else if (requested) goToAccount(requested)
            else navigate(destination)
          }}
        />
      ) : home && !map && !selling && !account ? (
        <Detail
          key={home.id}
          h={home}
          items={rentalHomes}
          watch={
            home.lease ? undefined : () => goToAccount({ follow: home.id })
          }
          shot={Number(params.get("photo"))}
          open={open}
          filters={detailFilters}
          back={back}
          favorite={saved.includes(home.id)}
          toggle={() => toggle(home.id)}
          companion={companion}
        />
      ) : !account &&
        !selling &&
        !map &&
        !home &&
        params.get("home")?.startsWith("live-") ? (
        <main className="shell rent-page">
          <h1>
            {tr(
              "Ez a hirdetés jelenleg nem elérhető.",
              "This listing is currently unavailable."
            )}
          </h1>
          <button className="chip" onClick={() => search({})}>
            {tr("Hirdetések böngészése", "Browse listings")}
          </button>
        </main>
      ) : renting && !isSaved ? (
        <RentalBrowser
          ads={rentalAds}
          key={params.toString()}
          go={navigate}
          saved={saved}
          toggle={toggle}
          session={rentChat}
          updateSession={setRentChat}
          short={short}
          showAll={() => setFullList(listKey)}
        />
      ) : map ? (
        <main className="shell map-page">
          <AreaExplorer
            key={conversation}
            rentals={
              rentalMap
                ? rentalAds.filter((a) =>
                    fitsRental(a, {
                      ...rentFilters,
                      trip: undefined,
                      place: undefined,
                    })
                  )
                : undefined
            }
            initialLayer={params.get("layer")}
            initialCompare={params.get("compareAreas") === "1"}
            initialZone={params.get(
              params.get("scope") === "hungary"
                ? "municipality"
                : "neighborhood"
            )}
            initialScope={
              params.get("scope") === "hungary" ? "hungary" : undefined
            }
            filters={fromParams(params)}
            onSelect={(place, trip) =>
              rentalMap
                ? navigate(
                    rentUrl({ ...rentFilters, trip, place: place || undefined })
                  )
                : search({ trip, place: place || undefined })
            }
          />
        </main>
      ) : selling ? (
        <Seller key={email} navigate={navigate} />
      ) : account ? (
        <Account
          seller={params.has("seller") && !requested}
          email={email}
          unread={unread}
          alertCount={alertCount}
          pending={requested}
          editing={alerts.find((x) => x.id === params.get("edit"))}
          current={
            params.get("tab") === "messages"
              ? "messages"
              : params.get("tab") === "profile"
                ? "profile"
                : params.get("tab") === "alerts"
                  ? "alerts"
                  : params.get("tab") === "moderation"
                    ? "moderation"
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
          homes={catalog}
          rent={rentMode}
          switchMode={(rent) =>
            navigate("?account=1" + (rent ? "&rent=1" : ""))
          }
          browse={browseSaved}
          compare={(a, b) => {
            select([a, b])
            show("compare")
          }}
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
          logout={() => void store.logout()}
        />
      ) : (
        <main className={landing ? "landing-page" : "browse-page shell"}>
          {!landing && (
            <BrowseLea
              key={(isSaved ? "saved" : "results") + conversation}
              expanded={chat.current.expanded ?? false}
              onExpand={(expanded) => chat.patch({ expanded })}
              filters={renting ? {} : isSaved ? personal : filters}
              priority={order}
              favorites={isSaved ? matchesNow : undefined}
              open={open}
              guide={(f, p) => {
                if (renting) return navigate(rentUrl() + "&guide=1")
                setPriority(p)
                setup("guide", f)
              }}
            >
              <SearchChat
                onRent={(q) => {
                  show(null)
                  navigate(rentUrl(parseRent(q), q))
                }}
                session={chat.current}
                add={chat.add}
                guided={!!chat.current.guided}
                guide={(guided) => chat.patch({ guided })}
                items={inventory}
                filters={filters}
                priority={order}
                change={(f, p) => {
                  if (editor) {
                    edit(f)
                    prefer(p)
                    return
                  }
                  if (chat.current.thread)
                    chat.patch({
                      thread: {
                        ...chat.current.thread,
                        filters: f,
                        priority: p,
                        beforeEdit: undefined,
                      },
                    })
                  refineResults(f, p)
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
              </SearchChat>
            </BrowseLea>
          )}
          <div className="browse-content">
            {!isSaved && (
              <SearchBox
                navigate={navigate}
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
              <SearchScan
                query={chat.current.query || q}
                key={chat.id}
                filters={filters}
                skip={stopScan}
              />
            ) : (
              <section
                className={
                  "inventory " +
                  (landing ? "shell " : "") +
                  (fresh ? "fresh" : "")
                }
              >
                {isSaved && (
                  <div className="saved-toolbar">
                    <DealSwitch
                      rent={renting}
                      change={(rent) => savedPage(rent, kanban)}
                    />
                    <div
                      className="deal-switch"
                      role="group"
                      aria-label={tr("Mentések nézete")}
                    >
                      <button
                        type="button"
                        aria-pressed={!kanban}
                        onClick={() => savedPage(renting, false)}
                      >
                        {tr("Lista")}
                      </button>
                      <button
                        type="button"
                        aria-pressed={kanban}
                        onClick={() => savedPage(renting, true)}
                      >
                        Kanban
                      </button>
                    </div>
                    <button
                      className="inline"
                      onClick={() =>
                        navigate(renting ? "?view=kiado&hero=1" : "/")
                      }
                    >
                      <ArrowLeft /> {tr("Főoldal")}
                    </button>
                  </div>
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
                        {tr(label)}
                        <X size={14} />
                      </button>
                    ))}
                    {tags.length > 0 && (
                      <button className="textlink" onClick={() => search({})}>
                        {tr("Törlés")}
                      </button>
                    )}
                    {q && (
                      <p className="note basis-full">
                        {(searchNotice(q) &&
                          tr(
                            searchNotice(q),
                            "Some of your requests can’t be filtered. Only the conditions above apply."
                          )) ||
                          (tags.length
                            ? tr(
                                "A keresés a fenti szűrőket veszi figyelembe.",
                                "Showing homes that match the filters above."
                              )
                            : tr(
                                "Nem ismertünk fel szűrőt. Az összes hirdetést mutatjuk.",
                                "No filters recognised. Showing every listing."
                              ))}
                      </p>
                    )}
                  </div>
                )}
                {results && !editor && hidden.length > 0 && (
                  <details className="hidden-list">
                    <summary>
                      <EyeOff size={15} /> {tr("Elrejtett hirdetések (")}
                      {hidden.length}) <ChevronRight size={14} />
                    </summary>
                    {hidden.map((h) => (
                      <div key={h.id}>
                        <span>
                          {h.area} · {price(h.price)}
                        </span>
                        <button
                          className="inline"
                          type="button"
                          onClick={() => restore(h.id)}
                        >
                          <Undo2 size={14} /> {tr("Visszaállítás")}
                        </button>
                      </div>
                    ))}
                    {hidden.length > 1 && (
                      <button
                        className="inline"
                        type="button"
                        onClick={() => restore()}
                      >
                        {tr("Összes visszaállítása")}
                      </button>
                    )}
                  </details>
                )}
                <div className="section-head">
                  <div className="inventory-title">
                    <Title>
                      {fresh
                        ? tr("Friss hirdetések")
                        : isSaved
                          ? tr("Mentések")
                          : matchesNow.length + tr(" találat")}
                    </Title>
                    {fresh && (
                      <DealSwitch
                        rent={freshRent}
                        change={(rent) => {
                          setFreshRent(rent)
                          setOffset(0)
                        }}
                      />
                    )}
                  </div>
                  {fresh ? (
                    <FreshControls
                      count={latest.length}
                      offset={offset}
                      setOffset={setOffset}
                      href={freshRent ? "/?view=kiado" : "/?view=kereses&all=1"}
                      all={() => {
                        if (freshRent) return navigate(rentUrl())
                        startScan()
                        navigate("?view=kereses&all=1", chat.begin())
                      }}
                    />
                  ) : editor ? null : results ? (
                    <div className="controls">
                      <select
                        aria-label={tr("Rendezés")}
                        className="sort"
                        value={sort}
                        onChange={(e) => {
                          setSort(e.target.value)
                        }}
                      >
                        <option value="suggested">{tr("Ajánlott")}</option>
                        <option value="latest">{tr("Legfrissebb")}</option>
                        <option value="low">{tr("Ár szerint növekvő")}</option>
                        <option value="high">
                          {tr("Ár szerint csökkenő")}
                        </option>
                        <option value="size">{tr("Legnagyobb")}</option>
                      </select>
                      <Button
                        className="action"
                        onClick={() => goToAccount(filters)}
                      >
                        <BellPlus />
                        {tr("Figyelő beállítása")}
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
                      {tr("Összehasonlítás")}
                    </Button>
                  ) : null}
                </div>
                {kanban ? (
                  <Board
                    key={String(renting)}
                    homes={catalog}
                    board={board.state}
                    move={board.move}
                    open={open}
                    browse={browseSaved}
                  />
                ) : (
                  <>
                    {isSaved && (
                      <>
                        <UnavailableSaves homes={catalog} />
                        <SharedBoard
                          key={String(renting)}
                          homes={catalog}
                          ids={matchesNow.map((h) => h.id)}
                          open={open}
                        />
                      </>
                    )}
                    {visible.length ? (
                      <div
                        className={
                          "listing-grid" +
                          (results && short ? " short-list" : "")
                        }
                      >
                        {visible.map((h, i) => (
                          <Listing
                            first={i === 0}
                            landing={landing}
                            trip={filters.trip}
                            quiet={filters.quiet}
                            withinBudget={results && enteredBudget(h, filters)}
                            hide={
                              results && !editor ? () => hide(h.id) : undefined
                            }
                            key={h.id}
                            h={h}
                            favorite={saved.includes(h.id)}
                            toggle={() => toggle(h.id)}
                            open={() => open(h)}
                          />
                        ))}
                        {results && short && visible.length > 12 && (
                          <ShowRest
                            total={visible.length}
                            show={() => setFullList(listKey)}
                          />
                        )}
                        {!fresh && <Stats items={matchesNow} open={open} />}
                      </div>
                    ) : !isSaved && !inventory.length ? (
                      <div className="empty">
                        <h2>{tr("Minden hirdetést elrejtettél")}</h2>
                        <Button className="action" onClick={() => restore()}>
                          {tr("Összes visszaállítása")}
                        </Button>
                      </div>
                    ) : (
                      <div className="empty">
                        <Orb />
                        <h2>
                          {isSaved
                            ? tr("Még nincs mentett ingatlanod")
                            : tr("Nincs ilyen hirdetés", "No matching homes")}
                        </h2>
                        <p>
                          {isSaved
                            ? tr(
                                "Koppints a könyvjelzőre a hirdetés fotóján, és itt megtalálod az otthont.",
                                "Use the bookmark on a listing photo to save the home here."
                              )
                            : editor
                              ? tr("Próbálj tágabb keresési feltételeket.")
                              : tr(
                                  "Módosítsd a szűrőket, vagy állíts be figyelőt az új találatokra.",
                                  "Change your filters or set up an alert for new matches."
                                )}
                        </p>
                        {suggestion && !editor && (
                          <button
                            className="chip"
                            onClick={() => search(suggestion.next)}
                          >
                            {suggestion.label} <X size={14} />{" "}
                            {suggestion.count} {tr("találat")}
                          </button>
                        )}
                        {!editor && (
                          <Button
                            className="action"
                            onClick={() =>
                              isSaved
                                ? browseSaved()
                                : setup("filters", filters)
                            }
                          >
                            {isSaved
                              ? tr("Hirdetések böngészése")
                              : tr("Szűrők módosítása")}
                          </Button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
          </div>
        </main>
      )}
      <SiteFooter />
      {panel === "compare" && selection && (
        <Comparison
          initial={selection}
          homes={selection[0].lease ? rentals : all}
          filters={
            selection[0].lease ? sharedFilters(rentFilters) : preferences
          }
          priority={priority}
          open={open}
          close={close}
        />
      )}
    </MotionConfig>
  )
}

type SearchProps = {
  navigate: (url: string) => void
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
  navigate,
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
  const tr = useCopy()

  const motion = useSearchParams().get("motion") === "1"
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
    startTransition(() => {
      setDraftQuery(undefined)
      search(draft, agrees ? text.trim() : "", priority, !landing)
    })
  }
  const tags = labels(current)
  function rent(filters = false) {
    startTransition(() => {
      cancel()
      navigate(
        rentUrl(parseRent(text), text.trim()) + (filters ? "&filters=1" : "")
      )
    })
  }
  const submit = () => {
    if (rentalQuery(text)) return rent()
    if (editor)
      composer.current
        ?.querySelector<HTMLFormElement>("#search-options")
        ?.requestSubmit()
    else search(current, text.trim())
  }
  return (
    <section className={landing ? "hero" : "compact"}>
      {landing && <div className="search-landscape" aria-hidden="true" />}
      <div className="composer-wrap">
        {landing && (
          <>
            {motion && <DotEmblem />}
            <h1>{tr("Hol keresel ingatlant?")}</h1>
            <p className="hero-pitch">
              {tr(
                "Keress ingyen, fiók nélkül. Ha eladnál, ",
                "Search free, no account needed. Selling? "
              )}
              <a href="/?view=elado">
                {tr("hirdess díjmentesen", "List your home for free")}
              </a>
              {tr(
                ", és lásd, hányan keresnek ilyen otthont.",
                " and see how many people want a home like yours."
              )}
            </p>
          </>
        )}
        {!landing && (
          <DealSwitch
            rent={false}
            change={() => {
              cancel()
              navigate(rentUrl(sharedFilters(current)))
            }}
          />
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
                  aria-label={tr("Ingatlan keresése")}
                  placeholder={
                    q || !tags.length
                      ? tr("Írd le, milyen otthont keresel...")
                      : tr("Pontosítsd a keresést...")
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
                    aria-label={tr("Szöveg törlése")}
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
                      rentalQuery(text)
                        ? rent(true)
                        : editor === "filters"
                          ? dismiss()
                          : setup("filters", current)
                    }
                  >
                    <SlidersHorizontal />
                    {tr("Szűrők")}
                    {tags.length > 0 && " (" + tags.length + ")"}
                  </button>
                  {landing && (
                    <button
                      ref={guideButton}
                      className="guide inline"
                      aria-label={tr("Segíts választani")}
                      type="button"
                      aria-expanded={false}
                      aria-controls={expanded ? "search-options" : undefined}
                      onClick={() => {
                        if (rentalQuery(text)) return rent(true)
                        setup("guide", current)
                        prefer(readPriority(text) ?? priority)
                      }}
                    >
                      <Sparkles />
                      <span>{tr("Segíts választani")}</span>
                      <span className="short-guide">{tr("Segíts")}</span>
                    </button>
                  )}
                  {expanded ? (
                    <button
                      type="button"
                      className="cancel-search inline"
                      onClick={dismiss}
                    >
                      {tr("Mégse")}
                      <X />
                    </button>
                  ) : (
                    <Button className="action search" type="submit">
                      {loading ? <Orb size={18} loading /> : <Search />}
                      {tr("Keresés")}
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
        {landing && !editor && text.trim() && !rentalQuery(text) && (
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
