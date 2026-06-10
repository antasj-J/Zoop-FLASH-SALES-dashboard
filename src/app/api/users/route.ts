import { NextResponse } from "next/server";
import { getUsers } from "@/server/queries";
import { db } from "@/db";
import { users } from "@/db/schema";

export async function GET() {
  return NextResponse.json(await getUsers());
}

export async function POST(req: Request) {
  const { name } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 });
  const [u] = await db.insert(users).values({ name: name.trim() }).returning({ id: users.id });
  return NextResponse.json({ id: u.id });
}
