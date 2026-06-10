import { NextResponse } from "next/server";
import { getScoreboard } from "@/server/queries";

export async function GET() {
  return NextResponse.json(await getScoreboard());
}
