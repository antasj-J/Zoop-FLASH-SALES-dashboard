import { getSales } from "@/server/queries";
import { PerformanceView } from "@/components/performance-view";

export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  const sales = await getSales();
  return <PerformanceView initialSales={sales} />;
}
