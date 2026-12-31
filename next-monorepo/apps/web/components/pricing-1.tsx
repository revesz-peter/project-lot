"use client"
import { ArrowRight, KeyRound, Radar, Search } from "lucide-react"
import { useCopy } from "./language"
import { money } from "@/lib/homes"
import { plans } from "@/lib/seller"
import { SearchLandscape } from "./search-landscape"

export default function Pricing() {
  const t = useCopy()
  const cards = [
    {
      plan: "search",
      icon: Search,
      title: t("Otthont keresel?", "Looking for a home?"),
      action: t("Keresés indítása", "Browse homes"),
      href: "/?view=kereses&all=1",
      answers: [
        [
          t("Kell fiók a kereséshez?", "Do I need an account to search?"),
          t(
            "Nem. Az eladó és kiadó otthonok között azonnal kereshetsz, akár a térképen is.",
            "No. Browse homes for sale or rent straight away, including on the map."
          ),
        ],
        [
          t("Miben segít Lea?", "How does Lea help me?"),
          t(
            "Írd le, mire vágysz, például „két szoba Budán, 85 millióig”. Lea megmutatja, melyik otthon miért illik hozzád.",
            "Try “two rooms in Buda under 85 million Ft”. Lea shows you which homes fit and why."
          ),
        ],
        [
          t("Kereshetünk együtt is?", "Can we search together?"),
          t(
            "Oszd meg a mentett otthonokat a pároddal. Külön értékelhetitek őket, és összevethetitek a havi kiadásokat.",
            "Share your shortlist with a partner. Rate homes separately and compare monthly costs."
          ),
        ],
      ],
    },
    {
      plan: "list",
      icon: KeyRound,
      title: t("Eladnál vagy kiadnál?", "Listing a home?"),
      action: t("Hirdetésfeladás", "List a home"),
      href: "/?view=elado&tab=create",
      answers: [
        [
          t(
            "Mi fér bele az ingyenes hirdetésbe?",
            "What can I include for free?"
          ),
          t(
            "Fotók, alaprajz, üzenetek és időpontok. Közzététel után azt is látod, hányan keresnek ilyen otthont.",
            "Photos, a floor plan, messages and viewings. Once published, you also see how many people want a home like yours."
          ),
        ],
        [
          t("Van sikerdíj?", "Do I pay when I find a buyer or tenant?"),
          t(
            "Nincs. A vételárból és a bérleti díjból sem vonunk le jutalékot.",
            "No. We take no commission from the sale price or the rent when you find a buyer or tenant."
          ),
        ],
        [
          t("Mennyit érhet az otthonom?", "What could my home be worth?"),
          t(
            "Budapesti lakásokra ingyenes becslést adunk a kerületi irányárakból. Ezt már közzététel előtt is megnézheted.",
            "Get a free estimate for Budapest flats, based on asking prices in the district. You can check it before publishing."
          ),
        ],
      ],
    },
    {
      plan: "pro",
      icon: Radar,
      title: t("Vevőradar", "Buyer Radar"),
      action: t("Hamarosan · Részletek", "Coming soon · Details"),
      href: "/?view=elado&tab=plans&plan=pro",
      answers: [
        [
          t("Mit kapok érte?", "What do I get?"),
          t(
            "Az otthonod előrébb kerül a találatok között. Megmutatjuk azoknak, akiknek az igényeihez és keretéhez illik, és látod, kit érdekel.",
            "Your home moves up in search results. We show it to people whose needs and budget it fits, and you see who is interested."
          ),
        ],
        [
          t("Eladhatok diszkréten is?", "Can I sell discreetly?"),
          t(
            "Igen. Ilyenkor nem kerül a nyilvános találatok közé, csak azok látják, akik éppen ilyet keresnek.",
            "Yes. It then stays out of public results, and only people looking for a home like yours see it."
          ),
        ],
        [
          t("Mikor kell fizetnem?", "When do I pay?"),
          t(
            "Kiválasztod a lakást, és induláskor egyszer fizetsz érte. 30 napig szól, nem újul meg magától, és jutalék sincs.",
            "Choose the home and pay once when you start. It lasts 30 days, never renews automatically and has no commission."
          ),
        ],
      ],
    },
  ]
  return (
    <main className="pricing shell">
      <header className="price-intro">
        <SearchLandscape />
        <h1>
          {t(
            "Keresni és hirdetni is ingyenes.",
            "Free to search. Free to list."
          )}
        </h1>
        <p>
          {t(
            "Akár otthont keresel, akár eladnál vagy kiadnál, előfizetés nélkül is belevághatsz. Jutalékot sem kérünk.",
            "Find a home or publish a listing without a subscription. We never take a commission."
          )}
        </p>
      </header>
      <div className="price-options">
        {cards.map(({ plan, icon: Icon, title, action, href, answers }) => (
          <article key={plan} className="plan-card" data-plan={plan}>
            <div className="plan-heading">
              <h2>
                {title}{" "}
                <span className="plan-art" aria-hidden="true">
                  <Icon />
                </span>
              </h2>
              <div className="plan-offer">
                <div className="plan-cost">
                  {plan === "pro" ? (
                    <>
                      {money(plans[1]!.fee)}{" "}
                      <small>{t("/ otthon, 30 nap", "/ home, 30 days")}</small>
                    </>
                  ) : (
                    t("Ingyenes", "Free")
                  )}
                </div>
                <a href={href}>
                  {action}
                  <ArrowRight size={19} aria-hidden="true" />
                </a>
              </div>
            </div>
            <dl>
              {answers.map(([question, answer]) => (
                <div key={question}>
                  <dt>{question}</dt>
                  <dd>{answer}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </main>
  )
}
