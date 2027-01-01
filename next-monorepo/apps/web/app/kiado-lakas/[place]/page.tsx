import { AreaPage, areaMetadata } from "@/components/area-page"
import { areas } from "@/lib/areas"

// Any other address is a real 404.
export const dynamicParams = false
export const generateStaticParams = () =>
  areas.map(({ slug }) => ({ place: slug }))

export async function generateMetadata({
  params,
}: PageProps<"/kiado-lakas/[place]">) {
  return areaMetadata("rent", (await params).place)
}
export default async function RentArea({
  params,
}: PageProps<"/kiado-lakas/[place]">) {
  return <AreaPage deal="rent" slug={(await params).place} />
}
