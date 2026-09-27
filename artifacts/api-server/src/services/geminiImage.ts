import fs from "node:fs/promises";

const MODEL = "gemini-3.1-flash-image";
const IMAGE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export class GeminiImageError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "GeminiImageError";
  }
}

type SourceImage = { path: string; mimeType: string };

export async function generateGeminiImage(
  prompt: string,
  source?: SourceImage,
): Promise<{ buffer: Buffer; mimeType: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new GeminiImageError(503, "Gemini image generation is not configured.");

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: prompt },
  ];
  if (source) {
    const mimeType = source.mimeType === "image/jpg" ? "image/jpeg" : source.mimeType;
    if (!["image/png", "image/jpeg", "image/webp"].includes(mimeType)) {
      throw new GeminiImageError(400, "The uploaded image format is not supported for generation.");
    }
    const data = await fs.readFile(source.path);
    parts.push({ inlineData: { mimeType, data: data.toString("base64") } });
  }

  let response: Response;
  try {
    response = await fetch(IMAGE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio: "3:2" },
        },
      }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch {
    throw new GeminiImageError(503, "Gemini image generation did not respond in time.");
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new GeminiImageError(429, "Gemini image quota is unavailable or rate-limited. This image model requires a paid Gemini API tier; check billing and quota for the key's Google AI Studio project, then retry.");
    }
    if (response.status === 401 || response.status === 403) {
      throw new GeminiImageError(response.status, "The Gemini API key cannot access image generation. Check its permissions and billing.");
    }
    if (response.status === 400) {
      throw new GeminiImageError(400, "Gemini rejected this image request. Check the plot image and try again.");
    }
    throw new GeminiImageError(response.status, "Gemini image generation is currently unavailable.");
  }

  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || !("candidates" in body) || !Array.isArray(body.candidates)) {
    throw new GeminiImageError(502, "Gemini returned an invalid image response.");
  }
  const candidates = body.candidates as Array<{ content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> } }>;
  const image = candidates.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.inlineData)
    .find((part) => part?.data && part?.mimeType?.startsWith("image/"));
  if (!image?.data || !image.mimeType || !["image/png", "image/jpeg", "image/webp"].includes(image.mimeType)) {
    throw new GeminiImageError(502, "Gemini returned no usable image for this elevation.");
  }
  const buffer = Buffer.from(image.data, "base64");
  if (!buffer.length) throw new GeminiImageError(502, "Gemini returned an empty image.");
  return { buffer, mimeType: image.mimeType };
}