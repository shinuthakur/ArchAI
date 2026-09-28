---
name: ArchAI AI provider verification
description: An environment-specific provider setup trap and how to handle it safely
---

Do not infer that Replit AI Integrations is usable merely because its proxy environment variables exist. Verify the provider with a live, non-sensitive request before treating AI features as working. If the service reports that it is not configured, do not mask the failure with a fabricated report.

**Why:** This workspace returned “Replit AI Integrations is not configured” despite having proxy variable names. Setup required a verification step, and the user chose the own-key route instead. A separate existing direct key had exhausted its credits; that is a temporary account state, not a code bug.

**How to apply:** Use the configured provider selected for this project, test it without viewing or logging credentials, and show explicit unavailable states when billing or authorization blocks requests. Never retry the integration setup after the user has chosen the direct-key flow.

Keep provider ownership separate: Gemini is for front-elevation images; GroqCloud handles plot-image scanning and the right-hand plot-analysis report; OpenAI remains for other text features such as BOQ and chat.

**Why:** The user initially chose Gemini only for front elevations and GroqCloud for plot scans. Later, after the OpenAI text-analysis key exhausted its credits, they explicitly approved switching plot analysis to GroqCloud while requiring the same panel output and leaving other features unchanged. A saved provider key alone does not prove a model can be called successfully.

**How to apply:** Keep the plot-analysis response contract and post-processing stable across providers; do not silently move BOQ, chat or elevation generation. Check a real generation with safe, limited usage and report quota/billing errors honestly instead of offering invented output.