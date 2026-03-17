import { NextRequest, NextResponse } from "next/server";
import { getRecentHistory } from "@/lib/generation-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawLimit = Number(searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(50, Math.floor(rawLimit)))
    : 20;

  const records = await getRecentHistory(limit);

  return NextResponse.json({
    items: records.map((record) => ({
      id: record.id,
      prompt: record.prompt,
      size: record.size,
      count: record.count,
      imageUrls: record.imageUrls,
      status: record.status,
      errorMessage: record.errorMessage,
      createdAt: record.createdAt,
    })),
  });
}
