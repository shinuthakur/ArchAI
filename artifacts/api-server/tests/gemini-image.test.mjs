import assert from "node:assert/strict";
import { test } from "node:test";
import { generateGeminiImage, GeminiImageError } from "../src/services/geminiImage.ts";

test("Gemini elevation request returns generated image with its actual MIME type", async () => {
  process.env.GEMINI_API_KEY = "test-key-not-a-real-secret";
  const oldFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => {
      assert.match(String(url), /gemini-3\.1-flash-image:generateContent$/);
      assert.equal(options.headers["x-goog-api-key"], "test-key-not-a-real-secret");
      const request = JSON.parse(options.body);
      assert.equal(request.contents[0].parts[0].text, "A front elevation");
      assert.deepEqual(request.generationConfig.responseModalities, ["TEXT", "IMAGE"]);
      assert.equal(request.generationConfig.imageConfig.aspectRatio, "3:2");
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [
          { text: "A concept" },
          { inlineData: { mimeType: "image/webp", data: Buffer.from("image bytes").toString("base64") } },
        ] } }],
      }), { status: 200 });
    };
    const image = await generateGeminiImage("A front elevation");
    assert.equal(image.mimeType, "image/webp");
    assert.equal(image.buffer.toString(), "image bytes");
  } finally {
    globalThis.fetch = oldFetch;
    delete process.env.GEMINI_API_KEY;
  }
});

test("Gemini quota errors fail explicitly without a fabricated image", async () => {
  process.env.GEMINI_API_KEY = "test-key-not-a-real-secret";
  const oldFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("{}", { status: 429 });
    await assert.rejects(generateGeminiImage("A front elevation"), (error) =>
      error instanceof GeminiImageError && error.status === 429 && /quota/.test(error.message));
  } finally {
    globalThis.fetch = oldFetch;
    delete process.env.GEMINI_API_KEY;
  }
});