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

## Decisions

Resolved:

1. **Monolith.** Single Spring Boot backend service — no microservices split.
2. **Opaque documents.** A `CredentialRecord` is an uploaded file (PDF) plus
   metadata, not structured course/grade line items. Faster to ship for v1;
   revisit if future equivalency logic needs structured data.
3. **Docker → Docker Compose → Kubernetes.** Package as Docker images from
   day one; orchestrate the app containers with Docker Compose for local
   development and the pilot deployment (Postgres runs as RDS rather than a
   composed container once deployed — see Decisions #6/Tech stack); move to
   Kubernetes (EKS) only if/when there's an actual need for multi-instance
   scaling or multi-environment orchestration — not before.
4. **No audit logging in v1.** Removed from the data model below.

5. **Two containers, not one.** Frontend and backend are separate Docker
   images/containers (still one backend *service* — "monolith" here means no
   microservices split, not literally one container). The frontend container
   (nginx serving the Vite build) also proxies `/api/*` to the backend
   container, so the browser only ever talks to a single origin — this
   avoids CORS and cross-site-cookie complications while still keeping the
   two independently buildable/deployable. See Tech stack and Folder
   structure below for how this is wired up.
6. **Hosting: AWS.** See Tech stack below for the specific services proposed
   (EC2 + Docker Compose for compute, RDS for Postgres, S3 for uploaded
   documents) and the still-open region choice.
7. **Student account creation: admin-created record, student self-claims
   the login.** ADMIN creates the `Student` row (manual data entry, per
   Decision on ingestion), but does **not** set a password on the student's
   behalf. The student then self-registers by providing the `studentNumber`
   and `dateOfBirth` ADMIN already entered, plus their own choice of email
   and password — see API contract and Auth approach below for the exact
   flow. This means ADMIN never handles or sees a student's real password,
   at the cost of a fairly weak verification factor (date of birth isn't
   truly secret) — proportionate given identity verification is explicitly
   out of scope for v1, but worth being clear-eyed about with the pilot
   institution.

Still open — flagging rather than picking silently:

- **AWS region.** AWS has an Asia Pacific (Jakarta) region
  (`ap-southeast-3`), which supports everything this v1 needs — EC2, ECS,
  RDS, S3, ECR, ALB, VPC. Hosting there means Indonesian academic/personal
  data stays in-country, which reads better if this is ever pitched to a
  government official, versus e.g. Singapore (`ap-southeast-1`) which has a
  larger, more mature service catalog and lower latency to more of the
  region but keeps data outside Indonesia. This doc assumes Jakarta given
  the brief's audience, but worth confirming deliberately rather than
  defaulting.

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
- **File storage:** Uploaded credential documents (the opaque `fileUrl` —
  see Decisions) are stored in **Amazon S3**, not on the container's local
  disk — container filesystems aren't durable across redeploys, and this is
  the one place v1 holds actual student documents. The backend generates
  presigned URLs (or streams through the API) rather than the frontend
  talking to S3 directly, keeping the authorization check in one place.
- **Hosting/deploy:** A single **EC2** instance running the frontend and
  backend containers via Docker Compose — the most direct continuation of
  the Docker Compose decision above, and appropriately simple for a
  single-institution pilot with no availability requirements yet. RDS and
  S3 are managed separately (not containers on the same instance). No load
  balancer, auto-scaling, or multi-AZ setup in v1 — explicitly deferred
  until there's a concrete reason to need it; ECS/EKS remain the natural
  next step if that reason ever appears (see Decisions).
- **Auth:** Spring Security, session-cookie based (`HttpSession`). Because
  the frontend's nginx proxies API calls rather than the browser calling the
  backend container directly, the browser still only sees one origin, so
  this stays as simple as same-origin cookies — no CORS configuration, no
  token management. No external identity provider — out of scope per the
  brief.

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
  fileUrl (S3 object key/URL for the stored document — opaque file, see Decisions)
  status: DRAFT | ISSUED
  integrityHash   (nullable, unused in v1 — placeholder for future
                    tamper-evidence check)
  signedAt        (nullable, unused in v1 — placeholder for future signing)
  createdAt, updatedAt
```

Relationships: one `Institution` has many `Student`s and issues many
`CredentialRecord`s; one `Student` has many `CredentialRecord`s; one `User`
optionally maps to one `Student` (student-role accounts) or one
`Institution` (admissions/admin-role accounts).

`User.studentId` has a **unique constraint**, not just a foreign key — this
is what makes the self-claim flow (see Decisions, Auth approach) safe: it's
what stops a second person from successfully claiming a `Student` row that's
already been claimed, without needing a separate "claimed" flag. A `Student`
with no `User` row pointing at it yet is simply unclaimed.

`integrityHash` and `signedAt` exist as columns now so the schema doesn't
need a breaking migration when verification/signing become real — but
nothing in v1 writes or checks them, and the UI should not imply they mean
anything yet.

## API contract

Spring Boot REST controllers under `/api`:

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | anyone | Authenticate, establish session |
| POST | `/api/auth/logout` | authenticated | Clear session |
| POST | `/api/auth/register-student` | anyone | Claim an admin-created `Student` row (via `studentNumber` + `dateOfBirth`) and set up an email/password login for it |
| GET | `/api/me` | authenticated | Current user + role |
| GET | `/api/students/{id}` | self (STUDENT) or same-institution (ADMISSIONS/ADMIN) | Student profile |
| GET | `/api/students/{id}/records` | self or ADMISSIONS/ADMIN | List a student's credential records |
| GET | `/api/records/{id}` | self (via student ownership) or ADMISSIONS/ADMIN | Record detail |
| GET | `/api/records/{id}/file` | self or ADMISSIONS/ADMIN | Download underlying document |
| GET | `/api/admissions/search?q=` | ADMISSIONS/ADMIN | Look up a student by name/student number |
| POST | `/api/admin/students` | ADMIN | Manually create a student (data entry, no ingestion pipeline) |
| POST | `/api/admin/students/{id}/records` | ADMIN | Attach a credential record to a student |

Error shape: `{ "error": { "code": string, "message": string } }` with
standard HTTP status codes, returned via a `@ControllerAdvice` exception
handler. Requests for a record the caller isn't authorized to see should
return `404`, not `403` — returning `403` confirms a given ID exists, which
leaks information about other students' records.

`register-student` should return the same generic error (e.g. "invalid
student number or date of birth") whether the `studentNumber` doesn't exist,
the `dateOfBirth` doesn't match, or the `Student` row is already claimed —
distinguishing between those cases in the response would let someone probe
for valid student numbers.

## Folder structure

```
/frontend                       React + TS source (Vite project)
  /src
    /portal/student/            student-facing pages
    /portal/admissions/         admissions-facing pages
    /admin/                     manual data-entry UI
  vite.config.ts                dev server proxies /api to the backend
  nginx.conf                    serves the built static assets; proxies
                                 /api/* to the backend container
  Dockerfile                    multi-stage: `npm run build`, then copy
                                 dist/ into an nginx image alongside nginx.conf

/backend
  /src/main/java/com/credentialbridge/backend
    /auth/                      Spring Security config, login/session endpoints
    /institution/                Institution, Student entities + repositories
    /credential/                 CredentialRecord entity, repository, service
    /student/                   student-portal controllers
    /admissions/                admissions-portal controllers
    /admin/                     manual data-entry controllers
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

## Auth approach

- Spring Security, session-based (`HttpSession` + cookie), configured via the
  lambda DSL (`authorizeHttpRequests`/`requestMatchers`).
- Single `role` field per user (`STUDENT`, `ADMISSIONS`, `ADMIN`) drives
  route access via `requestMatchers(...).hasRole(...)`. No fine-grained
  permissions system in v1 — three roles is enough for one pilot institution.
- `ADMIN` (you, as operator) is the only role that can create `Student`
  rows and `CredentialRecord`s, matching the brief's "manual/ad-hoc
  ingestion" decision — there's no self-serve institution onboarding flow.
- Student **login accounts** are the one exception to "ADMIN creates
  everything": ADMIN creates the `Student` record with no password attached,
  and the student later calls `register-student` themselves, providing the
  `studentNumber` + `dateOfBirth` ADMIN already entered as proof of who they
  are, plus their own chosen email/password. This creates the `User` row and
  links it via `studentId`. ADMIN never sets or sees a student's password.
- No external identity provider or government ID integration — out of scope
  per the brief. (This claim flow is a lightweight stand-in, not a
  substitute for real identity verification if that's ever added.)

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
  in v1 (see Decisions).
- **Performance targets:** none — v1 has one institution and a small
  dataset. No caching, background jobs, or scaling work; explicitly
  deferred until there's a reason to need it.
