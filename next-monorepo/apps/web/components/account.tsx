import { ArrowLeft, LogOut, Bell, Columns3, UserRound } from "lucide-react"
import SignUp from "./sign-up-1"
import { Board } from "./board"
import { Onboarding, Watchlist } from "./alerts"
import { summary, type Alert } from "./filters"
import { BrowseLea } from "./lea"
import { homes, type Home } from "@/lib/homes"
import { matches, type Filters } from "@/lib/search"
import { rank, type Priority } from "@/lib/lea"
import type { useBoard } from "@/lib/board"

import { Profile, type BuyerProfile } from "./profile"

export type AccountTab = "board" | "alerts" | "profile"

type Props = {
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
  board: ReturnType<typeof useBoard>
  finish: (email: string, register: boolean) => void
  back: () => void
  logout: () => void
  tab: (view: AccountTab, selected?: string) => void
  configure: (f: Filters, a?: Alert) => void
  save: (a: Alert[]) => boolean
  open: (h: Home) => void
  search: (f: Filters) => void
}

export function Account({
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
  finish,
  back,
  logout,
  tab,
  configure,
  save,
  open,
  search,
}: Props) {
  if (!email)
    return (
      <main className="account-page">
        <div className="shell">
          <button className="back inline" onClick={back}>
            <ArrowLeft />
            Vissza
          </button>
        </div>
        <SignUp
          seller={seller}
          pending={pending ? summary(pending) : undefined}
          finish={finish}
        />
      </main>
    )
  const watching = current === "alerts"
  const profiling = current === "profile"
  const shortlist = homes
    .filter((h) => board.state.saved.includes(h.id))
    .sort(
      (a, b) =>
        Number(matches(b, filters)) - Number(matches(a, filters)) ||
        rank(a, priority) - rank(b, priority)
    )
  return (
    <main className="browse-page shell dashboard">
      <BrowseLea
        filters={filters}
        priority={priority}
        expanded={false}
        favorites={shortlist}
        guide={search}
        open={open}
        context={
          pending
            ? "A korábbi keresésedből indulok ki. A találatszám minden válasz után frissül. A végén megmutatom, milyen lenne a leveled."
            : watching
              ? "Minden figyelő külön keresést követ. Egyet beállíthatsz például Budára, egy másikat a Balatonra."
              : profiling
                ? "A profilodban elég azt megadnod, amit már biztosan tudsz. A többit később is kitöltheted."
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
              ? "Mit keresel?"
              : watching
                ? "Hirdetésfigyelők"
                : profiling
                  ? "Profilom"
                  : "Saját táblám"}
          </h1>
          <button className="inline" onClick={logout} title={email}>
            <LogOut />
            Kijelentkezés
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
              Táblám
            </button>
            <button
              className="inline"
              aria-pressed={watching}
              onClick={() => tab("alerts")}
            >
              <Bell />
              Figyelők
            </button>
            <button
              className="inline"
              aria-pressed={profiling}
              onClick={() => tab("profile")}
            >
              <UserRound /> Profilom
            </button>
          </div>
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
        ) : profiling ? (
          <Profile
            profile={profile}
            initial={filters}
            initialPriority={priority}
            email={email}
            save={saveProfile}
            search={search}
            configure={configure}
          />
        ) : watching ? (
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
        ) : (
          <Board
            board={board.state}
            move={board.move}
            restore={board.save}
            open={open}
            browse={() => search(filters)}
          />
        )}
      </div>
    </main>
  )
}
