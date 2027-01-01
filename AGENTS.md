# Working on ingatlan1

This is a Hungarian and English property marketplace. The Git root contains the guides. Run package commands inside `next-monorepo`. The Next.js app and Vercel project root are **`next-monorepo/apps/web`**.

## Start here

1. Check `git status --short` and preserve existing work. Read the [current milestone](next-monorepo/docs/launch-plan.md#current-milestone) for shipped work, local changes and remaining checks.
2. Read the [UI and UX guide](UI-UX.md) for user-facing work and the [Neon runbook](next-monorepo/apps/web/NEON.md) for accounts, data or publishing. Earlier research and audits are historical context.
3. Follow the [workspace](next-monorepo/AGENTS.md) and [app](next-monorepo/apps/web/AGENTS.md) instructions. Before changing Next.js code, consult the relevant installed guide under `next-monorepo/apps/web/node_modules/next/dist/docs/`. Keep generated Next.js instruction blocks intact.

**Product priorities.** Keep browsing and basic publishing free. Keep the 30 sale and 27 rental examples visible alongside published homes. Preserve the distinction between examples and real interactions. The next checks are hosted Google sign-in and email verification. Prioritise account deletion, then reliable notifications. Leave payment provider selection and checkout until last. Update the launch plan when a milestone changes.

## Local development

Use Node 22 and the pinned pnpm version in [package.json](next-monorepo/package.json). From the Git root run the following.

```sh
cd next-monorepo
pnpm install --frozen-lockfile
cd apps/web
npm run dev -- -p 3030 -H 127.0.0.1
```

Open [localhost:3030](http://localhost:3030). Configure `apps/web/.env.local` before starting. The server needs `DATABASE_URL`, `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET`. Use matching database and Auth branches. See the runbook for notebook services. Never commit or print secrets, private messages, invite codes or session cookies.

## Find the right code

Paths below are relative to [apps/web](next-monorepo/apps/web). Shared shadcn primitives live in [packages/ui](next-monorepo/packages/ui).

| Change | Entry points |
| --- | --- |
| Route, navigation, back button, visible inventory | `app/(site)/page.tsx`, `components/marketplace.tsx`, `lib/public-catalogue.tsx` |
| Search, Lea and listing answers | `lib/search.ts`, `lib/lea-search.ts`, `lib/lea.ts`, `lib/lea-facts.ts`, `lib/listing-answer.ts`, `components/search-chat.tsx` |
| Sale and rental homes | `lib/homes.ts`, `lib/rentals.ts`, `components/listing.tsx`, `components/detail.tsx`, `components/monthly-comparison.tsx` |
| Map, boundaries and statistics | `components/area-explorer.tsx`, `components/district-map.tsx`, `lib/district-market.ts`, `lib/municipalities.ts`, [data notes](next-monorepo/docs/budapest-market.md) |
| Sign-in, onboarding and account state | `lib/auth.ts`, `app/layout.tsx`, `components/onboarding.tsx`, `lib/account-store.tsx`, `lib/account-data.ts`, `lib/account-db.ts` |
| Seller drafts, publishing and photos | `components/seller-editor.tsx`, `components/publication.tsx`, `lib/publication.ts`, `lib/listing-db.ts`, `app/api/listings/` |
| Enquiries, replies and viewings | `components/threads.tsx`, `components/use-workflow.ts`, `lib/threads.ts`, `lib/thread-db.ts` |
| Private saves and shared boards | `components/board.tsx`, `components/shared-board.tsx`, `lib/board.ts`, `lib/pair-db.ts` |
| Seller reach, views and offers | `components/reach.tsx`, `lib/reach.ts`, `lib/reach-db.ts`, `lib/offer-mail.ts`, `lib/seller-answer.ts`, `app/api/views/`, `app/api/offers/stop/` |
| Reporting, blocking, moderation | `components/safety.tsx`, `lib/safety.ts`, `lib/safety-db.ts`, `migrations/009-safety.sql` |
| Account deletion and data export | `components/account-closing.tsx`, `lib/closing-db.ts`, `app/api/account/`, `migrations/010-account-deletion.sql` |
| Search engines and area pages | `lib/seo.ts`, `lib/areas.ts`, `components/area-page.tsx`, `app/sitemap.ts`, `app/robots.ts` |
| In-app alerts | `lib/watch.ts`, `components/watch-updates.tsx`, `components/alerts.tsx`, `components/rentals.tsx` |

## Preserve these behaviours

- **One marketplace.** Use the home’s `lease` flag and `catalogHome` for rental differences. Reuse listing, detail, comparisons, saves and board components. Use `listingId`, `publicId` and `listingUrl` for live homes. The `view=elado` URL opens the seller workspace. Use `?view=kereses&all=1` for homes for sale.
- **Search engines.** Use `Go` or a plain link for navigation, never a button. Give a new public view an address in `canonical`. Keep examples and private views out of search results. Indexing stays off without `SITE_INDEXED=1`.
- **Price units.** The seller enters sales in millions of Ft and rent in whole Ft per month. `Home.price` stores both in millions. Use `homePrice` for labels and `rentAmount` for monthly Ft. Alert snapshots use whole Ft. Test a price drop for each deal type.
- **Lea.** Search and listing chat use rules and the current catalogue. Share the filters across chat, forms, maps and alerts. Preserve constraints on follow-up, explain missing facts and keep results reproducible without model credits. Only the optional notebook has a separate paid AI action.
- **Visibility.** Save drafts privately. Publish or update the public snapshot only on verified owner confirmation. Withdrawal removes public photos and access, preserves conversation history and disables new replies. Require explicit permission before sharing a buyer’s email.
- **Sharing.** Only explicitly added homes, stages and individual ratings belong on a shared board. Keep personal notes private. Disconnecting preserves individual saves. Alerts compare the current feed with acknowledged prices and exclude examples and the user’s own homes. Invitations are handed over manually. Alerts and replies stay in the app.
- **Safety.** Check blocks and sanctions on the server for every new way to contact someone or publish. Never show a reporter’s identity, and keep accounts and email addresses out of the moderation queue. Offer email stays off without `OFFER_EMAIL_ENABLED=1`.
- **Seller reach.** Show sellers totals only, hidden below five and rounded down to fives. Send homes only to buyers who opted in, after an explicit seller action. Email is an extra channel for these offers and must include unsubscribe.

## Accounts and database changes

- Use `AccountProvider` and `useStored` for persisted account items. Extend validation in `lib/account-data.ts` and persistence in `lib/account-db.ts` together. Preserve revision checks. Guest changes stay in session storage until an explicit import. Keep legacy local storage read-only.
- Derive the user from the server session via `identity()`. The `x-account` header detects stale tabs. Use the existing server-side `pg` transaction helper, restricted role `lot_account_app`, transaction-local owner and row security. Enforce membership and ownership on the server.
- **The existing Neon link targets production.** Check the target before any write. Use disposable fixtures and a matching isolated Neon branch for browser tests. Put schema changes in ordered migrations and test them locally and on the branch. Apply only missing migrations to production with explicit approval. Never run migrations on app startup.
- The [Neon runbook](next-monorepo/apps/web/NEON.md#checks) distinguishes local tests from live commands. The separate `scripts/test-neon.mjs` creates records and requests a paid completion. Exclude it from routine checks.

## Verify and hand off

Run from `next-monorepo/apps/web` for code changes. The first two suites use disposable local data.

```sh
npm run test:db
npm run test:catalog
npm run typecheck
npm run lint
cd ../..
npm run build
```

For a production-build preview, stop the dev server on 3030, then run `cd apps/web` from the monorepo and `npm run start -- -p 3030 -H 127.0.0.1`. Follow the [browser checklist](UI-UX.md#browser-checklist) for affected flows. For private data test both participants and an unrelated account. Check persistence after reload and isolation after sign-out.

Run `git diff --check` and review untracked files. Report the checks run, warnings, untested paths and any database changes. Distinguish local code, pushed commits, deployed code and applied migrations.
