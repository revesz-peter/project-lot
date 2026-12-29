# ingatlan1 UI and feature audit

The prototype supports a useful home search and viewing workflow with sample data. Its biggest product gap is the disconnect between seller previews and buyer activity. A seller can see a projected audience without a single real buyer having opted in.

## Feature coverage

| Feature | What works today | Remaining work |
| --- | --- | --- |
| Interactive floor plans | Lágymányos and Kelenföld have sample room geometry, linked photos where available, two-point measurements and furniture placement. A gallery thumbnail returns to the corresponding room. | Support seller-defined room geometry and photo assignments. Only two listings have interactive plans. |
| Reverse property search | The seller editor and dashboard show a simulated audience at three prices. They estimate opt-ins and preview an outreach fee. | Connect consented buyer briefs to aggregated demand, prevent identification of small groups, and implement delivery and billing before selling notifications. |
| Coming soon | Sellers can choose Hamarosan and later start sales. Buyers can filter sample listings by this flag. | Publishing a new local seller draft does not distribute it to buyers. The catalog only projects changes to existing sample homes. There is no live interest collection. |
| Lea viewing checklist | Listing attributes determine seven tasks. Search preferences can change the introduction. Checkmarks and custom tasks follow a home between its page and the board in the same browser. | Make the saved checklist responsive to the individual buyer brief and sync progress across devices. The separate Neon notebook stores free text, not checklist progress. |
| Travel time | Three Budapest destinations, three modes, an adjustable limit, natural-language matching for named hubs and a district map. | No arbitrary workplace address or live BKK routing. Times are illustrative weekday morning estimates. |
| Noise | District shading, daytime dB estimates, source labels, a quiet filter and listing summaries. | No measured street-level road, rail or neighbourhood overlays. County-level noise data is unavailable. |
| Joint hunting | Two rating sets, a shared stage, link import and mutual favourites at four or five stars each. | Links transfer snapshots. Anyone with the link can see those scores. There is no continuous private collaboration or independently authenticated partner role. |
| Visual search | Hasonló képek ranks photos from other listings. The offline PGlite and pgvector job compares 21 sample photos using room labels, colour and brightness. | The app reads static rankings. There is no live Neon vector index, semantic model or automatic indexing of seller uploads. |
| Market competition | Sample offers per home, median advertising time and individual listing age are visible. | No multiple-offer probability. Show one only with enough observed outcomes and a documented period and sample size. |
| Seller forecast | Trial prices change simulated matching buyers and competitor inventory. | Replace generated buyer profiles and formula-based competitor counts with observed inventory and consented demand. |
| Monthly cost comparison | In Mentések, compare two homes and expand Teljes havi költség. Change down payment, rate, term, utilities, common charges, parking, travel and renovation. | Utilities and common charges now have independent overrides. The illustration spreads renovation over 60 months and excludes one-time fees, taxes and insurance. |

## Usability findings and fixes

| Priority | Observed issue | Change |
| --- | --- | --- |
| High | Area clicks accumulated selections and changed the meaning of the displayed values. | District and county clicks replace the previous area by default. A checkbox enables multi-selection. Area choices and URL state update together. |
| High | The native SVG focus outline obscured rooms at the plan's scale. Photo-less rooms also moved the controls. | Focus uses a fixed-width dashed room stroke. The information area reserves space for the photo. The compact balcony now matches its stated area. |
| High | Users had to hunt through dropdowns for local information. | Direct Budapest noise and travel buttons, selectable side metrics and a visible listing section. County comparisons show only supported metrics. Removed the long ranking below the map. |
| Medium | An implicit 30-minute commute could be passed from a listing to the noise map. | Start with no time limit unless inherited from a search. |
| Medium | The board notebook disclosure was too small and photo controls had inconsistent accessible names. | Enlarged the target and aligned room and photo labels with visible text. |
| Medium | Half rows appeared in the loader at responsive sizes. | Centre whole rows in a vertical gutter. Grey cells dominate, violet cells pulse, and motion preferences are respected. Active queries take priority over generic labels. |
| Medium | Rounded panels and controls competed for attention. | Shared 6 px corners on content surfaces, including results, maps, seller panels and loading previews. Retained rounded action buttons and text entry fields. |

## Verification and limits

- Built the Next.js production bundle through the monorepo. Tested on a local Chromium instance using isolated browser storage and synthetic listings. The browser checks blocked API requests to avoid production writes.
- Inspected the homepage, filters, inline map, results, listing detail, standalone map, saved list, comparison, sign-in, buyer board, profile, alerts, and seller dashboard. Checked room selection, keyboard focus, map switching, voting and monthly recalculation.
- Checked search tile rows at viewport widths of 320, 390, 768, 1024 and 1440 px. The moving strip measured 240, 240, 276, 228 and 372 px respectively. All were divisible by 12 with at least 6 px of padding above and below.
- Automated axe checks at 390 and 1440 px cover rendered states. They cannot establish full accessibility. Physical device testing, other browser engines, screen-reader use, production auth, external delivery and real purchase flows remain outside this pass.
- Before a public rollout, resolve the two separate account experiences. The demo sign-in and the cloud notebook currently have different identities and persistence rules. Avoid implying that private notes, ratings and viewing tasks all sync together.
