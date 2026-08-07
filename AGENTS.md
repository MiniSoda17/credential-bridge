# credential-bridge monorepo

This repo has two subprojects. `cd` into the relevant one before running its
tools (Next.js/Jest/ESLint resolve from `frontend/`; Maven resolves from
`backend/`) — commands run from the repo root will not work correctly.

- `frontend/` — Next.js + TypeScript + React app. See `frontend/AGENTS.md`
  for Next.js-specific agent rules (that file is auto-maintained by
  `next dev`; don't hand-edit the generated block).
- `backend/` — Java + Spring Boot + Spring Security + Spring Data JPA +
  PostgreSQL API. See `backend/AGENTS.md` for backend-specific conventions.

## Local development

See the root `README.md` for how to run the full stack (Postgres, backend,
frontend) together via Docker Compose.
