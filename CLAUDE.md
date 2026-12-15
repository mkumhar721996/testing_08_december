<!-- arc:generated facts=8b6a9a7d34ad3d9d template=1 -->

<!-- arc:generated:start section=commands hash=f2267d3cf8cd -->
# Commands
- Setup (runs on every sync): `(cd apps/web && npm ci) && (cd services/api && uv sync)`
- Test: `(cd services/api && uv run --no-sync --offline pytest tests/unit) && (cd apps/web && npm test)`
- Quick check while working: `cd apps/web && npm run devloop`
- Build: `(cd services/api && sh scripts/build.sh) && (cd apps/web && npm run build)`
<!-- arc:generated:end -->

<!-- arc:generated:start section=definition-of-done hash=d5c743dee7a0 -->
# Definition of done
- `cd apps/web && npm run devloop` and `(cd services/api && uv run --no-sync --offline pytest tests/unit) && (cd apps/web && npm test)` pass.
<!-- arc:generated:end -->

# Conventions
<!-- Only rules that differ from the default, each a sentence a reviewer can check. -->
- Python dependencies are managed with uv in `services/api`; do not add pip requirements files or switch the lockfile to another tool.
- Frontend dependencies are managed with npm in `apps/web`; do not add yarn or pnpm lockfiles.

# Gotchas
<!-- Misleading code, generated files, env vars, steps that must run in order. -->
- `docs/decisions/ADR-INDEX.md` is referenced but not present in the repository; do not cite it as if it exists.

<!-- arc:generated:start section=pointers hash=d46b0120faf8 -->
# Pointers
- Commands and components: `.arc/config/setup.yaml`
- UI guidelines: `apps/web/design/UI-GUIDELINES.md`
<!-- arc:generated:end -->
