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
  const stranger = { ...buyer, id: crypto.randomUUID() }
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
  assert.equal(received[0]?.email, buyer.email)
  await manage(db, owner, { ...publish, version: 1 })
  await assert.rejects(
    manage(db, owner, { ...publish, version: 1 }),
    /conflict/
  )
  await manage(db, owner, { ...publish, action: "withdraw", version: 2 })
  assert.equal((await inbox(db, owner, id)).length, 1)
  await as(buyer.id)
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
