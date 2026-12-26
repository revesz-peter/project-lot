import { connection } from "next/server"
import { Marketplace } from "@/components/marketplace"

export default async function Page() {
  await connection()
  return <Marketplace />
}
