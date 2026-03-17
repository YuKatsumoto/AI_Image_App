import { z } from "zod";

export const IMAGE_SIZES = ["1024x1024", "1536x1024", "1024x1536"] as const;

export const generateImageSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, "プロンプトは3文字以上で入力してください。")
    .max(1000, "プロンプトは1000文字以内で入力してください。"),
  size: z.enum(IMAGE_SIZES, {
    error: "画像サイズが不正です。",
  }),
  count: z
    .number()
    .int("枚数は整数で入力してください。")
    .min(1, "枚数は1以上を指定してください。")
    .max(4, "枚数は4以下を指定してください。"),
});

export type GenerateImageInput = z.infer<typeof generateImageSchema>;
