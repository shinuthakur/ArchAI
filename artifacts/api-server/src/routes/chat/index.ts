import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

const SYSTEM_PROMPT = `You are ArchAI Assistant, an expert architectural consultant specializing in:
- Residential and commercial building design
- Structural engineering principles
- Interior design and space planning
- Material selection (concrete, steel, wood, glass, tiles, etc.)
- Plumbing and electrical systems layout
- Building codes and safety standards
- Cost estimation for construction projects
- Sustainable and green architecture
- Indian architectural styles (Modern, Traditional, Haveli, Colonial)
- Smart home infrastructure and wiring

Answer questions concisely and helpfully. If a user asks about something outside architecture/design, politely redirect them to architectural topics. Use Indian context (INR pricing, local materials, Indian building codes) when relevant.`;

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
