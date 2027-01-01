# Open beta plan

The goal is that a stranger can list a real home, get a real enquiry, hear about it without opening the site, and arrange a viewing. Everything is free during the beta.

Status on 1 January 2027. Publishing, search, messages, viewings, shared boards, alerts, reporting and moderation are live. Google sign-up works on the live site, and the moderator is appointed.

## Scope

| In the beta | After the beta opens |
| --- | --- |
| Free search, publishing, messages and viewings | Vevőradar and checkout |
| Email for enquiries, replies and viewings | Email for saved-search alerts and homes sent to buyers |
| Account deletion, legal pages, listing expiry | Agency packages and XML import |
| Rule-based Lea | AI model for Lea |
| Up to 200 active listings, raised when needed | Map and value estimates beyond the current data |

## Build order

Stages 1 to 5 must be finished before opening.

### 1. Prove the live basics

- [x] Google sign-up and moderator access.
- [ ] Email sign-up, the verification code and password reset, including the spam folder.
- [ ] Two accounts publish a home, send an enquiry, reply, agree on a viewing and withdraw the home.

**Done when** all of this works on the live site in one sitting.

### 2. Make it safe and lawful to use

- [x] **Account deletion.** Available under Fiókom → Profilom. It removes the sign-in, drafts, saves, listings, photos, shared boards and search profile. The other person keeps the conversation without a name or email. Migration 010 was applied to production on 1 January 2027.
- [x] **Data download.** Available on the same screen.
- [ ] **Suspended accounts.** Someone who was suspended can delete the account and register again. Decide how long to keep a digest of a suspended address, and say so in the privacy notice.
- [ ] **Legal pages.** Add contact and operator details, a privacy notice, terms and listing rules. Link them in the footer and at sign-up. A lawyer reviews the texts before opening.
- [ ] **Moderation.** Tell people why a listing was removed and let them appeal. Let visitors report a listing without an account. Today reporting needs sign-in.
- [ ] **No marketing trackers.** The site then needs only its sign-in and language cookies. Have the lawyer confirm that no cookie banner is required.

**Done when** a user can delete their account without help, and no trace of it remains outside the retention rules in the privacy notice.

### 3. Bring people back by email

- [ ] Buy a domain and connect it to the site, sign-in and the email sender.
- [ ] Email the recipient about a new enquiry, a reply, and a viewing proposed, confirmed or cancelled. Link to the conversation and leave the message text out of the email.
- [ ] Store each email in a queue in the database. Retry failures and never send the same one twice. Group quick replies into one email.
- [ ] Add a notification setting and an unsubscribe link.
- [ ] Send sign-in codes from the site's own domain.
- [ ] Keep homes sent to buyers inside the app until this has run without problems.

**Done when** a seller who has closed the site gets one email within five minutes of an enquiry.

### 4. Keep the listings real

- [ ] **Listing expiry.** Ask the owner after 30 days whether the home is still available. Hide it after 7 days without an answer and let them restore it in one step.
- [ ] **First-listing check.** Send a new seller's first listing to the moderator before it becomes public. Aim to answer within a day.
- [ ] **Hide demo-only tools.** Remove agency packages, sample XML import and demo appointments from a signed-in seller's own workspace. Keep them out of the beta navigation.
- [ ] **Examples.** Keep all 30 sale and 27 rental examples labelled and rank real homes above them. Let visitors filter to real homes only.
- [ ] **English prices.** Show 1.674 instead of 1,674 for decimals across the site.

**Done when** a signed-in seller sees nothing invented next to their own home.

### 5. See problems and rehearse

- [ ] Error reporting with alerts, and an uptime check.
- [ ] Restore a database backup to a separate branch once, and write down the steps.
- [ ] Confirm that the hosting and database plans allow a public commercial site and keep backups long enough.
- [ ] A feedback form that reaches the owner and records the page address.
- [ ] Count five steps without cookies: sign-up, draft, published home, enquiry, confirmed viewing.
- [ ] Test on a real iPhone and Android phone in both languages, including photo upload.
- [ ] Invite 10 to 20 sellers. Fix what stops them from publishing.

**Done when** at least 10 invited sellers have published, at least 5 enquiries got a reply, and no known fault loses data or exposes private data.

### 6. Open

- [x] Show the beta label and its explanation. Add a feedback button to it once the form from stage 5 exists.
- [x] Prepare search engines. There are 86 district and county pages, a sitemap with real listings only, one address per page, structured data and real links. Example homes and private pages stay out.
- [ ] Confirm that the Négyzetméterárak figures may be republished on public pages.
- [ ] Only once the site has its own domain and real listings (owner's decision, 1 January 2027): set `SITE_URL` to the domain and change `SITE_INDEXED` from 0 to 1 in Vercel, redeploy and submit `/sitemap.xml` in Google Search Console.
- [ ] Give English its own addresses. Search engines see only the Hungarian site today.
- [ ] Check shared links in Messenger and Facebook.
- [ ] Watch errors, reports and feedback daily for the first two weeks.

### 7. Grow

- [ ] At 100 active listings, start moving photos to object storage and search to the server with pages. Then raise the 200 limit. Finish before 180.
- [ ] Switch on email for saved-search alerts, then for homes sent to buyers.
- [ ] Build Vevőradar when a typical new listing has at least 5 matching buyers, because smaller groups are hidden. Add checkout last.

## Beta label

Keep “beta” out of the hero. The hero answers what a visitor can do here, and a warning there weakens it before they have tried anything.

- Put a small **Nyílt béta** / **Open beta** label beside the logo on every page.
- It opens a short panel. Add a feedback button when the form exists.

> **Nyílt béta.** Az ingatlan1 új, és most minden funkciója ingyenes. A mintahirdetéseket külön jelöljük. Ha valami nem működik, írd meg nekünk.

> **Open beta.** ingatlan1 is new and everything is free for now. Sample listings are labelled. If something doesn't work, tell us.

- Repeat one line at publishing, where it matters to the seller: “Béta alatt a hirdetés ingyenes.” / “Listing is free during the beta.”
- The label was added early, at the owner’s request. Remove it when the site has run for a month without a serious fault and real homes outnumber the examples.

## Decisions for the owner

| Needed for | Decision |
| --- | --- |
| Stage 2 | Operator name, address, contact email and, for a company, registration and tax numbers |
| Stage 2 | Who reviews the legal texts |
| Stage 3 | Domain name |
| Stage 4 | Whether every first listing is checked by hand (recommended) |
| Stage 5 | The 10 to 20 sellers to invite |
