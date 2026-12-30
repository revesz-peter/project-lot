# ingatlan1 UI and UX guide

Help visitors find a home, understand the cost and decide what to do next. Keep the homepage quiet. Put detailed tools where people use them, on results, listings, maps and saved homes. For setup and the code map see [AGENTS.md](AGENTS.md).

## Visual decisions

Use the existing variables in [market.css](next-monorepo/apps/web/app/market.css). Check the import order in [layout.tsx](next-monorepo/apps/web/app/layout.tsx) when a rule appears to have no effect. Keep changes in the stylesheet for that feature and scope selectors to its component.

| Element | Use |
| --- | --- |
| Page | White, Geist Sans, 15 px body, `--ink` for text, `--muted-text` for secondary details and `--rule` for dividers. Align the header, headings and content to the same `.shell` (90% width, 1320 px maximum on desktop). |
| Surfaces | Flat, opaque backgrounds and `--surface-radius` (6 px) on panels, listing cards and loading containers. Keep photos at the shared 4∶3 ratio. Avoid glass, heavy shadows and decorative gradients on large surfaces. |
| Controls | Black primary actions, including sign-in and chat send. Keep existing rounded buttons, inputs and composer. Use clearly visible focus rings and a stable hover background. Reserve colour for meaningful status and selection. |
| Lea and data | Use `--lea-ink` for violet text and `--lea-accent` for emphasis. Use `--prism` or `--prism-soft` sparingly on “Segíts választani”, loading tiles and data visuals. Pair colour with a number, label or icon. |
| Marketing | Allow pale, solid panels on pricing and authentication. Pricing uses ice blue `#e5f3ff` for buyers, mint `#e2f4ee` for advertisers and lilac `#efebfc` for Pro. Keep everyday forms, results and dashboards neutral. |

Use existing Lucide icons with accessible names on icon-only controls. **Mentések** uses a bookmark. Use plain **HU** and **EN** language controls. Keep the pricing navigation link easy to reach. Avoid repeating the brand or an “Árak” heading above the pricing cards.

## Screen behaviour

Paths in this table open on [localhost:3030](http://localhost:3030). Component names refer to [apps/web/components](next-monorepo/apps/web/components).

| Screen | Expected behaviour |
| --- | --- |
| Home `/` | Use a faint, static dotted hero with search, filters and Lea. Keep Eladó / Kiadó beside Friss hirdetések. Both modes offer Összes megtekintése and open full search without signing in. |
| Search `/?view=kereses&all=1` and `/?view=kiado` | Keep filters and Lea in sync. Make applied conditions removable. Explain zero results with a way to broaden the search. Back should restore the previous context. Check `marketplace.tsx`, `filters.tsx` and `search-chat.tsx`. |
| Listing `/?home=lagymanyos` | Reuse the same page for rentals. Keep costs, photos, floor plan, noise, neighbourhood and travel discoverable. Selecting a room should show its linked photos and provide a clear return to all photos. Show when details are missing. See `detail.tsx` and `floor-plan.tsx`. |
| Map `/?view=terkep` | Open with price per m². Keep controls compact above the map and area details visible alongside it when space allows. Select a district or county to reveal neighbourhood or municipality borders. Zoom magnifies the current level. Escape and Back return to the overview. Default to single selection and offer explicit comparison. |
| Saves `/?view=kedvencek` and `/?view=kiado&saved=1` | Reuse the list, Kanban and comparison views. Offer a status menu alongside drag and drop. Distinguish personal and shared items. Show an unavailable state if a home is withdrawn. |
| Sign-in `/?account=1` and registration `/?account=1&signup=1` | Keep the form short and the Google control outlined with the label “Google”. Keep the feature tour scrollable with the audience switch visible and Hirdetőknek first. Do not mix tour actions with account changes. Lead each side with its strongest benefit. For advertisers that is seeing how many people want a home like theirs and sending it to them. For seekers it is searching in their own words and receiving matching homes. |
| Seller `/?view=elado` | Separate private edits from published data. Give the deal type, publication state and price room to wrap. Make the consequences of publishing, updating and withdrawing explicit. On a published listing put matching people and the send action first, then activity. |
| Messages and alerts | Show who can read a message, when a reply address will be shared and who must confirm a viewing. Keep unread counts in sync. Explain in-app delivery, pause and mark-as-read controls. Show errors without losing unsent text. |
| Pricing `/pricing` | Lead with free search and free basic listings. Give the two cards equal weight with direct actions and short answers. Present Pro as an optional subscription including Kiemelés. Keep checkout out of the current flow. |

### Copy and data

- Write natural Hungarian first and provide English in the same change. Use [useCopy](next-monorepo/apps/web/components/language.tsx) and [the English dictionary](next-monorepo/apps/web/lib/english.ts) or an explicit English argument. Translate empty states, errors, accessible labels and units. Preserve the current view when switching language.
- Make the time period and units unambiguous. A sale might read **84,9 M Ft**. A rental might read **260 000 Ft/hó**. Show deposits and move-in costs separately from recurring expenses. Keep sale and rental comparisons meaningful.
- Label sample homes, estimates and simulated demand. Distinguish listing prices, asking-price averages and KSH completed sales. Show the data year and geographic level. If only a district figure exists, label it as such when selecting a neighbourhood. Use a labelled low-to-high legend and a distinct missing-data state. See [market data and coverage](next-monorepo/docs/budapest-market.md).
- Put the next action near the relevant information. A failed save needs a retry path. A private action that requires verification should explain why and preserve the user’s work.

### Motion and responsive layout

Keep the hero still. Use [tile-field.tsx](next-monorepo/apps/web/components/tile-field.tsx) and [tiles.css](next-monorepo/apps/web/app/tiles.css) for search loading. Fit complete rows with top and bottom padding. Full-page loading should cover its intended space. Use mostly grey tiles, restrained violet highlights and actual searches. Respect reduced motion and skip controls. Clicking a Lea suggestion should transition directly without flashing the previous screen.

On desktop, keep the map or listing central and related information in the side panel. On narrow screens prioritise the content, move secondary navigation into the mobile menu and keep actions reachable. Check sticky elements against the on-screen keyboard. Allow intentional horizontal scrolling only inside the relevant component.

## Browser checklist

Use the affected rows for a focused change. For a full audit, capture desktop and phone screenshots of each main flow in both languages and record viewport, URL, state, expected behaviour and result. Use synthetic data and redact personal details.

| Viewport in CSS pixels | Look for |
| --- | --- |
| 320 × 700 and 390 × 844 | Navbar, open menu, long labels, full-width actions, touch controls, clipped tiles and composer with keyboard open |
| 768 × 1024 and 1024 × 768 | Grid wrapping, side panel transitions, map controls, dialogs and sticky headers |
| 1440 × 940 | Shared edges, readable line lengths, photo proportions, price alignment and unused space |

- [ ] Start as a guest. Search, refine with Lea, switch language, open a listing and go back. Repeat with a rental. Check a slow load, no results and a failed request.
- [ ] Test keyboard focus, Enter, Escape, return focus after closing a dialog, reduced motion and 200% zoom. Check for horizontal page overflow and hover flashes.
- [ ] Select a district, return, select another, then repeat for counties. Check comparison, zoom and a location with missing data.
- [ ] Save, move and compare homes. Reload after signing in. Check that changing accounts never exposes another person’s data.
- [ ] On an isolated branch, publish a test home, enquire, reply, confirm or cancel a visit and withdraw. Check a third account cannot access the thread.
- [ ] Join a shared board, rate independently and disconnect. Verify private notes survive. Check new matches, price drops, acknowledgement and pause for both deal types.
