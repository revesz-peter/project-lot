import { useCopy } from "./language"
import { WatchUpdates } from "./watch-updates"
import { Offers } from "./reach"
import { Threads } from "./threads"
import { ModerationQueue } from "./safety"
import { useCatalogue } from "@/lib/public-catalogue"
import {
  MessagesSquare,
  LogOut,
  Bell,
  Columns3,
  UserRound,
  ShieldCheck,
} from "lucide-react"
import SignUp from "./sign-up-1"
import { Board } from "./board"
import { Onboarding, Watchlist } from "./alerts"
import { summary, type Alert } from "./filters"
import { BrowseLea } from "./lea"
import { AccountClosing } from "./account-closing"
import { DealSwitch } from "./lease"
import { type Home } from "@/lib/homes"
import { matches, type Filters } from "@/lib/search"
import { rank, type Priority } from "@/lib/lea"
import type { useBoard } from "@/lib/board"

import { Profile, type BuyerProfile } from "./profile"

export type AccountTab =
  "board" | "alerts" | "profile" | "messages" | "moderation"

type Props = {
  unread: number
  alertCount: number
  seller: boolean
  email: string
  pending?: Filters
  editing?: Alert
  alerts: Alert[]
  selected: string | null
  current: AccountTab
  profile: BuyerProfile | null
  saveProfile: (profile: BuyerProfile) => boolean
  filters: Filters
  priority: Priority
  homes: Home[]
  rent: boolean
  switchMode: (r: boolean) => void
  browse: () => void
  compare: (a: Home, b: Home) => void
  board: ReturnType<typeof useBoard>
  back: () => void
  logout: () => void
  tab: (view: AccountTab, selected?: string) => void
  configure: (f: Filters, a?: Alert) => void
  save: (a: Alert[]) => boolean
  open: (h: Home) => void
  search: (f: Filters) => void
}

export function Account({
  unread,
  alertCount,
  seller,
  email,
  pending,
  editing,
  alerts,
  selected,
  current,
  profile,
  saveProfile,
  filters,
  priority,
  board,
  homes,
  rent,
  switchMode,
  browse,
  compare,
  back,
  logout,
  tab,
  configure,
  save,
  open,
  search,
}: Props) {
  const tr = useCopy()
  const reports = useCatalogue()?.reports

  if (!email)
    return (
      <SignUp
        seller={seller}
        pending={pending ? summary(pending) : undefined}
        back={back}
      />
    )
  const messaging = current === "messages"
  const watching = current === "alerts"
  const profiling = current === "profile"
  const moderating = current === "moderation" && reports !== undefined
  const shortlist = homes
    .filter((h) => board.state.saved.includes(h.id))
    .sort((a, b) =>
      rent
        ? board.state.saved.indexOf(a.id) - board.state.saved.indexOf(b.id)
        : Number(matches(b, filters)) - Number(matches(a, filters)) ||
          rank(a, priority) - rank(b, priority)
    )
  return (
    <main className="browse-page shell dashboard">
      <BrowseLea
        filters={rent ? {} : filters}
        priority={priority}
        expanded={false}
        favorites={shortlist}
        guide={rent ? browse : search}
        open={open}
        context={
          messaging
            ? tr(
                "A hirdetővel itt tudsz időpontot egyeztetni. Csak a beszélgetés két résztvevője látja az üzeneteket.",
                "Only the two participants see a conversation. You can arrange viewings here."
              )
            : rent && !watching && !profiling
              ? "A mentett albérleteket a havi költség és a kaució alapján is összevetheted."
              : pending
                ? "A korábbi keresésedből indulok ki. A találatszám minden válasz után frissül."
                : watching
                  ? tr(
                      "Minden figyelő külön keresést követ. Egyet beállíthatsz például Budára, egy másikat a Balatonra.",
                      "Each alert follows its own search. Set one for Buda, for example, and another for Lake Balaton."
                    )
                  : profiling
                    ? tr(
                        "A profilodban elég azt megadnod, amit már biztosan tudsz. A többit később is kitöltheted.",
                        "Add only what you already know. You can complete the rest later."
                      )
                    : profile
                      ? (profile.name ? "Szia, " + profile.name + "! " : "") +
                        "A profilod alapján ezt keresed: " +
                        summary(filters) +
                        "."
                      : "A Profilom oldalon megadhatod, milyen otthont keresel. Így a saját szempontjaid szerint tudok segíteni."
        }
      >
        {null}
      </BrowseLea>
      <div className="browse-content workspace">
        <div className="actions workspace-head">
          <h1>
            {pending
              ? tr("Mit keresel?")
              : messaging
                ? tr("Üzenetek", "Messages")
                : watching
                  ? tr("Hirdetésfigyelők")
                  : profiling
                    ? tr("Profilom")
                    : moderating
                      ? tr("Moderálás", "Moderation")
                      : tr("Saját táblám")}
          </h1>
          <button className="inline" onClick={logout} title={email}>
            <LogOut />
            {tr("Kijelentkezés")}
          </button>
        </div>
        {!pending && (
          <div className="workspace-tabs">
            <button
              className="inline"
              aria-pressed={current === "board"}
              onClick={() => tab("board")}
            >
              <Columns3 />
              {tr("Táblám")}
            </button>
            <button
              className="inline"
              aria-pressed={messaging}
              onClick={() => tab("messages")}
            >
              <MessagesSquare />
              {tr("Üzenetek", "Messages")}
              {unread > 0 && <b>{unread}</b>}
            </button>
            <button
              className="inline"
              aria-pressed={watching}
              onClick={() => tab("alerts")}
            >
              <Bell />
              {tr("Figyelők")}
              {alertCount > 0 && <b>{alertCount}</b>}
            </button>
            <button
              className="inline"
              aria-pressed={profiling}
              onClick={() => tab("profile")}
            >
              <UserRound /> {tr("Profilom")}
            </button>
            {reports !== undefined && (
              <button
                className="inline"
                aria-pressed={moderating}
                onClick={() => tab("moderation")}
              >
                <ShieldCheck /> {tr("Moderálás", "Moderation")}
                {reports > 0 && <b>{reports}</b>}
              </button>
            )}
          </div>
        )}
        {profiling && !pending && (
          <a
            className="preferences-link inline"
            href="/?account=1&preferences=1"
          >
            {tr(
              "Célok, időzítés és adatmegosztás",
              "Plans, timeline and data sharing"
            )}{" "}
            →
          </a>
        )}
        {pending ? (
          <Onboarding
            key={editing?.id ?? "new"}
            initial={
              editing ?? {
                id: "",
                filters: pending,
                email,
                frequency: "Naponta",
                paused: false,
              }
            }
            cancel={back}
            save={(a) => {
              const item = { ...a, id: a.id || crypto.randomUUID() }
              if (save([item, ...alerts.filter((x) => x.id !== item.id)]))
                tab("alerts", item.id)
            }}
          />
        ) : moderating ? (
          <ModerationQueue />
        ) : messaging ? (
          <Threads />
        ) : profiling ? (
          <>
            <Profile
              profile={profile}
              initial={filters}
              initialPriority={priority}
              email={email}
              save={saveProfile}
              search={search}
              configure={configure}
            />
            <AccountClosing />
          </>
        ) : watching ? (
          <>
            <Offers />
            <WatchUpdates />
            <Watchlist
              key={selected}
              alerts={alerts}
              configure={configure}
              filters={filters}
              open={open}
              search={search}
              save={save}
              selected={selected}
            />
          </>
        ) : (
          <>
            <div className="saved-toolbar">
              <DealSwitch rent={rent} change={switchMode} />
              {shortlist.length >= 2 && (
                <button
                  className="chip"
                  onClick={() => compare(shortlist[0]!, shortlist[1]!)}
                >
                  {tr("Összehasonlítás")}
                </button>
              )}
            </div>
            <Board
              key={String(rent)}
              homes={homes}
              board={board.state}
              move={board.move}
              open={open}
              browse={browse}
            />
          </>
        )}
      </div>
    </main>
  )
}
