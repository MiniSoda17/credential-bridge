# backend agent rules

Java + Spring Boot 4.1 + Spring Security 7 + Spring Data JPA + PostgreSQL API.
Spring Boot 4 is a major version with real breaking changes from the 3.x
line most training data is familiar with — when in doubt, check the actual
Maven Central artifact/class names before assuming an API exists (several
test utilities, e.g. `TestRestTemplate`, moved packages/modules in 4.x).

## Running things

- Always use the wrapper, not a globally-installed `mvn`: `./mvnw <goal>`
  (run from `backend/`, not the repo root).
- Run the test suite: `./mvnw test`. Integration tests spin up a real
  PostgreSQL via Testcontainers, so Docker must be running.
- Run the app locally: start Postgres first (`docker compose up -d postgres`
  from the repo root), then `./mvnw spring-boot:run`.
- Build a jar: `./mvnw -DskipTests package`.

## Conventions

- Package root: `com.credentialbridge.backend`, organized by feature
  (`auth`, `credential`, ...) rather than by layer.
- Schema changes go through Flyway migrations in
  `src/main/resources/db/migration` (`V<n>__description.sql`); JPA's
  `ddl-auto` is set to `validate`, so entities must match a migration.
- Spring Security config uses the lambda DSL
  (`authorizeHttpRequests`/`requestMatchers`) — the old `.and()`/
  `antMatchers()` style is removed in Security 7 and won't compile.
- The API is stateless (JWT bearer tokens); session-based auth and CSRF
  protection are intentionally disabled for `/api/**` since there's no
  browser cookie session to protect.
