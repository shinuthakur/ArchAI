---
name: ArchAI CAD Report Boundaries
description: Non-obvious interpretation choices for template geometry and engineering claims in the CAD export.
---

Treat the CAD export as a project-specific drafting and coordination concept, not an engineered drawing set. Label unavailable site, opening, structural, MEP and cost inputs instead of filling them with defaults from example drawings.

**Why:** The historical chapter gives drawing conventions, not the project's survey, code basis or engineering approval. Convincing but invented dimensions and specifications could be mistaken for buildable instructions.

**How to apply:** Derive room layouts, schedules and metric conversions from supplied coordinates; identify all other specifications as unverified inputs or prerequisites.

Keep the full drawing-set structure in demonstration exports even when project inputs are sparse: render known geometry as clear diagrams, give each missing design parameter a specific TBD/completion item, and avoid replacing entire sheets with a generic professional-referral message. A visually complete prototype is not a construction-ready drawing.

**Why:** The user wants testers to see how project context becomes a coordinated drawing package, without empty pages or repeated refusals. Invented heights, setbacks, openings, columns, routes or approvals would make that demonstration unsafe.

**How to apply:** Show dynamic drawings for supplied coordinates and labelled schematic/NTS coordination views elsewhere; mark the exact missing site, architectural and engineering inputs on the relevant sheet. Retain a clear non-permit/non-construction status until those inputs and checks exist.

Interpret explicit ground/first-floor room labels as level-separated zones. Do not reject every overlap in a template: some are intentional concept zones and some occupy different floors. Flag same-level overlaps for review rather than treating the areas as a verified built-up quantity.

**Why:** Existing templates include two-storey layouts, open courtyards and overlapping concept zones; blanket overlap rejection silently breaks legitimate project exports.

**How to apply:** Keep floor-specific plans separate, preserve floor labels in schedules, and avoid claiming total room area equals footprint or coverage.

Treat setback fitting as an explicit opt-in transformation of schematic room zones, and keep a deliberate preliminary-download path for unresolved validation errors.

**Why:** The stock concept template can occupy the entire plot, so supplied setbacks conflict with its coordinates. Automatically shrinking rooms would misrepresent user-edited dimensions; entirely blocking export would also prevent people from reviewing a clearly flagged concept drawing.

**How to apply:** Preserve original room geometry by default, report the exact setback/overlap conflict, and only scale when the user explicitly chooses schematic fitting. A report with unresolved errors must be unmistakably marked preliminary and require a separate download action.

Keep the PDF's illustrative budget consistent with the project's existing plot-area cost model, not dependent on an optional AI BOQ. Never represent its category percentages as measured construction quantities or current local quotations.

**Why:** A missing AI analysis previously made the PDF say cost was unavailable even when the app already calculated a budget. Older fallback BOQ items also suggested unverified material amounts and dated market rates.

**How to apply:** Use the project cost estimate when available; for demonstration exports without one, use the same disclosed illustrative pricing basis. Label the result preliminary and leave measured BOQ take-offs to verified plans and local rates.