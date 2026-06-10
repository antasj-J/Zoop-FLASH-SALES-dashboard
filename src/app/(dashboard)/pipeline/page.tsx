import { getSales, getSellers, getUsers } from "@/server/queries";
import { PipelineView } from "@/components/pipeline/pipeline-view";
export const dynamic = "force-dynamic";
export default async function PipelinePage() {
  const [sellers, sales, users] = await Promise.all([getSellers(), getSales(), getUsers()]);
  return <PipelineView initialSellers={sellers} initialSales={sales} initialUsers={users} />;
}
