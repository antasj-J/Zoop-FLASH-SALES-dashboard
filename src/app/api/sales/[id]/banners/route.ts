import { NextResponse } from "next/server";
import { getSaleBanners } from "@/server/queries";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return NextResponse.json(await getSaleBanners(id));
}
