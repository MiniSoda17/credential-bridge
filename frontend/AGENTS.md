<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# frontend agent rules

Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4.
The app is a pure client calling the Spring Boot API directly from the
browser (see `src/lib/api/base-url.ts` and the backend's CORS config) —
there's no server actions / route handlers layer in front of it today.

## Running things

- Install deps: `npm install` (first time only).
- Env: copy `.env.example` to `.env.local` (first time only); it sets
  `NEXT_PUBLIC_API_URL` for the backend origin.
- Dev server: `npm run dev` — http://localhost:3000. Requires the backend
  running separately (see root `README.md`).
- Tests: `npm test` (`npm run test:watch` while iterating).
- Lint: `npm run lint`.
- Build: `npm run build`.

## Conventions

- Path alias `@/*` resolves to `src/*` (see `tsconfig.json`).
- API calls live in `src/lib/api/<domain>.ts` as plain async functions
  wrapping `fetch` — no data-fetching library yet (see Architecture
  direction below). They read the bearer token via
  `src/lib/auth/token.ts`, throw a descriptive `Error` on
  `!response.ok`, and return already-parsed, typed response bodies
  (types in `src/lib/api/types.ts`).
- Auth is a stateless JWT: the token lives in `localStorage`
  (`src/lib/auth/token.ts`), attached manually as an `Authorization: Bearer`
  header per request. There is no cookie/session and no middleware-based
  route protection yet.
- Components are named exports (not default), kebab-case filenames
  (`auth-status.tsx`), and only take `"use client"` when they actually need
  interactivity/state — plain pages/layouts stay server components.
- Tests are colocated next to the file under test (`foo.ts` + `foo.test.ts`),
  use Testing Library with accessible queries (`getByRole`, `getByLabelText`)
  over test IDs, and mock module dependencies with `jest.mock` rather than
  reaching into implementation details.
- Styling is Tailwind utility classes written directly in JSX; dark mode
  uses `dark:` variants driven by `prefers-color-scheme` (see
  `globals.css`), not a manual theme toggle.

## Visual design direction

The product is still visually minimal (grayscale, default Next.js starter
styling) — these are the target look-and-feel decisions to build toward,
distinct from the code-level architecture decisions below:

- **Tone: institutional & trustworthy.** This is a credential verification
  platform used by institutions, students, and employers — the UI should
  read as official and credible, not flashy or playful.
- **Inspiration: My eQuals + top Southeast Asian SaaS apps.** For structure
  and trust cues, look to [My eQuals](https://myequals.org) — the ANZ
  tertiary credentials platform this product mirrors in purpose (issuer /
  learner / verifier portals, tamper-evident verification UX). For visual
  polish, look to leading Southeast Asian consumer SaaS products (e.g.
  Grab, Shopee) — confident, well-considered color use and a modern,
  friendly UI, rather than a dated/dull government-portal look.
- **Accent color: TBD — placeholder, fill in once decided.** The UI is
  currently pure zinc grayscale with no accent color. Take a cue from the
  Grab/Shopee-style SEA SaaS references above: pick a bold, confident
  brand color and give it real presence (primary actions, active/focus
  states, "verified" status) rather than a barely-there accent — while
  keeping the base layout calm (zinc surfaces, generous whitespace) so it
  still reads as trustworthy rather than gaudy.
- **Typography: Geist Sans/Mono**, already wired up in
  `src/app/layout.tsx` — keep using it rather than introducing another
  typeface.
- **Theme: automatic, no manual toggle.** Light/dark is driven purely by
  `prefers-color-scheme` (see `globals.css`); don't add a theme switcher
  unless this decision changes.
- **Status badges/pills for credential states.** Represent
  `Credential.status` (`verified` / `pending` / `revoked`, see
  `src/lib/api/types.ts`) as a small colored badge/pill wherever a
  credential is listed, not just plain text — that's the primary
  "at a glance" signal in this product.

## Architecture direction

The app is still a single page — these are decisions for how the code
should grow, not things fully in place yet:

- **UI components: shadcn/ui.** When adding non-trivial UI (forms, tables,
  dialogs, etc.), install components via `npx shadcn@latest add <component>`
  into `src/components/ui/` rather than hand-rolling primitives like the
  inputs/buttons in the current `auth-status.tsx`. shadcn components are
  copied into the repo, not an opaque dependency — edit them freely to fit
  the design system instead of wrapping/overriding from outside.
- **Data fetching: TanStack Query.** As more than one view needs server
  data, wrap the plain functions in `src/lib/api/*` with
  `useQuery`/`useMutation` instead of the manual `useState`/`useEffect`
  pattern in `auth-status.tsx`. That component predates this decision and is
  a candidate for migration, not a pattern to copy for new code.
- **Folder structure: feature-based as it grows.** Keep `src/lib` for
  cross-cutting concerns (api client, auth, utils) and `src/components/ui`
  for shared shadcn primitives, but colocate feature-specific
  components/hooks with their route (e.g. `src/app/credentials/` for the
  credentials feature) rather than growing a flat `src/components` into an
  unstructured dumping ground.
