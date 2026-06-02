## Why

`TokenRetentionService` is the daily cron that purges expired OAuth access/refresh tokens and old
credential audit rows. It currently lives in the framework layer
(`backend/src/@aurora/modules/authentication/infrastructure/retention/`) yet imports three
repositories from the `o-auth` bounded context (`@app/o-auth/access-token`, `/refresh-token`,
`/credential`). That is a textbook `@aurora → @app` import inversion — the exact anchor pattern of
**HR-PORTS-001** (`blocking`): framework code must never depend upward on a concrete bounded
context.

The service is not framework code at all: it is 100% coupled to OAuth (OAuth tables, `OAUTH_*` env
vars, three OAuth aggregates). It was simply misplaced. The fix is **relocation into the BC that
owns the data**, not a port/adapter abstraction.

## What Changes

- **Relocate** `token-retention.service.ts` and its `.spec.ts` from
  `@aurora/modules/authentication/infrastructure/retention/` to
  `@app/o-auth/shared/services/`. Once inside the `o-auth` BC, the repository imports become
  intra-BC and the inversion disappears — with no new abstraction added.
- **Remove** the now-empty `@aurora/modules/authentication/infrastructure/retention/` directory.
  The rest of `infrastructure/` (factory, providers, strategies) stays.
- **Update** the single import in the generated `@api/o-auth/o-auth.module.ts` to the new path. The
  provider registration stays in `OAuthModule` (unchanged); the cron is still self-triggered by
  `@Cron` and is NOT exported (nothing injects it) — it goes neither into the `shared/index.ts`
  barrel nor into the generated `OAuthServices` array.
- **Update** the doc comment in `@aurora/modules/authentication/authentication.module.ts` that
  references where the retention service lives.
- **[Framework]** Fix the stale `catalyst-project-structure` skill: its "infrastructure-only (cron,
  retention, background tasks)" decision-tree leaf currently TEACHES the `@aurora/...retention/`
  placement that violates HR-PORTS-001. Rewrite it to route crons to
  `@app/<bc>/shared/services/`, registered in the BC module. Then regenerate the skill registry.
- **Behavior preserved**: no runtime change. The 4 existing unit tests move intact and must stay
  green — they are the no-regression guardrail.

## Capabilities

### New Capabilities
- `oauth-token-retention`: the scheduled purge of expired OAuth tokens and stale credential audit
  rows — its behavioral contract (retention windows, advisory-lock single-instance safety,
  transactional atomicity) AND its architectural placement requirement (resides in the `o-auth` BC,
  no `@aurora → @app` inversion).

### Modified Capabilities
<!-- None: no existing capability's requirements change. -->

## Business rules affected

None. The `o-auth` bounded context has no active business rules in the catalog, and this change
introduces no new domain invariants (it is an architectural relocation, not a behavior change).

## Harness rules applicable

- **HR-PORTS-001** (`blocking`) — **COMPLY**. The change RESOLVES the existing violation: removing
  the file from `@aurora/**` eliminates the `@aurora → @app/o-auth/*` import inversion. No port is
  introduced because the service is concrete BC code, not framework code needing an app-coupled
  dependency.
- **HR-MODGRAPH-001** (`blocking`) — **COMPLY**. Only the doc comment in `authentication.module.ts`
  is edited; no module imports are added, so the leaf-module property is preserved.
- **HR-CODEGEN-001** (`blocking`) — **COMPLY**. The generated `@api/o-auth/o-auth.module.ts` is
  edited directly (generated files are editable; `.origin` reconciles). The generated
  `@app/o-auth/index.ts` `OAuthServices` barrel is deliberately NOT polluted with the cron.
- **HR-MODULES-001** (`blocking`) — **COMPLY**. No shadow/parallel module is created; the existing
  generated module is edited in place.
- **HR-FLOWS-001** (`blocking`) — **COMPLY** (not applicable). The retention cron is a background
  task with no controller/resolver/transport, so the barrel-and-spread flow convention does not
  govern it.
- **HR-ACL-001** (`blocking`) — **COMPLY**. No `as unknown as` double cast is added; the service
  keeps using the canonical Sequelize repositories.
- **HR-MODES-001** (`informational`) — **COMPLY**. No over-engineering: relocation instead of a
  speculative port; the skill correction is legitimate Framework-mode work.

## Impact

- **Moved**: `backend/src/@app/o-auth/shared/services/token-retention.service.ts` (+ `.spec.ts`),
  previously under `backend/src/@aurora/modules/authentication/infrastructure/retention/`.
- **Edited**: `backend/src/@api/o-auth/o-auth.module.ts` (import path only);
  `backend/src/@aurora/modules/authentication/authentication.module.ts` (doc comment).
- **Removed**: empty directory `backend/src/@aurora/modules/authentication/infrastructure/retention/`.
- **Docs/tooling**: `backend/.claude/skills/catalyst-project-structure/SKILL.md` (decision-tree
  leaf) + regenerated `.claude/skills/REGISTRY.md`.
- **No API, schema, GraphQL, or DB changes.** No dependency changes. Runtime behavior unchanged.
