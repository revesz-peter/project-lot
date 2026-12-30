"use client"
import { ArrowRight, ChartNoAxesColumn, KeyRound, Search } from "lucide-react"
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
            "Fotók, alaprajz, üzenetek és időpontok. Azt is látod, hány regisztrált kereső igényeihez illik az otthonod, és el is küldheted nekik.",
            "Photos, a floor plan, messages and viewings. You also see how many registered searches your home fits and can send it to them."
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
          t("Kötelező a Pro?", "Do I need Pro?"),
          t(
            "Nem. Ingyen is közzéteheted és szerkesztheted a hirdetésedet, a megtekintések számát is láthatod.",
            "No. Publishing, editing and checking your listing’s view count are all free."
          ),
        ],
      ],
    },
    {
      plan: "pro",
      icon: ChartNoAxesColumn,
      title: t("Pro hirdetőknek", "Pro for advertisers"),
      action: t("Pro választása", "Choose Pro"),
      href: "/?view=elado&tab=plans&plan=pro",
      answers: [
        [
          t(
            "Melyik árral érdemes indulnom?",
            "What price should I start with?"
          ),
          t(
            "Próbálj ki több irányárat. Mindegyiknél megbecsüljük, hány vevő keretébe férne bele az otthonod.",
            "Try a few asking prices. Get an estimate of how many buyers could afford your home at each price."
          ),
        ],
        [
          t(
            "Külön kell fizetnem a kiemelésért?",
            "Does highlighting cost extra?"
          ),
          t(
            "Nem. A Pro részeként minden aktív eladó és kiadó hirdetésed automatikusan Kiemelt jelzést kap a találatok között.",
            "No. Pro automatically marks all your active sale and rental listings as Featured in search results."
          ),
        ],
        [
          t("Nőtt az érdeklődés?", "Is interest growing?"),
          t(
            "Hasonlítsd össze a megtekintések, mentések és megkeresések számát az előző időszak adataival.",
            "Compare views, saves and enquiries with the previous period."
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
                      <small>{t("/ hó", "/ month")}</small>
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
