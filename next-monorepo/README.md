# ingatlan1

Hungarian real estate marketplace in the Next.js app at `apps/web`. Shared shadcn components live in `packages/ui`.

[Launch plan and current verification](docs/launch-plan.md) · [Neon account and publishing setup](apps/web/NEON.md)

[Rental research, design decisions and verification](docs/rental-research.md)

## Local preview

Run with Node 22.23.2 and pnpm 11.25.0 from this directory.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm lint`, `pnpm typecheck` and `pnpm build` for verification.

## Walkthrough

1. Drag the 3D dot emblem or tap it to spin. Try “Erkélyes lakás Budán 85 millióig”. “Szűrők” opens direct controls inside the search box. “Segíts választani” starts a conversation with Lea. Choose Buda, then Lakás, then select “85 M Ft-ig” or enter “85” when asked about the budget. Choose 45+ m², 2+ rooms and “Tovább”. “Galériás” leaves Kelenföld, while “Galéria nélkül” leaves Lágymányos. For a house try Buda, Ház, a flexible budget and a 400 m² garden. Garden area and plot size are separate fields. The numbers next to suggestions are counts from the sample listings. Answers can be undone. The conversation continues in the left column on the results page. On mobile, tap the Lea header action to expand it. With at least two matches, the adapted [Veil Stats 2](https://tailark.com/blocks/veil/) block compares prices and monthly expenses. Select a price bar to open its listing.
2. Save Lágymányos and open Kelenföld. Lea explains the budget, price per square metre and trade-offs against your favorite. Use the arrows, swipe or select a thumbnail to change the inline photo. Ask “Van lift?” and return to results. Search starts with a blank chat. Click “Segíts választani” for guided questions or type directly. Use ↑ to recall earlier messages and ↓ to return to a draft. Ask “Milyen a fűtés?” on results to follow up about the last home.
3. Save both homes and open “Kedvencek” for a side-by-side comparison.
4. From search results choose “Figyelő beállítása”. Register or sign in with a sample address and demo code `123456`. The [Tailark Veil](https://oss.tailark.com/) form uses the demo code in place of a password. The Google button opens a local demo account. The current filters carry over into a five-step setup. Pick a location, property type, limits, must-haves and daily or weekly frequency. Check the email preview and save. Use the top-right account button → “Figyelők” to preview, edit, pause or delete alerts.
5. Sign in directly or open the top-right account menu → “Táblám”. Only saved homes appear. They start in “Mentve”. Drag a card to “Egyeztetés” or “Bejárás”, or use the status menu. On touchscreens, drag from the grip. “Visszavonás” reverses the latest move.
6. Register or open the top-right account menu → “Profilom”. Save your location, price range, property type, must-haves and priority. The most recent search can prefill the form. After saving, Lea uses these preferences when evaluating homes. “Segíts választani” offers “A profilom alapján” to apply the saved criteria. New searches can override preferences for that search. Only the profile editor changes the saved profile.
7. Choose “Eladóknak” or open [the seller dashboard](http://localhost:3000/?view=elado). Switch homes with the property selector. Select a metric and date range, hover or use the arrow keys to inspect daily counts, and download a 90-day CSV. Try “Árpróba” and confirm a price change. The dashboard and Lea use the same simulated demand curve.
8. Select “Új hirdetés” and try “Kitöltés saját szövegből” with your own example text. Review individual fields and add a separate floor plan in the photo step. Publish the preview in the local workspace. Buyers can see sample plans on Lágymányos and Kelenföld, reveal a masked number and try requesting a callback. Only sellers record agreed times in “Érdeklődők”. Try an arbitrary start time, reschedule, cancel or download a calendar file. The inbox retains Lea’s reply suggestions. No calls, invites or messages are sent.
9. Compare placements in “Kiemelés”. Preview the sponsored result, recommendation and premium email, then activate or stop a mock campaign. “Csomagok” separates individual and agency plans. Open “Ingatlanirodáknak” to access team management, promotion credits and an example import. No external service is contacted.
10. On sign-in and registration, switch between “Keresőknek” and “Hirdetőknek”. Scroll through each audience’s examples. Compare costs, explore a budget across districts, preview an alert and update the sample board. Sellers can test a different asking price, compare demand, switch from a photo to a floor plan and explore activity. Tour changes stay separate from the account. On phones use “Mit tud az ingatlan1?” to skip to the examples. Signing in from the seller workspace opens the seller examples and returns you to the dashboard. Signing in this way to a fresh local account moves its guest seller data into that account.
11. Open “Térkép” or “Szűrők” → “Választás térképen”. Click a district or county to replace the current selection. Select a district to see neighbourhoods or a county to see municipalities. Zoom to magnify the current level. Press Escape or use the back button to return to the overview. Enable “Összevetés” to compare XI and XIII and search them together. The Budapest map has direct “Zajtérkép” and “Utazási idő” shortcuts. Try “Árváltozás” and “Bruttó hozam”. The “Airbnb · rövid távú kiadás” note appears below district statistics. Under the Budapest location field open “Kerületek” to edit the same selection in filters or alerts.
12. Try “Csökkentett ár” in search or filters, then ask Lea “Melyiknél volt a legnagyobb árcsökkenés?”. Set a 40 M Ft ceiling to see which listing dropped into budget. Hide a result with the crossed eye and use “Elrejtett hirdetések” to restore it. Save a home to add a note on its detail page or board card. Clear the note text to reveal the delete action.

See the [catalogue and map audit](docs/catalogue-map-audit.md), [UI audit and feature coverage](docs/ui-feature-audit.md), [international feature comparison and portal reuse review](docs/search-research.md), [marketplace audit](docs/marketplace-audit.md), [district research and product priorities](docs/product-priorities.md), [listing research](docs/listing-experience.md) and [earlier buyer plan](docs/buyer-features.md).

## Map data

The interactive country map uses [KSH Ingatlanadattár](https://www.ksh.hu/s/ingatlanadattar/terkep) boundaries and 2025 completed-sale prices. Select a county to search its municipalities. See [market data and coverage](docs/budapest-market.md). The simplified [illustration geometry](apps/web/lib/regions.json) uses [geoBoundaries](https://www.geoboundaries.org/countryDownloads). [Hungary ADM1](https://www.geoboundaries.org/api/current/gbOpen/HUN/ADM1/) uses 2011 geoBoundaries and Wikimedia Commons data under CC0. Budapest has a capital marker at national scale. The derived district geometry from [Hungary ADM2](https://www.geoboundaries.org/api/current/gbOpen/HUN/ADM2/) uses 2017 data from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Wambacher, distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The map uses plain text credits following the [OSMF guidance](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines). Boundaries are for orientation only.

## Loading states

Search shows a skippable, right-to-left animation with complete 12 px rows, a small vertical gutter and the query or recognized filters. An unfiltered search shows example queries. A full demo search takes 1.85 seconds and a follow-up takes 1.25 seconds. Live field edits update results immediately. Lea's response preview uses a shorter animation. Reply timestamps keep navigation from replaying completed replies. Reduced motion skips simulated waits. Listing photo placeholders follow actual image loading.

## Demo boundaries

The seller demo stores listings, compressed example uploads, lead stages, campaign choices and agency settings in browser storage. Use test photos only. Mock campaigns show placement previews in the seller workspace. They do not change buyer search results or send emails. Engagement metrics, demand projections, comparison prices and plan fees are illustrative.

The [30 sale and 27 rental examples](docs/budapest-market.md) are fictitious. [Photo sources](apps/web/public/homes/sources.txt) illustrate the homes. Listing comparisons use the sample catalogue. The Budapest sale map uses annual KSH transaction prices. Click a district or use “Kerület választása” to see [neighbourhood boundaries](apps/web/lib/budapest-boundaries.json) from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. Neighbourhood selections filter listings while the map retains district figures. The Hungarian parser and Lea use rules with limited vocabulary. Only recognized filters are applied. Search URLs include the query. Use sample information only.

Lea’s chat lives in memory for the current page session. A new search gets its own conversation. Back restores the previous one. Reloading or signing out clears the conversation. The board, search preferences, demo sign-in and alerts use browser storage. Guest saves, notes on saved homes, hidden homes and viewing history move into the selected demo account on sign-in. Anyone using the same browser can reopen that demo account. The email preview shows current matches. Clear site data to reset. No database, authentication service, AI service, email delivery, seller publishing or payment is connected.

## Adding components

To add components to your app, run the following command at the root of your `web` app:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button";
```
