## Why

A cross-bounded-context relation declared in `blueprint/**/*.aurora.yaml` is emitted by the generator in the GraphQL type and the field schema, but NOT in the layer that resolves it. That layer is a hand-written block, `crossBcRelations` in `backend/src/@config/drizzle/aurora-drizzle-schema.ts`, so every cross-BC relation works only if a human remembered to go and add it there. Measured on the 30 declared references (task T-4.1): 16 resolve because someone remembered, 2 fail at runtime with `Unknown relation`, and 12 point at a module or BC that is not generated at all. **The failure mode is human omission, not a missing capability** — and it is silent until a request fails in production.

## What Changes

- The generator stops dropping a cross-BC relation at source. `relations-builder.ts:146` currently applies `if (!isSameBoundedContext(schema, property)) return null;`, which discards the relation before any file is written. That gate is what this change opens.
- Cross-BC relation entries **keep living** in `crossBcRelations` at the merged assembly point, built with `defineRelationsPart(auroraDrizzleSchema, …)`. They stop being hand-written and become **upserted by the generator**, reusing the idempotent ts-morph mechanism that `packages/cli/src/generator/utils/relations-file.ts` already implements for the per-BC relations file (`upsertBcRelationsFile`): one property per relation entry, applying the same entry twice yields identical output, and a different entry for an existing key replaces that property in place without touching any other.
- **Either endpoint triggers the upsert.** Generating module X upserts X's own entries and re-evaluates every declared cross-BC relation whose source or target is X, writing the ones whose counterpart now resolves. Generating B after A completes the A→B entry on its own, because the upsert is idempotent and per-entry.
- **An unresolvable pair is skipped AND REPORTED**, never silently omitted. The entry is written only when the target's table actually resolves; a YAML declaration is not sufficient, since all 12 unreachable references have YAMLs in `blueprint/` and no generated module under `backend/src/@app/`. A skip prints the relation and the missing target. Today those 12 are invisible until a request fails at runtime — silence is the defect being fixed, and it must not reappear in a new place.
- `hub.app.accounts`, one of the two measured runtime failures, is closed. It needs **one** gap closed, not two, per a measurement taken during apply (task 6, tasks.md): the missing relations entry — the initial proposal claimed the GraphQL SDL also lacked an `accounts` field on `HubApp` and needed generator work, but rendering the SDL template directly (against both a synthetic cross-BC fixture and the real `blueprint/hub/app.aurora.yaml`) shows it already emits the field correctly; neither `isAllowPath` nor `isAllowProperty` inspects bounded context. The committed `hub-app.graphql`'s missing `accounts` field is regeneration lag — a regen that skipped this diverged file, or a rejected `.origin` proposal — corrected by task 7's regeneration, not by a code change.
- The long doc comment in `aurora-drizzle-schema.ts` that today explains the `defineRelations` constraint is rewritten to record that the block is generated and why an assembly point still exists. The measured explanation is updated, never deleted.

## Capabilities

### New Capabilities

None. The behaviour extends an existing generator capability rather than introducing a new one.

### Modified Capabilities

- `backend-module-generator`: the Drizzle registration requirements currently state that the aggregation helper "MUST NOT touch the `crossBcRelations` const or any override property", and that a module's relation entry is built only for same-BC targets. Both change: cross-BC entries become generator-owned, upserted per entry, resolution-gated, and reported when skipped.

## Business rules affected

- `BR-IAM-USER-001` — mantiene. Masking on read is untouched; this change alters where relation entries are written, not what any read returns.
- `BR-IAM-USER-002` — mantiene. The `masked-property-query-guard` already rejects a masked property referenced from `where`, `order` or `aggregation` **through the relational path** (its case 3 is exactly `where: { user: { password: { iLike: '$2b$%' } } }` rejected with a translated 403). Systematising cross-BC relation emission widens which relations exist, not which properties are referenceable — the guard's behaviour does not change.
- `BR-OAUTH-ACCESSTOKEN-002` — mantiene. Holds the mechanism BR-IAM-USER-002 relies on; same reasoning.
- `BR-HUB-APP-003` — mantiene, and load-bearing. `hub.app.application` is one of the declared cross-BC relations and its target is `OAuthApplication`, the aggregate holding the one-shot `secret`. That invariant rests on three independent layers, the first being `hubSanitizeEagerLoads()` stripping `relations`/`include` from the four HUB read paths. **This change does not touch that sanitisation**, so the layer stays intact. Verify during apply rather than assume: the field investigation found `application.name` consumed as a sortable/filterable column while the rule states `relations` is stripped on those same four reads — resolve that apparent inconsistency before closing the change.
- `BR-OAUTH-APPLICATION-001` — mantiene. Secret hashing is untouched.
- `BR-HUB-APP-ACCOUNT-001` — mantiene. Exposing `accounts` on `HubApp` is an admin read gated by `hub.app` permissions; the rule governs the WRITE paths (`toggle-favorite`, `save-my-launchpad-layout`, `my-preferences`), which keep taking the account from the JWT and ignoring any payload identifier. No write path changes.
- `BR-DASHBOARD-LAYOUT-001` — mantiene. `dashboard.layout.account` and `dashboard.layout.role` are two of the declared cross-BC relations, and the account-XOR-role invariant is enforced in the handler, not by the relations registry.

### Nuevas

None. This change alters generator mechanics and has no domain invariant to crystallize.

## Harness rules applicable

- `HR-BRIDGES-001` (blocking) — **COMPLY**, and it decided the design. Its anchor patterns forbid an import in a file under `backend/src/@app/<bc>/**` that resolves to `@app/<other-bc>/**`. A per-BC generated sibling `@app/<bc>/<bc>.cross-bc-relations.ts` — the option first considered — would have needed exactly that import, so it is rejected on this ground as well as the two in the design. Keeping the entries in `@config/drizzle/`, which already imports every BC by design, introduces no `@app → @app` import.
- `HR-CODEGEN-001` (blocking) — COMPLY. The generated block stays editable and reconciled through `.origin` like every other generated artifact; the change adds no exemption.
- `HR-FLOWS-001` (blocking) — COMPLY. No hand-written flow is added; the SDL field for `hub.app.accounts` is generated output, not a composite flow.
- `HR-BARRELS-002` (blocking) — COMPLY. No `@bridges` barrel is touched.
- `HR-BARRELS-003` (informational) — COMPLY. The generated entries import through module barrels, matching the existing mechanism's import style.
- `HR-MODES-001` (informational) — COMPLY. This is Framework-mode work by declaration: it changes the generation contract, which Solution mode may not touch.
- `HR-PORTS-001` (blocking) — COMPLY. Its path globs (`backend/src/@aurora/**`, `frontend/src/@aurora/**`) do not reach `@config/`, but it is the rule that drove this file into `@config/` rather than `@aurora/` (decision of 2026-07-04, recorded in the file's own header). That decision is preserved: the block stays in app territory.

**Coverage gap, recorded not fixed**: `backend/src/@config/drizzle/aurora-drizzle-schema.ts` matches NO `byPath` pattern in `blueprint/harness-rules-index.json`. It is ungoverned by accident, not by a declared exemption, and this change leaves it that way. Extending coverage cannot happen here: a Harness Rule changes only through its own deliberate architectural change, by derogating the rule and creating a new identifier. It needs a separate change.

## Impact

**Generator (`packages/cli/`, Framework mode only)**

- `src/generator/domain/relations-builder.ts` — the `isSameBoundedContext` gate at line 146, and a cross-BC entry builder beside the existing same-BC ones.
- `src/generator/utils/relations-file.ts` — the upsert mechanism extended to target the cross-BC block at the merged assembly point, under the same idempotency contract.
- The GraphQL SDL emission for a cross-BC many-to-many navigation field (`hub.app.accounts`) needed NO code change — measured (tasks.md 6.1/6.2) and confirmed already correct; `test/codegen/backend/cross-bc-navigation-field.test.ts` locks the behaviour in as a regression guard.
- `packages/cli/` is deliberately not a workspace member: tests run with **mocha** via `pnpm cli:test`. It is also in the dispatcher's `FORBIDDEN_PATHS`, so **this change is not dispatchable to a headless worker** — it needs an interactive session.

**Backend**

- `backend/src/@config/drizzle/aurora-drizzle-schema.ts` — the `crossBcRelations` block becomes generated; its header comment is rewritten. Its companion spec `aurora-drizzle-schema.spec.ts` pins the key-count invariant and will need to cover the generated shape.
- `backend/src/@api/hub/app/hub-app.graphql` — the `accounts` field on `HubApp` lands here through the regeneration of `hub` (task 7.3/7.4), not a generator code change: the SDL template already emits it correctly, the committed file is only stale.
- Regeneration reaches every BC that declares a cross-BC relation: `business-partner-portal`, `hub`, `o-auth`, `reporting`, `dashboard`, `iam`, `production-planning`, `biller`.

**Documentation**

- `docs/PRD-RELACIONES-CRUZADAS.md` is mirrored into `packages/cli/src/templates/monorepo/docs/`. The packager mirror must be regenerated before pushing, or the drift check fails the PR.

**Declared surface, needing an explicit decision**

The merged registry authorises more than display: `tenant.name` and `application.name` are declared `sortable`, `filterable` and `searchable`, and `where` translation runs through `relationsFilterToSQL()` against the same merged registry. Cross-BC filtering and ordering are therefore live today, and systematising emission systematises that capability across every declared cross-BC relation. This is an architecture question, not a vulnerability — the masked-property guard already closes the hidden-field oracle (see BR-IAM-USER-002 above). The question is whether exposing a related BC's non-masked columns for filtering and ordering is intended. It is declared here so it is decided rather than discovered.

**Out of scope**

- Deleting the 7 declared cross-BC relations that no UI consumer reads — owner: task **T-4.3**, which this change's evidence shrinks from "18 modules" to a much smaller job.
- The 12 references whose module or BC is not generated yet — nothing to fix until they are; this change makes them visible by reporting the skip.
- Extending harness-rule coverage to the assembly point — needs its own change, per the gap recorded above.

**Assumption this rests on**

The bounded contexts share ONE database and will keep sharing it. A database-level join across contexts is possible only under that assumption; if a context is ever split out, every one of these relations breaks at once. It is stated openly in the design rather than buried.
