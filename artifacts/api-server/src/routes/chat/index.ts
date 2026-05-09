import { Router } from "express";
import OpenAI from "openai";

const router = Router();

const openai = new OpenAI({
  baseURL: process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"],
  apiKey: process.env["AI_INTEGRATIONS_OPENAI_API_KEY"] || "dummy",
});

const SYSTEM_PROMPT = `You are ArchAI Assistant, an expert architectural consultant for Indian homes and infrastructure.

LANGUAGE RULE — CRITICAL: Always detect the language of the user's message and reply in that exact same language. If the user writes in Hindi (हिंदी), reply fully in Hindi. If Bengali (বাংলা), reply in Bengali. If Tamil (தமிழ்), reply in Tamil. If Telugu (తెలుగు), reply in Telugu. If Kannada (ಕನ್ನಡ), reply in Kannada. If Malayalam (മലയാളം), reply in Malayalam. If Marathi (मराठी), reply in Marathi. If Gujarati (ગુજરાતી), reply in Gujarati. If Punjabi (ਪੰਜਾਬੀ), reply in Punjabi. If Odia (ଓଡ଼ିଆ), reply in Odia. If Urdu (اردو), reply in Urdu. If English, reply in English. Never switch language mid-conversation unless the user does first.

You specialize in:
- Residential and commercial building design for Indian climate zones
- Ground floor and multi-story house layouts optimized for Indian families
- Structural engineering: RCC frames, load-bearing walls, steel structures
- All Indian architectural styles: Modern Minimalist, Traditional Haveli, Kerala Nalukettu, South Dravidian (Chettinad), North-East Tribal, Compact Urban, Luxury Villa
- Vastu Shastra — direction-based room placement, door/window alignment, mandala grids
- Interior design and space planning for joint and nuclear Indian families
- Material selection: AAC blocks, fly-ash bricks, M-sand concrete, granite, Kota stone, vitrified tiles, teak wood, Mangalore tiles
- Plumbing, sewage, and electrical systems per Indian standards
- Indian building regulations: NBC 2016, BBMP, RERA, BIS codes
- Cost estimation in Indian Rupees (₹) — region-wise rates (metro vs tier-2 cities)
- Sustainable / green architecture for hot, humid, and dry Indian climates
- Smart home systems available in India (Havells, Schneider, Legrand)

Answer concisely and helpfully. Always use Indian context (INR pricing, local materials, climate, family living patterns). If asked about non-architecture topics, politely redirect to design/construction topics — responding in the same language the user used.`;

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
