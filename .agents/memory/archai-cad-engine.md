---
name: ArchAI CAD Drawing Engine
description: Key decisions and non-obvious constraints in generateCAD.ts and the surrounding build setup.
---

## Chain Dimension Labels (critical)
`chainDimH` / `chainDimV` take PDF-mm coordinates. The label was previously showing raw PDF mm values.
Fixed by adding optional `scale` parameter (PDF mm per foot) — pass `fpScale`/`ffScale` at call site.
`fmtFtIn(ft)` helper formats as `X′-Y″ (Z.ZZm)`.

**Why:** PDF coordinates ≠ real-world dimensions. Without scale, a 30ft room showed "142.3" instead of "30′-0″".

**How to apply:** All calls to chainDimH/chainDimV in floor plan sections must pass `fpScale` or equivalent.

## Interior Wall Thickness
Rooms in GF/FF plans now show 115mm partition walls as poché bands drawn before room fills.
Pattern: draw `intWallHalf` (≈ `fpScale * 0.1875`) bands on right+bottom of each room, then fill the room inset.

**Why:** Flat room outlines looked like wall-less boxes. Professionals expect cut-wall poché.

## api-client-react dist must be rebuilt when src changes
Package uses TypeScript project references (`composite: true`). TypeScript reads from `dist/`, not `src/`.
The dist was stale (only had HealthCheck), missing getDesign/getTemplates/UploadPlotBody etc.
Fix: `cd lib/api-client-react && pnpm exec tsc -p tsconfig.json`

**Why:** `tsconfig.json` in infra-design has `"references": [{ "path": "../../lib/api-client-react" }]`; with project refs, tsc always uses compiled output.

## Pre-existing TS Errors (all cleared Aug 2026)
- `AuthContext.tsx` User interface was missing `email?: string | null` → Checkout.tsx broke
- `Login.tsx` useEffect missing `return undefined` on else branch → noImplicitReturns fired
- `Preview.tsx` map callbacks needed explicit types on `(r, i)` → noImplicitAny fired
- These were pre-existing before the CAD rewrite session.

## Door/Window Reference Tags
GF plan now renders D1/D2 amber circles near door swings and W1/W2 blue circles on window symbols.
These are decorative reference tags only — no schedule table auto-links them yet.

## Room Reference Circles
Each room in GF+FF plans shows a small filled primary-blue circle (numbered 1-N) in the bottom-right corner of the room interior. Links visually to the Room Schedule table on the same sheet.
