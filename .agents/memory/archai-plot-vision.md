---
name: ArchAI Plot Vision
description: Durable rules for reliable plot-image analysis and dimension extraction.
---

## Measurement trust rule
The vision model must return null dimensions unless they are supported by visible evidence such as a written dimension, scale bar, survey reference, or known object. Proportional estimates from raw pixels are not safe for auto-filling the design form.

**Why:** A plausible but uncalibrated dimension can produce an incorrect floor plan, structural layout, BOQ, and CAD output.

**How to apply:** Keep dimension confidence/basis separate from overall image confidence. Only auto-fill plot dimensions when the measurement basis is explicit and high-confidence; otherwise show the observation as a manual verification prompt.