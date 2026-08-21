# Product Brief: Credential Bridge

## Problem

Verifying and transferring academic transcripts between Indonesian institutions is
slow and manual — registrars issue paper or scanned transcripts, and receiving
institutions have no fast, trustworthy way to confirm a transcript is genuine
before making an admissions or transfer decision. This friction shows up
whenever a student applies to or transfers within another Indonesian
university, and again — in a harder form — when trying to transfer overseas
(e.g. a 2+2 program with Australia or elsewhere in Southeast Asia).

MyEquals demonstrates what this looks like when solved: transcript exchange
between participating institutions is instant because records are already
digitized and shared through a common, trusted system. No equivalent exists
for Indonesia today.

> Note: this framing is the long-term vision. See **Must-have (v1)** below for
> what is actually being built first — it's intentionally much narrower than
> this problem statement.

## Target user

- **Students** at the pilot institution, who need to access and share their
  own official academic records.
- **Admissions staff**, initially within the same pilot institution's own
  systems (no second/receiving institution is committed yet — see Open
  questions), who need to look up a student's record during an admissions or
  transfer decision.

*Open question, not yet answered: is there a committed pilot institution? As
of this writing, no. v1 scope and the "who" above should be revisited as soon
as one exists — it will likely change what's realistic to promise.*

## Core value prop

One shared, single source of truth for a student's academic records that both
the student and an admissions team can access online, instead of relying on
paper or scanned documents passed by hand — the foundation that instant
cross-institution verification (à la MyEquals) would eventually be built on.

## Must-have (v1)

- A shared credential record data store (single source of truth) covering one
  pilot dataset of academic records.
- **Student portal**: a student can log in and view/access their own official
  record(s).
- **Admissions portal**: an admissions user can look up and view a specific
  student's record from the same store.
- Data gets into the store via manual or ad-hoc means for this one dataset
  (e.g. manual entry or CSV import) — not a generalized ingestion framework.
- Basic authentication/authorization (no government ID / identity-verification
  integration).
- The system is operated by a single owner (you) for now — no multi-party
  governance or trust model yet.
- Placeholders only, not functional: record integrity/verification (e.g. a
  hash field reserved on the schema) and signing. These should be visible in
  the design/roadmap so the vision is legible, but nothing in v1 should claim
  a record is cryptographically verified or signed — because right now
  nothing enforces or checks that claim.

## Nice-to-have (later)

- A real, functioning verification mechanism (cryptographic tamper-evidence
  check) surfaced in the admissions portal.
- A real signing mechanism, once a decision is made on what legal weight (if
  any) it needs to carry.
- A generalized/automated data-ingestion framework for onboarding additional
  universities' student information systems, once a second real integration
  target exists.
- Identity verification against a government ID source (e.g. Dukcapil/NIK).
- Academic equivalency evaluation (GPA/credit mapping) as part of
  "verification," if that turns out to be what admissions teams actually need
  rather than authenticity alone.
- A second (or more) participating institution, so cross-institution transfer
  is actually exercised rather than simulated within one institution.
- 2+2 / international transfer support (Australia, SEA), including whatever
  recognition process a receiving country's credential-evaluation body
  requires. Vision-only — not planned for near-term implementation.
- Multi-operator or formal governance model for who runs the shared store, if
  this moves beyond a single-operator pilot.
- Any formal government/regulatory relationship (e.g. Kemendikbudristek,
  BAN-PT, PDDikti) — not pursued for v1.

## Explicitly out of scope

- Legal/regulatory recognition of digital signatures (e.g. under Indonesia's
  UU ITE) — deferred indefinitely until a real signing feature is scoped.
- Identity verification against national ID / government systems.
- A generalized data-ingestion framework for arbitrary university systems.
- Academic equivalency evaluation.
- International/cross-border credential recognition workflows.
- A formal data-protection compliance program (e.g. against UU PDP) — worth
  revisiting before any real student PII is used beyond a controlled
  demo/pilot dataset.
- Any claim, in the product or in the pitch, that a record has been
  cryptographically verified or legally signed — since neither is functional
  in v1.

## Success criteria

v1 is done when:

- A pilot dataset of academic records has been loaded into the shared store.
- A student user can log in and view their own record(s) through the student
  portal.
- An admissions user can look up and view a specific student's record through
  the admissions portal.
- The data model has a defined (if unused) place for future verification and
  signing data, so the roadmap story is demonstrable without overclaiming
  what's live today.

## Open questions to revisit before scaling past v1

- No pilot institution is committed yet — most of the scope above should be
  re-checked once one exists.
- What "verification" needs to actually check (authenticity only vs. academic
  equivalency) is still undecided — it was deferred rather than resolved.
- Whether the long-term operating model is a single private operator, a
  university-run system, or something with government backing is unresolved,
  and affects how far this can go beyond a single-institution pilot.
