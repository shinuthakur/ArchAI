---
name: ArchAI Front Elevations
description: Durable rules for generating and presenting buildability-aware front facade concepts.
---

## Generation approach
Use generative image editing with the uploaded plot image as site context, plus exact frontage/depth, room program, region, climate, road side, and plot-scan observations. Generate several distinct directions rather than training a new CNN inside the product.

**Why:** A CNN trained on an unspecified house-image corpus would need a curated, licensed, plot-conditioned dataset and a separate training/serving pipeline. The existing image-generation integration can provide useful plot-specific concept studies immediately.

**How to apply:** Prompts must constrain structure, setbacks, parking/access, shading, service zones, and Indian construction plausibility. Label every result as a concept study requiring architect/engineer review; never present it as a permit or construction drawing.