import { NextResponse } from "next/server";
import { getSellers } from "@/server/queries";

export async function GET() {
  return NextResponse.json(await getSellers());
}
