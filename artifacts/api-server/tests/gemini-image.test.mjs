import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

test("uploaded plot image is sent as image input with its MIME type", async () => {
  process.env.GEMINI_API_KEY = "test-key-not-a-real-secret";
  const oldFetch = globalThis.fetch;
  const dir = await mkdtemp(join(tmpdir(), "gemini-image-test-"));
  const path = join(dir, "plot.webp");
  await writeFile(path, Buffer.from("test image bytes"));
  try {
    globalThis.fetch = async (_url, options) => {
      const parts = JSON.parse(options.body).contents[0].parts;
      assert.equal(parts[1].inlineData.mimeType, "image/webp");
      assert.equal(Buffer.from(parts[1].inlineData.data, "base64").toString(), "test image bytes");
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [
          { inlineData: { mimeType: "image/png", data: Buffer.from("result").toString("base64") } },
        ] } }],
      }), { status: 200 });
    };
    const image = await generateGeminiImage("Use this plot", { path, mimeType: "image/webp" });
    assert.equal(image.mimeType, "image/png");
  } finally {
    globalThis.fetch = oldFetch;
    delete process.env.GEMINI_API_KEY;
    await rm(dir, { recursive: true, force: true });
  }
});