# Earlier buyer experience audit

See the [current marketplace audit](marketplace-audit.md) for updated buyer and seller results.

The most useful change for desktop buyers is seeing the listing, budget and comparison together. On phones the priority is keeping the photo and price visible while leaving Lea one tap away.

## Findings and changes

| Priority | Journey | Finding | Change |
| --- | --- | --- | --- |
| High | Search → listing | A short floating assistant and wide margins left little room for guidance alongside results. | Lea occupies the full height below navigation at widths of 951 px and above. Her pane stays in place during scrolling. The 350–485 px pane starts at the left edge. The content to its right is centered and capped at 1240 px. Property photos use 4:3 landscape frames. At 1240 px viewport width and above, the price and key facts sit beside the gallery. |
| High | Guided search | Asking for every filter again made help feel like a duplicate form. | Lea reads recognized criteria, asks the next relevant question and shows counts from the matching homes. Buyers can click answer cards, type, skip or undo. Five steps cover location, type, budget, space and features. Apartment buyers can choose a mezzanine and balcony. Houses use garden area, garage and ground-floor bedroom choices. Earlier answers collapse into a readable history. They can accept or reject a proposed compromise. |
| High | Returning from a listing | Listing questions were lost on navigation. | Search and listing panes share a conversation. The latest exchange is visible, and earlier turns are under “Előzmények”. Inline thumbnails and arrows keep the original page open while browsing photos. |
| High | Results and favorites | Missing main headings, skipped levels and mismatched accessible labels made navigation less predictable. | Added page headings, corrected listing levels and aligned accessible names with visible controls, including count badges. Enlarged the mobile clear button. |
| High | Saved homes | A heart alone did not distinguish browsing from arranging a viewing. Dragging alone would exclude some buyers. | Only saved homes enter the board. The three stages support status menus, touch grips and undo. “Bejárás” is a manual stage and does not create an appointment. |
| High | Buyer profile | A one-off query could change the preferences used for later comparisons. | “Profilom” keeps a separate brief for each demo account. Lea can apply it in guided search and flag misses on saved homes. A search leaves the saved profile intact. |
| High | Alerts | Asking for sign-in mid-search risks losing the buyer’s work. Buyers also need to know what they will receive. | Carried filters through demo sign-in. Five steps show progress and a live count. The last step previews matching listings and offers daily or weekly delivery. Buyers can edit, pause, resume or delete a watch. |
| Medium | Listing evaluation | Ranking alone hid why a particular home stood out. | Direct searches with multiple results show clickable leaders for floor area, monthly cost and price per square metre in the desktop pane. Listing guidance explains fit, concerns and trade-offs against another home. |
| Medium | Small screens | A permanent sidebar would narrow listings and make the board hard to use. | The search assistant expands inline, listing help collapses and the three stages stack on phones. |
| Medium | Motion | With reduced motion enabled, opening a results URL directly could produce a mismatch between initial and browser-rendered text. | Lea and the emblem now use a shared browser preference subscription with stable initial rendering. |

## Checks

- Playwright in Chromium exercised Hungarian chat, free text, undo, changing priorities, recovery from zero matches, opening a home and returning to the thread. Tested both mezzanine choices, minimum garden area and carrying the garden requirement through sign-in to the email preview.
- Verified that only saved listings enter the board after sign-in. Tested profile creation, editing, account separation, profile-based search, mouse and emulated touch drag, status selection, undo, persistence after reload and guest state after logout. Checked alert setup, weekly preview, editing, pause, resume, deletion and returning from sign-in with filters.
- Checked document width at selected viewport sizes from 320 to 1440 px. Checked left pane height and scrolling on results and detail pages up to 2560 px. Verified 4:3 frames on the homepage, in results, listings, comparisons and board cards at 12 viewport widths from 320 to 2560 px.
- axe-core reported zero automated violations in 22 states at both 375 × 844 and 1440 × 960 using WCAG A/AA tags through 2.2 and best practices. The states covered home, five chat steps, filters, results, profile creation, profile summary, detail, favorites, sign-in, registration, board, alert list, all five setup steps and saved preview. These checks do not establish full accessibility conformance.

## Remaining work

1. **Before live alerts**, connect verified accounts, durable storage, new-listing detection, delivery, deduplication and unsubscribe. The preview uses all current mock matches. No email leaves the browser.
2. **Before relying on recommendations**, validate Hungarian queries with real buyers. Check whether people notice unrecognized requirements and can tell asking prices from market estimates. The ten fictional homes only support comparisons within the sample.
3. **Before public release**, test the complete journey with a keyboard and screen readers, high zoom, physical phones and Safari. Ask buyers to save two homes, arrange a viewing stage and edit a weekly alert without instructions. Observe whether they can find Lea on mobile and tell which homes will appear on the board.
