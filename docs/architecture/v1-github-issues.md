# Credential Bridge v1 — GitHub issues

Paste this whole file into GitHub Copilot (or `@` it) and ask it to create
**one GitHub Issue per `## Card`**. Do not create issues for epic headings.

**Source of truth:** [`product-brief.md`](./product-brief.md) and
[`architecture.md`](./architecture.md). If a card and those docs disagree, the
docs win.

**v1 is a single-institution pilot.** Do not implement NIK/KYC, PSrE signing,
PDDikti, cryptographic verification, bulk SIS ingestion, equivalency mapping,
cross-border workflows, JWT/CORS, Kubernetes, or anything the brief marks
out of scope. `integrityHash` and `signedAt` are unused placeholder columns
only — never write them, never check them, never imply a record is verified
or signed.

**How to slice work:** every card is a vertical slice (API + UI + tests when
the user can see it). Do not split a card into “backend PR” then “frontend
PR”.

**Suggested labels:** `epic:E0` … `epic:E6`, `type:story`, `v1`.

**Suggested milestones:** one milestone per epic.

---

## Epic map

| Epic | User-facing outcome | Cards |
|---|---|---|
| **E0 Runnable local stack** | Operator can boot the app on a laptop | E0-1, E0-2 |
| **E1 Sign in** | A provisioned user can log in, stay in, log out, change password | E1-1, E1-2, E1-3 |
| **E2 Provision people** | ADMIN creates staff and student logins, recovers passwords, deletes empty students | E2-1, E2-2, E2-3 |
| **E3 Load credential records** | ADMIN uploads a PDF record, issues it, deletes mistakes | E3-1, E3-2 |
| **E4 Student portal** | A student sees and downloads their own issued records | E4-1, E4-2 |
| **E5 Admissions portal** | Admissions looks up a student at their institution and views issued records | E5-1, E5-2 |
| **E6 Deploy the pilot** | Operator can run the same app on one EC2 with RDS + S3 | E6-1, E6-2 |

### Suggested build order

```
E0-1 → E0-2 → E1-1 → E1-2
                       ↘ E1-3 → E2-1
                                ↘ E2-2 → E2-3
                                         ↘ E3-1 → E3-2 → E4-1 → E4-2
                                                              ↘ E5-1 → E5-2
         E3-1 → E6-1 → E6-2 (E6-2 also needs E0-2)
```

E4 and E5 can proceed in parallel after E3-2. E6-1 can start once E3-1 has
made object storage env-driven.

### v1 success criteria (from the brief) — coverage

- Pilot dataset loaded into the shared store → **E2 + E3**
- Student logs in and views their own records → **E1 + E4**
- Admissions looks up and views a student's record → **E1 + E5**
- Unused placeholder columns for future verification/signing → **E3-1**

---

## Card: E0-1 — Boot the backend against local Postgres

### Context
Epic **E0 — Runnable local stack**. Greenfield repo: there is no application
code yet. This card produces a Spring Boot API that starts, talks to Postgres
via Flyway, and answers a health check. Later cards add features on top of
this skeleton — do not build login, portals, or domain entities here.

See `docs/architecture/architecture.md` (Tech stack, Folder structure).

### Acceptance criteria
- [ ] `backend/` is a Java 21 Spring Boot app (Spring Web, Spring Data JPA, Spring Security placeholder/default, Flyway, Actuator, PostgreSQL driver)
- [ ] Package root is `com.credentialbridge.backend`
- [ ] `GET /actuator/health` returns 200 when the app and database are up
- [ ] Flyway is wired; JPA `ddl-auto` is `validate`; an initial no-op or baseline migration exists so the app boots against an empty database
- [ ] `docker-compose.yml` at the repo root runs a `postgres` service for local dev
- [ ] Backend reads DB connection settings from environment variables (so later pointing at RDS is a config change, not a code change)
- [ ] `backend/Dockerfile` is a multi-stage Maven → JRE image
- [ ] README documents how to start Postgres and run the backend locally (`docker compose up -d postgres`, then `./mvnw spring-boot:run` from `backend/`)
- [ ] `backend/AGENTS.md` notes: run Maven from `backend/` via `./mvnw`; tests will use Testcontainers; schema changes go through Flyway

### Out of scope
- Frontend, nginx, domain entities (`User`, `Student`, `CredentialRecord`, …)
- Login, sessions, or any `/api/**` business endpoints
- Amazon RDS, S3, EC2
- Testcontainers tests beyond whatever is needed to prove the app context loads (optional)

### Relevant files
- `backend/pom.xml`
- `backend/mvnw` (and wrapper files)
- `backend/Dockerfile`
- `backend/src/main/java/com/credentialbridge/backend/BackendApplication.java`
- `backend/src/main/resources/application.yml` (or `.properties`)
- `backend/src/main/resources/db/migration/V1__…sql` (baseline only)
- `backend/AGENTS.md`
- `docker-compose.yml`
- `README.md`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] A reviewer can clone, start Postgres, start the backend, and hit `/actuator/health`

---

## Card: E0-2 — Boot the frontend and serve the stack as one origin

### Context
Epic **E0 — Runnable local stack**. The product is one React app (not two
frontends) whose nginx container proxies `/api/*` to the backend so the
browser only ever sees one origin. Day-to-day frontend work uses Vite’s
dev-server proxy instead of nginx.

Depends on **E0-1**.

See `docs/architecture/architecture.md` (Tech stack, Folder structure —
`/frontend`).

### Acceptance criteria
- [ ] `frontend/` is a React + TypeScript Vite app
- [ ] Vite dev server proxies `/api` to the backend port; `npm run dev` from `frontend/` reaches `GET /api/actuator/health` or the backend health via the proxy (or documents hitting `/actuator/health` through a matching proxy rule — pick one and make it work)
- [ ] `frontend/nginx.conf` serves the built static assets and proxies `/api/*` to the backend container
- [ ] `frontend/Dockerfile` is multi-stage: `npm run build`, then nginx image with `nginx.conf`
- [ ] Root `docker-compose.yml` runs `frontend` + `backend` (+ existing `postgres`); the browser origin is the frontend container
- [ ] Folder skeleton exists: `src/portal/student/`, `src/portal/admissions/`, `src/admin/`, `src/shared/` — empty placeholders are fine
- [ ] README documents `cd frontend && npm install && npm run dev` and `docker compose up --build`
- [ ] A trivial home page renders so it is obvious the UI booted

### Out of scope
- Auth, routing by role, portal pages, design system
- CORS configuration (not needed — same origin)
- Production AWS hosting

### Relevant files
- `frontend/package.json`
- `frontend/vite.config.ts`
- `frontend/nginx.conf`
- `frontend/Dockerfile`
- `frontend/src/` (app shell + folder skeleton)
- `docker-compose.yml`
- `README.md`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] `npm run dev` and `docker compose up --build` both produce a reachable UI that can call the backend through the proxy

---

## Card: E1-1 — Log in, stay logged in, and log out

### Context
Epic **E1 — Sign in**. v1 has no self-registration and no IdP. ADMIN will
provision accounts later; this card needs a seeded ADMIN (and a seeded
`Institution`) so anyone can prove the session works. Session cookies over
the same origin — not JWT.

Depends on **E0-2**.

See `docs/architecture/architecture.md` (Data model — `Institution` +
`User`; API contract — `POST /api/auth/login`, `POST /api/auth/logout`,
`GET /api/me`; Auth approach).

### Acceptance criteria
- [ ] Flyway migrations create `institution` and `user` tables matching the architecture data model (`User.role` is `STUDENT | ADMISSIONS | ADMIN`; `institutionId` nullable; `studentId` nullable unique — column may exist now even if `student` table comes in E2)
- [ ] App startup (or a documented seed) creates one Institution and one ADMIN user with a known email/password for local dev
- [ ] `POST /api/auth/login` with valid credentials sets an `HttpSession` cookie and returns a safe user payload (never `passwordHash`)
- [ ] `POST /api/auth/login` with bad credentials returns 401 using `{ "error": { "code": string, "message": string } }`
- [ ] `POST /api/auth/logout` clears the session
- [ ] `GET /api/me` returns the current user + role when authenticated; 401 when not
- [ ] Spring Security uses the lambda DSL; `/api/auth/login` is public; other `/api/**` require authentication (except actuator health as needed for compose)
- [ ] Central `@ControllerAdvice` returns the error shape above for API errors
- [ ] Frontend login page; on success, session cookie is used on subsequent `fetch` calls (`credentials: 'include'`)
- [ ] Frontend auth context is backed by `GET /api/me`
- [ ] Logout control clears the session and returns the user to the login page
- [ ] Typed fetch wrapper lives under `frontend/src/shared/api/`
- [ ] Integration tests (Testcontainers Postgres + MockMvc/REST client) cover successful login, failed login, `/api/me` authenticated vs anonymous

### Out of scope
- Change-password (`E1-2`), role-gated portal chrome (`E1-3`)
- Creating users via API (that’s E2)
- JWT, OAuth, NIK/government ID, CORS
- Student or credential tables beyond what’s required for the `User.studentId` column

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/auth/` (`User`, repository, `AuthController`, `SecurityConfig`, login/logout/`me`)
- `backend/src/main/java/com/credentialbridge/backend/institution/`
- `backend/src/main/java/com/credentialbridge/backend/config/` (`PasswordEncoder`)
- `backend/src/main/resources/db/migration/`
- `backend/src/test/java/...` (auth integration tests)
- `frontend/src/shared/api/`
- `frontend/src/shared/auth/`
- `frontend/src/` login page / app routing entry

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Reviewer can log in as the seeded ADMIN in the browser, refresh, still be logged in, and log out

---

## Card: E1-2 — Change my own password

### Context
Epic **E1 — Sign in**. ADMIN sets an initial password when creating people
(E2). The account owner replaces it themselves. Forgotten passwords are
*not* self-serve — ADMIN resets them in E2-3.

Depends on **E1-1**.

See API contract: `POST /api/me/password`. Auth approach in
`architecture.md`.

### Acceptance criteria
- [ ] `POST /api/me/password` accepts current + new password; succeeds only when current password matches
- [ ] Wrong current password returns 401 (or 400) with the standard error shape; does not reveal whether the email exists beyond the already-authenticated session
- [ ] New password is stored as a hash; old password no longer works for login; new password does
- [ ] Unauthenticated callers get 401
- [ ] Frontend has a “change password” form available to any authenticated role
- [ ] Integration tests cover success, wrong current password, and unauthenticated

### Out of scope
- Forced password change on first login
- Password-reset email, `dateOfBirth` as a credential, or any self-serve recovery
- ADMIN setting someone else’s password (E2-3)

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/auth/`
- `frontend/src/shared/` (change-password page or modal)
- `backend/src/test/java/...`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes

---

## Card: E1-3 — Send each role to its own area of the app

### Context
Epic **E1 — Sign in**. One frontend, three roles. After login, a STUDENT,
ADMISSIONS, and ADMIN user should land in different areas and not be able
to browse another role’s routes in the UI. API authorization for those
areas is added in later epics; this card is the shell.

Depends on **E1-1**.

See Folder structure in `architecture.md`: `/portal/student`,
`/portal/admissions`, `/admin` (admin is an internal operator tool, not one
of the two product-brief portals).

### Acceptance criteria
- [ ] Authenticated routing: unauthenticated users hitting any in-app route go to login
- [ ] After login, `STUDENT` lands in the student area, `ADMISSIONS` in the admissions area, `ADMIN` in the admin area
- [ ] Visiting another role’s path shows a generic not-found or “no access” screen — do not render the other role’s chrome
- [ ] Placeholder home pages exist for each area (“Student portal”, “Admissions portal”, “Admin”) so later cards have a place to hang real pages
- [ ] Seed or fixture users exist (or documented SQL) for all three roles so the redirects can be demoed — STUDENT may wait until E2-2 if `Student` does not exist yet; in that case seed ADMIN + ADMISSIONS only and leave a TODO comment for the student landing path

### Out of scope
- Real student/admissions/admin features
- Fine-grained permissions beyond the three roles
- API-side authorization for student/record resources (E4/E5)

### Relevant files
- `frontend/src/portal/student/pages/`
- `frontend/src/portal/admissions/pages/`
- `frontend/src/admin/pages/`
- `frontend/src/shared/auth/`
- router setup under `frontend/src/`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Logging in as each available seeded role visibly lands in a different area

---

## Card: E2-1 — ADMIN creates admissions and admin staff

### Context
Epic **E2 — Operator provisions people**. There is no self-serve institution
onboarding. The operator (ADMIN) creates staff accounts and sets the
initial password. Staff belong to the ADMIN’s institution.

Depends on **E1-3**.

See API contract: `POST /api/admin/staff`. Auth approach in
`architecture.md`.

### Acceptance criteria
- [ ] `POST /api/admin/staff` (ADMIN only) creates a `User` with role `ADMISSIONS` or `ADMIN`, email, password hash, and `institutionId` set to the caller’s institution
- [ ] Non-ADMIN callers receive 403 (or 404 if you are already applying the “don’t leak existence” rule — 403 is acceptable here because the *route* is admin-only, not a per-resource hide)
- [ ] Duplicate email returns 409 with the standard error shape
- [ ] Response DTO never includes `passwordHash`
- [ ] Admin UI: form to create staff (email, initial password, role)
- [ ] Newly created staff can log in via the E1 login page and land in the right area
- [ ] Integration tests: ADMIN can create staff; ADMISSIONS/STUDENT/anonymous cannot; duplicate email conflicts

### Out of scope
- Creating students (E2-2)
- Listing/editing/deleting staff
- Multi-institution staff; inviting users by email

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/admin/`
- `backend/src/main/java/com/credentialbridge/backend/auth/` (User entity/repo)
- `frontend/src/admin/pages/` (create staff)
- `backend/src/test/java/...`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Reviewer can create an ADMISSIONS user in the admin UI and log in as them in another browser/session

---

## Card: E2-2 — ADMIN creates a student and their login together

### Context
Epic **E2 — Operator provisions people**. Student login accounts are created
with the `Student` row in the same call — no `register-student` flow, no
unclaimed students. `User.studentId` is unique (one login per student).

Depends on **E2-1** (admin API/UI patterns) and **E1-3**.

See Data model (`Student`, `User.studentId`) and `POST /api/admin/students`
in `architecture.md`.

### Acceptance criteria
- [ ] Flyway migration creates `student` (`id`, `institutionId`, `fullName`, `studentNumber`, `dateOfBirth`, `createdAt`) and enforces `user.student_id` unique FK
- [ ] `POST /api/admin/students` (ADMIN only) creates `Student` + `User` (role `STUDENT`, email, initial password, `studentId` set, `institutionId` null on the user as specified) in one transaction
- [ ] Student is attached to the ADMIN’s institution
- [ ] Duplicate email or duplicate `studentId` linkage returns 409
- [ ] Admin UI: form for full name, student number, date of birth, email, initial password
- [ ] New student can log in and land in the student area
- [ ] Integration tests cover the happy path, duplicate email, and non-ADMIN forbidden

### Out of scope
- Self-registration, claiming an account with date of birth
- Deleting students (E2-3)
- Credential records (E3)
- Government ID / NIK

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/student/` (entity + repo)
- `backend/src/main/java/com/credentialbridge/backend/admin/` (create-student controller/DTOs)
- `backend/src/main/resources/db/migration/`
- `frontend/src/admin/pages/`
- `backend/src/test/java/...`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Reviewer can create a student in admin UI, log in as that student, and see the student placeholder home

---

## Card: E2-3 — ADMIN recovers passwords and deletes students with no records

### Context
Epic **E2 — Operator provisions people**. Forgotten passwords are recovered
by ADMIN setting a new one — not email reset, not date of birth. Students
who were created by mistake and have no records can be deleted (User goes
with them). If records exist, deletion is blocked — records are handled in
E3.

Depends on **E2-2**.

See `POST /api/admin/users/{id}/password` and
`DELETE /api/admin/students/{id}` (`409` if the student still has records).

### Acceptance criteria
- [ ] `POST /api/admin/users/{id}/password` (ADMIN only) sets a new password hash on any user; that user can log in with the new password immediately
- [ ] `DELETE /api/admin/students/{id}` (ADMIN only) deletes the `Student` and linked `User` when the student has zero `CredentialRecord`s
- [ ] `DELETE` returns `409` when the student has any records (even if the records table is empty today, write the check so E3 does not have to invent it — if the table does not exist yet, the check can treat “no table/no rows” as zero records, but the 409 behavior must be tested once E3-1 lands; implement the query against `CredentialRecord` if the entity exists, otherwise skip 409 until E3-1 and add a follow-up test there)
- [ ] Admin UI: reset password on a user; delete-student action with a confirmation
- [ ] Integration tests: reset works; non-ADMIN cannot; delete succeeds with no records

### Out of scope
- Email-based reset, “forgot password” on the login page
- Deleting staff accounts
- `PATCH`/`PUT` on student profile (data-entry mistakes are delete-and-recreate)
- Deleting records (E3-2)

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/admin/`
- `frontend/src/admin/pages/`
- `backend/src/test/java/...`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes

---

## Card: E3-1 — ADMIN attaches a draft credential PDF to a student

### Context
Epic **E3 — Operator loads credential records**. This is the shared store
the brief’s success criteria talk about. v1 records are an opaque PDF plus
metadata — not course/grade line items. Files go to object storage (S3 in
AWS; S3-compatible MinIO locally) because container disks are not durable.
`integrityHash` and `signedAt` are created as **nullable unused columns**
and must not be written or displayed as if they meant anything.

Depends on **E2-2**.

See Data model (`CredentialRecord`), `POST /api/admin/students/{id}/records`
(`multipart/form-data`), File storage, and the brief’s “placeholders only”
rule.

### Acceptance criteria
- [ ] Flyway migration creates `credential_record` with: `id`, `studentId`, `institutionId` (issuer), `recordType` (`TRANSCRIPT | DEGREE_CERTIFICATE | OTHER`), `title`, `issueDate`, `fileUrl` (S3 key), `status` (`DRAFT | ISSUED`), nullable `integrityHash`, nullable `signedAt`, `createdAt`, `updatedAt`
- [ ] New records are created as `DRAFT`
- [ ] `integrityHash` and `signedAt` are never set by this endpoint (remain null)
- [ ] `POST /api/admin/students/{id}/records` (ADMIN only) accepts multipart metadata + PDF, uploads the object via the backend (frontend never talks to S3/MinIO directly), stores the object key in `fileUrl`
- [ ] Object storage endpoint/bucket/credentials come from environment variables
- [ ] `docker-compose.yml` includes a local MinIO (or equivalent S3-compatible) service for dev
- [ ] Admin UI: pick a student, upload PDF, set title / record type / issue date
- [ ] UI does **not** show “verified”, “signed”, “integrity hash”, or similar
- [ ] Integration tests: ADMIN can create a draft; non-ADMIN cannot; PDF lands in the bucket; hash/signed columns stay null
- [ ] `DELETE /api/admin/students/{id}` now returns 409 when records exist (complete the E2-3 check if it was deferred)

### Out of scope
- Issuing (`DRAFT` → `ISSUED`) and deleting records (E3-2)
- Presigned browser-to-S3 uploads
- Cryptographic hashing, signing, tamper-evidence checks
- Bulk CSV/SIS import, structured grade lines, pagination
- `PATCH`/`PUT` on records

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/credential/`
- `backend/src/main/java/com/credentialbridge/backend/admin/`
- `backend/src/main/java/com/credentialbridge/backend/config/` (S3 client bean)
- `backend/src/main/resources/db/migration/`
- `frontend/src/admin/`
- `docker-compose.yml` (MinIO)
- `backend/src/test/java/...`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Reviewer can upload a PDF in admin UI and see a DRAFT row; S3/MinIO contains the object; UI does not claim the file is verified or signed

---

## Card: E3-2 — ADMIN issues a record or deletes a data-entry mistake

### Context
Epic **E3 — Operator loads credential records**. Issuing is one-directional
(`DRAFT` → `ISSUED`). Mistakes are delete-and-recreate, not edit. Issued
records are what students and admissions will later be allowed to see.

Depends on **E3-1**.

See `POST /api/admin/records/{id}/issue` and
`DELETE /api/admin/records/{id}`.

### Acceptance criteria
- [ ] `POST /api/admin/records/{id}/issue` (ADMIN only) sets status to `ISSUED` when current status is `DRAFT`
- [ ] Issuing an already-`ISSUED` record returns 409 (or 400) — not a silent no-op that implies you can re-issue
- [ ] Issue does **not** write `integrityHash` or `signedAt`
- [ ] `DELETE /api/admin/records/{id}` (ADMIN only) deletes the DB row and the object in the bucket
- [ ] Admin UI: list a student’s records with status; “Issue” on drafts; “Delete” with confirmation
- [ ] Issued records still do not display as verified/signed
- [ ] Integration tests: issue happy path; cannot issue twice; delete removes DB + object; non-ADMIN cannot issue or delete

### Out of scope
- Editing metadata in place
- Un-issuing / reverting to `DRAFT`
- Student or admissions UI (E4, E5)
- Any verification or signing behavior

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/admin/`
- `backend/src/main/java/com/credentialbridge/backend/credential/`
- `frontend/src/admin/`
- `backend/src/test/java/...`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Reviewer can issue a draft and can delete a record; the file is gone from object storage after delete

---

## Card: E4-1 — Student sees their own issued records

### Context
Epic **E4 — Student portal**. First product-brief portal: a student logs in
and sees their official records. This card also implements the shared read
APIs (student profile + records list) with the full authorization matrix,
because admissions/admin will reuse them in E5. Security tests here matter
more than CRUD unit tests.

Depends on **E3-2** (need at least one ISSUED record to demo) and **E1-3**.

See `GET /api/students/{id}`, `GET /api/students/{id}/records`. STUDENT and
ADMISSIONS see `ISSUED` only; ADMIN also sees `DRAFT`. Unauthorized should
be **404 not 403** so IDs do not leak.

### Acceptance criteria
- [ ] `GET /api/students/{id}`: STUDENT only if `id` is themselves; ADMISSIONS/ADMIN only if the student is at their institution; otherwise 404
- [ ] `GET /api/students/{id}/records`: same ownership/institution rule; STUDENT/ADMISSIONS receive only `ISSUED`; ADMIN receives `DRAFT` and `ISSUED`
- [ ] Unauthenticated → 401
- [ ] Response DTOs never include unused verification fields in a way that implies they are live (omit from JSON, or always null with no “verified” label — omitting is better)
- [ ] Student portal dashboard lists the logged-in student’s issued records (title, type, issue date, status only if useful — do not show DRAFT)
- [ ] Empty state when the student has no issued records
- [ ] Integration tests (priority for v1):
  - [ ] Student A cannot fetch student B’s profile or records (404)
  - [ ] Admissions user cannot fetch a student from another institution (404) — seed a second institution in the test
  - [ ] Student/admissions lists omit DRAFT; admin list includes DRAFT
  - [ ] Student can fetch their own issued records (200)

### Out of scope
- Record detail and file download (E4-2)
- Admissions search UI (E5-1)
- Sharing links, public URLs, equivalency, verification badges

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/student/` (controllers + DTOs)
- `frontend/src/portal/student/pages/` (Dashboard)
- `frontend/src/portal/student/hooks/`
- `frontend/src/shared/api/`
- `backend/src/test/java/...` (authorization tests)

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Authorization tests above are present and passing — this is the v1 testing NFR

---

## Card: E4-2 — Student opens a record and downloads the PDF

### Context
Epic **E4 — Student portal**. Viewing the document is the point of the
portal. Download is authorized in the backend (stream or short-lived
presigned URL generated server-side). Unauthorized IDs still 404.

Depends on **E4-1**.

See `GET /api/records/{id}` and `GET /api/records/{id}/file`. Shared
record-detail view is allowed (`frontend/src/shared/components/`) because
admissions will see the same record the same way.

### Acceptance criteria
- [ ] `GET /api/records/{id}`: owner student, or ADMISSIONS/ADMIN at the issuing/student institution; STUDENT/ADMISSIONS only if `ISSUED`; ADMIN may see `DRAFT`; else 404
- [ ] `GET /api/records/{id}/file` uses the same authorization as detail; returns the PDF (or redirects to a backend-generated presigned URL)
- [ ] Frontend never holds long-lived S3 credentials
- [ ] Student record-detail page: metadata + download control
- [ ] Shared component is used if the admissions view will be identical
- [ ] UI still does not say the record is cryptographically verified or legally signed
- [ ] Integration tests: owner can download issued file; other student gets 404 on detail and file; admissions from another institution gets 404; student cannot fetch a DRAFT (404)

### Out of scope
- Admissions search (E5)
- Sharing with third parties, email send, watermarking
- Previewing non-PDF types (v1 is PDF)

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/credential/`
- `frontend/src/portal/student/pages/` (RecordDetail)
- `frontend/src/shared/components/`
- `backend/src/test/java/...`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Reviewer can click a record on the student dashboard and download the PDF that ADMIN uploaded

---

## Card: E5-1 — Admissions searches for a student at their institution

### Context
Epic **E5 — Admissions portal**. Second product-brief portal. v1 is one
pilot institution; search is name or student number, no pagination, no
global directory. Results must never include students from another
institution.

Depends on **E4-1** (students exist and read APIs/authz patterns exist).

See `GET /api/admissions/search?q=` — ADMISSIONS/ADMIN.

### Acceptance criteria
- [ ] `GET /api/admissions/search?q=` (ADMISSIONS/ADMIN) matches `fullName` and/or `studentNumber` within the caller’s institution only
- [ ] STUDENT callers cannot use this endpoint (403 or 404)
- [ ] Empty `q` returns an empty list (not the whole cohort) unless you explicitly document a “list all at my institution” behavior — prefer empty list to avoid accidental dumps
- [ ] No pagination (pilot scale)
- [ ] Admissions portal: search box + results list (name, student number)
- [ ] Clicking a result navigates to a student view route (placeholder page OK if E5-2 is not done; wire real data in E5-2)
- [ ] Integration tests: match within institution; a student in another institution with the same name does not appear; STUDENT forbidden

### Out of scope
- Cross-institution search, nationwide lookup, PDDikti
- Fuzzy/advanced filters, pagination
- Record detail (E5-2)

### Relevant files
- `backend/src/main/java/com/credentialbridge/backend/student/` (search on the student resource, per architecture)
- `frontend/src/portal/admissions/pages/`
- `frontend/src/portal/admissions/hooks/`
- `backend/src/test/java/...`

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Reviewer can search by student number as an ADMISSIONS user and see only same-institution hits

---

## Card: E5-2 — Admissions views a looked-up student’s issued records

### Context
Epic **E5 — Admissions portal**. Completes v1 success criterion 3: an
admissions user looks up and views a specific student’s record from the
same store. Reuse E4 read APIs and the shared record-detail component; do
not duplicate authorization logic. Admissions must not see `DRAFT` and
must not see verification/signing claims.

Depends on **E5-1** and **E4-2**.

### Acceptance criteria
- [ ] Admissions student page loads profile + issued records via existing `GET /api/students/{id}` and `GET /api/students/{id}/records`
- [ ] Record detail/download reuses shared UI and `GET /api/records/{id}` + `/file`
- [ ] DRAFT records are not visible to ADMISSIONS in this UI
- [ ] Guessing another institution’s student UUID shows the same empty/not-found treatment as the API (404) — no “access denied for record 123” copy
- [ ] ADMIN may use the same admissions search/view (API already allows ADMIN) or admin’s own student pages — either is fine; do not build a second admissions app
- [ ] UI copy is “official record on file” / similar — never “verified” or “signed”
- [ ] Add or extend an integration/UI-level check that an ADMISSIONS session can complete: search → open student → open record → download

### Out of scope
- Cryptographic verification UI (nice-to-have later)
- Equivalency / GPA mapping
- A second real receiving institution; overseas IDP workflows
- Audit log of who viewed a record

### Relevant files
- `frontend/src/portal/admissions/pages/`
- `frontend/src/shared/components/`
- `frontend/src/shared/api/`
- `backend/src/test/java/...` (only if a gap remains in E4 tests)

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] Reviewer can log in as ADMISSIONS, search, open a student, view metadata, and download the issued PDF

---

## Card: E6-1 — Point the app at RDS and S3 with env-only config

### Context
Epic **E6 — Deploy the pilot**. Local compose uses Postgres + MinIO.
Production uses Amazon RDS for PostgreSQL and Amazon S3 (Jakarta
`ap-southeast-3` assumed in the architecture, confirm before creating
resources). Switching must be environment variables, not code forks.

Depends on **E3-1** (object storage client already env-driven) and **E0-1**.

See Tech stack and the AWS region open question in `architecture.md`.

### Acceptance criteria
- [ ] Documented env vars for: DB URL/user/password, S3 endpoint (empty/default = AWS), region, bucket, access key/secret (or instance-profile notes), session cookie secure/HTTPS flags
- [ ] README or `docs/` runbook: local (compose Postgres + MinIO) vs production (RDS + S3) is a config change
- [ ] Backend does not assume MinIO URL in code; production S3 works with the AWS default endpoint
- [ ] `fileUrl` remains an object key (or documented equivalent) portable across MinIO and S3
- [ ] No application code change required to choose region beyond `AWS_REGION` (or equivalent)
- [ ] Health check still reflects DB connectivity (Actuator)

### Out of scope
- Creating the actual AWS account/resources in this card (can be E6-2)
- Load balancer, multi-AZ, auto-scaling, EKS, CloudFront
- UU PDP compliance program

### Relevant files
- `backend/src/main/resources/application.yml`
- `backend/src/main/java/com/credentialbridge/backend/config/`
- `README.md` and/or `docs/` deploy notes
- `.env.example` (no real secrets)

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] A reviewer can see exactly which env vars to set for RDS + S3 without reading source

---

## Card: E6-2 — Run frontend and backend on one EC2 with Docker Compose

### Context
Epic **E6 — Deploy the pilot**. v1 hosting is a single EC2 running the two
app containers. RDS and S3 stay managed outside the instance. No ALB,
autoscaling, or multi-AZ. Actuator health is what the operator (or a
simple check) polls.

Depends on **E6-1** and **E0-2**.

See Hosting/deploy in `architecture.md`.

### Acceptance criteria
- [ ] A production-oriented compose file (or compose overlay) runs `frontend` + `backend` only — no Postgres/MinIO containers on the instance
- [ ] Documented EC2 steps: install Docker, log in to pull images or build on box, set env vars, `docker compose up -d`, confirm nginx origin + `/api` proxy + `/actuator/health`
- [ ] Session cookies work over the single public origin (HTTPS recommended; document HTTP-only local/dev vs `Secure` cookies in prod)
- [ ] Images are the Dockerfiles from E0 (not a new packaging scheme)
- [ ] Explicitly documented non-goals: no ALB, no autoscaling, no EKS, no multi-instance

### Out of scope
- CI/CD pipeline beyond what’s needed to build the two images (a documented `docker build` is enough)
- Kubernetes, multi-AZ RDS, CloudFront
- Custom domain/TLS automation (manual nginx/Caddy/ALB TLS is OK to mention, not required to automate)
- Formal monitoring/alerting stack

### Relevant files
- `docker-compose.yml` and/or `docker-compose.prod.yml`
- `frontend/nginx.conf`
- `README.md` / `docs/` deploy runbook

### Definition of done
- [ ] Acceptance criteria met
- [ ] Tests pass
- [ ] Lint clean
- [ ] No unrelated changes
- [ ] An operator following the runbook can bring up both containers on one VM pointed at RDS + S3 and log in through the public origin

---

## Copilot: issue-creation instructions

Create **16 issues** (E0-1 … E6-2). For each:

1. **Title:** `[E{n}-{m}] {card title}` e.g. `[E1-1] Log in, stay logged in, and log out`
2. **Body:** copy Context, Acceptance criteria, Out of scope, Relevant files, Definition of done as markdown (keep the checkboxes)
3. **Labels:** `v1`, `type:story`, `epic:E{n}`
4. **Milestone:** epic name from the table above
5. In the body, add a **Depends on** line listing blocking card IDs from the build-order DAG

Do **not** file issues for nice-to-haves in the product brief (verification,
signing, NIK, PDDikti, bulk ingestion, equivalency, second institution,
governance). Those stay in the brief as later work.
