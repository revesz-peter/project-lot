# ingatlan1 UI and UX audit

26 December 2026 · Local Next.js prototype · Buyer, seller and guest journeys

**Verdict.** Ready for moderated prototype tests. The strongest task is narrowing an area, comparing costs with Lea and saving a search. The biggest risk is that people trust results even when the search parser has ignored an important requirement. Resolve this before delivering alerts to real buyers.

## Remaining issues in priority order

| Priority | Observed behaviour and impact | Recommended change and acceptance test |
| --- | --- | --- |
| P1 | “Kiadó lakás Budapesten 250 ezer forintig” shows a sale-only warning but still returns five homes for sale. “Budapesten lakás lift nélkül” also returns five because the negative condition is unsupported. Users can mistake these for full matches. | For rentals show an unsupported-search state and an explicit switch to buying. Name each unapplied condition. Confirm changes before alert creation. A rental request must never silently become a sale alert. |
| P1 before launch | The [phone view](audit/phone-390.png) explicitly masks the number. Callback and message forms simulate success. Seller calendar entries live in browser storage. The new flow lets a seller decide whom to invite, but cannot verify who is calling. | Before real use require authenticated seller ownership and working contact delivery. Show callback status, consent, failure and retry. A buyer must never be able to reserve a slot. Test two users and concurrent calendar edits. |
| P1 before launch | Trend and yield figures are illustrative. Local short-stay conditions have been checked for three districts. The national rule snapshot is near its stated end date. | Keep model labels attached to exported figures. Store a review date, effective range and source per rule. Expire stale information to “Ellenőrizendő”. Confirm the specific address and operator. See [data plan](product-priorities.md). |
| P2 | On mobile the fixed Lea summary can cover the lower rows of property facts while scrolling. The callback control sits close to it. | Reserve the measured collapsed panel height for scroll padding, including the safe area. Check focused controls at 200% zoom and with the keyboard open. |
| P2 | Central Budapest districts are small at phone width. The picker, zoom and list provide alternatives. A selected fill temporarily hides that district's original colour. | Show the selected value beside its name and use an inset outline or pattern. Test selecting V, VI and VII on a physical phone without a precision pointer. |
| P2 | On callback dismissal Chromium returned focus to “Visszahívást kérek”. A WebKit run reported the page body. Keyboard users can lose their position. | Retest with keyboard-only activation and VoiceOver. Restore the trigger explicitly when needed. Verify Tab resumes at the next contact action. |
| P2 | A hard refresh clears Lea's conversation. Browser navigation keeps it. The document title is shared across views, so multiple listings are hard to distinguish in browser tabs. | Use distinct titles with location and price. Explain session lifetime, or offer optional history with a clear delete action. Test reload, Back, sign-out and changing accounts. |
| P3 | On phones the new login preview follows the form and can be missed. Switching preview topics changes the height of the desktop content. | In a short usability test ask buyers to find a sample alert and sellers to change a price. If needed, add a text jump link and anchor the form to a stable top position. |

P1 blocks a reliable public experience. P2 affects completing or recovering a task. P3 is a refinement to validate with users.

## Journey review and improvements made

| Journey | Checked outcome | Evidence |
| --- | --- | --- |
| Home and guided search | Removed the rotating query examples and randomizer. Five question states, inline filters, recognized tags and a recoverable empty state were exercised. “Legfeljebb 50 m²” now sets a maximum and “70 milliótól” a minimum. The normal loading field can be skipped. Reduced motion bypasses the demo wait. | [No matches](audit/empty-390.png) |
| Header and profile | Kept the horizontal menu to preserve Lea's workspace. Search remains visible on results and active navigation is marked. Profile name and full email remain visible. At narrow widths the signed-in menu uses two rows. A long name and sample address fit at 14 widths from 320 to 1920 px. | [Profile](audit/profileSummary-390.png) |
| Geography | XI alone returned three matches. XI plus XIII returned four by map and typed query. Back retained the selection. Substituting II for XIII carried II and XI through sign-in to the alert. National view, Pest county, no stock, zoom and the inline map were exercised. The Airbnb note is static and changes with the selection. | [Map](audit/district-1440.png) · [Compact filters](audit/multiFilter-390.png) · [Open picker](audit/picker-390.png) · [Rule note](audit/rules-390.png) |
| Lea and listings | Compared buyer and seller send buttons at 1440 × 960. Both measured 34 × 34 at identical coordinates in Chromium and WebKit. Empty and whitespace input remained disabled. A typed question enabled Send and cleared after submission. Keyboard resizing persisted into detail. Two homes have inline sample plans. | [Plan and contact](audit/phone-390.png) |
| Authentication | Replaced the rotating deck with user-selected examples. Buyers start with costs, pending alerts with a sample email, sellers with demand. Switched comparison to purchase price and verified it stayed selected past the old timer. Tested invalid demo code, registration and return to the seller view. | [Buyer](audit/login-1440.png) · [Seller](audit/demandExample-1440.png) |
| Saves, board and alerts | Tested empty saves, saving two homes, moving by status menu and undo. Walked through five alert steps, preview, pause and resume. Checked profile creation and retained criteria. Real delivery remains outside the demo. | [Profile summary](audit/profileSummary-390.png) |
| Seller publishing | A portal URL triggered the local warning. A seller-authored example produced Budapest XI, 84.9 M Ft, 62 m² and three rooms. A second example survived draft reopening. Added a test image as a separate plan, previewed and published locally. | [Field review](audit/paste-390.png) |
| Seller performance, promotion and visitors | Reviewed dashboard, listings, plans, placements, inbox and calendar. Activated and stopped a demo promotion. Saved, reloaded, rescheduled and cancelled an appointment. A 16:50 viewing blocked a 17:00 start and allowed 17:30. | [Calendar](audit/calendar-1440.png) |

## Test record

- [Browser checks by state and width](audit/browser-checks.csv) contain 56 interface states and 300 layout checks in Chromium. All 56 were measured at 1440 × 960 and 390 × 844. Another 47 states were also measured at 1240, 951, 768 and 320 px wide by 800 px high. The same browser session was resized for each state. Zero page-level horizontal overflows were recorded. This check does not detect every overlap, clipped map region or internal scroll problem.
- The initial 36-state review flagged mismatched visible and accessible names, skipped heading levels and small carousel targets. The final 112 axe scans reported zero automatic violations using WCAG 2 A/AA, 2.1 A/AA, 2.2 AA and best-practice tags. These scans are not a compliance certificate. Contrast needs manual review in all 112 scans, accessible-name checks in 14, hidden focus in the two callback scans and ARIA attributes in the two inbox scans. The CSV's under-40 count is a touch usability heuristic.
- Additional scripted flows ran in Chromium 159 and Playwright WebKit 27.2. Keyboard spot checks included Enter, Escape, the map selector and Lea divider. No physical devices, VoiceOver session, Firefox run, user interviews, live imports, external login, real emails, calls or payments were involved.
- Lint, TypeScript, production build and tracked whitespace checks passed. The audit uses local demo sessions. It does not validate production performance, real market accuracy or conversion rates.

## Recheck after the next iteration

Ask a buyer to find a two-room flat in either XI or XIII with a strict limit, compare two homes, call about one and save the exact search. Ask a seller to create a draft from their own text, check the plan, inspect demand at a different price and log a phone-agreed viewing. Record wrong matches, lost preferences, unintended clicks, missed warnings and whether each person can explain which figures are simulated.
