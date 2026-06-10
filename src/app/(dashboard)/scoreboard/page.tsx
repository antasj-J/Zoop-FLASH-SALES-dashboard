import { getSales, getUsers } from "@/server/queries";
import { ScoreboardView } from "@/components/scoreboard-view";

export const dynamic = "force-dynamic";

export default async function ScoreboardPage() {
  const [sales, users] = await Promise.all([getSales(), getUsers()]);
  return <ScoreboardView initialSales={sales} initialUsers={users} />;
}
