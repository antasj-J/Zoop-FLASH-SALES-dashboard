import { NextResponse } from "next/server";
import { getSales } from "@/server/queries";

export async function GET() {
  return NextResponse.json(await getSales());
}
