import { connection } from "next/server"
import { Marketplace } from "@/components/marketplace"
import { identity, transaction } from "@/lib/account-db"
import { catalogue } from "@/lib/listing-db"
import { PublicCatalogue } from "@/lib/public-catalogue"

export default async function Page() {
  await connection()
  const user = await identity()
  const feed = await transaction(user, (db) => catalogue(db, user)).catch(
    () => {
      console.error("Public listing feed unavailable")
      return null
    }
  )
  return (
    <PublicCatalogue value={feed}>
      <Marketplace />
    </PublicCatalogue>
  )
}
