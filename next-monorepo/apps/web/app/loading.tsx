import { TileStatus } from "@/components/tile-field"

export default function Loading() {
  return (
    <main className="route-scan">
      <TileStatus label="Betöltés…" />
    </main>
  )
}
