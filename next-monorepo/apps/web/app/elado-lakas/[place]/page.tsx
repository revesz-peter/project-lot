import { AreaPage, areaMetadata } from "@/components/area-page"
import { areas } from "@/lib/areas"

// Any other address is a real 404.
export const dynamicParams = false
export const generateStaticParams = () =>
  areas.map(({ slug }) => ({ place: slug }))

export async function generateMetadata({
  params,
}: PageProps<"/elado-lakas/[place]">) {
  return areaMetadata("sale", (await params).place)
}
export default async function SaleArea({
  params,
}: PageProps<"/elado-lakas/[place]">) {
  return <AreaPage deal="sale" slug={(await params).place} />
}
