import { useCopy } from "./language"
import { money } from "@/lib/homes"
import { districtNames } from "@/lib/search"
import { furnishings, type Ad, type Lease } from "@/lib/seller"
import { costs, today } from "@/lib/rentals"

export function DealSwitch({
  rent,
  change,
}: {
  rent: boolean
  change: (r: boolean) => void
}) {
  const tr = useCopy()

  return (
    <div
      className="deal-switch"
      role="group"
      aria-label={tr("Hirdetés típusa")}
    >
      {["Eladó", "Kiadó"].map((text, i) => (
        <button
          type="button"
          key={text}
          aria-pressed={rent === !!i}
          onClick={() => {
            if (rent !== !!i) change(!!i)
          }}
        >
          {tr(text)}
        </button>
      ))}
    </div>
  )
}

export function LeaseFields({
  value,
  change,
  city,
}: {
  value: Lease
  change: (v: Lease) => void
  city: string
}) {
  const tr = useCopy()

  const patch = (v: Partial<Lease>) => change({ ...value, ...v })
  return (
    <fieldset>
      <legend>{tr("Bérleti feltételek")}</legend>
      <div className="sales-pair">
        {city.trim().toLowerCase() === "budapest" && (
          <label>
            {tr("Budapesti kerület")}
            <select
              value={value.district ?? ""}
              onChange={(e) => patch({ district: e.target.value || undefined })}
            >
              <option value="">{tr("Nincs megadva")}</option>
              {districtNames.map((n) => (
                <option key={n} value={n.split(" ")[0]}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {tr("Költözhető ettől (üresen azonnal)")}
          <input
            type="date"
            value={value.available}
            onChange={(e) => patch({ available: e.target.value })}
          />
        </label>
        <label>
          {tr("Bútorozottság")}
          <select
            value={value.furnished}
            onChange={(e) =>
              patch({ furnished: e.target.value as Lease["furnished"] })
            }
          >
            {furnishings.map((n) => (
              <option key={n} value={n}>
                {tr(n)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr("Kisállat")}
          <select
            value={value.pets ? "yes" : "no"}
            onChange={(e) => patch({ pets: e.target.value === "yes" })}
          >
            <option value="no">{tr("Nem hozható")}</option>
            <option value="yes">{tr("Hozható")}</option>
          </select>
        </label>
        {(
          [
            ["months", "Minimum bérleti idő (hó)", 1, 120],
            ["deposit", "Kaució (havi díj)", 0, 12],
            ["common", "Közös költség (Ft/hó)", 0, 10000000],
            ["utilities", "Becsült rezsi (Ft/hó)", 0, 10000000],
          ] as const
        ).map(([k, name, min, max]) => (
          <label key={k}>
            {tr(String(name))}
            <input
              required
              type="number"
              min={min}
              max={max}
              inputMode="numeric"
              value={Number.isFinite(value[k]) ? value[k] : ""}
              onChange={(e) => patch({ [k]: e.target.valueAsNumber })}
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function RentCosts({ ad, lease }: { ad: Ad; lease: Lease }) {
  const tr = useCopy()

  const { monthly, deposit, upfront, rent } = costs(ad, lease)
  return (
    <div className="lease-costs">
      <dl>
        {[
          ["Bérleti díj", money(rent)],
          ["Közös költség", money(lease.common)],
          ["Becsült rezsi", money(lease.utilities)],
          ["Becsült havi összeg", money(monthly)],
          ["Kaució · " + lease.deposit + " hó", money(deposit)],
          ["Első havi díj és kaució", money(upfront)],
        ].map(([label, v]) => (
          <div key={label}>
            <dt>{tr(label ?? "")}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        {lease.available && lease.available > today()
          ? lease.available + tr("-tól költözhető")
          : tr("Azonnal költözhető")}{" "}
        {tr("· Minimum")} {lease.months} {tr("hónap")}
      </p>
      <p>
        {tr(lease.furnished)} ·{" "}
        {lease.pets ? tr("Kisállat hozható") : tr("Kisállat nem hozható")}
      </p>
    </div>
  )
}
