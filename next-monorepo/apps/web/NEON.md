# Neon accounts and viewing notes

Use Node 22 and pnpm from apps/web. The CLI link points to rough-rain-10053159, production. Keep .neon and .env.local out of version control. The server requires DATABASE_URL, NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET. Preserve the cookie secret across deployments. The viewing notebook also uses the existing gateway, realtime, storage and export function settings. NOTE_EXPORT_SECRET must match the deployed function.

## Sign in

The Vercel production project is `project-lot`, with root `next-monorepo/apps/web`. Use [the production account screen](https://ingatlan1.vercel.app/?account=1) for hosted checks. The production Neon branch trusts the canonical origin `https://ingatlan1.vercel.app`. The previous Vercel address redirects there. For Neon Object Storage on Vercel, prefix the four AWS settings from Neon with `LOT_` to keep them separate from the hosting runtime's AWS configuration. Local development still reads the original Neon settings.

Run the monorepo build, then from apps/web run `npm run start -- -p 3030 -H 127.0.0.1`. Visit [the account screen](http://localhost:3030/?account=1) and choose email/password or Google. Anonymous search stays public. The Next.js proxy handles the OAuth verifier at /auth/callback. Only known internal flags are forwarded to the app. A new account completes onboarding once. Open Profilom to revisit plans, timeline and optional demand consent.

For each public deployment configure the origin in Neon Auth, production Google credentials and redirect URI, production email delivery and verification. See [Neon OAuth](https://neon.com/docs/auth/guides/setup-oauth) and [production checklist](https://neon.com/docs/auth/production-checklist). No client secrets belong in public Next.js variables. Production Neon Auth sends its codes from the shared Neon sender `auth@mail.myneon.app`. Resend is used only for homes sent to buyers.

## Persistence

The server derives ownership from the Neon Auth user ID. GET /api/account-state returns only that account. The POST header x-account guards against stale tabs and cannot select another user. Each pg transaction switches to the unprivileged lot_account_app role, sets lot.owner_id locally and uses owner filters as well as Postgres row-level security. Writes check per-item revisions. A conflicting batch rolls back and the UI warns before discarding unsaved changes.

The production branch has migrations 001 through 009. Apply only missing migrations, in order, on new branches. [002](migrations/002-saved-homes.sql) stores the sales and rental shortlist, stage and joint ratings. [003](migrations/003-onboarding.sql) stores onboarding preferences with whole-forint amounts and optional demand consent. The founder table is reserved and never receives grants from browser data. [004](migrations/004-account-state.sql) stores versioned account items and defines the runtime role. The app writes the relational records and UI snapshots together. [005](migrations/005-public-listings.sql) adds public listing snapshots, private owner inboxes and versioned photos. The migration does not publish drafts. [006](migrations/006-workflow.sql) adds private replies and viewing proposals. [007](migrations/007-sharing.sql) adds email-bound shared boards, shared stages and individual ratings. [008](migrations/008-seller-reach.sql) adds the buyer’s choice to receive homes, unique listing views and offers. On a branch without it the code still runs, but seller reports are unavailable and a buyer’s choice made in the meantime is not registered until they save their preferences again. Billing remains inactive.

## Publishing

A verified owner confirms publication from Hirdetéseim. A later private edit requires another explicit update before it becomes public. Images are decoded and re-encoded as JPEGs. Withdrawal hides the listing and deletes the published copies of the images. Existing enquiries remain visible to the owner. Enquirers must verify their address and consent to sharing it with the owner. Both sides can reply from Fiókom → Üzenetek. Owners can also open a thread from Hirdetéseim → Érdeklődők. Only the other participant can confirm a viewing. Both can cancel. After withdrawal, existing messages remain accessible and new proposals and replies stop. A conversation permits up to 100 follow-up events. Each account can send up to 100 events in 24 hours.

The beta uses Postgres for up to eight photos and an optional floor plan per listing. The current client-side catalogue is limited to 200 active listings and 10 per owner. Each verified buyer can send one initial enquiry per listing and 20 in a rolling day. Plan pagination, object storage and abuse monitoring before expanding these limits.

Signed-in saves use Neon. Unsigned guest drafts last for the tab. After login the account screen offers a one-time transfer. The profile screen can import older browser saves after confirmation. Only verified matching addresses qualify for address-specific legacy imports. Existing account data wins collisions. Legacy local storage is read only. The demo session, consent and plan entitlements never authenticate a user.

## Sharing and alerts

A signed-in, verified user can invite one other verified account under Mentések → Közös lista. The inviter gives the other person the code directly. Each invitation expires in seven days. The database stores a digest bound to the target email. A pair can share up to 100 homes across sales and rentals. Only explicitly added homes and their stages and ratings are shared. Disconnecting deletes the shared board, leaving personal saves and notes intact. Guest sharing is a demo.

Alerts compare matching public listings with the last acknowledged price in whole forints. The app persists both sale and rental search snapshots in account state. A search starts with current matches marked as read. The in-app feed deduplicates overlaps and excludes samples and the advertiser’s own homes. It refreshes on page load and while the Alerts tab is open. It reports the latest state, so changes reversed between visits can go unseen. It does not send emails or push notifications. Homes sent by sellers are separate, see Seller reach.

## Seller reach

Matching uses the onboarding preferences in `lot_intents` with deal type, property type, rooms, budget and the site's own place rules. Only buyers who agreed to anonymous statistics or to receiving homes are counted. Groups below five are hidden and larger ones are rounded down to fives. Keep this rounding, because it stops a seller from finding one buyer's budget by changing the price. Cross-account reads go through `SECURITY DEFINER` functions that check the listing owner. `lot_matching` returns accounts and is deliberately not granted to the app role.

Sending is explicit, needs a verified seller and reaches each buyer once per listing. A lower price can be sent again after a week. A buyer receives at most five homes a day and can dismiss one or turn the choice off. Sellers never see who received a home.

Offers always appear in the app. To also send email set `RESEND_API_KEY`, `OFFER_EMAIL_FROM` (a verified sender domain) and `OFFER_EMAIL_ENABLED=1` on the server. Without that switch nothing is sent, even when the key and sender are present. It is off for now. `SITE_URL` overrides the link origin and `EMAIL_API_URL` points tests to a fake provider. Emails go only to verified addresses and include one-click unsubscribe at `/api/offers/stop`.

A view is counted once per visitor, listing and day using a digest of a random key kept in the tab's session. Owners are excluded.

## Safety and moderation

[009](migrations/009-safety.sql) adds reports, blocks and moderation. It needs 008. On a branch without it, conversations and publishing work as before, but reporting and blocking return an error.

Signed-in people can report a listing or their own conversation, up to ten times a day. Reporting a conversation lets moderators read it, and the form says so. A block stops messages, new enquiries and sent homes in both directions. Either side can still cancel a viewing or close the conversation.

Moderators can dismiss a report, remove a listing or suspend an account, and lift a decision later. Lifting never republishes. They cannot decide about themselves and do not see accounts or email addresses. The app role cannot appoint moderators. After they sign up, appoint one in the Neon SQL editor:

```sql
INSERT INTO public.lot_moderators(account_id)
SELECT id::text FROM neon_auth."user" WHERE email='moderator@example.com';
```

Delete the row to revoke access. The queue is under the account's Moderation tab.

Password reset uses an emailed code from Neon Auth and never reveals whether an account exists.

## Account deletion

[010](migrations/010-account-deletion.sql) adds the data export and account deletion. It was applied to production on 1 January 2027. On a branch without it, both return an error and nothing else changes. Deletion runs in one transaction through `lot_delete_account()` and includes the Neon Auth user, so it must stay owned by the project role. Exported viewing notes are removed from object storage first. Conversations stay for the other person under a random `deleted-` ID. The closed account ID is kept for 30 days so a cached session cannot write.

When a migration adds a table with personal data, extend `lot_delete_account()` and `lot_export_account()`. The test searches every `lot_` table for traces.

## Checks

Run `npm run test:db` and `npm run test:catalog` locally. Both use disposable test data. After 004, confirm the direct connection target before running `node --env-file=.env.local scripts/listing-migration.mjs apply` for missing migrations 005–009. Production already has 005–009. For an isolated Neon branch set TEST_BRANCH_HOST to its direct hostname and run the same command with `branch` instead of `apply` to roll the tests back.

Run `node scripts/account-migration.mjs` without flags for disposable PGlite checks of migrations, owner separation, ratings and onboarding. The --apply option runs DDL against DATABASE_URL_UNPOOLED and is only for a branch missing all of 002–004.

For a browser check, register a test account, complete onboarding and save a sale and rental home, viewing checklist, private note and seller draft. Open another browser profile and sign in. Confirm that saves reappear, onboarding is skipped, editing consent works, and signing out returns 401 on /api/account-state. Test Google with an authorized account to complete provider consent.

The separate optional notebook test in scripts/test-neon.mjs targets port 3117. It creates a synthetic Auth user, note and private export, and requests one paid AI completion. The viewing notebook shares the marketplace session. Only explicit AI actions send notes to the gateway.
