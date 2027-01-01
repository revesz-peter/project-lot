import { translateUnits } from "./english"
import { address, homePrice, type Home } from "./homes"

type Params = Pick<URLSearchParams, "get" | "has">

const kinds: Record<string, string> = {
  Lakás: "Flat",
  Panellakás: "Panel flat",
  Ház: "House",
  Nyaraló: "Holiday home",
}

// Used for the server metadata and after navigation in the browser.
export function pageTitle(
  params: Params,
  en: boolean,
  home?: Home,
  pricing = false
) {
  const t = (hu: string, english: string) => (en ? english : hu)
  const view = params.get("view")
  const name = pricing
    ? t("Árak", "Pricing")
    : params.has("account")
      ? params.has("signup")
        ? t("Fiók létrehozása", "Create an account")
        : t("Fiók", "Account")
      : view === "elado"
        ? t("Hirdesd meg az otthonod", "List your home")
        : view === "terkep"
          ? t("Lakásárak térképen", "Property price map")
          : home
            ? homeTitle(home, en)
            : view === "kedvencek" || params.has("saved")
              ? t("Mentések", "Saved homes")
              : view === "kiado"
                ? t("Kiadó lakások, albérletek", "Flats and houses for rent")
                : view === "kereses"
                  ? t("Eladó lakások, házak", "Flats and houses for sale")
                  : t(
                      "Eladó és kiadó lakások, házak",
                      "Flats and houses for sale and rent"
                    )
  return name + " · ingatlan1"
}

export function homeTitle(home: Home, en: boolean) {
  const text = address(home) + " · " + homePrice(home)
  const kind = home.kind.toLowerCase()
  return en
    ? (kinds[home.kind] ?? "Home") +
        (home.lease ? " for rent, " : " for sale, ") +
        translateUnits(text)
    : (home.lease ? "Kiadó " : "Eladó ") + kind + ", " + text
}

export function homeSummary(home: Home, en: boolean) {
  const sample = home.liveVersion === undefined
  return [
    en ? (kinds[home.kind] ?? "Home") : home.kind,
    home.size + " m²",
    home.rooms + (en ? (home.rooms === 1 ? " room" : " rooms") : " szoba"),
    sample
      ? en
        ? "Sample listing"
        : "Mintahirdetés"
      : excerpt(home.text ?? ""),
  ]
    .filter(Boolean)
    .join(" · ")
}

function excerpt(text: string) {
  const line = text.replace(/\s+/g, " ").trim()
  return line.length > 120 ? line.slice(0, 117).trimEnd() + "…" : line
}
