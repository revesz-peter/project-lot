# Catalogue and map UI audit

28 December 2026 · local production build on port 3030

[Browser results](audit/catalogue-map.csv) · [Market data](budapest-market.md) · [District I](audit/district-I.png) · [Phone map](audit/price-map-phone.png) · [Affordable flats](audit/budget-sale.png)

## Selection and Escape · 29 December 2026

[Budapest overview](audit/budapest-selection.png) · [Pest County](audit/pest-selection.png) · [District on mobile](audit/district-selection-phone.png)

The seven price bands use the deployed map’s lavender and violet gradients. The overview keeps its administrative level as you zoom. Selecting a district reveals neighbourhoods and selecting a county loads only that county’s municipalities. Escape closes an open municipality search first, then restores the overview.

Chromium checks passed at 320, 390, 768 and 1440 px for both scopes, including zoom without municipal requests, returning from local selections, keeping the active layer and checking for page overflow. The browser tests traversed 23 districts with 222 mapped parts and 19 counties with 3,154 municipalities. Separate checks passed for browser Back, rental searches, comparison mode and failed county data retries.

## Earlier zoom and area comparison · 29 December 2026

[Earlier results](audit/map-zoom.csv) · [Free zoom](audit/country-zoom.png) · [Comparison](audit/county-compare.png)

The local production build passed 240 responsive checks over 30 scenarios in HU and EN at 320, 390, 768 and 1440 px. The 120 automated accessibility scans at 390 and 1440 px reported no violations. These checks cover map and filter surfaces. Separate Chromium tests verified that a single zoom step reveals municipality prices without setting a county filter, dragging preserves the selection, and selecting a municipality opens the correct county and results. The combined district search survived removal and reload. The phone shortcut reached the comparison table.

The sale map uses KSH annual data for 2021–2025. Checks cover 43 regional series, 1,918 municipal sale prices and 1,181 year-over-year comparisons. The build, type check and catalogue tests passed. Lint reported 1,051 warnings and no errors.

## Earlier county map and picker review

[County results](audit/map-municipalities.csv) · [Pest County and Érd](audit/county-erd.png) · [Phone picker](audit/county-picker-phone.png)

The local production build passed 200 Chromium layout checks across 25 map and filter scenarios in Hungarian and English at 320, 390, 768 and 1440 px. No page overflow, clipped controls, broken images or invalid numbers were detected. The 100 automated axe scans at 390 and 1440 px reported no violations. These checks cover map changes, not a full accessibility certification.

- Removed a second district selector labelled as a neighbourhood selector. Only the current parent’s children appear inside the map. Switching parent or going back clears the child selection.
- The largest county has 358 municipalities. The searchable list accepts unaccented names, supports arrow keys, Enter and Escape, and shows each available price. Zoom reveals names that would overlap at smaller scales.
- County and local prices previously risked appearing interchangeable. The county overview and its subdivisions now share a completed-sale scale. The separate asking and rental layers identify missing data. The sidebar labels the county comparison separately.
- Tested the 19 county views and 23 Budapest districts. Tests covered repeat selection, direct links, Back, touch, wheel, dragging, switching sale and rent, loading failure and retry, and the handoff from Érd to the filtered catalogue. The test for the municipality list counted 3,154 polygons and 1,918 published sale means.

## Earlier boundary map follow-up

The updated production build passed 128 layout checks across 16 map and filter scenarios in HU and EN at 320, 390, 768 and 1440 px. The 64 axe checks at 390 and 1440 px reported no violations. Separate Chromium tests covered all 23 districts, 222 mapped parts, trackpad-style wheel events, animated zoom, touch input, the district picker, browser Back, layer changes and a district-scoped rental search after reload. Selecting a neighbourhood left the district frame unchanged. The earlier street-view checks below describe the previous version.

## Coverage

63 scenarios × 2 languages × 4 viewport widths gave 504 Chromium checks. Widths were 320, 390, 768 and 1440 CSS pixels. The matrix combines the latest passing run of each scenario across the catalogue and map iterations. It covers home, public search, budget and empty results, filters, cards, listing details, floor plans, offers, map layers, city and country views, neighbourhoods, boards, comparison, shared selections, seller workflows, navigation, pricing, sign-in, signup, onboarding and account settings.

No measured horizontal page overflow, clipped control text, broken loaded images or visible invalid-number placeholders remained. The 252 axe scans at 390 and 1440 px reported no violations in the tested WCAG A/AA tags. A blank axe column marks a layout-only run. These checks do not certify accessibility or translation completeness.

Account-only scenarios used an isolated local Next.js copy with a fictional account and test board. API calls were blocked in the layout matrix. Sign-in screens were reviewed without exercising Google consent, Neon persistence, production accounts or billing. Real-device Safari, assistive technologies and network failure recovery remain manual coverage gaps.

## Findings and changes

| Finding | Resolution and check |
| --- | --- |
| The larger price chart squeezed 30 controls down to about 8 px on phones. | A horizontal chart keeps each column at least 32 px wide. Keyboard focus scrolls to the final home and Enter opens it. |
| The signed-in desktop account button had an accessible name that excluded its visible content. | The label now comes from its content. The account fixture passed desktop and mobile scans. |
| Search used an incomplete district list for place suggestions, and Buda omitted three districts. | All 23 districts are included and compound area filters retain the district. |
| The map used artificial price histories and a single-hue key. Selection obscured the value. | Published medians, a dated 12-week series, a labelled ice-blue to violet key and selected labels preserve magnitude. Both sale and rental unit prices are direct controls. |
| The map lacked neighbourhood coverage and empty-data states. | One shared map supports district zoom, neighbourhood boundaries and exact district-scoped searches. Vároldal remains a name-only option. |
| Ground-floor homes could show floor zero and a stair message. Older examples had single photos. | Ground floors have explicit labels. All examples have multiple images. Kelenföld’s bedroom and kitchen are linked to its plan. |
| Existing examples skewed expensive and condition was hidden in details. | Listings show building type and condition. Five sales fit 40 M Ft and six rentals fit 180,000 Ft/month. |

The initial end-to-end budget click timed out once. It passed unchanged on retry and in three consecutive further runs. The trend test selector was updated when the source block moved ahead of the chart. The final detail pass opened all 57 sale and rental examples in HU at 360 px and EN at 1280 px, verified descriptions, decoded the main image and checked applicable district links. This gave 114 additional page checks. A separate interaction pass exercised all 23 districts, street and area selection, layer switching, navigation, the offer draft, authentication gallery and language controls.

## Repeatable checks

From the monorepo root run `npm run build`. From `apps/web` run `npm run typecheck` and `npm run lint`. The final lint run reported 0 errors and 1,036 warnings, including false positives on TypeScript types and JSX imports. The build and type check passed.

```sh
out=$(mktemp -d)
node_modules/.bin/tsc --target es2022 --skipLibCheck --module commonjs --outDir "$out" scripts/tests/catalog.ts
node "$out/scripts/tests/catalog.js"
```

The [catalogue checks](../apps/web/scripts/tests/catalog.ts) verify prices and rent arithmetic, size, room and floor constraints, ID uniqueness, English descriptions, photo index completeness, low-budget queries, district coverage, area disambiguation, the 222 projected neighbourhood polygons and all 1,910 archived district–street records.
