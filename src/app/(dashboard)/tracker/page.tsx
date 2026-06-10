import { getSales, getUsers } from "@/server/queries";
import { TrackerView } from "@/components/tracker/tracker-view";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  const [sales, users] = await Promise.all([getSales(), getUsers()]);
  return <TrackerView initialSales={sales} initialUsers={users} />;
}
