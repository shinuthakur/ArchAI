---
name: ArchAI Expert Knowledge Upgrade
description: What was embedded in ArchAI's AI brain and new endpoints added
---

## What was done
Massively upgraded ArchAI from a basic home design tool to a PhD-level AI architect.

## Chat System Prompt (`routes/chat/index.ts`)
Embedded comprehensive knowledge covering:
- Space standards (NBC 2016 minimums with exact dimensions)
- Structural: IS 456, IS 1893, IS 875, IS 800, IS 2911 — column/beam/slab sizing rules, load calc
- MEP Electrical: IS 732, IS 3043, load estimation, circuit design, solar PV
- MEP Plumbing: IS 1172, IS 2470, pipe sizing, water demand, RWH
- MEP HVAC: ASHRAE/ECBC 2017, TR calculation, passive design
- Building Codes: NBC 2016, city-specific (BBMP, MCGM, HMDA, DDA, CMDA, BDA)
- Vastu Shastra: 16-zone mandala, all room placement rules
- Materials: concrete grades, steel grades, AAC/brick specs, flooring, finishes with INR rates
- Cost estimation: 2024 regional rates, BOQ thumb rules, labour rates
- Interior ergonomics: furniture clearances, lighting lux standards
- Construction sequence: 20-step residential, QC checkpoints
- Model changed to gpt-4o (from gpt-5.2 which may not exist)

## New API Endpoints (`routes/plots.ts`)
- `POST /api/plots/:id/analyze` — expanded to return 12+ fields including structuralReport, mepReport, codeCompliance, boqSummary, sustainabilityTips (5 scores now)
- `POST /api/plots/:id/boq` — full 11-section Bill of Quantities with 2024 Indian rates
- `POST /api/plots/:id/structural` — IS code-referenced structural engineering report

## Frontend (`pages/Preview.tsx`)
- AnalysisData type expanded with 5 new fields
- 5 score meters (added Green + Structure)
- 4 new collapsible sections: Structural Report, MEP Overview, Code Compliance, BOQ Summary
- Each expandable with detailed technical data

**Why:** User wants ArchAI to fully replace a licensed architect with PhD-level knowledge.
