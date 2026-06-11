import { getSellers } from "@/server/queries";
import { SellersView } from "@/components/sellers-view";

export const dynamic = "force-dynamic";

export default async function SellersPage() {
  const sellers = await getSellers();
  return <SellersView initialSellers={sellers} />;
}
