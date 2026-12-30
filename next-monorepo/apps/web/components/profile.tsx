import { useCopy } from "./language"
import { useCatalog } from "@/lib/board"
import { useState } from "react"
import { ArrowRight, Bell, Pencil, Check } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { CriteriaFields, summary } from "./filters"
import { labels, matches, type Filters } from "@/lib/search"
import { priorities, type Priority } from "@/lib/lea"

export type BuyerProfile = {
  name: string
  filters: Filters
  priority: Priority
}

export function Profile({
  profile,
  email,
  initial,
  initialPriority,
  save,
  search,
  configure,
}: {
  profile: BuyerProfile | null
  email: string
  initial: Filters
  initialPriority: Priority
  save: (profile: BuyerProfile) => boolean
  search: (f: Filters) => void
  configure: (f: Filters) => void
}) {
  const tr = useCopy()

  const [editing, edit] = useState(!profile)
  const [name, rename] = useState(profile?.name ?? "")
  const [filters, set] = useState(profile?.filters ?? initial)
  const [priority, choose] = useState(profile?.priority ?? initialPriority)
  const [saved, confirm] = useState(false)
  const invalid =
    (filters.min ?? 0) > (filters.max ?? Infinity) ||
    (filters.size ?? 0) > (filters.maxSize ?? Infinity)
  const { items: homes } = useCatalog()
  const count = homes.filter((h) => matches(h, filters)).length
  if (profile && !editing)
    return (
      <section className="buyer-profile profile-summary">
        <div className="actions">
          <h2>{profile.name || tr("Keresési profil")}</h2>
          <button
            className="inline"
            onClick={() => {
              edit(true)
              confirm(false)
            }}
          >
            <Pencil /> {tr("Szerkesztés")}
          </button>
        </div>
        <p className="note">{email}</p>
        <h3>{tr("Mit keresek?")}</h3>
        <p>{summary(profile.filters)}</p>
        <h3>{tr("Mi a legfontosabb?")}</h3>
        <p>{tr(profile.priority)}</p>
        <p className="profile-explanation" role="status">
          {saved && (
            <>
              <Check size={16} /> {tr("Profil mentve.")}{" "}
            </>
          )}
          {tr(
            "Lea ezeket a szempontokat használja az összehasonlításhoz. Az új keresések nem írják át a profilodat.",
            "Lea uses these to compare homes. New searches don’t change your profile."
          )}
        </p>
        <div className="controls">
          <Button className="action" onClick={() => search(profile.filters)}>
            {count} {tr("találat")} <ArrowRight />
          </Button>
          <button className="inline" onClick={() => configure(profile.filters)}>
            <Bell /> {tr("Figyelő beállítása")}
          </button>
        </div>
      </section>
    )
  return (
    <form
      className="buyer-profile search-options"
      onSubmit={(e) => {
        e.preventDefault()
        if (!invalid && save({ name: name.trim(), filters, priority })) {
          edit(false)
          confirm(true)
          window.scrollTo(0, 0)
        }
      }}
    >
      <h2>
        {profile
          ? tr("Profil szerkesztése")
          : tr("Keresési profil létrehozása")}
      </h2>
      <p className="note">
        {tr(
          "Lea ezek alapján értékeli az otthonokat. Figyelőt külön állíthatsz be.",
          "Lea uses these to assess homes. You can set up alerts separately."
        )}
      </p>
      <label>
        {tr("Hogyan szólíthat Lea? (opcionális)")}
        <input
          autoComplete="given-name"
          maxLength={40}
          placeholder={tr("Keresztnév")}
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
      </label>
      <div className="actions">
        <h3>{tr("Mit keresel?")}</h3>
        {labels(filters).length > 0 && (
          <button className="textlink" type="button" onClick={() => set({})}>
            {tr("Feltételek törlése")}
          </button>
        )}
      </div>
      <CriteriaFields filters={filters} change={set} />
      <label>
        {tr("Mi a legfontosabb?")}
        <select
          value={priority}
          onChange={(e) => choose(e.target.value as Priority)}
        >
          {priorities.map((p) => (
            <option key={p} value={p}>
              {tr(p)}
            </option>
          ))}
        </select>
      </label>
      {invalid ? (
        <p role="alert">
          {tr(
            "A felső határ nem lehet kisebb az alsónál.",
            "The upper limit can’t be below the lower one."
          )}
        </p>
      ) : (
        <p className="note" role="status">
          {count} {tr("jelenlegi találat", "current matches")} ·{" "}
          {summary(filters)}
        </p>
      )}
      <div className="actions">
        {profile ? (
          <button
            className="inline"
            type="button"
            onClick={() => {
              rename(profile.name)
              set(profile.filters)
              choose(profile.priority)
              edit(false)
            }}
          >
            {tr("Mégse")}
          </button>
        ) : (
          <span />
        )}
        <Button className="action" type="submit" disabled={invalid}>
          {profile ? tr("Mentés") : tr("Profil létrehozása")} <ArrowRight />
        </Button>
      </div>
    </form>
  )
}
