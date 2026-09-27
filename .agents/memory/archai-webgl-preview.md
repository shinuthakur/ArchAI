---
name: ArchAI WebGL previews
description: Environment-specific reliability constraint for interactive 3D plot views
---

Do not assume that typechecked Three.js content will appear in the user's preview. Keep a legible project-derived visual fallback for browsers without WebGL.

**Why:** An actual preview browser reported a disabled WebGL vendor/renderer and displayed a blank gray viewport despite the 3D component compiling and the API returning complete room data. A non-WebGL cutaway restored the flow.

**How to apply:** When changing the plot viewer, check a running browser after the change. Guard WebGL canvas creation, preserve an alternative view and make service overlays controllable without a GPU.