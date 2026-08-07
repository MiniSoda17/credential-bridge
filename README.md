# credential-bridge

Centralised academic credential verification platform for Indonesia and Southeast Asia.

## Stack

- `frontend/` — Next.js + TypeScript + React
- `backend/` — Java + Spring Boot + Spring Security + Spring Data JPA + PostgreSQL

## Running locally

1. Start Postgres and the backend API:

   ```bash
   docker compose up -d
   ```

   The API is then available at `http://localhost:8080` (health check at
   `/actuator/health`). To run the backend outside Docker instead (e.g. for
   debugging), start just `postgres` (`docker compose up -d postgres`) and
   run `./mvnw spring-boot:run` from `backend/`.

2. In another terminal, start the frontend dev server:

   ```bash
   cd frontend
   cp .env.example .env.local  # first time only
   npm install                 # first time only
   npm run dev
   ```

   The app is then available at `http://localhost:3000`.

## Tests

- Frontend: `cd frontend && npm test`
- Backend: `cd backend && ./mvnw test` (spins up a real PostgreSQL via
  Testcontainers, so Docker must be running)

## Documentation

- [High-Level Design (HLD)](docs/architecture/hld.md)
