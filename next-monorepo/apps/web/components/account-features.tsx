import { useState, useRef } from "react"
import {
  ArrowUp,
  ArrowDown,
  ChartNoAxesCombined,
  Map as MapIcon,
  Bell,
  Columns3,
  Search,
  Scale,
  Users,
  ScanLine,
  Heart,
  TrendingUp,
} from "lucide-react"
import {
  MarketDemand,
  Preferences,
  Performance,
  CompareHomes,
  SearchWatch,
  AlertMail,
  PriceAdvice,
  DistrictExample,
  BoardExample,
  ListingExample,
} from "./feature-insights"

const buyerExamples = [
  {
    label: "Összehasonlítás",
    Icon: Scale,
    title: "Melyik lakásban olcsóbb élni?",
    context:
      "Hasonlítsd össze a mentett otthonok vételárát és havi kiadásait. Lea kiszámolja, mennyit jelent a különbség egy év alatt.",
    Preview: CompareHomes,
  },
  {
    label: "Kerületek",
    Icon: MapIcon,
    title: "Mit ér ugyanaz a keret máshol?",
    context:
      "Nézd meg, mekkora lakás férhet bele 85 millió forintba Budapest különböző részein.",
    Preview: DistrictExample,
  },
  {
    label: "Keresés",
    Icon: Search,
    title: "Erkélyes lakás Budán, metró közelében.",
    context:
      "Írd le, mire vágysz. Lea a találatoknál azt is megmutatja, miről kellene lemondanod. Próbálj ki másik árhatárt.",
    Preview: SearchWatch,
  },
  {
    label: "Értesítések",
    Icon: Bell,
    title: "Az új találatok érkezzenek hozzád.",
    context:
      "Mentsd el a keresést, és válassz napi vagy heti összefoglalót. Így nézne ki a leveled.",
    Preview: AlertMail,
  },
  {
    label: "Saját tábla",
    Icon: Columns3,
    title: "Kit hívtál már fel?",
    context:
      "A mentett lakásaidat a saját tábládon követheted. Próbáld ki, hogyan léptethetsz tovább egy lakást a telefonhívás után.",
    Preview: BoardExample,
  },
]
const sellerExamples = [
  {
    label: "Kereslet",
    Icon: Users,
    title: "Hány vevő keres ilyen lakást?",
    context:
      "Próbálj ki másik irányárat. A pontok megmutatják, hány érdeklődő keretébe férne bele egy 62 m²-es lakás Lágymányoson.",
    Preview: MarketDemand,
  },
  {
    label: "Árazás",
    Icon: TrendingUp,
    title: "Mit változtat pár millió forint?",
    context:
      "Vesd össze az árat a környék hasonló lakásaival, és nézd meg, mennyivel több keresőt érhetnél el.",
    Preview: PriceAdvice,
  },
  {
    label: "Vevői igények",
    Icon: Heart,
    title: "Mit mutass meg az első fotókon?",
    context:
      "A környéken keresők igényeiből kiderül, mit érdemes kiemelni a hirdetésben.",
    Preview: Preferences,
  },
  {
    label: "Hirdetés",
    Icon: ScanLine,
    title: "Mutasd meg, hogyan lakható be.",
    context:
      "Tölts fel külön alaprajzot a fotók mellé. A vevők egy kattintással válthatnak a két nézet között.",
    Preview: ListingExample,
  },
  {
    label: "Statisztika",
    Icon: ChartNoAxesCombined,
    title: "A megtekintésből lett megkeresés?",
    context:
      "Kövesd az elmúlt 30 napot a mentésektől a kapcsolatfelvételig. Válassz egy mutatót a napi bontáshoz.",
    Preview: Performance,
  },
]

export function AccountFeatures({
  pending,
  seller,
}: {
  pending: boolean
  seller: boolean
}) {
  const [selling, setSelling] = useState(seller)
  const root = useRef<HTMLElement>(null)
  const examples = selling
    ? sellerExamples
    : pending
      ? [
          buyerExamples[3]!,
          ...buyerExamples.filter((item) => item.Preview !== AlertMail),
        ]
      : buyerExamples
  function jump(index: number) {
    const node = root.current?.querySelector<HTMLElement>(
      '[data-topic="' + index + '"]'
    )
    node?.focus({ preventScroll: true })
    node?.scrollIntoView({ block: "start" })
  }
  return (
    <aside
      ref={root}
      className="account-features"
      aria-label="Az ingatlan1 kipróbálása"
    >
      <div
        id="account-tour"
        className="feature-tabs"
        role="group"
        aria-label="Nézőpont"
        tabIndex={-1}
        data-topic={-1}
      >
        {["Vevőknek", "Eladóknak"].map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={selling === !!i}
            onClick={() => setSelling(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      {examples.map(({ label, title, context, Preview, Icon }, i) => (
        <section
          className="story-card"
          key={label}
          aria-labelledby={"topic-" + i}
        >
          <div className="story-heading">
            <div className="story-meta">
              <Icon size={16} /> {label}
              <span>Mintaadatok</span>
            </div>
            <h2 tabIndex={-1} data-topic={i} id={"topic-" + i}>
              {title}
            </h2>
            <p>{context}</p>
          </div>
          <Preview />
          {i === 0 && (
            <button type="button" className="tour-next" onClick={() => jump(1)}>
              <ArrowDown size={15} />
              {examples[1]!.title}
            </button>
          )}
        </section>
      ))}
      <div className="tour-end">
        <button
          type="button"
          onClick={() => {
            setSelling(!selling)
            requestAnimationFrame(() => jump(-1))
          }}
        >
          {selling ? "Vevői funkciók" : "Eladói funkciók"}
          <ArrowUp size={16} />
        </button>
        <button
          type="button"
          onClick={() => document.getElementById("email")?.focus()}
        >
          Vissza az űrlaphoz
          <ArrowUp size={16} />
        </button>
      </div>
    </aside>
  )
}
