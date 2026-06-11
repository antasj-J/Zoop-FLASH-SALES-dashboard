import { NextResponse } from "next/server";
import { getSellerPoster } from "@/server/queries";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return NextResponse.json(await getSellerPoster(id));
}
