# ADR Index

One line per decision — the rule, not the reasoning. Read the full ADR (`.arc/decisions/ADR-NNNN-*.md`) for context and rationale.

## Accepted — binding rules

| ADR | Category | Status | Rule |
|---|---|---|---|
| ADR-0001 | component | accepted | The Web App talks only to the API and shows screens according to the signed-in user's role. |
| ADR-0002 | component | accepted | All reads and writes go through the Core API, which checks the caller's role on every request. |
| ADR-0003 | component | accepted | Only the Core API reads or writes the Relational Database. |
| ADR-0004 | deployment_target | accepted | Deploy every component as a locally runnable or dev environment build with no cloud-provider-specific services. |
| ADR-0005 | cross_cutting | accepted | Store passwords only as salted hashes in the Relational Database and verify them only in the Core API. |
| ADR-0006 | cross_cutting | accepted | The Core API keeps a user signed in with a server-side session row in the Relational Database. The Web App holds only an opaque session identifier, and the API looks it up on every request. |
| ADR-0007 | cross_cutting | accepted | The inactivity timeout is 30 minutes. The Core API holds it in a single config value, SESSION_IDLE_MINUTES, defaulting to 30. Each authenticated request resets the idle clock, and the Web App sends the person back to sign-in once the API rejects an expired session. |
