import { changes, activity } from "../../lib/watch"
import { readPair, editPair } from "../../lib/pair-db"
import {
  buyerWants,
  dismissOffer,
  readOffers,
  readReport,
  recordView,
  releaseOffers,
  sendOffers,
  stopOffers,
} from "../../lib/reach-db"
import {
  block,
  moderate,
  moderation,
  report as fileReport,
} from "../../lib/safety-db"
import { deleteAccount, exportAccount } from "../../lib/closing-db"
import { viewSeries } from "../../lib/reach"
import { conversations, respond } from "../../lib/thread-db"
import { strict as assert } from "node:assert"
import type { PoolClient } from "pg"
import sharp from "sharp"
import {
  catalogue,
  manage,
  enquire,
  inbox,
  prepareListing,
  preview,
} from "../../lib/listing-db"
import { blank } from "../../lib/seller"
import {
  defaultLease,
  catalogHome,
  fitsRental,
  isRental,
} from "../../lib/rentals"
import { matches } from "../../lib/search"
import { listingId } from "../../lib/publication"

export async function test(db: PoolClient) {
  const owner = {
    id: crypto.randomUUID(),
    email: "owner@example.invalid",
    verified: true,
    name: "Owner",
  }
  const buyer = {
    ...owner,
    id: crypto.randomUUID(),
    email: "buyer@example.invalid",
  }
  const stranger = {
    ...buyer,
    email: "third@example.invalid",
    id: crypto.randomUUID(),
  }
  const photo =
    "data:image/jpeg;base64," +
    (
      await sharp({
        create: { width: 160, height: 120, channels: 3, background: "#9988cc" },
      })
        .jpeg()
        .toBuffer()
    ).toString("base64")
  const sale = {
    ...blank,
    id: crypto.randomUUID(),
    city: "Budapest",
    area: "Lágymányos",
    district: "XI.",
    features: ["Erkély"],
    cost: "74.5",
    size: "55",
    rooms: "2",
    description: "Integration fixture",
    photos: [photo],
    floorPlan: photo,
    privateNote: "private",
  }
  const rent = {
    ...sale,
    id: crypto.randomUUID(),
    cost: "250000",
    lease: { ...defaultLease, pets: true, utilities: 22000 },
  }
  const as = async (id: string) => {
    await db.query("SELECT set_config('lot.owner_id',$1,true)", [id])
  }
  await db.query("SET LOCAL ROLE lot_account_app")
  await as(owner.id)
  await db.query(
    "INSERT INTO public.lot_account_state(owner_id,item_key,value) VALUES($1,'seller-v1',$2)",
    [owner.id, { ads: [sale, rent] }]
  )
  const publish = { action: "publish", draft: sale.id, version: 0, revision: 1 }
  await assert.rejects(
    prepareListing({ ...sale, photos: ["/homes/1.jpg"] }),
    /photo/
  )
  await assert.rejects(prepareListing({ ...sale, seed: 1 }), /invalid/)
  await assert.rejects(
    manage(db, { ...owner, verified: false }, publish),
    /verify/
  )
  await assert.rejects(
    manage(db, owner, { ...publish, revision: 2 }),
    /conflict/
  )
  const { id } = await manage(db, owner, publish)
  assert(id)
  const leased = await manage(db, owner, { ...publish, draft: rent.id })
  assert(leased.id?.startsWith("rent-live-"))
  const img =
    "SELECT slot FROM public.lot_listing_photos WHERE listing_id=$1 ORDER BY slot"
  await as("")
  const guest = await catalogue(db, null)
  const listing = guest.listings.find((l) => l.id === id)!
  assert.equal(guest.mine.length, 0)
  // Link previews show the same public fields and only for the exact address.
  assert.deepEqual((await preview(db, id))?.photos, listing.photos)
  assert.equal((await preview(db, leased.id!))?.live, true)
  assert.equal(await preview(db, "rent-" + id), null)
  assert(!JSON.stringify(await preview(db, id)).includes("privateNote"))
  assert.equal(listing.city, "Budapest")
  assert(!JSON.stringify(listing).includes("privateNote"))
  assert(!JSON.stringify(listing).includes(owner.id))
  assert(!JSON.stringify(listing).includes("base64"))
  assert(
    matches(catalogHome(listing), {
      place: "XI. kerület",
      max: 75,
      balcony: true,
    })
  )
  const rental = guest.listings.find((l) => l.id === leased.id)!
  const feed = { listings: [listing, rental], mine: [] }
  const saleWatch = { filters: { max: 75 }, prices: {} }
  const rentWatch = {
    url: "?view=kiado",
    filters: { pets: true, totalMax: 272000 },
    prices: {},
  }
  assert.equal(activity(feed, [saleWatch, saleWatch, rentWatch], []).length, 2)
  assert.equal(
    activity(feed, [{ ...saleWatch, paused: true }, rentWatch], [])[0]!.id,
    rental.id
  )
  assert.equal(activity(feed, [saleWatch], [listing.id]).length, 0)
  assert.equal(
    activity(
      {
        ...feed,
        mine: [{ draft: sale.id, id: listing.id, version: 1, active: true }],
      },
      [saleWatch],
      []
    ).length,
    0
  )
  const prices = changes(feed, saleWatch).prices
  assert.equal(activity(feed, [{ ...saleWatch, prices }], []).length, 0)
  assert.equal(
    activity(
      { ...feed, listings: [{ ...listing, cost: "72" }] },
      [{ ...saleWatch, prices }],
      []
    )[0]!.previous,
    74500000
  )
  assert.equal(
    activity(feed, [{ ...rentWatch, prices: { [rental.id]: 270000 } }], [])[0]!
      .amount,
    250000
  )
  const follow = { filters: { follow: listing.id }, prices: {} }
  assert.equal(
    changes({ ...feed, listings: [{ ...listing, soon: true }] }, follow).updates
      .length,
    0
  )
  assert.equal(changes(feed, follow).updates.length, 1)
  console.log(
    "PASS alerts for launches, price drops, acknowledgement, deduplication, hidden and own listings"
  )
  assert(
    isRental(rental) && fitsRental(rental, { pets: true, totalMax: 272000 })
  )
  assert.deepEqual(
    (await db.query(img, [listingId(id)])).rows.map((r) => r.slot),
    [0, 8]
  )
  await as(buyer.id)
  const message = {
    message: "Is it available?",
    shareEmail: true,
    id,
    version: 1,
    email: "wrong@example.invalid",
  }
  await assert.rejects(
    manage(db, buyer, { ...publish, action: "withdraw", version: 1 }),
    /conflict/
  )
  await assert.rejects(
    enquire(db, buyer, { ...message, shareEmail: false }),
    /invalid/
  )
  await enquire(db, buyer, message)
  await assert.rejects(enquire(db, buyer, message), /already_sent/)
  await as(stranger.id)
  assert.equal((await inbox(db, stranger, id)).length, 0)
  assert.equal(
    (
      await db.query("SELECT 1 FROM public.lot_enquiries WHERE listing_id=$1", [
        listingId(id),
      ])
    ).rowCount,
    0
  )
  await as(owner.id)
  const received = await inbox(db, owner, id)
  assert.equal((await catalogue(db, owner)).incoming?.[received[0]!.id], 1)
  assert.equal(received[0]?.email, buyer.email)
  const thread = received[0]!.id
  const send = (u: typeof buyer, kind: string, version: number) =>
    respond(db, u, {
      kind,
      thread,
      version,
      body: "Private reply",
      visit: new Date(Date.now() + 86400000).toISOString(),
    })
  await send(owner, "reply", 1)
  await send(owner, "propose", 2)
  await assert.rejects(send(owner, "confirm", 3), /conflict/)
  await as(stranger.id)
  assert.deepEqual(await conversations(db, stranger), [])
  await assert.rejects(send(stranger, "reply", 3), /unavailable/)
  await as(buyer.id)
  const out = await conversations(db, buyer)
  assert.equal((await catalogue(db, buyer)).incoming?.[thread], 3)
  assert.equal(out[0]!.email, null)
  assert.equal(out[0]!.messages.length, 3)
  await assert.rejects(send(buyer, "reply", 1), /conflict/)
  await send(buyer, "confirm", 3)
  await as(owner.id)
  await send(owner, "cancel", 4)
  assert.equal(
    (await conversations(db, owner))[0]!.messages.at(-1)?.kind,
    "cancel"
  )
  console.log(
    "PASS private replies, third account isolation, stale updates and proposed, confirmed and cancelled visits"
  )
  const invitation = await editPair(db, owner, {
    op: "invite",
    value: buyer.email,
  })
  const pair = invitation.id
  const join = { op: "join", value: invitation.code }
  const rate = { op: "rate", id: pair, home: id, value: 5 }
  await editPair(db, owner, { ...rate, op: "add" })
  await editPair(db, owner, { ...rate, op: "add", home: leased.id })
  await editPair(db, owner, rate)
  await as(stranger.id)
  await assert.rejects(editPair(db, stranger, join), /invite/)
  await assert.rejects(editPair(db, stranger, rate), /conflict/)
  assert.equal((await readPair(db, stranger)).rows.length, 0)
  await as(buyer.id)
  const joined = await editPair(db, buyer, join)
  assert.equal(joined.rows.length, 2)
  const voted = await editPair(db, buyer, {
    ...rate,
    value: 4,
    voter: owner.id,
  })
  assert.deepEqual(
    voted.rows.find((r) => r.id === id),
    { id, stage: 0, mine: 4, partner: 5 }
  )
  await editPair(db, buyer, { ...rate, op: "stage", value: 2 })
  await as(owner.id)
  assert.deepEqual(
    (await readPair(db, owner)).rows.find((r) => r.id === id),
    { id, stage: 2, mine: 5, partner: 4 }
  )
  await editPair(db, owner, { op: "leave", id: pair })
  await as(buyer.id)
  await assert.rejects(editPair(db, buyer, join), /invite/)
  assert.equal((await readPair(db, buyer)).rows.length, 0)
  await as(owner.id)
  console.log(
    "PASS email-bound invitation, shared sale and rental homes, independent votes, stage, revocation and isolation"
  )
  await reach(db, as, owner, id, leased.id!)
  await safety(db, as, photo)
  await closing(db, as, photo)
  await as(owner.id)
  await manage(db, owner, { ...publish, version: 1 })
  await assert.rejects(
    manage(db, owner, { ...publish, version: 1 }),
    /conflict/
  )
  await manage(db, owner, { ...publish, action: "withdraw", version: 2 })
  assert.equal((await inbox(db, owner, id)).length, 1)
  await as(buyer.id)
  await assert.rejects(send(buyer, "reply", 5), /conflict/)
  assert.equal((await conversations(db, buyer))[0]!.active, false)
  assert(!(await catalogue(db, buyer)).listings.some((l) => l.id === id))
  assert.equal(await preview(db, id), null)
  assert.equal((await db.query(img, [listingId(id)])).rowCount, 0)
  await assert.rejects(
    enquire(db, buyer, { ...message, version: 3 }),
    /unavailable/
  )
  console.log(
    "PASS sale, rental, redaction, media, ownership, stale edits, verified enquiries, private inbox and withdrawal"
  )
}

type Person = { id: string; email: string; verified: boolean; name: string }
async function reach(
  db: PoolClient,
  as: (id: string) => Promise<void>,
  owner: Person,
  id: string,
  rental: string
) {
  const home = { city: "Budapest", area: "Lágymányos", district: "XI." }
  for (const place of [
    "Budapest",
    "XI. kerület",
    "11. kerület",
    "Budapest, XI. kerület",
    "Újbuda",
    "Buda",
    "lágymányos",
    "X, XI kerület",
  ])
    assert(buyerWants(home, place), place)
  for (const place of ["XIII. kerület", "Pest", "Szeged", "Pest megye", "?"])
    assert(!buyerWants(home, place), place)
  assert(buyerWants({ city: "Érd", area: "" } as never, "Pest megye"))

  const people: Person[] = []
  async function want(
    values: Partial<{
      intent: string
      place: string
      kind: string
      budget: number | null
      rooms: number | null
      time: string
      stats: boolean
      contact: boolean
    }> = {}
  ) {
    const n = people.length
    const person = {
      id: crypto.randomUUID(),
      email: "reach" + n + "@example.invalid",
      verified: true,
      name: "Reach",
    }
    people.push(person)
    const v = {
      intent: "buy",
      place: "XI. kerület",
      kind: "Lakás",
      budget: 80000000,
      rooms: 2,
      time: "month",
      stats: true,
      contact: false,
      ...values,
    }
    await as(person.id)
    await db.query(
      "INSERT INTO public.lot_intents(owner_id,intent,place,kind,budget_huf,rooms,timeline,demand_consent,contact_consent) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [
        person.id,
        v.intent,
        v.place,
        v.kind,
        v.budget,
        v.rooms,
        v.time,
        v.stats,
        v.contact,
      ]
    )
    return person
  }
  const report = async (key = id) => {
    await as(owner.id)
    return readReport(db, key)
  }
  // Four buyers stay hidden. The fifth reveals a group, never an exact count.
  for (let i = 0; i < 4; i++) await want()
  assert.equal((await report()).buyers, null)
  const target = await want({ contact: true, stats: false, budget: null })
  assert.equal((await report()).buyers, 5)
  await want()
  assert.equal((await report()).buyers, 5)
  assert.equal((await report()).reachable, null)
  // None of these matches the sale listing.
  await want({ stats: false })
  await want({ place: "Szeged" })
  await want({ kind: "Ház" })
  await want({ rooms: 3 })
  await want({ budget: 60000000 })
  const tenant = await want({ intent: "rent", budget: 260000, contact: true })
  const found = await report()
  assert.equal(found.buyers, 5)
  assert.equal(found.soon, 5)
  assert.deepEqual(
    found.prices.map((p) => p.amount),
    [70775000, 74500000, 78225000]
  )
  assert(!JSON.stringify(found).includes(target.id))
  assert(!JSON.stringify(found).includes("@"))

  // The app role cannot reach the recipient list or other people's intents.
  await db.query("SAVEPOINT private")
  await assert.rejects(
    db.query("SELECT * FROM public.lot_matching($1,ARRAY['XI. kerület'])", [
      listingId(id),
    ]),
    /permission denied/
  )
  await db.query("ROLLBACK TO private")
  await assert.rejects(db.query("SELECT * FROM public.lot_views"), /permission/)
  await db.query("ROLLBACK TO private")
  await as(target.id)
  await assert.rejects(readReport(db, id), /unavailable/)
  await assert.rejects(sendOffers(db, target, id), /unavailable/)
  assert.equal((await db.query("SELECT 1 FROM public.lot_intents")).rowCount, 1)

  // Views are counted once per visitor and day. The owner is excluded.
  await as("")
  const visitor = crypto.randomUUID()
  await recordView(db, id, visitor)
  await recordView(db, id, visitor)
  await recordView(db, id, crypto.randomUUID())
  await as(owner.id)
  await recordView(db, id, crypto.randomUUID())
  assert.equal(viewSeries(await report()).total, 2)
  assert.equal(viewSeries(await report()).series.at(-1)!.count, 2)
  await as(target.id)
  await db.query(
    "INSERT INTO public.lot_saved_homes(owner_id,home_id,deal_type) VALUES($1,$2,'sale')",
    [target.id, id]
  )
  assert.equal((await report()).saves, 1)
  assert.equal((await report()).enquiries, 1)
  assert.equal((await report()).visits, 0)

  // Only consenting buyers receive the home. An address needs verification.
  assert.deepEqual(await readOffers(db, owner), [])
  await as(target.id)
  await readOffers(db, { ...target, verified: false })
  await as(owner.id)
  await assert.rejects(
    sendOffers(db, { ...owner, verified: false }, id),
    /verify/
  )
  assert.deepEqual((await sendOffers(db, owner, id)).mail, [])
  assert.equal((await report()).sent, true)
  assert.equal((await report()).delivered, null)
  await as(target.id)
  const [offer] = await readOffers(db, target)
  assert.equal(offer!.listing, id)
  assert.equal(offer!.amount, 74500000)
  await as(owner.id)
  const first = await sendOffers(db, owner, id)
  assert.deepEqual(first.mail, [{ id: offer!.id, email: target.email }])
  assert.deepEqual((await sendOffers(db, owner, id)).mail, [])
  await releaseOffers(db, [offer!.id])
  assert.equal((await sendOffers(db, owner, id)).mail.length, 1)
  const rent = await sendOffers(db, owner, rental)
  assert.equal(rent.announcement.amount, 250000)
  await as(tenant.id)
  assert.equal((await readOffers(db, tenant))[0]!.listing, rental)
  assert.equal((await readOffers(db, tenant)).length, 1)

  // Another account cannot read or dismiss the offer.
  await dismissOffer(db, tenant, offer!.id)
  await as(target.id)
  assert.equal((await readOffers(db, target)).length, 1)
  await dismissOffer(db, target, offer!.id)
  assert.equal((await readOffers(db, target)).length, 0)
  await as(owner.id)
  await sendOffers(db, owner, id)
  await as(target.id)
  assert.equal((await readOffers(db, target)).length, 0)

  // The email link stops future offers and keeps the profile in agreement.
  await db.query(
    "INSERT INTO public.lot_account_state(owner_id,item_key,value) VALUES($1,'intent',$2)",
    [target.id, { contact: true, place: "XI. kerület" }]
  )
  await as("")
  assert.equal(await stopOffers(db, crypto.randomUUID()), false)
  assert.equal(await stopOffers(db, offer!.id), true)
  await as(target.id)
  const { rows } = await db.query(
    "SELECT i.contact_consent,i.contact_email,s.value->'contact' AS contact,s.revision FROM public.lot_intents i JOIN public.lot_account_state s USING(owner_id) WHERE s.item_key='intent'"
  )
  assert.deepEqual(rows, [
    {
      contact_consent: false,
      contact_email: null,
      contact: false,
      revision: 2,
    },
  ])
  await as(owner.id)
  console.log(
    "PASS buyer matching, minimum groups, unique views, consented offers, email claims, dismissal and unsubscribe"
  )
}

async function safety(
  db: PoolClient,
  as: (id: string) => Promise<void>,
  photo: string
) {
  const person = (name: string) => ({
    id: crypto.randomUUID(),
    email: name + "@example.invalid",
    name,
    verified: true,
  })
  const seller = person("s")
  const buyer = person("b")
  const outsider = person("o")
  const moderator = person("m")
  await db.query("RESET ROLE")
  await db.query("INSERT INTO public.lot_moderators(account_id) VALUES($1)", [
    moderator.id,
  ])
  await db.query("SET LOCAL ROLE lot_account_app")
  const base = {
    ...blank,
    city: "Szeged",
    area: "Belváros",
    cost: "50",
    size: "60",
    rooms: "2",
    description: "Safety fixture",
    photos: [photo],
  }
  const ads = [
    { ...base, id: crypto.randomUUID() },
    { ...base, id: crypto.randomUUID() },
  ]
  await as(seller.id)
  await db.query(
    "INSERT INTO public.lot_account_state(owner_id,item_key,value) VALUES($1,'seller-v1',$2)",
    [seller.id, { ads }]
  )
  const publish = (n: number, version = 0) =>
    manage(db, seller, {
      action: "publish",
      draft: ads[n]!.id,
      version,
      revision: 1,
    })
  const first = (await publish(0)).id!
  const second = (await publish(1)).id!
  const ask = (id: string) =>
    enquire(db, buyer, { id, version: 1, message: "Hello", shareEmail: true })
  await as(buyer.id)
  await ask(first)
  const [thread] = await conversations(db, buyer)
  const say = (who: typeof buyer, kind: string, version: number, body = "") =>
    respond(db, who, { thread: thread!.id, kind, version, body })

  // The seller blocks. Neither side can write, but a conversation can still end.
  await as(outsider.id)
  await assert.rejects(
    block(db, { thread: thread!.id, enabled: true }),
    /unavailable/
  )
  await as(seller.id)
  await block(db, { thread: thread!.id, enabled: true })
  assert.equal((await conversations(db, seller))[0]!.blocked, "mine")
  await assert.rejects(say(seller, "reply", 1, "x"), /blocked/)
  await as(buyer.id)
  assert.equal((await conversations(db, buyer))[0]!.blocked, "theirs")
  await assert.rejects(say(buyer, "reply", 1, "x"), /blocked/)
  await assert.rejects(say(buyer, "close", 1, "last word"), /blocked/)
  await assert.rejects(ask(second), /blocked/)
  // The blocked person cannot lift it, and offers skip the pair both ways.
  await block(db, { thread: thread!.id, enabled: false })
  await assert.rejects(say(buyer, "reply", 1, "x"), /blocked/)
  await db.query(
    "INSERT INTO public.lot_intents(owner_id,intent,place,kind,timeline,demand_consent,contact_consent,contact_email) VALUES($1,'buy','Szeged','Lakás','month',true,true,$2)",
    [buyer.id, buyer.email]
  )
  await as(seller.id)
  assert.deepEqual((await sendOffers(db, seller, first)).mail, [])
  await as(buyer.id)
  assert.equal((await readOffers(db, buyer)).length, 0)
  await as(seller.id)
  await block(db, { thread: thread!.id, enabled: false })
  assert.equal((await sendOffers(db, seller, first)).mail.length, 1)
  await as(buyer.id)
  assert.equal((await readOffers(db, buyer)).length, 1)
  await say(buyer, "reply", 1, "Free again")

  // Reports accept only a visible listing or the reporter's own conversation.
  await assert.rejects(
    fileReport(db, { id: first, reason: "nonsense" }),
    /invalid/
  )
  await assert.rejects(
    fileReport(db, { id: first, reason: "other" }),
    /invalid/
  )
  await fileReport(db, { id: first, reason: "scam", note: "Too cheap" })
  await fileReport(db, { id: first, reason: "scam" })
  await fileReport(db, { thread: thread!.id, reason: "abuse" })
  await as(seller.id)
  await assert.rejects(
    fileReport(db, { id: first, reason: "scam" }),
    /unavailable/
  )
  await as(outsider.id)
  await assert.rejects(
    fileReport(db, { thread: thread!.id, reason: "abuse" }),
    /unavailable/
  )
  await fileReport(db, { id: first, reason: "false" })
  await assert.rejects(moderation(db), /unavailable/)
  assert.equal((await catalogue(db, outsider)).reports, undefined)

  // Only a moderator sees and decides reports, without anyone's account or address.
  await as(moderator.id)
  assert.equal((await catalogue(db, moderator)).reports, 3)
  const queue = await moderation(db)
  const json = JSON.stringify(queue)
  for (const p of [seller, buyer, outsider])
    assert(!json.includes(p.id) && !json.includes(p.email))
  const listed = queue.reports.find((r) => r.reason === "scam")!
  const talk = queue.reports.find((r) => r.reason === "abuse")!
  assert.equal(listed.others, 2)
  assert.equal(listed.messages, null)
  assert.deepEqual(
    talk.messages!.map((m) => [m.accused, m.body]),
    [
      [false, "Hello"],
      [false, "Free again"],
    ]
  )
  await as(outsider.id)
  await assert.rejects(
    moderate(db, {
      action: "moderate",
      report: listed.id,
      decision: "removed",
    }),
    /conflict/
  )
  await as(moderator.id)
  const decide = (report: string, decision: string) =>
    moderate(db, { action: "moderate", report, decision })
  await assert.rejects(decide(talk.id, "removed"), /conflict/)
  await decide(listed.id, "removed")
  const after = await moderation(db)
  assert.deepEqual(
    after.reports.map((r) => r.id),
    [talk.id]
  )
  await as("")
  const visible = (await catalogue(db, null)).listings.map((l) => l.id)
  assert(!visible.includes(first) && visible.includes(second))
  await as(seller.id)
  const own = await catalogue(db, seller)
  assert.equal(own.mine.find((m) => m.id === first)!.removed, true)
  assert.equal(own.suspended, undefined)
  await assert.rejects(publish(0, 2), /removed/)

  // Suspending stops every listing, message and new enquiry until lifted.
  await as(moderator.id)
  await decide(talk.id, "suspended")
  await as("")
  assert(!(await catalogue(db, null)).listings.some((l) => l.id === second))
  await as(seller.id)
  assert.equal((await catalogue(db, seller)).suspended, true)
  await assert.rejects(publish(1, 2), /suspended/)
  await assert.rejects(say(seller, "reply", 2, "x"), /suspended/)
  const hidden = async (sql: string) => {
    await db.query("SAVEPOINT denied")
    await assert.rejects(db.query(sql), /permission denied/)
    await db.query("ROLLBACK TO SAVEPOINT denied")
  }
  await hidden("SELECT * FROM public.lot_moderators")
  await hidden("SELECT * FROM public.lot_reports")
  await hidden("SELECT * FROM public.lot_blocks")
  await hidden("SELECT created_by FROM public.lot_sanctions")
  await hidden("UPDATE public.lot_sanctions SET lifted_at=now()")
  await as(moderator.id)
  for (const s of (await moderation(db)).sanctions)
    await moderate(db, { action: "lift", sanction: s.id })
  await as(seller.id)
  assert.equal((await publish(0, 2)).active, true)
  assert.equal((await catalogue(db, seller)).suspended, undefined)
  console.log(
    "PASS blocking, reports, moderator-only access, removal, suspension and lifting"
  )
}

async function closing(
  db: PoolClient,
  as: (id: string) => Promise<void>,
  photo: string
) {
  const asOwner = async <T>(run: () => Promise<T>) => {
    await db.query("RESET ROLE")
    const result = await run()
    await db.query("SET LOCAL ROLE lot_account_app")
    return result
  }
  const person = async (name: string) => {
    const p = {
      id: crypto.randomUUID(),
      email: name + "-" + crypto.randomUUID() + "@example.invalid",
      name: "Closing " + name,
      verified: true,
    }
    await asOwner(async () => {
      await db.query(
        `INSERT INTO neon_auth."user"(id,name,email,"emailVerified","updatedAt") VALUES($1,$2,$3,true,now())`,
        [p.id, p.name, p.email]
      )
      await db.query(
        `INSERT INTO neon_auth.account(id,"accountId","providerId","userId","updatedAt") VALUES(gen_random_uuid(),$1::text,'credential',$1::text::uuid,now())`,
        [p.id]
      )
      await db.query(
        `INSERT INTO neon_auth.verification(id,identifier,value,"expiresAt") VALUES(gen_random_uuid(),$1,'x',now())`,
        ["forget-password-otp-" + p.email]
      )
    })
    return p
  }
  const seller = await person("seller")
  const buyer = await person("buyer")
  const other = await person("other")
  const base = {
    ...blank,
    city: "Pécs",
    area: "Belváros",
    cost: "40",
    size: "50",
    rooms: "2",
    description: "Closing fixture",
    photos: [photo],
  }
  const ads = [0, 1].map(() => ({ ...base, id: crypto.randomUUID() }))
  await as(seller.id)
  await db.query(
    "INSERT INTO public.lot_account_state(owner_id,item_key,value) VALUES($1,'seller-v1',$2)",
    [seller.id, { ads }]
  )
  const publish = (draft: string) =>
    manage(db, seller, { action: "publish", draft, version: 0, revision: 1 })
  const first = (await publish(ads[0]!.id)).id!
  const second = (await publish(ads[1]!.id)).id!
  for (const p of [buyer, other]) {
    await as(p.id)
    await enquire(db, p, {
      id: first,
      version: 1,
      message: "From " + p.name,
      shareEmail: true,
    })
  }
  await as(buyer.id)
  await db.query(
    "INSERT INTO public.lot_intents(owner_id,intent,place,kind,timeline,demand_consent) VALUES($1,'buy','Pécs','Lakás','month',true)",
    [buyer.id]
  )
  await db.query(
    "INSERT INTO public.lot_saved_homes(owner_id,home_id,deal_type) VALUES($1,$2,'sale')",
    [buyer.id, first]
  )
  await fileReport(db, { id: second, reason: "false" })
  const invite = await editPair(db, buyer, { op: "invite", value: other.email })
  await as(other.id)
  await editPair(db, other, { op: "join", value: invite.code })

  // The export has the caller's records and nobody else's address.
  await as(buyer.id)
  const copy = await exportAccount(db, buyer)
  assert.equal(copy.account.email, buyer.email)
  assert.equal(copy.preferences.place, "Pécs")
  assert.equal(copy.savedHomes.length, 1)
  assert.equal(copy.reports.length, 1)
  assert.equal(copy.conversations.length, 1)
  for (const p of [seller, other]) {
    assert(!JSON.stringify(copy).includes(p.email))
    assert(!JSON.stringify(copy).includes(p.id))
  }

  const traces = async (p: Person) =>
    asOwner(async () => {
      const { rows } = await db.query(
        `SELECT c.table_schema||'.'||quote_ident(c.table_name) AS name FROM information_schema.tables c
        WHERE c.table_type='BASE TABLE' AND (c.table_name LIKE 'lot\\_%' OR (c.table_schema='neon_auth' AND c.table_name IN ('user','account','verification')))`
      )
      const found: string[] = []
      for (const { name } of rows) {
        const hit = await db.query(
          `SELECT 1 FROM ${name} t WHERE position($1 IN t::text)>0 OR position($2 IN t::text)>0 LIMIT 1`,
          [p.id, p.email]
        )
        if (hit.rows.length) found.push(name)
      }
      return found
    })
  assert((await traces(buyer)).length > 6)

  // A wrong confirmation changes nothing.
  await as(buyer.id)
  await assert.rejects(deleteAccount(db, buyer, other.email), /confirm/)
  await deleteAccount(db, buyer, " " + buyer.email.toUpperCase())
  assert.deepEqual(await traces(buyer), ["public.lot_closed_accounts"])
  await as(other.id)
  assert.equal((await readPair(db, other)).rows.length, 0)

  // The seller keeps the message without an identity and cannot answer it.
  await as(seller.id)
  const threads = await conversations(db, seller)
  const left = threads.find((t) => t.gone)!
  assert.equal(threads.length, 2)
  assert.equal(left.email, null)
  assert.equal(left.messages[0]!.body, "From " + buyer.name)
  assert.equal(left.messages.at(-1)!.kind, "close")
  await assert.rejects(
    respond(db, seller, {
      thread: left.id,
      kind: "reply",
      version: left.messages.length,
      body: "Hello?",
    }),
    /conflict/
  )

  // A session that outlived the account cannot write anything.
  await as(buyer.id)
  await db.query("SAVEPOINT closed")
  await assert.rejects(
    db.query(
      "INSERT INTO public.lot_account_state(owner_id,item_key,value) VALUES($1,'board','{}')",
      [buyer.id]
    ),
    /account closed/
  )
  await db.query("ROLLBACK TO SAVEPOINT closed")

  // A seller's listings, photos and details go. The buyer keeps the thread.
  await as(seller.id)
  await deleteAccount(db, seller, seller.email)
  assert.deepEqual(await traces(seller), ["public.lot_closed_accounts"])
  await as("")
  const live = (await catalogue(db, null)).listings.map((l) => l.id)
  assert(!live.includes(first) && !live.includes(second))
  const remains = await asOwner(
    async () =>
      (
        await db.query(
          "SELECT id,details FROM public.lot_listings WHERE id=ANY($1::uuid[])",
          [[listingId(first), listingId(second)]]
        )
      ).rows
  )
  assert.deepEqual(remains, [{ id: listingId(first), details: {} }])
  await as(other.id)
  const [kept] = await conversations(db, other)
  assert.equal(kept!.gone, true)
  assert.equal(kept!.messages[0]!.body, "From " + other.name)

  // The last participant takes the conversation and the empty listing along.
  await deleteAccount(db, other, other.email)
  const rest = await asOwner(() =>
    db.query(
      "SELECT 1 FROM public.lot_listings WHERE id=$1 UNION ALL SELECT 1 FROM public.lot_enquiries WHERE listing_id=$1",
      [listingId(first)]
    )
  )
  assert.equal(rest.rows.length, 0)
  console.log(
    "PASS account export, deletion without traces, anonymous conversations and refused late writes"
  )
}
