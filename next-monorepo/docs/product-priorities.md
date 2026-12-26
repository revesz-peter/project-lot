# What buyers should see before they call

Research snapshot, 26 December 2026. All prices, rents, yields, activity, trends and listing counts displayed in this prototype use fictional data. The regulatory notes and source links are separate.

## International features worth prioritising

| Rank | User need | What to ship next | Reference |
| --- | --- | --- | --- |
| 1 | Know when a suitable home becomes available | Deliver consented alerts for new matches, price drops and relisted homes. Deduplicate across agents. Show the difference since the last email and give one-click pause. The demo already saves searches and previews messages. | [idealista alerts](https://www.idealista.com/ayuda/articulos/how-to-subscribe-to-the-alerts-service/?lang=en) |
| 2 | Know whether a listing is worth a call | Require last-confirmed availability, clear private seller or agent identity, a captioned floor plan and usable room dimensions. Add photo-to-room links where supplied. Keep the existing inline gallery. | [Zillow and Realtor.com interactive media](https://www.zillow.com/news/new-zillow-and-realtor-com-agreement-expands-access-to-interactive-listing-media/) |
| 3 | Compare districts and blocks | Retain multi-district selection. Next add drawing, exclusions and commute-time limits to a saved search. Let users switch between geography and listings without changing other constraints. | [Rightmove Draw a Search](https://faq.rightmove.co.uk/support/solutions/articles/7000048757-draw-a-search) |
| 4 | See why a price might be high | Show dated listing history, price cuts, and comparable completed transactions with the sample size, period and property type. Keep asking and sale prices separately labelled. | [Zoopla sold prices](https://help.zoopla.co.uk/hc/en-gb/articles/360005682157-Zoopla-sold-prices), [Redfin definitions](https://www.redfin.com/news/data-center/methodology/) |
| 5 | Decide with a partner | Extend favorites and the board with a private shared shortlist, per-person notes, unresolved questions and a side-by-side monthly cost comparison. | [Zillow home comparison](https://www.zillow.com/learn/home-comparison-tool-zillow-app/), [Zillow advanced search](https://www.zillow.com/learn/zillow-advanced-search/) |
| 6 | Understand seller outcomes | Keep phone screening. Count unique phone reveals, callback requests, qualified conversations and confirmed visits separately. Compare the same listing before and after a price change or promotion. Label paid placements and preserve organic eligibility. | [Redfin market methodology](https://www.redfin.com/news/data-center/methodology/) provides useful inventory and time definitions. The conversion steps are an ingatlan1 proposal. |

## Budapest district data plan

Start with two decisions. Can I afford a home here, and would the area work for how I plan to use it? A single investment score would hide important differences between these questions.

| Question | Measure and display | Appropriate data and limits |
| --- | --- | --- |
| What did similar homes sell for? | Plot sale price per m², property type and number of sales by year alongside a separate current asking-price series. Show the spread. | [KSH Ingatlanadattár](https://www.ksh.hu/s/ingatlanadattar/adattar) provides averages and transaction counts by type. Preserve its published unit and geography. A published average cannot be labelled a median. |
| Are prices increasing? | Chart the same quarter a year earlier, last quarter and the latest complete quarter. Adjust for size, construction type and condition where data permits. | Use licensed listing snapshots for asking trends. Compare to the [MNB housing report](https://mnb.hu/kiadvanyok/jelentesek/lakaspiaci-jelentes/lakaspiaci-jelentes-2026-november) for broader context. A shift toward new builds can lift the district median without an equivalent change in an existing flat's value. |
| How easy might resale be? | Chart new and active inventory, median days advertised, price-cut share and confirmed sales per month together. | Track individual properties across relistings. Distinguish withdrawn, expired and confirmed sold. Use [Redfin definitions](https://www.redfin.com/news/data-center/methodology/) as a starting point for the event model. |
| What is the long-term rental alternative? | Compare monthly rent for similar 50 m² flats and gross yield. Offer vacancy, renovation, annual costs and financing inputs separately. | [KSH rent methodology](https://www.ksh.hu/s/kiserleti-statisztika/kiadvanyok/kshingatlancom-lakberindex-2026-november/modszertan) reports Budapest district groups. A group-level index cannot establish a street or district rent. Use local licensed observations for the latter. |
| Can I use this address for short stays? | Show dated restrictions and the authority to contact, with separate statuses for new registrations, existing operators and changes after purchase. | See the rule review below. Never infer permission from active Airbnb listings, tourist volume or missing local data. |
| Will the commute work? | Compare door-to-door travel time at a chosen weekday hour, walking distance, transfers and late service. | [BKK OpenData](https://opendata.bkk.hu/data-sources) provides timetable and real-time sources. Use the actual address or clearly identify an approximate location. A district centre is a poor proxy. |
| Is the immediate environment suitable? | Add optional day and night noise overlays and distances on foot to parks and daily amenities. | [Budapest noise mapping](https://budapest.hu/zold-budapest/klima-es-kornyezetvedelem/zajvedelem) can inform outdoor exposure. Record the model year and source. An outdoor model cannot predict bedroom noise. |
| Where could demand be strengthening? | Give evidence for each direction of change. Show listing supply, price cuts, time on market, real transactions and confirmed infrastructure milestones together. | As an initial product rule, require at least 30 comparable observations per period across two non-overlapping windows and compare with the same season last year. Validate this threshold before release. Suppress thin estimates and display data dates. Avoid predictions of appreciation. |

### How the demo works

[District samples](../apps/web/lib/district-market.ts) cover all 23 districts over five quarters. A single district shows its fictional asking price per m². With several districts selected each quarter is the unweighted median of the selected district values. Annual change is the percentage change in that series from Q4 2025 to Q4 2026. The model divides twelve months of indicative rent by the asking price of a 50 m² home. This is a gross scenario with full occupancy and excludes all costs, taxes and financing. For a selection it uses the median rent and median unit price. It does not estimate short-stay returns.

Only “Találatok” uses the searchable [ten-home catalogue](../apps/web/lib/homes.ts). District choices match any selected district and must also meet the remaining filters. County statistics describe available samples only. An empty district can have a simulated market history and zero available homes. Save a search for the area without relaxing the criteria.

### Short-stay rule review

December 2026 snapshot. The map shows citywide restrictions and selected district checks. Recheck the effective consolidated rules before relying on them, especially after December.

- [Trade Act §11/H](https://njt.jog.gov.hu/jogszabaly/2005-164-00-00) generally blocks new private and other accommodation registrations across Budapest through 31 December 2026. A qualification request with completed self-assessment by 31 December 2024 may qualify for an exception. Changes of provider for relevant registrations made by that date are also restricted. Ask the district clerk about the specific operator and address.
- [District VI](https://terezvaros.hu/illegalis) has a zero-day rule for private and other accommodation from January 2026. See also the [Kúria decision](https://kuria-birosag.hu/hu/onkugy/kof502320254-szamu-hatarozat).
- [District VII ordinance §§2 and 8](https://njt.jog.gov.hu/jogszabaly/2025-46-SP-5Y256) makes a condominium agreement important. Check the transitional deadline, registration date and [December amendment](https://njt.jog.gov.hu/jogszabaly/2026-20-SP-5Y256).
- [District VIII municipal guidance and address lookup](https://jozsefvaros.hu/rovidtavu-szallas/) describes 2027 district, zone and building limits and condominium conditions. Verify the national rule separately before assuming a reopening date.
- For the other 20 districts the local review is incomplete. Unlisted local rules require separate verification. Before public launch add an owner and review date per rule, effective start and end dates, address-level exceptions and automatic expiry to “ellenőrizendő”.

## Seller import

A URL can identify a listing in an authorised feed. The portable approach is a seller-authorised integration that receives structured fields and media rights, lets the seller review differences, then saves a draft. Retain the source ID for updates, duplicate detection and removals.

[Ingatlan.com terms §9.4.8](https://info.ingatlan.com/wp-content/uploads/2026/12/ASZF_ingatlancom_20261216.pdf.pdf#page=16) restrict downloading, storing and reusing portal material. Check the [current terms index](https://info.ingatlan.com/aszf/) and get written authorisation before building that importer. I could not establish reuse permission from [Zenga's legal pages](https://www.zenga.hu/impresszum). Ask [Zenga](https://www.zenga.hu/kapcsolat) about a licensed export. A source badge alone does not grant these rights. Check the photographer's and author's permissions independently.

The local editor accepts a seller's own text, rejects portal links, lets the seller select extracted values, and requires separate media upload and explicit publication. No portal pages are fetched.
