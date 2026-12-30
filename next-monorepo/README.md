# ingatlan1

Hungarian real estate marketplace in the Next.js app at `apps/web`. Shared shadcn components live in `packages/ui`.

[Launch plan and current verification](docs/launch-plan.md) · [Neon account and publishing setup](apps/web/NEON.md)

[Rental research, design decisions and verification](docs/rental-research.md)

## Local preview

Follow the [repository instructions](../AGENTS.md#local-development) for Node, pnpm, environment variables and port 3030. Use the [UI and UX guide](../UI-UX.md) for design decisions and browser checks. The local database settings may target production. Use an isolated Neon branch for test accounts and publishing.

## Walkthrough

1. Open [the homepage](http://localhost:3030). Try “Erkélyes lakás Budán 85 millióig” or choose “Segíts választani”. Switch between Eladó and Kiadó beside Friss hirdetések. Search is public.
2. Open [Lágymányos](http://localhost:3030/?home=lagymanyos), explore the floor plan and ask Lea about the home. Save two homes with the bookmark and open Mentések to compare them or move a card on the board. Repeat with [rentals](http://localhost:3030/?view=kiado).
3. Open [the map](http://localhost:3030/?view=terkep). Select a district or county to see smaller areas. Zoom magnifies the current level. Press Escape to return. Use Összevetés to compare areas.
4. Sign in through [Neon Auth](http://localhost:3030/?account=1) with email and password or Google. New accounts complete onboarding. Revisit preferences in Profilom. Guest saves can be imported after confirmation.
5. On a test branch, save a private draft in [the seller workspace](http://localhost:3030/?view=elado). Publish from a verified account. Enquire from another verified account, then open Fiókom → Üzenetek to reply and coordinate a viewing. Withdraw the home and check that its photos are unavailable.
6. In Mentések → Közös lista, invite a verified partner and give them the code directly. Add a home and rate it independently. Set a search alert, publish a matching home from the other account and check the in-app alert feed.

See the [catalogue and map audit](docs/catalogue-map-audit.md), [UI audit and feature coverage](docs/ui-feature-audit.md), [international feature comparison and portal reuse review](docs/search-research.md), [marketplace audit](docs/marketplace-audit.md), [district research and product priorities](docs/product-priorities.md), [listing research](docs/listing-experience.md) and [earlier buyer plan](docs/buyer-features.md).

## Map data

The interactive country map uses [KSH Ingatlanadattár](https://www.ksh.hu/s/ingatlanadattar/terkep) boundaries and 2025 completed-sale prices. Select a county to search its municipalities. See [market data and coverage](docs/budapest-market.md). The simplified [illustration geometry](apps/web/lib/regions.json) uses [geoBoundaries](https://www.geoboundaries.org/countryDownloads). [Hungary ADM1](https://www.geoboundaries.org/api/current/gbOpen/HUN/ADM1/) uses 2011 geoBoundaries and Wikimedia Commons data under CC0. Budapest has a capital marker at national scale. The derived district geometry from [Hungary ADM2](https://www.geoboundaries.org/api/current/gbOpen/HUN/ADM2/) uses 2017 data from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Wambacher, distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The map uses plain text credits following the [OSMF guidance](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines). The [Budapest neighbourhood boundaries](apps/web/lib/budapest-boundaries.json) use OpenStreetMap data under ODbL 1.0. Neighbourhood selections filter listings while the map retains district figures. Boundaries are for orientation only.

## Loading states

Search shows a skippable, right-to-left animation with complete 12 px rows, a small vertical gutter and the query or recognized filters. An unfiltered search shows example queries. A full demo search takes 1.85 seconds and a follow-up takes 1.25 seconds. Live field edits update results immediately. Lea's response preview uses a shorter animation. Reply timestamps keep navigation from replaying completed replies. Reduced motion skips simulated waits. Listing photo placeholders follow actual image loading.

## Live and example data

Verified sellers can publish real homes alongside the [30 sale and 27 rental examples](docs/budapest-market.md). The examples are fictitious and use [illustrative photos](apps/web/public/homes/sources.txt). Sample interactions, seller projections and plan previews are illustrative. Checkout and outbound alert emails are inactive.

Signed-in account data is stored in Neon. Private drafts require a separate publish action. See [the Neon runbook](apps/web/NEON.md) for verification, visibility, shared boards and alerts. Lea uses catalogue filters and listing details. Search URLs can contain the query, so keep private information out of searches.

## Adding components

To add a shared component, run this from `next-monorepo`.

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button";
```
