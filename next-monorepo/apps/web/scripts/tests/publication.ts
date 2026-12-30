import { changes, activity } from "../../lib/watch"
import { readPair, editPair } from "../../lib/pair-db"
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
  assert.equal((await db.query(img, [listingId(id)])).rowCount, 0)
  await assert.rejects(
    enquire(db, buyer, { ...message, version: 3 }),
    /unavailable/
  )
  console.log(
    "PASS sale, rental, redaction, media, ownership, stale edits, verified enquiries, private inbox and withdrawal"
  )
}
