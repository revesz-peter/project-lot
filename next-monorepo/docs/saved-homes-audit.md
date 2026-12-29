# Saved homes and marketplace audit

The [screen matrix](audit/saved-homes.csv) records a Chromium pass over the Hungarian prototype before the pricing and language changes. The 36 states cover the homepage, search, empty results, filters, details, floor plans, maps, list and board, joint ratings, comparisons, account, profile, alerts, and seller tools. Each was checked at 320, 390, 768 and 1440 CSS pixels. Automated axe checks used WCAG A and AA tags at 390 and 1440. A sales comparison navigation timeout was rerun with a longer timeout. The matrix includes the successful rerun.

The audit found a rental-only shortlist, sale-only shared list lookups, mortgage assumptions in comparison and narrow note controls on phones. Both modes now render the same saved list, board, ratings, statistics and calculator. The rent calculator separates recurring expenses from the deposit. Notes and viewing tasks span the mobile card. The three-listing chart now uses the correct unit on both endpoints.

Functional checks passed at 320, 390 and 1440 pixels. These exercised importing old rental hearts, adding a second home, changing the comparison pair, adjusting monthly and move-in costs, moving a card, undo, reload, two-person ratings, sharing a snapshot, notes, viewing checklist, opening a home, returning, switching modes and checking mortgage fields. Desktop used drag and drop. Narrow screens used stage menus.

The browser checks used synthetic data, reduced motion and blocked remote APIs. They do not establish full accessibility conformance, physical touch behavior, email delivery or authenticated cross-device persistence. Local owner-created inventory is only available in that browser. Share links carry IDs and ratings, not a copy of the listing.

## Pricing, language and onboarding retest

The [updated matrix](audit/marketplace.csv) includes the 36 marketplace states and three more for pricing, partner onboarding and gated search. The final Hungarian Chromium run passed 156 viewport checks and 78 tagged axe scans. The initial run identified an accessible-name mismatch on the language switch. A signed-in mobile check found the email button obstructing that switch. Both issues were corrected and retested. The navbar remained clickable at widths 320, 390, 741, 768, 1024, 1280 and 1440.

English browser tests at 320, 390 and 1440 covered switching language, following the pricing link, activating Pro, completing renter and buyer profiles, resuming results and restoring Hungarian after a reload. The six sales and rental board scenarios passed again. Separate checks confirmed the animation preview, the fully allocated pricing state with 100 synthetic members and an existing member’s free price. The signup cap is local to one browser. No real accounts were created. Some sample text, assistant answers and secondary interface strings remain Hungarian. The automated checks do not measure translation completeness.

## Public search and violet pricing revision

This revision supersedes the gated search rows of the earlier matrix. In a clean browser, the homepage links opened 10 sale listings and 8 rental listings without registration. The free pricing action opened search, and the founding action activated the local Pro plan. Switching between Hungarian and English preserved a typed query and the language survived navigation. The decorative route animation paused on input focus and stopped under reduced motion.

The homepage, pricing, both results pages and partner signup were checked in both languages at 320, 390, 768, 1041 and 1280 pixels. No horizontal overflow or navbar collisions were detected. After removing a transient contrast issue during language switching, all eight targeted axe scans on home and pricing at 320 and 1280 pixels reported no tagged WCAG violations.

## Free listing and search revision

The public pricing page now links directly to free search and free listing creation. Pro is optional. The previous founding signup test is historical. New enrolment is paused and the old link opens plan details. The preview cards use local sample data and do not write to the board or account.

The final Chromium run checked the pricing page at 320, 390, 768, 1031 and 1280 pixels. All nine previews responded to selection changes on desktop and phones in Hungarian and English. The homepage had no overflow at 320, 390, 768 or 1440 pixels. Pointer movement, reset on leaving the hero, language switching with a typed query and the reduced-motion preference were tested. Tagged axe scans on these nine page sizes reported no violations.
