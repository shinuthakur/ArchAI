---
name: ArchAI AI provider verification
description: An environment-specific provider setup trap and how to handle it safely
---

Do not infer that Replit AI Integrations is usable merely because its proxy environment variables exist. Verify the provider with a live, non-sensitive request before treating AI features as working. If the service reports that it is not configured, do not mask the failure with a fabricated report.

**Why:** This workspace returned “Replit AI Integrations is not configured” despite having proxy variable names. Setup required a verification step, and the user chose the own-key route instead. A separate existing direct key had exhausted its credits; that is a temporary account state, not a code bug.

**How to apply:** Use the configured provider selected for this project, test it without viewing or logging credentials, and show explicit unavailable states when billing or authorization blocks requests. Never retry the integration setup after the user has chosen the direct-key flow.

Keep the provider choices separate: Gemini is the user's choice for front-elevation image generation, while OpenAI should remain configured for the other AI features.

**Why:** The user explicitly asked for an alternate image-capable key after the OpenAI account ran out of credits, not a migration of reports, chat, or plot analysis to Gemini. The Gemini image model is unavailable on the provider's free tier, so a saved key alone does not prove images can be generated.

**How to apply:** Change provider ownership only when requested. Check a real generation with safe, limited usage and report quota/billing errors honestly instead of offering invented images.