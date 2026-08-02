# High-Level Design: Indonesia–Australia Academic Credential Verification Platform

**Status:** Draft for pilot scoping
**Owner:** Isaac Arli
**Last updated:** August 2026

---

## 1. Introduction / Purpose

### 1.1 Problem statement and scope

Indonesian and Australian universities running dual-degree and exchange partnerships (e.g. 2+2 programs) currently exchange transcripts and diplomas manually — registrar-to-registrar email/PDF forwarding, with credit equivalency reviewed by hand. No shared digital system exists for issuing, sharing, or verifying academic credentials across this corridor.

Indonesia's domestic diploma digitization ("Ijazah Digital Nasional," operated by Peruri under Permendikbud Ristek No. 50/2024) is live and expanding, but scoped to domestic verification — PDDikti integration and Indonesian employer/QR-based checks. It does not address how a foreign admissions office (e.g. University of Melbourne) receives, trusts, and verifies an Indonesian credential.

**In scope (v1):** a system that ingests verified Indonesian academic records, applies Indonesia's legal identity/signing infrastructure, and exposes (a) a self-service portal for students and (b) a verification tool for one pilot Australian receiving institution.

**Out of scope (v1):** a national multi-university network; competing with Peruri's domestic system; support for all Indonesian universities or destinations beyond Australia; historical (pre-2003/2004) graduate records; a fully productized commercial platform.

### 1.2 Goals and non-goals

**Goals**
- Digitize and legally validate credential issuance for one pilot partnership.
- Provide self-service student access (view, download, share).
- Provide near-instant, trustworthy verification for the receiving institution, replacing manual email/PDF exchange.
- Keep the build scoped to what a small team can realistically ship and operate.

**Non-goals**
- Multi-university, multi-country network effects (a MyEquals/Parchment-scale system).
- Custom cryptography, signature infrastructure, or a competing national registry.
- High-throughput, high-availability infrastructure sized for national scale.

### 1.3 Assumptions and constraints

- Pilot volume is small (low hundreds of students/year per partnership), not thousands.
- The pilot university can provide student record data via export or manual upload; a live SIS API integration is not assumed for v1.
- PDDikti API access for a private operator is unconfirmed and may require a formal government relationship — treated as a stretch integration, not a hard dependency for v1.
- A PSrE-certified signing provider (e.g. Peruri) and an Indonesian KYC/NIK verification vendor are third-party dependencies, not built in-house.
- Team size is assumed to be small (1–4 engineers); architecture choices favor simplicity and managed services over custom infrastructure.
- Regulatory environment (UU PDP, UU ITE, PSrE requirements) is treated as fixed constraints, not negotiable.

---

## 2. System Architecture Overview

### 2.1 High-level architecture diagram

```
Indonesian university (registrar / SIS)
        |
        v
Data ingestion layer  [BUILD]
        |
   -----+------------------------
   |            |               |
   v            v               v
NIK/KYC     PSrE e-signature  PDDikti check
check       (e.g. Peruri)     (national registry)
[BUILD]     [LEVERAGE]        [LEVERAGE, stretch]
   |            |               |
   -----+------------------------
        |
        v
Verified credential record (system of record)  [BUILD]
        |
   -----+-----
   |         |
   v         v
Student    Verification
portal     portal
[BUILD]    [BUILD]
   |         |
   v         v
Student   Receiving institution
(graduate) (Australian university / IDP)
```

### 2.2 Technology stack choices and rationale

| Layer | Choice | Rationale |
|---|---|---|
| Backend API | A single modular monolith (e.g. Node.js/TypeScript or Python) rather than microservices | Pilot scale doesn't justify microservice operational overhead; a modular monolith keeps deployment and debugging simple while still separating concerns internally |
| Database | Managed relational database (e.g. PostgreSQL) | Credential records are structured, relational (student, university, document, signature, audit log) and need transactional integrity — no NoSQL requirement at this scale |
| Document storage | Managed object storage (e.g. S3-compatible) with signed URLs | Simple, durable, cheap at low volume; avoids building custom file infrastructure |
| Frontend (student + admin portals) | Server-rendered or lightweight SPA framework, localized for Bahasa Indonesia | Prioritize speed of development and easy localization over architectural sophistication |
| Signing integration | Peruri (or alternate PSrE-certified CA) API/SDK | Legal validity requires a licensed CA — not something to build |
| Identity/KYC | Third-party Indonesian KYC provider with Dukcapil access | NIK verification requires government-linked identity infrastructure not available to build independently |
| Hosting | A single managed cloud provider (region chosen for Indonesian data-residency compliance) | Avoids multi-cloud complexity; region choice driven by UU PDP data-residency considerations, to be confirmed with legal counsel |

---

## 3. Component Design

### 3.1 Major modules/services and responsibilities

| Component | Responsibility |
|---|---|
| Ingestion service | Accepts registrar-provided data (file upload or manual entry for v1), validates and normalizes it into the internal schema |
| Identity service | Orchestrates NIK/KYC verification calls to the third-party provider; issues authenticated student sessions |
| Signing service | Packages a normalized record, calls the PSrE-certified CA to apply a legal signature, stores the signed artifact |
| Registry cross-check service (stretch) | Where available, checks/reports issued credentials against PDDikti |
| Credential record service | System of record: credential metadata, status (issued/revoked/reissued), audit trail |
| Student portal | Authenticated UI for students to view, download, and generate share links for their own credentials |
| Verification portal | Public-facing UI/API for receiving institutions to confirm authenticity via link, PIN, or QR |
| Admin/registrar tool | Internal tool for issuing, correcting, and revoking credentials for the pilot university |

### 3.2 Interfaces between components

- **Ingestion → Identity/Signing:** internal REST/RPC calls within the monolith; no external contract needed at pilot scale.
- **Signing service → PSrE CA:** external API/SDK call per the CA's published contract (request: document + metadata; response: signed artifact + certificate reference).
- **Identity service → KYC vendor:** external API call (request: NIK + supporting identity data; response: verification result).
- **Credential record service → Registry cross-check:** external API call where PDDikti access is available; designed as optional/best-effort, not a blocking dependency.
- **Student portal / Verification portal → Credential record service:** internal REST API (read-mostly for verification portal; read/write for student portal share-link generation).

### 3.3 Data flow between components

1. Registrar submits student record data → Ingestion service normalizes it.
2. Ingestion service triggers Identity service to verify the student's NIK.
3. Once identity is confirmed, Signing service produces a legally signed document via the PSrE CA.
4. Credential record service stores the signed document reference, metadata, and status; optionally reports to PDDikti.
5. Student authenticates via the Identity service and accesses the Student portal to view/download or generate a verification link.
6. The receiving institution accesses the Verification portal via that link to confirm authenticity directly against the Credential record service.

---

## 4. Data Design

### 4.1 Database/storage choices

- **Relational database (PostgreSQL or equivalent):** stores structured entities — students, universities, credentials, signature references, verification/audit events. Chosen over NoSQL because relationships (student↔credential↔university↔verification event) and transactional consistency (a credential must not be "issued" without a completed signature step) matter more than horizontal write scale at this volume.
- **Object storage:** stores the actual signed document files (PDF or equivalent), referenced by ID from the relational database. Signed, time-limited URLs are used for downloads rather than exposing storage directly.

### 4.2 High-level data model

Core entities:
- `university` (id, name, country, contact info)
- `student` (id, university_id, NIK-verified flag, contact info)
- `credential` (id, student_id, university_id, type [transcript/diploma], issue_date, status [issued/revoked/reissued], signed_document_ref, PDDikti_reference [nullable])
- `verification_event` (id, credential_id, requester_info, timestamp, result)
- `audit_log` (id, actor, action, entity_type, entity_id, timestamp)

### 4.3 Data flow diagrams

*(See Section 2.1 and 3.3 — the architecture diagram doubles as the primary data flow diagram at this stage; a dedicated sequence diagram can be added once the pilot's exact API contracts with the KYC and signing vendors are finalized.)*

---

## 5. Interface Design

### 5.1 External APIs exposed

- **Verification API** (public, read-only): given a credential reference/token, returns authenticity status and non-sensitive metadata. Rate-limited to prevent enumeration attacks.
- **Student portal API** (authenticated): view own credentials, generate/revoke share links, download signed documents.
- **Admin API** (authenticated, registrar-scoped): issue, correct, revoke credentials for their institution only.

### 5.2 Third-party integrations

- PSrE-certified signing provider (e.g. Peruri) — legal e-signature.
- Indonesian KYC/identity verification vendor — NIK/Dukcapil-backed identity confirmation.
- PDDikti (stretch, pending access confirmation) — national registry cross-check.
- SMS OTP provider — for local-appropriate two-factor authentication.

### 5.3 UI/UX touchpoints

- **Student portal:** login (NIK + SMS OTP), credential list, view/download, generate share link — Bahasa Indonesia by default.
- **Verification portal:** simple lookup (link, PIN, or QR scan) with a clear authentic/not-found result — English by default, designed for an Australian admissions office user.
- **Admin/registrar tool:** issuance queue, correction/revocation actions, basic audit view — internal use only, minimal design investment for v1.

---

## 6. Non-Functional Requirements

### 6.1 Scalability approach
Vertical scaling of a single managed database and app instance is sufficient at pilot volume (low hundreds of records/year). Horizontal scaling (multiple app instances behind a load balancer) is a later-phase concern once beyond one or two university partnerships — not designed for in v1, but the modular monolith structure doesn't preclude it.

### 6.2 Performance targets
- Verification portal lookup: under 2 seconds end-to-end.
- Student portal load/download: under 3 seconds.
- These targets are generous relative to pilot traffic and prioritize correctness/reliability over raw performance tuning.

### 6.3 Availability and reliability
- No formal SLA needed at pilot stage; target informal best-effort ~99% uptime using a managed cloud provider's standard reliability, not custom redundancy/failover infrastructure.
- Signing and KYC vendor outages should degrade gracefully (queue and retry) rather than losing submitted data.

### 6.4 Security considerations
- **AuthN:** NIK + SMS OTP for students; standard credential-based auth with MFA for registrar/admin users.
- **AuthZ:** role-based access — students see only their own records; registrars see only their institution's records.
- **Encryption:** TLS in transit; encryption at rest for the database and object storage (standard managed-service defaults).
- **Compliance:** UU PDP (Indonesian data protection) — data residency, consent capture, and a data processing agreement with any vendor handling personal data; a security review/audit before handling real student data in production.

---

## 7. Deployment Architecture

### 7.1 Infrastructure overview
Single managed cloud provider, region selected for Indonesian data-residency compliance. Application deployed as containers (e.g. Docker) for portability, orchestrated via a managed container service rather than self-managed Kubernetes — full orchestration complexity isn't justified at pilot scale.

### 7.2 Environments
- **Dev:** local/sandbox, mock KYC and signing integrations.
- **Staging:** mirrors production, uses vendor sandbox/test credentials for KYC and signing where available.
- **Prod:** live pilot environment, real vendor integrations, restricted access.

### 7.3 CI/CD pipeline overview
Standard pipeline: commit → automated tests → build container image → deploy to staging → manual approval → deploy to prod. Given team size, a lightweight managed CI/CD service (rather than self-hosted tooling) is recommended to minimize operational overhead.

---

## 8. Capacity and Scaling Estimates

### 8.1 Expected load, storage growth, traffic patterns
- **Volume estimate:** low hundreds of credentials issued per year for a single pilot partnership; traffic is bursty around graduation periods rather than steady-state.
- **Storage growth:** each signed document is a small file (KB–low MB); even several years of pilot-scale growth remains trivial for managed object storage.
- **Verification traffic:** expected to be low and irregular (admissions cycles), not sustained high-throughput.

### 8.2 Bottleneck analysis
- The most likely bottleneck is not infrastructure but **third-party vendor latency/availability** (KYC and signing APIs) — design ingestion as an asynchronous, retryable pipeline rather than a synchronous blocking call, so a slow vendor response doesn't degrade the whole system.
- Data ingestion from the pilot university's SIS/manual export is a process bottleneck (human-dependent), not a technical one — plan around this rather than over-engineering the ingestion pipeline's throughput.

---

## 9. Failure Handling & Resilience

### 9.1 Fault tolerance strategy
- Ingestion and signing steps are designed as an asynchronous job pipeline with retries and clear failure states, so a transient vendor failure doesn't corrupt or lose a submission.
- Verification portal reads are isolated from the write/issuance path, so a slow or failing issuance process doesn't degrade lookup availability for already-issued credentials.

### 9.2 Backup and disaster recovery
- Automated daily database backups with a defined retention period (e.g. 30 days), using the managed database provider's built-in backup/restore capability.
- Object storage versioning enabled to protect against accidental overwrite/deletion of signed documents.
- Recovery point/time objectives are modest at pilot scale (e.g. RPO of 24 hours) given low transaction volume — to be revisited if scale increases.

### 9.3 Monitoring, logging, and alerting
- Application and infrastructure logs centralized in a managed logging service.
- Alerts on: signing/KYC vendor failure rates, failed login attempts (security signal), and any ingestion job stuck in a failed state.
- Every issuance, view, download, and verification event logged to the audit trail (Section 4.2) for dispute resolution and compliance.

---

## 10. Trade-offs and Alternatives Considered

| Decision | Alternative considered | Why rejected (for v1) |
|---|---|---|
| Build own ingestion/verification layer on top of licensed signing infra | License a full commercial vendor platform (Digitary/Parchment, Accredible) end-to-end | Full vendor platforms are built for Western SIS/data norms and don't solve the Indonesia-specific pieces (NIK, PDDikti, PSrE) anyway; licensing one would add cost without removing the hardest work |
| Modular monolith | Microservices architecture | Pilot scale/team size doesn't justify the operational overhead of service orchestration, inter-service networking, and distributed debugging |
| Relational database | NoSQL document store | Credential data is relational and needs transactional consistency (e.g. "issued" status tied to a completed signing step); NoSQL's flexibility isn't needed here |
| Manual/file-based SIS ingestion for v1 | Building a live SIS API integration immediately | Reduces v1 build risk and lets the pilot start before the university's IT team commits to a live integration project |
| Single-region managed cloud | Multi-cloud or on-prem hosting | Adds complexity without a corresponding benefit at pilot scale; single-region choice driven primarily by data-residency compliance, not performance |

---

## 11. Dependencies and Risks

### 11.1 External dependencies
- PSrE-certified signing provider (commercial terms, API stability, onboarding time unconfirmed).
- Indonesian KYC/NIK verification vendor (access, pricing, and data-sharing terms unconfirmed).
- PDDikti access (stretch — access process and API availability unconfirmed, likely requires a formal government relationship).
- Pilot university's willingness/ability to export usable student data.
- Australian receiving institution's willingness to actually use and trust the verification portal.

### 11.2 Known risks and mitigation plans
| Risk | Mitigation |
|---|---|
| Regulatory dependency — Peruri's evolving national system could change what counts as a legally valid credential | Design the signing integration as a swappable component behind an internal interface, not hard-coded to one vendor |
| Adoption risk — registrars/admissions offices slow to change manual workflows | Validate demand directly with both institutions before building; start with the smallest possible pilot |
| Data quality risk — Indonesian university records may be inconsistent or incomplete | Scope ingestion to one university's actual data format for v1 rather than building a generalized framework prematurely |
| Governance/conflict-of-interest risk — a family member's institutional role influencing adoption decisions | Require formal disclosure and arm's-length decision-making in any procurement/adoption process involving that relationship |
| Narrow market risk — small addressable volume in a single 2+2 corridor | Treat v1 as a validated learning exercise; define clear go/no-go criteria before expanding to a second partnership |

---

## 12. Glossary / References

- **NIK** — Nomor Induk Kependudukan, Indonesia's national identity number.
- **PSrE** — Penyelenggara Sertifikasi Elektronik, Indonesia's licensed electronic certification authority framework.
- **PDDikti** — Pangkalan Data Pendidikan Tinggi, Indonesia's national higher-education database.
- **UU PDP** — Indonesia's Personal Data Protection Law.
- **UU ITE** — Indonesia's Electronic Information and Transactions Law, governing electronic signature validity.
- **KYC** — Know Your Customer, identity verification process.
- **Related documents:** a Low-Level Design (LLD) covering detailed API contracts, database schema DDL, and vendor integration specifics is recommended as the next artifact, once vendor selection (Section 11.1) is confirmed.
