---
name: ArchAI Front Elevations
description: Durable rules for generating and presenting buildability-aware front facade concepts.
---

## Generation approach
Use generative image editing with the uploaded plot image as site context, plus exact frontage/depth, room program, region, climate, road side, and plot-scan observations. Generate several distinct directions rather than training a new CNN inside the product.

**Why:** A CNN trained on an unspecified house-image corpus would need a curated, licensed, plot-conditioned dataset and a separate training/serving pipeline. The existing image-generation integration can provide useful plot-specific concept studies immediately.

**How to apply:** Prompts must constrain structure, setbacks, parking/access, shading, service zones, and Indian construction plausibility. Present each result as a self-build facade option with a builder brief, materials, budget tier, and site checks; do not make users arrange an architect consultation. Keep statutory approval, measured site data, and structural/soil safety checks explicit because AI imagery cannot certify them.

## Provider fallback
When the built-in AI provider is unavailable, direct OpenAI image generation can use the securely stored `OPENAI_API_KEY`. Prefer the direct key when present and use native multipart fetch for image edits because the SDK transport can reset on image uploads in this runtime. Show a specific no-credit message when OpenAI returns HTTP 429/insufficient quota.

**Why:** The target users need a practical self-service facade decision without paying for an architect, but the product must still be honest about measurements, approvals, and structural safety. The built-in provider may also be unavailable without an account upgrade.

**How to apply:** Keep the page focused on actionable choices and local contractor execution. Do not label facade options as permit or stamped drawings, and do not hide the remaining site checks behind a generic architect referral.

## Jurisdiction chain
South Indian recommendations use the hierarchy Project → Location → State → District → Local Authority → Applicable Regulations → Planning Constraints → AI Design Recommendations.

**Why:** State-level style labels alone cannot distinguish a Kerala Panchayat from a Municipality, or a Karnataka municipal site from a BDA/BMRDA planning area. The authority family changes the permission path, while local numeric setbacks and FAR/FSI values must not be guessed.

**How to apply:** Carry the hierarchy into upload metadata, design responses, analysis prompts, and facade prompts. Use state-specific vocabulary and regulation families as context, but require the current local authority schedule for exact setbacks, coverage, height, parking, and approval numbers.