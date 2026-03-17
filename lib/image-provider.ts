import OpenAI from "openai";

import type { GenerateImageInput } from "@/lib/validation";

let client: OpenAI | null = null;

function getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY が未設定です。");
  }

  if (!client) {
    client = new OpenAI({ apiKey });
  }

  return client;
}

export async function generateImages(input: GenerateImageInput): Promise<string[]> {
  const model = process.env.OPENAI_IMAGE_MODEL ?? "gpt-image-1";
  const openai = getClient();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);

  try {
    const response = await openai.images.generate(
      {
        model,
        prompt: input.prompt,
        size: input.size,
        n: input.count,
      },
      { signal: controller.signal },
    );

    const images = (response.data ?? [])
      .map((item) => {
        if (item.b64_json) {
          return `data:image/png;base64,${item.b64_json}`;
        }
        if (item.url) {
          return item.url;
        }
        return null;
      })
      .filter((url): url is string => Boolean(url));

    if (images.length === 0) {
      throw new Error("画像生成に成功しましたが、画像データが返されませんでした。");
    }

    return images;
  } finally {
    clearTimeout(timeout);
  }
}
