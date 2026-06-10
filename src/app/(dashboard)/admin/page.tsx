import { getUsers } from "@/server/queries";
import { AdminView } from "@/components/admin-view";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const users = await getUsers();
  return <AdminView initialUsers={users} />;
}
