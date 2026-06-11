import { NextResponse } from "next/server";
import { getSetting } from "@/server/queries";

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key") ?? "";
  return NextResponse.json({ value: await getSetting(key) });
}
