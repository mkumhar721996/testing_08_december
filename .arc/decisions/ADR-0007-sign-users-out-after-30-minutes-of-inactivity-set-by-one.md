---
id: ADR-0007
category: cross_cutting
title: Sign users out after 30 minutes of inactivity, set by one config value
status: accepted
superseded_by: null
component_id: null
rule: The inactivity timeout is 30 minutes. The Core API holds it in a single config
  value, SESSION_IDLE_MINUTES, defaulting to 30. Each authenticated request resets
  the idle clock, and the Web App sends the person back to sign-in once the API rejects
  an expired session.
decision: The inactivity timeout is 30 minutes. The Core API holds it in a single
  config value, SESSION_IDLE_MINUTES, defaulting to 30. Each authenticated request
  resets the idle clock, and the Web App sends the person back to sign-in once the
  API rejects an expired session.
evidence:
- type: note
  ref: 'usr_664163e8e635''s answer: 30 minutes'
- type: note
  ref: TESTING-08-DEC-STORY-053
- type: note
  ref: ADR-0002
- type: note
  ref: ADR-0005
- type: note
  ref: 'Code search: no session or timeout handling exists yet'
contested: true
alternatives:
- option: 'Longer timeout (e.g. 8 hours or a working day): not chosen, the person
    set 30 minutes'
- option: 'No inactivity timeout: not chosen, leaves idle sessions open indefinitely'
consequences:
- The Core API reads SESSION_IDLE_MINUTES (default 30) in one place, and no other
  code hardcodes the length
- Story 053's sign-in work must implement the idle check and sliding expiry
- The Web App must handle an expired-session response by returning to sign-in
- Tests should cover the boundary at 30 minutes
- People idle longer than 30 minutes have to sign in again
decided_by_work_item: TESTING-08-DEC-CHORE-057
decided_by_run: run_c00846906ad5
---

## The decision to make

What is the inactivity timeout, in minutes?

## Why it is needed

Put the length in one config value (e.g. SESSION_IDLE_MINUTES) once the person sets it.

## Context

Story TESTING-08-DEC-STORY-053 (Accounts & Sign-in) needs a signed-in session, and the Core API authenticates users itself with email and password (ADR-0002, ADR-0005). The planner asked how long a session may sit idle before sign-in is required again. The code has no session or timeout handling yet (only an unrelated match in apps/web/playwright.config.ts). usr_664163e8e635 has already answered 30 minutes, so this records that answer and where the value lives.

## Options

### 30 minutes, one config value in the Core API (recommended)

Cost: Small: one setting plus a last-activity check in the Core API's auth path

Pros:
- The person's own answer
- Limits exposure on an unattended or shared browser
- Changeable in one place, with no code change

Cons:
- Someone idle longer than 30 minutes has to sign in again
- The Core API must track last activity for each session

### Longer timeout (e.g. 8 hours or a working day)

Cost: Same code, a different value

Pros:
- Fewer forced sign-ins

Cons:
- A longer window for misuse of an unattended session

### No inactivity timeout

Cost: Least effort, highest security risk

Pros:
- Simplest to build
- No surprise sign-outs

Cons:
- Sessions stay open until they are explicitly ended
- Weakest for shared devices

## Decision

The inactivity timeout is 30 minutes. The Core API holds it in a single config value, SESSION_IDLE_MINUTES, defaulting to 30. Each authenticated request resets the idle clock, and the Web App sends the person back to sign-in once the API rejects an expired session.

## Outcome

Adopted

## Rationale

Set by the person: 30 minutes. It is a common balance between security on shared devices and not interrupting a person mid-task. One config value lets the length change without code edits.

## Alternatives considered

- Longer timeout (e.g. 8 hours or a working day): not chosen, the person set 30 minutes
- No inactivity timeout: not chosen, leaves idle sessions open indefinitely

## Consequences

- The Core API reads SESSION_IDLE_MINUTES (default 30) in one place, and no other code hardcodes the length
- Story 053's sign-in work must implement the idle check and sliding expiry
- The Web App must handle an expired-session response by returning to sign-in
- Tests should cover the boundary at 30 minutes
- People idle longer than 30 minutes have to sign in again

## Evidence

- usr_664163e8e635's answer: 30 minutes
- TESTING-08-DEC-STORY-053
- ADR-0002
- ADR-0005
- Code search: no session or timeout handling exists yet
