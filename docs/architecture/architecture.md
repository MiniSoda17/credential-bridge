# Architecture: Credential Bridge (v1)

Scope note: this covers only the v1 slice defined in
[`product-brief.md`](./product-brief.md) — a shared credential record store
with a student portal and an admissions portal, populated by hand for one
pilot dataset, with unused placeholder fields for future verification/signing.
It deliberately does **not** implement identity verification, automated
ingestion, cryptographic verification, or signing — those are stubbed as
schema fields only. `architecture-diagram.svg` in this folder depicts the
longer-term vision (NIK/KYC, PSrE e-signature, PDDikti, cross-border); treat
it as a roadmap illustration, not the v1 target.

## Tech stack

- **Frontend:** React + TypeScript, built with Vite. Built as its own Docker
  image: an nginx container serving the compiled static assets, one app with
  role-gated routes for the student portal and admissions portal rather than
  two separate frontends. nginx also proxies `/api/*` to the backend
  container, so the browser only ever sees one origin.
- **Backend:** Java + Spring Boot (Spring Web, Spring Security, Spring Data
  JPA), its own separate Docker image/container, handling both portals' APIs
  plus the manual data-entry/admin endpoints. Not reached directly by the
  browser — only via the frontend container's proxy.
- **Database:** PostgreSQL, accessed via Spring Data JPA; schema changes
  via Flyway migrations (`ddl-auto=validate` — entities must match a
  migration, not the other way around). Run as **Amazon RDS for PostgreSQL**
  rather than a self-managed Postgres container — handles backups and
  durability for real student data without extra ops work, which matters
  given there's a single operator (see product brief).
- **File storage:** Uploaded credential documents (the opaque `fileUrl`
  field — see Data model) are stored in **Amazon S3**, not on the
  container's local disk — container filesystems aren't durable across
  redeploys, and this is the one place v1 holds actual student documents.
  The backend generates presigned URLs (or streams through the API) rather
  than the frontend talking to S3 directly, keeping the authorization
  check in one place.
- **Hosting/deploy:** A single **EC2** instance running the frontend and
  backend containers via Docker Compose, packaged as Docker images from
  day one — appropriately simple for a single-institution pilot with no
  availability requirements yet. RDS and S3 are managed separately (not
  containers on the same instance). No load balancer, auto-scaling, or
  multi-AZ setup in v1 — explicitly deferred until there's a concrete
  reason to need it. Kubernetes (EKS) is the natural next step if
  multi-instance scaling or multi-environment orchestration ever becomes
  a real need — not before.
- **Auth:** Spring Security, session-cookie based (`HttpSession`). Because
  the frontend's nginx proxies API calls rather than the browser calling the
  backend container directly, the browser still only sees one origin, so
  this stays as simple as same-origin cookies — no CORS configuration, no
  token management. No external identity provider — out of scope per the
  brief.

**Open question — AWS region:** AWS has an Asia Pacific (Jakarta) region
(`ap-southeast-3`), which has the services this v1 actually deploys — EC2,
RDS, S3. Hosting there means Indonesian academic/personal data stays
in-country, which reads better if this is ever pitched to a government
official, versus e.g. Singapore (`ap-southeast-1`) which has a larger,
more mature service catalog and lower latency to more of the region but
keeps data outside Indonesia. This doc assumes Jakarta given the brief's
audience, but worth confirming deliberately rather than defaulting.

## Data model

```
Institution
  id, name, createdAt

Student
  id, institutionId -> Institution
  fullName, studentNumber, dateOfBirth
  createdAt

User
  id, email, passwordHash
  role: STUDENT | ADMISSIONS | ADMIN
  institutionId -> Institution (nullable; set for ADMISSIONS/ADMIN)
  studentId -> Student (nullable; set for STUDENT, one-to-one)
  createdAt

CredentialRecord
  id, studentId -> Student, institutionId -> Institution (issuer)
  recordType: TRANSCRIPT | DEGREE_CERTIFICATE | OTHER
  title, issueDate
  fileUrl (S3 object key/URL for the stored document — opaque file)
  status: DRAFT | ISSUED
  integrityHash   (nullable, unused in v1 — placeholder for future
                    tamper-evidence check)
  signedAt        (nullable, unused in v1 — placeholder for future signing)
  createdAt, updatedAt
```

Relationships: one `Institution` has many `Student`s and issues many
`CredentialRecord`s; one `Student` has many `CredentialRecord`s; one `User`
maps to one `Student` (student-role accounts, created together) or one
`Institution` (admissions/admin-role accounts).

`User.studentId` has a **unique constraint**, not just a foreign key — one
login per student. ADMIN creates the `Student` and its `User` in the same
call (see Auth approach); there is no unclaimed/`register-student` flow.

`integrityHash` and `signedAt` exist as columns now so the schema doesn't
need a breaking migration when verification/signing become real — but
nothing in v1 writes or checks them, and the UI should not imply they mean
anything yet.

`fileUrl` is deliberately opaque — an uploaded file (PDF) plus metadata,
not structured course/grade line items. This is faster to ship for v1;
revisit if "verification" ever needs to mean academic equivalency rather
than authenticity, since that would require structured data this schema
doesn't have.

No audit log table exists in v1 — considered and deliberately left out
rather than overlooked, to keep the schema minimal for a single-institution
pilot.

## API contract

Spring Boot REST controllers under `/api`:

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | anyone | Authenticate, establish session |
| POST | `/api/auth/logout` | authenticated | Clear session |
| POST | `/api/me/password` | authenticated | Change own password (current + new) |
| GET | `/api/me` | authenticated | Current user + role |
| GET | `/api/students/{id}` | self (STUDENT) or same-institution (ADMISSIONS/ADMIN) | Student profile |
| GET | `/api/students/{id}/records` | self or ADMISSIONS/ADMIN | List a student's credential records (`ISSUED` only for STUDENT/ADMISSIONS; ADMIN also sees `DRAFT`) |
| GET | `/api/records/{id}` | self (via student ownership) or ADMISSIONS/ADMIN | Record detail (`ISSUED` only for STUDENT/ADMISSIONS; ADMIN also sees `DRAFT`) |
| GET | `/api/records/{id}/file` | self or ADMISSIONS/ADMIN | Download underlying document |
| GET | `/api/admissions/search?q=` | ADMISSIONS/ADMIN | Look up a student by name/student number |
| POST | `/api/admin/staff` | ADMIN | Create an `ADMISSIONS` or `ADMIN` account, with ADMIN setting the initial password |
| POST | `/api/admin/students` | ADMIN | Create a student and their login (email + initial password) |
| POST | `/api/admin/users/{id}/password` | ADMIN | Set a new password on any account (forgotten-password recovery) |
| DELETE | `/api/admin/students/{id}` | ADMIN | Delete a student and its linked `User`; `409` if the student still has records |
| POST | `/api/admin/students/{id}/records` | ADMIN | Attach a credential record to a student (`multipart/form-data` — backend uploads to S3) |
| DELETE | `/api/admin/records/{id}` | ADMIN | Delete a credential record |
| POST | `/api/admin/records/{id}/issue` | ADMIN | Transition a record from `DRAFT` to `ISSUED` (one-directional) |
| GET | `/actuator/health` | infra only | Spring Boot Actuator health check, for the EC2/AWS deployment to poll |

Error shape: `{ "error": { "code": string, "message": string } }` with
standard HTTP status codes, returned via a `@ControllerAdvice` exception
handler. Requests for a record the caller isn't authorized to see should
return `404`, not `403` — returning `403` confirms a given ID exists, which
leaks information about other students' records.

No `PATCH`/`PUT` on students or records — data-entry mistakes are
delete-and-recreate. No bulk import and no pagination on
`admissions/search`; both are fine at pilot scale.

## Folder structure

```
/frontend                       React + TS source (Vite project)
  /src
    /portal/student/
      pages/                    route-level components (Dashboard, RecordDetail, ...)
      components/               UI pieces specific to the student portal
      hooks/                    data-fetching/state logic specific to this portal
    /portal/admissions/
      pages/
      components/
      hooks/
    /admin/                     kept outside /portal — this is an internal tool
                                 for the operator (ADMIN), not one of the two
                                 "portals" the product brief describes for
                                 students/admissions; see API contract for
                                 how much further ADMIN's responsibilities go
                                 (staff accounts, student/record lifecycle)
      pages/
      components/
    /shared/                    code with no single "owning" portal
      components/               e.g. a record-detail view, if it renders the
                                 same way for a student viewing their own
                                 record and admissions viewing someone else's
      api/                      typed fetch wrapper for the endpoints in the
                                 API contract table
      auth/                     "who's logged in, what's their role" context,
                                 built on GET /api/me
      types/                    shared TS types mirroring backend DTOs (see
                                 how those are organized in the backend
                                 section below)
  vite.config.ts                dev server proxies /api to the backend
  nginx.conf                    serves the built static assets; proxies
                                 /api/* to the backend container
  Dockerfile                    multi-stage: `npm run build`, then copy
                                 dist/ into an nginx image alongside nginx.conf

/backend
  /src/main/java/com/credentialbridge/backend
    /auth/                      Spring Security config, login/session/
                                 change-password, and the `User` entity +
                                 repository (`User` lives here, not in
                                 `institution/` — it's login identity, not
                                 an academic record)
    /institution/               Institution entity + repository only
    /student/                   Student entity, repository, and the
                                 controllers + DTOs that expose it
                                 (`GET /api/students/{id}`, records list,
                                 `GET /api/admissions/search`)
    /credential/                CredentialRecord entity, repository,
                                 service, and the controllers + DTOs that
                                 expose it (`GET /api/records/{id}`, file)
    /admin/                     data-entry controllers + DTOs (staff,
                                 students, records, password reset). Do not
                                 pre-split into `admin/staff/` etc. — split
                                 a package when a file hurts, not before
    /config/                    cross-cutting beans that don't belong to
                                 one resource — S3 client, `PasswordEncoder`
  /src/main/resources
    /db/migration/               Flyway migrations (V<n>__description.sql)
  /src/test/java/...
  Dockerfile                    multi-stage: Maven build, then copy the jar
                                 into a JRE image

docker-compose.yml               frontend + backend only (Postgres is RDS,
                                  not a local container, in the AWS
                                  deployment — see Tech stack); for local
                                  dev, a postgres service can still be added
                                  to this same file so it isn't required
docs/
```

During development, the frontend's own Vite dev server (with hot reload)
proxies API calls to the backend directly on its own port — nginx's proxy
config is only exercised in the built Docker image, not in day-to-day
frontend development. The backend connects to Postgres via a connection
string in an environment variable either way, so pointing it at a local
Docker Postgres for dev versus RDS in deployment is a config change, not a
code change.

DTOs live alongside the controllers that use them (in `student/`,
`credential/`, `admin/`) rather than in one shared top-level `dto/`
package. That keeps a resource's request/response surface next to the
entity, and stops a controller from returning a `User` entity directly and
accidentally serializing `passwordHash` into a JSON response.

## Auth approach

- Spring Security, session-based (`HttpSession` + cookie), configured via the
  lambda DSL (`authorizeHttpRequests`/`requestMatchers`).
- Single `role` field per user (`STUDENT`, `ADMISSIONS`, `ADMIN`) drives
  route access via `requestMatchers(...).hasRole(...)`. No fine-grained
  permissions system in v1 — three roles is enough for one pilot institution.
- `ADMIN` (you, as operator) is the only role that can create `Student`
  rows, student/staff logins, and `CredentialRecord`s, matching the brief's
  "manual/ad-hoc ingestion" decision — there's no self-serve institution
  onboarding flow and no self-serve student registration.
- Student **login accounts** are created with the `Student` row: ADMIN
  supplies email + an initial password (same pattern as staff). The student
  logs in and changes that password via `POST /api/me/password`. Forgotten
  passwords are recovered by ADMIN setting a new one, not by `dateOfBirth`
  or any other profile field doubling as a credential.
- No external identity provider or government ID integration — out of scope
  per the brief. Admin-provisioned passwords are a closed-cohort convenience,
  not identity verification.

## Non-functional requirements

- **Testing:** prioritize the security-sensitive boundary — role-gating and
  record-ownership checks (a student can't fetch another student's record;
  an admissions user can't see students outside their institution), via
  `@SpringBootTest` + `MockMvc` (or the equivalent REST test client) with
  Testcontainers for a real Postgres in integration tests. A handful of
  tests covering these paths matters more for v1 than broad unit-test
  coverage of CRUD logic.
- **Error handling:** consistent JSON error shape (above), centralized in a
  `@ControllerAdvice`; don't leak existence of records/students the caller
  isn't authorized to see (404 over 403, as above).
- **Logging:** basic structured request logging only — no audit trail table
  in v1 (see Data model).
- **Performance targets:** none — v1 has one institution and a small
  dataset. No caching, background jobs, or scaling work; explicitly
  deferred until there's a reason to need it.
