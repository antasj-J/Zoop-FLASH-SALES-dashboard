import { Suspense } from "react";
import { getSales, getUsers } from "@/server/queries";
import { CalendarView } from "@/components/calendar/calendar-view";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const [sales, users] = await Promise.all([getSales(), getUsers()]);
  return (
    <Suspense>
      <CalendarView initialSales={sales} initialUsers={users} />
    </Suspense>
  );
}
