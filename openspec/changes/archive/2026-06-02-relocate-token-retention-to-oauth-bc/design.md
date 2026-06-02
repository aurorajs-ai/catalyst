## Context

`TokenRetentionService` is a daily `@Cron` that purges expired OAuth access/refresh tokens and old
credential audit rows. It was authored under
`backend/src/@aurora/modules/authentication/infrastructure/retention/`, alongside the authentication
framework module. From there it imports three concrete `o-auth` repositories
(`@app/o-auth/access-token`, `/refresh-token`, `/credential`).

That import is an `@aurora → @app` inversion — the framework layer depending upward on a concrete
bounded context — which is exactly what **HR-PORTS-001** (`blocking`) forbids. The
`catalyst-project-structure` skill (v3.0) actually *teaches* this placement in its "infrastructure-only
(cron, retention)" decision-tree leaf, so the violation is documented as if it were correct: a stale
rule that will keep reproducing the inversion until fixed.

The original justification for the `@aurora` location was avoiding a circular dependency: registering
the cron inside `AuthenticationModule` would cycle through `@aurora/decorators` → guards barrel (the
`@Auth()`-decorated controllers). But that constraint only governs WHERE the provider is REGISTERED,
not where the file LIVES. Registration already sits in `OAuthModule`, and the service imports neither
`@aurora/decorators` nor any guard — so the file can move freely.

## Goals / Non-Goals

**Goals:**
- Eliminate the `@aurora → @app/o-auth` import inversion (comply with HR-PORTS-001).
- Keep runtime behavior byte-for-byte identical (pure relocation).
- Fix the stale skill leaf so future crons are placed correctly by the next developer/agent.

**Non-Goals:**
- No port/adapter abstraction (see Decision 1).
- No change to the cron schedule, retention windows, advisory-lock strategy, or transaction logic.
- No generalized "retention framework" in `@aurora` (YAGNI — single concrete cron today).
- No change to `OAuthModule`'s provider registration semantics beyond the import path.

## Decisions

### Decision 1 — Relocation, NOT port/adapter

The service moves into the `o-auth` BC instead of staying in `@aurora` behind a port.

- **Rationale**: HR-PORTS-001 prescribes a port+adapter when *framework code needs an app-coupled
  dependency*. That premise does not hold here — the service is not framework code. It is 100%
  OAuth-concrete: it deletes OAuth tables, reads `OAUTH_*` env vars, knows three OAuth aggregates, and
  is reusable by nothing. There is no abstraction to extract. `@aurora` does not *need* this service;
  it was merely the wrong drawer.
- **Alternative considered**: port (`TokenRetentionPort`) in `@aurora` + adapter in `o-auth`, wired in
  `aurora.provider.ts`. **Rejected**: it manufactures an interface with exactly one implementation and
  one (self-)caller, adding indirection with zero inversion benefit. That is the over-engineering
  HR-PORTS-001 case #3 warns against — the whole thing is app-coupled, so the whole thing moves to the
  app, rather than splitting an artificial seam.

### Decision 2 — Destination `@app/o-auth/shared/services/`

The file lands at `backend/src/@app/o-auth/shared/services/token-retention.service.ts`.

- **Rationale**: the cron is *cross-aggregate within the BC* (it touches access-token, refresh-token,
  and credential). `@app/o-auth/shared/` is the BC's existing hand-written cross-aggregate drawer
  (today it holds `functions/`). A per-aggregate `infrastructure/` folder is for that single
  aggregate's models/repositories, so it does not fit a three-aggregate cron. A new `services/`
  subfolder under `shared/` is coherent and discoverable.
- **Alternative considered**: `@app/o-auth/shared/infrastructure/`. The cron is infrastructure-flavored
  (injects repos, raw advisory-lock SQL, `@Cron`), so a purist would put it there. **Accepted
  trade-off**: `shared/` is a flat cross-aggregate bucket in this BC, and `services/` keeps it beside
  the existing `functions/` peer without inventing a parallel layer hierarchy. Decision recorded as a
  conscious choice, not an oversight.

### Decision 3 — Register, do not export

`OAuthModule` keeps `TokenRetentionService` in its `providers` array; the import path is updated to the
new location. The cron is NOT added to the `@app/o-auth/shared/index.ts` barrel, nor to the generated
`OAuthServices` array in `@app/o-auth/index.ts`.

- **Rationale**: a `@Cron` is self-triggered and consumed by no one — it only needs instantiation so
  Nest registers the schedule. Exporting it would imply it is a consumable BC API, which it is not.
  Adding it to the generated `OAuthServices` would also pollute the `@aurora-catalyst-generated`
  codegen surface and force `.origin` reconciliation on every regen (HR-CODEGEN-001 hygiene).

### Decision 4 — Fix the skill in the same change

The `catalyst-project-structure` "infrastructure-only (cron, retention)" leaf is rewritten to route
crons to `@app/<bc>/shared/services/`, registered in the `<bc>.module.ts`. The skill registry is then
regenerated (`catalyst-update-skill-registry`).

- **Rationale**: the code fix without the doc fix is half a fix. The skill is the artifact that taught
  the wrong pattern; leaving it stale guarantees the next cron re-introduces the inversion. This is
  legitimate Framework-mode work and belongs with the relocation it documents.

## Risks / Trade-offs

- **[Hidden import path elsewhere]** → Mitigation: `rg` confirmed the only real importer is
  `@api/o-auth/o-auth.module.ts:8`; the `.spec.ts` imports the service by relative path (moves with
  it) and the repos by `@app/o-auth/*` alias (location-independent), so the spec needs zero import
  edits. `authentication.module.ts` only mentions it in a comment.
- **[Accidental import cycle after move]** → Mitigation: the service imports only `@app/o-auth/*`,
  `@nestjs/*`, and `sequelize`. Inside the BC these are intra-BC; no `@aurora/decorators` path exists,
  so no cycle is created.
- **[Behavior regression]** → Mitigation: the 4 existing unit tests move intact and must pass after the
  move; `tsc`/build must compile with no path errors. The tests are the no-regression contract.
- **[Skill drift vs REGISTRY]** → Mitigation: run `catalyst-update-skill-registry` after editing the
  SKILL.md, per the project sync rule.

## Migration Plan

Pure source relocation; no data, schema, or API migration. Deploy is a normal build. Rollback is a
`git revert` of the change — no runtime state depends on the file's location.

## Open Questions

None. Destination folder (`shared/services/`) and the no-export decision were confirmed during
explore.
