import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { cookies } from "next/headers"
import { notFound } from "next/navigation"
import { transaction } from "@/lib/account-db"
import { areas, areaSearch, areaUrl, type Area, type Deal } from "@/lib/areas"
import { budapest, median, rentSource, saleSource } from "@/lib/district-market"
import { catalogue } from "@/lib/listing-db"
import { translateUnits } from "@/lib/english"
import {
  address,
  amount,
  homePhoto,
  homePrice,
  homes,
  money,
} from "@/lib/homes"
import { listingUrl } from "@/lib/publication"
import { catalogHome, rentalExamples } from "@/lib/rentals"
import { matchesPlace } from "@/lib/search"
import { breadcrumbs, jsonLd, robots } from "@/lib/seo"
import { shared } from "@/lib/share"
import { BetaBadge } from "./beta-badge"
import { Logo } from "./brand"
import { SiteFooter } from "./site-footer"

const isEnglish = async () => (await cookies()).get("lot-lang")?.value === "en"
const find = (slug: string) => areas.find((a) => a.slug === slug) ?? notFound()
const english = (area: Area) =>
  area.title
    .replace(/(\w+)\. kerület/, "District $1")
    .replace(" vármegye", " County")
const millions = (ft: number, en: boolean) =>
  (ft / 1e6).toLocaleString(en ? "en-GB" : "hu-HU", {
    maximumFractionDigits: 1,
  }) + (en ? "M Ft" : " M Ft")

export async function areaMetadata(
  deal: Deal,
  slug: string
): Promise<Metadata> {
  const area = find(slug)
  const en = await isEnglish()
  const sale = deal === "sale"
  const meter = money(sale ? area.price * 1000 : area.rentMeter)
  const title = en
    ? `Flats for ${sale ? "sale" : "rent"}, ${english(area)}: prices and listings`
    : `${sale ? "Eladó" : "Kiadó"} lakás ${area.title}: árak és hirdetések`
  const description = en
    ? `${english(area)}: median ${sale ? "asking price" : "rent"} ${meter}/m². Typical prices by size, recent trend and homes to browse for free.`
    : `${area.title}: a medián ${sale ? "irányár" : "bérleti díj"} ${meter}/m². Jellemző árak méret szerint, friss változás és ingyenesen böngészhető hirdetések.`
  const path = areaUrl(deal, slug)
  return {
    // Without the site name, so the place and topic fit in a search result.
    title,
    description,
    alternates: { canonical: path },
    robots: robots(true),
    openGraph: { ...shared, title, description, url: path },
  }
}

export async function AreaPage({ deal, slug }: { deal: Deal; slug: string }) {
  const area = find(slug)
  const en = await isEnglish()
  const t = (hu: string, english: string) => (en ? english : hu)
  const sale = deal === "sale"
  const city = area.slug === "budapest"
  const name = en ? english(area) : area.title
  const meter = sale ? area.price * 1000 : area.rentMeter
  const step = sale ? 1e5 : 1000
  const change = area.growth
  const compared =
    (meter / (sale ? budapest.price * 1000 : budapest.rentMeter) - 1) * 100
  const percent = (n: number) =>
    Math.abs(n).toLocaleString(en ? "en-GB" : "hu-HU", {
      maximumFractionDigits: 1,
    }) + "%"

  const feed = await transaction(null, (db) => catalogue(db, null)).catch(
    () => null
  )
  const live = (feed?.listings ?? []).map((ad) => catalogHome(ad))
  const examples = sale ? homes : rentalExamples.map((ad) => catalogHome(ad))
  const shown = [...live.filter((h) => !!h.lease !== sale), ...examples]
    .filter((h) => matchesPlace(h, city ? "Budapest" : area.name))
    .slice(0, 6)
  const title = t(
    `${sale ? "Eladó" : "Kiadó"} lakás, ${name}`,
    `Flats for ${sale ? "sale" : "rent"}, ${name}`
  )
  const link = (a: Area) => (
    <li key={a.slug}>
      <Link
        href={areaUrl(deal, a.slug)}
        prefetch={false}
        aria-current={a.slug === slug ? "page" : undefined}
      >
        {(en ? english(a) : a.title).replace(/^Budapest (?=.)/, "")}
        {a.district && !a.area.includes("kerület") && <small>{a.area}</small>}
      </Link>
    </li>
  )
  const facts: [string, string][] = [
    [
      sale
        ? t("Medián irányár", "Median asking price")
        : t("Medián bérleti díj", "Median rent"),
      money(meter) + "/m²" + (sale ? "" : t("/hó", "/month")),
    ],
    [
      t("50 m²-es lakás", "50 m² flat"),
      sale
        ? millions(meter * 50, en)
        : money(Math.round((meter * 50) / step) * step) + t("/hó", "/month"),
    ],
    [
      t("Vizsgált hirdetések", "Listings studied"),
      amount(sale ? area.saleCount : area.rentCount),
    ],
    ...(sale
      ? [
          [
            t("Változás október óta", "Change since October"),
            (change < 0 ? "−" : "+") + percent(change),
          ] as [string, string],
        ]
      : []),
    [t("Éves bruttó hozam", "Gross annual yield"), percent(area.yield)],
  ]
  const typical = median(
    sale
      ? areas.filter((a) => a.district).map((a) => a.price * 1000)
      : areas.filter((a) => a.district).map((a) => a.rentMeter)
  )
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(
          breadcrumbs([
            ["ingatlan1", "/"],
            [
              t(
                sale ? "Eladó lakások" : "Kiadó lakások",
                sale ? "Flats for sale" : "Flats for rent"
              ),
              areaUrl(deal, "budapest"),
            ],
            ...(city ? [] : [[name, areaUrl(deal, slug)] as [string, string]]),
          ])
        )}
      />
      <header className="top area-top">
        <div className="shell">
          <div className="brand-row">
            <Link
              href="/"
              aria-label={t("ingatlan1 főoldal", "ingatlan1 home")}
            >
              <Logo />
            </Link>
            <BetaBadge />
          </div>
          <nav aria-label={t("Főmenü", "Main navigation")}>
            <Link className="navlink" href="/?view=elado">
              {t("Eladóknak", "Sell or let")}
            </Link>
            <Link className="navlink" href="/?view=terkep">
              {t("Térkép", "Map")}
            </Link>
          </nav>
        </div>
      </header>
      <main className="shell area-page">
        <h1>{title}</h1>
        <p className="area-lead">
          {city
            ? t(
                `Budapesten a lakások medián ${sale ? "irányára" : "bérleti díja"} ${money(meter)} négyzetméterenként. A kerületek között nagy a különbség: a középső érték ${money(typical)}.`,
                `The median ${sale ? "asking price" : "rent"} in Budapest is ${money(meter)} per square metre. Districts vary widely, with a midpoint of ${money(typical)}.`
              )
            : t(
                `${name}: a lakások medián ${sale ? "irányára" : "bérleti díja"} ${money(meter)} négyzetméterenként, ${percent(compared)}-kal ${compared < 0 ? "alacsonyabb" : "magasabb"} a budapestinél.`,
                `The median ${sale ? "asking price" : "rent"} in ${name} is ${money(meter)} per square metre, ${percent(compared)} ${compared < 0 ? "below" : "above"} Budapest.`
              )}
        </p>
        <div className="area-actions">
          <Link className="area-primary" href={areaSearch(deal, area)}>
            {t("Hirdetések megnyitása", "Browse listings")}
          </Link>
          <Link href={areaUrl(sale ? "rent" : "sale", slug)}>
            {sale
              ? t("Kiadó lakások itt", "Flats for rent here")
              : t("Eladó lakások itt", "Flats for sale here")}
          </Link>
        </div>
        <dl className="area-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <section>
          <h2>{t("Jellemző árak méret szerint", "Typical prices by size")}</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">{t("Alapterület", "Floor area")}</th>
                <th scope="col">
                  {sale
                    ? t("Irányár", "Asking price")
                    : t("Bérleti díj", "Rent")}
                </th>
              </tr>
            </thead>
            <tbody>
              {[30, 45, 60, 80, 100].map((size) => (
                <tr key={size}>
                  <td>{size} m²</td>
                  <td>
                    {sale
                      ? millions(meter * size, en)
                      : money(Math.round((meter * size) / step) * step) +
                        t("/hó", "/month")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">
            {t(
              "A medián négyzetméterár és az alapterület szorzata. Az állapotot, az emeletet és az utcát nem veszi figyelembe.",
              "Median price per square metre multiplied by floor area. It ignores condition, floor and street."
            )}{" "}
            <a
              href={sale ? saleSource : rentSource}
              rel="noreferrer"
              target="_blank"
            >
              {t(
                "Forrás: Négyzetméterárak, 2026. december 22.",
                "Source: Négyzetméterárak, 22 December 2026."
              )}
            </a>
          </p>
        </section>
        {shown.length > 0 && (
          <section>
            <h2>{t("Otthonok a környéken", "Homes in this area")}</h2>
            <ul className="area-homes">
              {shown.map((h) => {
                const label = en ? translateUnits(homePrice(h)) : homePrice(h)
                return (
                  <li key={h.id}>
                    <a
                      href={listingUrl(h.id)}
                      rel={h.liveVersion ? undefined : "nofollow"}
                    >
                      <Image
                        src={homePhoto(h, 0)}
                        alt={t(
                          `${h.size} m²-es lakás, ${address(h)}`,
                          `${h.size} m² home, ${address(h)}`
                        )}
                        width={640}
                        height={480}
                        sizes="(max-width: 700px) 90vw, 30vw"
                        unoptimized={!!h.liveVersion}
                      />
                      <strong>{label}</strong>
                      <span>
                        {en ? translateUnits(address(h)) : address(h)}
                      </span>
                      <small>
                        {h.size} m² · {h.rooms}{" "}
                        {t("szoba", h.rooms === 1 ? "room" : "rooms")}
                        {!h.liveVersion &&
                          " · " + t("Mintahirdetés", "Sample listing")}
                      </small>
                    </a>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        <section className="area-sell">
          <h2>
            {sale
              ? t("Eladnád az otthonod?", "Selling your home?")
              : t("Kiadnád a lakásod?", "Letting your flat?")}
          </h2>
          <p>
            {t(
              "Nézd meg a becslést, és hirdess díjmentesen.",
              "See an estimate and list it for free."
            )}
          </p>
          <Link className="area-primary" href="/?view=elado">
            {t("Becslés és hirdetésfeladás", "Estimate and list")}
          </Link>
        </section>
        <section id="kornyekek" className="area-index">
          <h2>{t("Budapest kerületei", "Budapest districts")}</h2>
          <ul>
            {areas.filter((a) => a.district || a.slug === "budapest").map(link)}
          </ul>
          <h2>{t("Vármegyék", "Counties")}</h2>
          <ul>
            {areas
              .filter((a) => !a.district && a.slug !== "budapest")
              .map(link)}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
