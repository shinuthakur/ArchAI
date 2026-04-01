# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── infra-design/       # React + Vite frontend (Smart Infrastructure Design Tool)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## Application: Smart Infrastructure Design Tool

AI-powered home plot design tool for the Indian market. Users upload a plot image and get AI-generated floor plans with 3D visualization, wiring paths, and plumbing routes.

### Features
- **Home page**: Hero, value proposition, 3-tier pricing (Free / Basic ₹999 / Premium ₹2499)
- **Upload page**: Drag-and-drop plot image upload, plot dimensions, style, tier selection (5 styles with grouped options)
- **Preview page**: Interactive Three.js 3D viewer with rooms, wiring (yellow), plumbing (blue), floor plan mode
- **Design templates**: 13 templates across 5 styles (modern, modern_minimalist, traditional_indian, traditional_haveli, compact_urban) covering 1-story & 2-story configurations
- **New Indian Home Models**: Modern Minimalist 1&2 story, Traditional Haveli 1&2 story (with Chowk/Zenana/Jharokha), Compact Urban 1&2 story
- **Infrastructure recommendations**: Electrical circuits, plumbing, smart home (premium), solar (premium)
- **Cost estimation**: INR-based rough cost breakdown (shown for basic/premium tiers)
- **Watermark**: Free tier gets watermark overlay on 3D view
- **Nearby vendors** (mock), material breakdown: premium tier only

### Authentication (Phone OTP)
- **Phone OTP login**: Users enter Indian mobile (+91) number, receive 6-digit OTP
- **Dev mode**: OTP shown on screen in development (no SMS service needed)
- **JWT tokens**: 30-day expiry, stored in localStorage
- **New user flow**: Name collection step for first-time users
- **Routes**: POST /api/auth/send-otp, POST /api/auth/verify-otp, GET /api/auth/me
- **DB**: users table with phone (unique), name columns

### AI Chatbot (ArchAI Assistant)
- **Floating chatbot**: Bottom-right chat button with animated panel
- **Architecture focus**: GPT-5.2 model with Indian architecture system prompt
- **Streaming responses**: SSE streaming via POST /api/chat/message
- **Suggested questions**: Pre-loaded relevant architecture questions
- **Context**: Vastu, Indian building codes, material pricing in INR

### Cart & Checkout
- **Global CartContext**: Persistent cart state across all pages
- **Cart drawer**: Slide-in drawer with item management, quantity controls
- **Checkout page**: Delivery info form, payment method (UPI/Card/COD), order summary
- **Free delivery**: Above ₹5,000 order value
- **Navbar cart icon**: Badge showing item count

### Frontend Libraries
- React + Vite + TypeScript
- Three.js via `@react-three/fiber` and `@react-three/drei`
- Framer Motion for animations
- Wouter for routing
- TanStack React Query
- React Dropzone
- Lucide React icons
- Tailwind CSS v4

### Backend Routes (api-server)
- `POST /api/plots/upload` — multipart file upload with plot metadata
- `GET /api/plots/:uploadId/design` — get design recommendations for uploaded plot
- `GET /api/templates` — list design templates (filter by style, plotSize)
- Template matching logic in `artifacts/api-server/src/data/templates.ts`
- In-memory store for uploads (demo MVP — production would use object storage + DB)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts`, `src/routes/plots.ts`, `src/routes/templates.ts`
- Data: `src/data/templates.ts` — all design templates, infrastructure recommendation logic, cost estimation
- Depends on: `@workspace/db`, `@workspace/api-zod`, `multer`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.mjs`)

### `artifacts/infra-design` (`@workspace/infra-design`)

React + Vite frontend for the smart infrastructure design tool.

- Pages: `Home.tsx`, `Upload.tsx`, `Preview.tsx`
- Components: `Navbar.tsx`, `ThreeScene.tsx` (Three.js 3D viewer)
- Hooks: `use-infra-api.ts` (wraps generated React Query hooks)
- Routing: Wouter with base URL from `import.meta.env.BASE_URL`

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. No schema defined (MVP uses in-memory stores).

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI 3.1 spec with all routes. Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec.

### `scripts` (`@workspace/scripts`)

Utility scripts package.
