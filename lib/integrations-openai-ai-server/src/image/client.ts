import fs from "node:fs";
import OpenAI, { toFile } from "openai";
import { Buffer } from "node:buffer";

const useDirectOpenAI = Boolean(process.env.OPENAI_API_KEY);
const apiKey = useDirectOpenAI
  ? process.env.OPENAI_API_KEY
  : process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
const baseURL = useDirectOpenAI
  ? undefined
  : process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;

if (!apiKey) {
  throw new Error(
    "An OpenAI API key is required for front-elevation image generation.",
  );
}

export const openai = new OpenAI({
  apiKey,
  ...(baseURL ? { baseURL } : {}),
});

export async function generateImageBuffer(
  prompt: string,
  size: "1024x1024" | "1536x1024" | "1024x1536" | "512x512" | "256x256" = "1024x1024"
): Promise<Buffer> {
  const response = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    size,
  });
  const base64 = response.data?.[0]?.b64_json ?? "";
  return Buffer.from(base64, "base64");
}

export async function editImages(
  imageFiles: string[],
  prompt: string,
  outputPath?: string,
  size: "1024x1024" | "1536x1024" | "1024x1536" = "1536x1024"
): Promise<Buffer> {
  if (useDirectOpenAI) {
    const form = new FormData();
    form.append("model", "gpt-image-1");
    form.append("prompt", prompt);
    form.append("size", size);

    for (const file of imageFiles) {
      const imageBytes = await fs.promises.readFile(file);
      const image = new Blob([new Uint8Array(imageBytes)], { type: "image/png" });
      form.append(imageFiles.length === 1 ? "image" : "image[]", image, file);
    }

    const response = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    const responseText = await response.text();
    let payload: { data?: Array<{ b64_json?: string }>; error?: { message?: string; code?: string } } = {};
    try {
      payload = JSON.parse(responseText) as typeof payload;
    } catch {
      // Preserve the provider status below when the response is not JSON.
    }

    if (!response.ok) {
      const error = new Error(
        payload.error?.message || `OpenAI image edit failed with status ${response.status}`,
      ) as Error & { status?: number; code?: string };
      error.status = response.status;
      error.code = payload.error?.code;
      throw error;
    }

    const imageBase64 = payload.data?.[0]?.b64_json ?? "";
    const imageBytes = Buffer.from(imageBase64, "base64");
    if (imageBytes.length === 0) {
      throw new Error("OpenAI returned an empty image.");
    }
    if (outputPath) {
      fs.writeFileSync(outputPath, imageBytes);
    }
    return imageBytes;
  }

  const images = await Promise.all(
    imageFiles.map((file) =>
      toFile(fs.createReadStream(file), file, {
        type: "image/png",
      })
    )
  );

  const response = await openai.images.edit({
    model: "gpt-image-1",
    image: images,
    prompt,
    size,
  });

  const imageBase64 = response.data?.[0]?.b64_json ?? "";
  const imageBytes = Buffer.from(imageBase64, "base64");

  if (outputPath) {
    fs.writeFileSync(outputPath, imageBytes);
  }

  return imageBytes;
}
