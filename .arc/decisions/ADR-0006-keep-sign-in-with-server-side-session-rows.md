---
id: ADR-0006
category: cross_cutting
title: Keep sign-in with server-side session rows
status: accepted
superseded_by: null
component_id: null
rule: The Core API keeps a user signed in with a server-side session row in the Relational
  Database. The Web App holds only an opaque session identifier, and the API looks
  it up on every request.
decision: The Core API keeps a user signed in with a server-side session row in the
  Relational Database. The Web App holds only an opaque session identifier, and the
  API looks it up on every request.
evidence:
- type: note
  ref: 'Person''s answer: usr_664163e8e635 chose the server-side session row'
- type: note
  ref: TESTING-08-DEC-STORY-053
- type: note
  ref: TESTING-08-DEC-STORY-054
- type: note
  ref: TESTING-08-DEC-STORY-055
- type: note
  ref: ADR-0002
- type: note
  ref: ADR-0003
- type: note
  ref: ADR-0005
- type: note
  ref: services/api/app/db.py
contested: true
decided_by_work_item: TESTING-08-DEC-CHORE-056
decided_by_run: run_56fbba04d2c3
---

## The decision to make

How does the Core API keep a signed-in user signed in: a signed, expiring token the Web App sends on each request, or a server-side session record in the database?

## Why it is needed

STORY-053 needs sign-in that persists and ends after inactivity; STORY-054 and STORY-055 check the caller on every request. No ADR fixes the mechanism (ADR-0005 covers only password hashing).

## Context

STORY-053 needs sign-in that persists and ends after inactivity. STORY-054 and STORY-055 need the Core API to identify the caller and their role on every request (ADR-0002). ADR-0005 fixes only password hashing, so nothing says how a signed-in user stays signed in. The Core API has no auth, user or session code yet (services/api/app holds only health, config, db and main). It already has a PostgreSQL engine (app/db.py), and the project is small (under 1,000 users, no compliance regime, ADR-0005) and has no external identity provider.

## Options

### Signed expiring token

Cost: Signing key handling, refresh logic, and a revocation list if sign-out must be immediate

Pros:
- No database lookup per request to authenticate
- Simple to scale and to use from non-browser clients

Cons:
- Cannot be revoked before expiry without a denylist, which is server-side state again
- Inactivity expiry needs refresh tokens or reissuing
- Role and password changes do not apply until the token expires
- Needs signing-key management and rotation

### Server-side session row (recommended)

Cost: One sessions table, a migration, a session-lookup dependency in FastAPI, and a cleanup job

Pros:
- Instant revocation: sign-out, password change and role change
- Inactivity expiry is a simple timestamp update
- Role is read fresh on every request, in line with ADR-0002
- Uses the existing PostgreSQL and the Core API as its only user, per ADR-0003
- The client holds only an opaque ID, with no claims to leak

Cons:
- One database read per request, and a write if the expiry slides
- Expired sessions need cleanup
- Cookie security and CSRF need deliberate handling

## Decision

The Core API keeps a user signed in with a server-side session row in the Relational Database. The Web App holds only an opaque session identifier, and the API looks it up on every request.

## Outcome

Adopted

## Rationale

Chosen by the person. A session row makes inactivity expiry, sign-out and role changes take effect immediately. The API checks the caller's role on every request anyway (ADR-0002), and it already has a database connection. At under 1,000 users the extra lookup per request is negligible.

## Evidence

- Person's answer: usr_664163e8e635 chose the server-side session row
- TESTING-08-DEC-STORY-053
- TESTING-08-DEC-STORY-054
- TESTING-08-DEC-STORY-055
- ADR-0002
- ADR-0003
- ADR-0005
- services/api/app/db.py
