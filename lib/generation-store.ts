import type { Generation, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type { GenerateImageInput } from "@/lib/validation";

export type GenerationHistoryItem = {
  id: string;
  prompt: string;
  size: string;
  count: number;
  imageUrls: string[];
  status: "success" | "failed";
  errorMessage: string | null;
  createdAt: Date;
};

const MEMORY_LIMIT = 50;

const globalForHistory = globalThis as unknown as {
  historyMemory: GenerationHistoryItem[] | undefined;
  historyFallbackWarned: boolean | undefined;
};

const historyMemory = globalForHistory.historyMemory ?? [];
globalForHistory.historyMemory = historyMemory;

function toStringArray(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function toHistoryItem(record: Generation): GenerationHistoryItem {
  return {
    id: record.id,
    prompt: record.prompt,
    size: record.size,
    count: record.count,
    imageUrls: toStringArray(record.imageUrls),
    status: record.status === "failed" ? "failed" : "success",
    errorMessage: record.errorMessage,
    createdAt: record.createdAt,
  };
}

function pushToMemory(item: GenerationHistoryItem) {
  historyMemory.unshift(item);
  if (historyMemory.length > MEMORY_LIMIT) {
    historyMemory.length = MEMORY_LIMIT;
  }
}

function warnFallbackOnce(reason: unknown) {
  if (globalForHistory.historyFallbackWarned) {
    return;
  }
  globalForHistory.historyFallbackWarned = true;
  console.warn(
    "Falling back to in-memory history store. Configure a persistent database in production.",
    reason,
  );
}

export async function saveSuccessfulGeneration(
  input: GenerateImageInput,
  images: string[],
): Promise<GenerationHistoryItem> {
  try {
    const record = await prisma.generation.create({
      data: {
        prompt: input.prompt,
        size: input.size,
        count: input.count,
        imageUrls: images,
        status: "success",
      },
    });
    return toHistoryItem(record);
  } catch (error) {
    warnFallbackOnce(error);
    const fallbackRecord: GenerationHistoryItem = {
      id: crypto.randomUUID(),
      prompt: input.prompt,
      size: input.size,
      count: input.count,
      imageUrls: images,
      status: "success",
      errorMessage: null,
      createdAt: new Date(),
    };
    pushToMemory(fallbackRecord);
    return fallbackRecord;
  }
}

export async function saveFailedGeneration(
  input: GenerateImageInput,
  errorMessage: string,
): Promise<GenerationHistoryItem> {
  try {
    const record = await prisma.generation.create({
      data: {
        prompt: input.prompt,
        size: input.size,
        count: input.count,
        imageUrls: [],
        status: "failed",
        errorMessage,
      },
    });
    return toHistoryItem(record);
  } catch (error) {
    warnFallbackOnce(error);
    const fallbackRecord: GenerationHistoryItem = {
      id: crypto.randomUUID(),
      prompt: input.prompt,
      size: input.size,
      count: input.count,
      imageUrls: [],
      status: "failed",
      errorMessage,
      createdAt: new Date(),
    };
    pushToMemory(fallbackRecord);
    return fallbackRecord;
  }
}

export async function getRecentHistory(limit: number): Promise<GenerationHistoryItem[]> {
  try {
    const records = await prisma.generation.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return records.map(toHistoryItem);
  } catch (error) {
    warnFallbackOnce(error);
    return historyMemory.slice(0, limit);
  }
}
