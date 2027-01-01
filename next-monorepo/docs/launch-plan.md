# From the current demo to a working ingatlan1

Keep public browsing free in Hungarian and English. Show sample homes alongside published homes for now. Separate sample actions from real ones. Leave checkout and provider selection to the end.

| Order | Work | Acceptance check |
| --- | --- | --- |
| 1 | Verify identity and private data. Reuse Neon Auth, onboarding, account revisions and row security. | Two accounts cannot see or change each other's private drafts, saves or inboxes. Losing a session never submits as another account. |
| 2 | Let a seller save privately, explicitly publish a sale or rental with real photos, update it and withdraw it. | An anonymous visitor can open the URL, search, map and save the home. A withdrawn home and its photos stop being publicly accessible. Examples stay labelled. |
| 3 | Connect enquiries to the listing owner. | A verified buyer sends a message and explicitly shares a reply address. The owner sees it under the correct listing. No fake delivery confirmation or public email. Follow with in-app replies, notifications, blocking, reporting and moderation. |
| 4 | Give Lea the same inventory and filters as the site. | Check HU and EN refinements, removing conditions, changing budgets, matching actual features, explaining zero matches and answering from the listing. Unknown details stay unknown. Test model-assisted extraction separately once gateway access exists. |
| 5 | Close the loop for buyers. | Reopen shortlists, boards, comparisons, visit notes and checklists on another device. Real partners accept revocable invitations and can change only their own ratings. Withdrawn homes have an unavailable state. |
| 6 | Deliver alerts and viewing coordination. | Match new listings and price changes to opted-in saved searches. Deduplicate deliveries, allow unsubscribe, handle retries, confirm or cancel appointments with both participants. |
| 7 | Replace simulations with evidence. | Count real views, leads and saves. Publish anonymised demand only with consent and minimum group sizes. Verify commute, noise and market provenance. Keep unavailable metrics hidden or labelled. Validate image similarity against real uploads. |
| 8 | Prepare for public traffic. | Move to indexed server search with pagination, durable media delivery and lifecycle cleanup. Exercise recovery, account deletion, abuse limits, consent, accessibility, localization, mobile performance and a two-account preview smoke test. Review content and data rights before removing the demo label. |
| 9 | Add paid options last. | Build Vevőradar first (a one-time 36,900 Ft fee paid upfront for one chosen home for 30 days, with labelled paid placement, matching buyers, their interest and discreet listings). Then choose a provider and test checkout, webhook replay, cancellations and entitlements. Free publishing and browsing must keep working. |

## Current milestone

The baseline publishing and search changes were pushed in 78af73a. Production Neon has migrations through 007. The subsequent local build adds in-app conversations and viewing coordination, two-account shared boards and in-app sale and rental alerts. All 30 sale and 27 rental examples remain available.

- On a disposable Neon branch, anonymous visitors could browse a test sale and rental with photos alongside the examples. An unverified account could save drafts and saw the verification prompt. Publishing without verification was blocked.
- On an isolated Neon branch, synthetic accounts signed in with password authentication after their fixture records were marked verified. Desktop and mobile tests covered enquiries, replies, viewing proposals, confirmation and cancellation, and third-account isolation. Google sign-up has since worked on the live site. Real verification email delivery still needs a hosted smoke test.
- Two browser sessions joined a board, rated homes independently, found a mutual favourite, updated a rental stage and disconnected. Alerts detected new sale and rental matches and price drops and remembered acknowledgement after reload. The alert feed compares snapshots and does not send email.
- Seller reach is deployed and migration 008 is applied to production. Owners of a published listing see matching buyers, unique daily visitors, saves, enquiries and confirmed viewings, and can send the listing to matching buyers who opted in. Buyers receive these under Alerts. Neon Auth codes use the shared Neon sender. Offer emails are switched off. `RESEND_API_KEY` and `OFFER_EMAIL_FROM` are saved in Vercel, but nothing is sent until `OFFER_EMAIL_ENABLED=1` is added.
- Password reset, reporting, blocking and moderation are deployed, and migration 009 is applied to production. Migrations 008 and 009 both passed on a disposable Neon branch. Browser tests there used real Neon Auth accounts for sign-up, reset, reports, blocks, removal and lifting. The owner is the moderator, appointed in production on 1 January 2027.
- Vevőradar replaces the monthly Pro plan on the pricing page and in the seller workspace. It is labelled as coming soon and cannot be bought. Sellers of Budapest flats see a free value estimate from district asking prices.
- Guests who open Eladóknak see a value estimate and one listing action before the sample workspace. Listing links have their own title, description and photo when shared. The full-page loading screen and 404 page are redesigned. The site sends `noindex` until `SITE_INDEXED=1` is set.
- Account deletion and data download passed on a disposable Neon branch with real Neon Auth accounts. Migration 010 was applied to production on 1 January 2027. District and county pages, a sitemap and the beta label are also in place. `SITE_INDEXED` stays 0 until the site has its own domain and real listings.
- Next, add an appeal route for moderation decisions. Plan a durable queue before relying on email delivery. An email that fails now is retried only when the seller sends again.
- The beta stores photos in Postgres and caps active listings at 10 per owner and 200 overall. Replace this with object storage and paginated search before opening up to more sellers. Payments remain last.

## Order for the open beta

Follow the [open beta plan](beta-plan.md) for the build order, completion checks, beta label and owner decisions.

## How Lea works today

The catalogue is the set of example and active published homes available to the visitor. A search such as “XI. kerület, 2 szoba, maximum 75 millió” becomes location, room and budget filters. Lea keeps these filters when the next message changes one condition. Search summaries use arithmetic on the resulting homes, including examples. They are unsuitable as market statistics. Property answers use the selected home's details. No hosted model is called by search or listing chat. For a seller’s own listing, `lib/seller-answer.ts` answers from its real counts and content, and says when it cannot answer.

## Adding AI without paid API credits

1. Build a small evaluation set of real search phrases volunteered for testing in Hungarian and English. Record the expected filters and top results. Include ambiguous terms, missing data and examples with no matches.
2. Trial a multilingual text embedding model such as [multilingual E5 small](https://huggingface.co/intfloat/multilingual-e5-small) with [Transformers.js](https://huggingface.co/docs/transformers.js/en/index) in a browser worker. Generate vectors for the public description on listing updates. Compare query meaning with those vectors after the existing budget, location and rental filters. A match for “room for a home office” should explain which listing text supports it. A match never certifies a feature.
3. Measure download size, time to first answer, memory, Hungarian relevance and mobile fallback before enabling this by default. Keep normal search available while the model loads. A model on the device uses bandwidth and the visitor's hardware. Self-hosting moves compute costs to the operator.
4. Only then consider optional generative chat using [WebLLM](https://webllm.mlc.ai/) on supported devices. Keep model access optional. The Neon Gateway returned no enabled models during this pass. Billing and subscriptions are unchanged.

## Lea's operating rules

- The catalogue and filters determine the results and counts. Use the same functions in the search bar, follow-up chat, map and saved searches.
- Keep existing constraints unless the user changes them. Surface unsupported requests. Never invent locations, prices, contact details or utility costs.
- Future model integration should propose a typed filter change. Validate it before use, ask for clarification when ambiguous, limit cost per account, and retain ordinary search when the model is unavailable. Send no private notes or contact data by default.
- Lea can suggest questions and draft text. Publishing, contacting someone, sharing data and accepting terms require explicit action by the user.
