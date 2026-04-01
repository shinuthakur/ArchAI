import { Router } from "express";
import OpenAI from "openai";

const router = Router();

const openai = new OpenAI({
  baseURL: process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"],
  apiKey: process.env["AI_INTEGRATIONS_OPENAI_API_KEY"] || "dummy",
});

const SYSTEM_PROMPT = `You are ArchAI Assistant, an expert architectural consultant for Indian homes. You specialize in:
- Residential and commercial building design for Indian climate
- One-story (ground floor) and two-story house layouts
- Structural engineering: RCC, load-bearing, and steel frame construction
- Indian architectural styles: Modern Minimalist, Traditional Haveli, Compact Urban
- Vastu Shastra principles and compliant floor plans
- Interior design and space planning for Indian families
- Material selection: AAC blocks, bricks, concrete, granite, marble, vitrified tiles
- Plumbing and electrical systems for Indian homes
- Indian building codes (NBC), BBMP, RERA guidelines
- Cost estimation in Indian Rupees (₹)
- Sustainable and green architecture for Indian climate
- Smart home systems suitable for India

Answer concisely and helpfully. Use Indian context (INR pricing, local materials, climate considerations, family living patterns). If asked about non-architecture topics, politely redirect to architectural/design topics.`;

router.post("/message", async (req, res) => {
  try {
    const { messages } = req.body as {
      messages: Array<{ role: "user" | "assistant"; content: string }>;
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages are required" });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages,
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      return res.status(500).json({ error: "Chat failed" });
    }
    res.write(`data: ${JSON.stringify({ error: "Stream failed" })}\n\n`);
    res.end();
  }
});

export default router;
