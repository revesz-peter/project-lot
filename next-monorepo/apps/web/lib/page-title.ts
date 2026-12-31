import { translateUnits } from "./english"
import { address, homePrice, type Home } from "./homes"

type Params = Pick<URLSearchParams, "get" | "has">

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
          ? t("Környékek és árak", "Areas and prices")
          : home
            ? homeTitle(home, en)
            : view === "kedvencek" || params.has("saved")
              ? t("Mentések", "Saved homes")
              : view === "kiado"
                ? t("Kiadó otthonok", "Homes for rent")
                : view === "kereses"
                  ? t("Eladó otthonok", "Homes for sale")
                  : t("Eladó és kiadó otthonok", "Homes for sale and rent")
  return name + " · ingatlan1"
}

export function homeTitle(home: Home, en: boolean) {
  const text = address(home) + " · " + homePrice(home)
  return en ? translateUnits(text) : text
}

export function homeSummary(home: Home, en: boolean) {
  const kinds: Record<string, string> = {
    Lakás: "Flat",
    Panellakás: "Panel flat",
    Ház: "House",
    Nyaraló: "Holiday home",
  }
  const sample = home.liveVersion === undefined
  return [
    en ? (kinds[home.kind] ?? "Home") : home.kind,
    home.size + " m²",
    home.rooms + (en ? (home.rooms === 1 ? " room" : " rooms") : " szoba"),
    sample && (en ? "Sample listing" : "Mintahirdetés"),
  ]
    .filter(Boolean)
    .join(" · ")
}
