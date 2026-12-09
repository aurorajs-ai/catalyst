## Why

The Harness Rules catalog is active (S3 archived), but the flow review of the three catalog hooks surfaced four pieces of design debt we deliberately deferred. None breaks anything today, but each is a fragility or an honesty gap worth closing while the context is fresh: the architecture checkpoint promises more than it delivers, the checkpoint and content-guard produce a confusing two-step block on the overlap path, a latent path-handling inconsistency lives one assumption away from a silent gate failure, and a fresh clone loses HR enforcement with no signal. This change hardens the hooks without changing their failsafe direction.

## What Changes

- **ITEM 1 — Checkpoint honesty (nudge, not gate).** `architecture-checkpoint.ts` writes the path to its cache BEFORE the block, so the first block "verifies" the path: an identical retry passes with nothing consulted. The docstring claims it blocks "until the model has verified" — gate language for nudge behavior. We REFRAME the docstring (and inline comments) to describe the actual one-time-nudge-per-path semantics. We do NOT turn it into a real verification gate (a verification signal between attempts is disproportionate effort for dubious value). Docstring honesty only — no behavior change.
- **ITEM 2 — Combined block message on the overlap.** A NEW file under `@app`/`@bridges` containing a content-detectable violation (e.g. `as unknown as`) triggers BOTH the checkpoint (structural) and the content-guard, producing two different objections across two retries. The checkpoint already resolves governing HR ids; it will additionally, in its FIRST message, surface any content violation it detects (a governing rule whose `detect.pattern` matches the to-be-written content) — so the model sees both objections at once. This adds NO new blocking condition: the checkpoint's `exit(2)` stays governed solely by its structural gate.
- **ITEM 3 — Absolutize before `existsSync` (latent robustness).** The checkpoint decides new-vs-existing via `existsSync(filePath)` without first resolving `file_path` against the repo root, while the HR lookup in the same file already relativizes via `toRepoRelative(findRepoRoot(), …)`. If a relative `file_path` were ever passed, `existsSync` would resolve against the hook's cwd and misjudge new-vs-existing. We absolutize `file_path` against the repo root before the check, removing the inconsistency. No observable change today.
- **ITEM 4 — Missing-index signal.** On a fresh clone (or before `pnpm hr:generate`), `blueprint/harness-rules-index.json` is absent; the hooks degrade cleanly but SILENTLY, so nobody learns HR injection/enforcement is off. A hook emits a one-line NON-blocking note ("HR index missing — run `pnpm hr:generate` to activate harness rules") when the index is absent. This never blocks and never changes an exit code; it only makes the invisible degradation visible.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `harness-rules-catalog`: MODIFIED the "Write-time rule-aware checkpoint messaging" requirement (the checkpoint's first block message also surfaces content-detectable violations of governing rules, not only governing HR ids). ADDED a "Missing-index signal" requirement (a non-blocking note when the HR index is absent). ITEM 1 (docstring reframe) and ITEM 3 (path absolutization) are internal hardening of `architecture-checkpoint.ts` with no spec-level behavior change — they are tasks, not requirements (ITEM 1 also carries a design decision).

## Harness rules applicable

- `HR-ACL-001` — **COMPLY**: the hook/runtime TypeScript touched here will not use `as unknown as`; honest types and runtime guards only.
- `HR-MODULES-001`, `HR-BRIDGES-001`, `HR-CODEGEN-001`, `HR-PORTS-001`, `HR-MODES-001` — **N/A**: this change lives in `.claude/hooks/` (and possibly `scripts/_catalog-runtime/`); it touches no generated code, NestJS modules, cross-BC wiring, or `@aurora`.

## Business rules affected

None. The Business Rules catalog is empty; this change touches no BR domain code. BR output stays byte-equal (this change does not touch the BR catalog or its generation).

## Impact

- **Code modified**: `.claude/hooks/architecture-checkpoint.ts` (ITEMs 1, 2, 3), and one of the hooks (or SessionStart) for the ITEM 4 signal. ITEM 2 may add a small content-match helper; reuse `loadCatalogIndex`/`rulesByPath`/`toRepoRelative` already in the shared runtime — no new dependency.
- **No new blocking behavior**: every change either reframes text (ITEM 1), enriches an already-firing message (ITEM 2), hardens path resolution (ITEM 3), or emits a non-blocking note (ITEM 4). The failsafe direction (degrade to exit 0 / structural-block-only) is preserved.
- **Invariants verified in tasks**: 3-hook failsafe intact (missing/corrupt index → exit 0 for content-guard/inject, structural exit 2 for checkpoint); BR index byte-equal; `tsc --strict` clean; zero `as unknown as` in the code.
- **Out of scope**: turning the checkpoint into a real verification gate (ITEM 1 alternative, rejected); the broader S4 (`/harness-rules:document` + `promote`) and S5 (engram→catalog migration) slices.
