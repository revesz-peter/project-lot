# ingatlan1 UI and UX review

The local production build passed. The [screen matrix](audit/ui-review.csv) covers 43 scenarios in Hungarian and English at 320, 390, 768 and 1440 CSS pixels. Each viewport was 900 CSS pixels high. The review used the demo app on port 3030.

## Changes informed by the deployed version

I compared both audience tabs on the [deployed sign-in page](https://project-lot-indol.vercel.app/?account=1) with the local previews. The deployed page starts with buyers, stacks examples vertically and uses a white outlined Google button. Its question headings give the numbers a purpose. The local grid exposed more controls at once, but its statistics chart spilled out of the card at 971 and 1000 pixels.

| Area | Result |
| --- | --- |
| [Sign-in and registration](audit/signin-seller.png) | The form keeps the outlined Google button. One question and one interactive example appear at a time. Advertisers come first. The selected tab is independent of the user's registration intent. |
| [Small screens](audit/signin-mobile.png) | The form comes first. Swipe horizontally, use the arrows or press the left and right keys in the carousel. The counter shows the current position. Slides stay still until the visitor moves them. |
| Advertiser examples | The demand and price examples share one simulator showing the change from the asking price. Other examples cover buyer preferences, floor plans with room photos and 30-day performance. The chart fits the available width. |
| Home seeker examples | Seven examples cover monthly costs, budget, district prices, the shared board, room photos, commuting and noise. Saved-search alerts remain available in search. |
| [Pricing](audit/pricing-cards.png) | Search and listing remain free. The Pro card answers the highlighting question and opens the seller plan selector. Selecting Pro here does not activate a subscription. The page no longer repeats the navigation label or the gallery. |
| Seller plans | Pro automatically gives each active listing a Featured badge in matching results. There is no separate promotion checkout. Older promotion links open the Pro selector. Existing agency allowances and unexpired demo promotions are respected. Filters, ranking and Lea's recommendations remain independent of highlighting. |
| Listing visibility | The demo catalogue now includes newly published sale listings as well as rental listings. Paused listings stay out of results. Coming-soon listings do not receive automatic highlighting. |
| Navigation and accents | A price tag marks Pricing. Bookmarks represent saving, saved listings and the board. Prism accents use blue, violet and pink on tiles, charts, maps and Lea. Pale panels are reserved for the gallery and plans. Primary actions remain black. |
| Languages | The English seller dashboard now translates metric names, chart dates, plan types and Pro descriptions. |

## Verification

- All 344 Chromium layouts passed checks for horizontal page overflow, clipped text in buttons, links and summaries, and failed image loads. The checks allow intentional internal scroll areas.
- At 390 and 1440 pixels, 172 axe scans found no violations under the selected WCAG 2 A and AA, 2.1 A and AA, and 2.2 AA tags. These automated checks cover a subset of accessibility requirements.
- Checked all 11 carousel examples in both languages and sampled their layouts at nine widths between 320 and 1440 pixels. Verified touch swiping, arrow controls, keyboard movement, reduced motion and changing the sample data. The Google action still opens a local demo account.
- Account checks covered invalid codes, retained form state, switching languages, rental onboarding, seller sign-in, direct registration and the demo Google alert flow.
- Verified the Pro selector, activation, return from a legacy promotion URL and downgrade in both languages. Seeded local sale and rental listings displayed the badge and opened their details. Pausing the rental removed it from results. Returning to Basic removed automatic badges.
- Sale and rental checks at 320, 390 and 1440 pixels covered saved homes, costs, selection, board stages, undo, reload, joint ratings, checklists, notes, mortgage estimates, room photos, the noise map and switching categories. Map checks switched between noise and travel layers, districts and counties with a single selected region at 390 and 1440 pixels.
- The streamed page loader filled the viewport at 1440×900, 768×1024, 390×844, 320×568 and 844×390 in both languages. Rows stayed intact with at least six pixels of vertical padding. See the [desktop](audit/loading-1440.png) and [phone](audit/loading-390.png) previews. Live search loading stayed inside its panel.
- Guided recommendations and related listings opened without a home-page flash in the 390-pixel test. Six hover checks sampled no transparent frames on the guided help controls.
- The production build and whitespace check passed. ESLint reported 923 warnings and zero errors, mostly undefined names and unused variables.

## Remaining risks

1. Some generated replies, sample descriptions and seller workflows still contain Hungarian copy in English mode.
2. On smaller phones the collapsed Lea panel overlays part of the detail view. A physical-device pass should check reachability with the keyboard open, browser controls expanded and large text enabled.
3. Browser checks used simulated devices, local demo sessions and seeded sample data. API requests were blocked. Live authentication, delivery, billing, production persistence, native Safari, Firefox and assistive technology remain unverified.
