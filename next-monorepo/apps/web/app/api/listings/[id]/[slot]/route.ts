import { transaction } from "@/lib/account-db"
import { uuid } from "@/lib/publication"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; slot: string }> }
) {
  const { id, slot } = await params
  const version = Number(new URL(request.url).searchParams.get("v"))
  const missing = () =>
    new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    })
  if (
    !uuid.test(id) ||
    !/^[0-8]$/.test(slot) ||
    !Number.isInteger(version) ||
    version < 1 ||
    version > 2147483647
  )
    return missing()
  const photo = await transaction(
    null,
    async (db) =>
      (
        await db.query(
          `SELECT p.jpeg FROM public.lot_listing_photos p JOIN public.lot_listings l ON l.id=p.listing_id
     WHERE l.active AND l.id=$1 AND p.slot=$2 AND l.version=$3`,
          [id, slot, version]
        )
      ).rows[0]
  )
  if (!photo) return missing()
  return new Response(new Uint8Array(photo.jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
