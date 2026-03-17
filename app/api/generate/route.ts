import { NextRequest, NextResponse } from "next/server";

import {
  saveFailedGeneration,
  saveSuccessfulGeneration,
} from "@/lib/generation-store";
import { generateImages } from "@/lib/image-provider";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateImageSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? "unknown";
  const rate = checkRateLimit(ip);

  if (rate.limited) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: "リクエストが多すぎます。少し待ってから再試行してください。",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      },
    );
  }

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "INVALID_JSON",
        message: "リクエスト形式が不正です。",
      },
      { status: 400 },
    );
  }

  const validated = generateImageSchema.safeParse(requestBody);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: validated.error.issues[0]?.message ?? "入力が不正です。",
      },
      { status: 400 },
    );
  }

  const input = validated.data;
  try {
    const images = await generateImages(input);
    const record = await saveSuccessfulGeneration(input, images);

    return NextResponse.json({
      id: record.id,
      images,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "画像生成に失敗しました。";

    const failedRecord = await saveFailedGeneration(input, errorMessage);

    return NextResponse.json(
      {
        id: failedRecord.id,
        error: "GENERATION_FAILED",
        message: errorMessage,
      },
      { status: 500 },
    );
  }
}
