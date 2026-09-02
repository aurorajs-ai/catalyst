## Why

Field masking is bypassable. `@Format` masks a field only when the OUTPUT row key literally equals
the `FieldSchema` entry's `name` (`format-record.functions.ts` — `if (!(field.name in result)) continue;`),
and the Aurora Query DSL lets the caller choose that key. `buildAggregationSelection`
(`packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts:572`) uses
`aggregateField.as` verbatim, and neither `drizzle.criteria.ts` nor `QueryDslValidator` holds a
single reference to `FieldSchema` — by design. The two mechanisms were never paired.

Measured with a reader account holding ONLY the module read permission (no `dPermissions.all`), each
vector returning the raw sentinel value:

1. GraphQL aggregation alias onto a declared field —
   `oAuthGetAccessTokens(query: { aggregation: { fields: [{ fn: "max", field: "token", as: "name" }], groupBy: ["id"] } }) { id name }`
2. GraphQL `paginate`, whose `rows: [JSON]!` is untyped — the same aggregation under any alias
3. REST `POST /o-auth/access-tokens/get` with an arbitrary `as` key
4. `where: { token: { iLike: 'sentin%' } }` — a working prefix oracle (correct prefix returns the
   row, wrong prefix returns empty), which extracts the value character by character
5. `order: [{ field: 'token' }]` — accepted, not rejected

The same alias drains `IamUser.password` through `iam.user.get`. Severity is not theoretical: an
`OAuthAccessToken.token` is a JWT usable as `Bearer` as-is (validation is stateless and never
consults `isRevoked`), so leaking it escalates to impersonating any live session;
`IamUser.twoFactorAuthenticationSecret` is `type: secret`, so leaking it defeats 2FA;
`IamUser.password` is a bcrypt hash, so leaking it enables offline cracking.

`BR-OAUTH-ACCESSTOKEN-001` already records these exact five vectors as residual exposure and states
they are "closed by a framework change, not by this rule". **This change is that framework change.**

## What Changes

- **NEW** — a masked-property query guard in `packages/core-back`: given an aggregate's
  `FieldSchema`, it rejects any reference to a property whose declared type is `secret` or
  `password` inside a query statement's `where`, `order`, or `aggregation` (`fields[].field` and
  `groupBy[]`), recursing through relation keys via the schema's `relation` entries and resolving
  top-level `order` dot-paths.
- **NEW** — the guard runs at the repository seam. The `composeStatement*Hook` family
  (`composeStatementFindHook`, `…FindByIdHook`, `…GetHook`, `…PaginateHook`, `…CountHook`,
  `…MaxHook`, `…MinHook`, `…SumHook`, `countStatementPaginateHook`) in `drizzle.repository.ts` and
  `drizzle-catalyst.repository.ts` stops being a no-op passthrough and asserts the guard. Chosen
  because it is the only seam that already runs on all read operations — `count`, `max`, `min` and
  `sum` included, none of which carries a `@Format`/`@ApplySchema` decorator — and it sees the
  FULLY MERGED `queryStatement + constraint`. Measured: `rg -n "composeStatement"` returns ZERO
  hits in `backend/src` and ZERO in `packages/cli`, so nothing overrides these hooks today and
  nothing can regress. Five sibling hooks of the same shape are added for the WRITE operations that
  accept a caller-supplied statement (`updateById`, `update`, `updateAndIncrement`, `deleteById`,
  `delete`): the same predicate there reproduced the disclosure oracle on a write permission alone,
  destructively on `deleteById`, so the guarantee is not read-only. The `column` argument of
  `max`/`min`/`sum` is asserted inside `executeAggregate`, the only place the statement it
  synthesizes exists.
- **NEW** — an aggregate → `FieldSchema` registry in `packages/core-back` holding EVERY aggregate
  the application exposes (not only the ones declaring a masked property: the guard follows
  relation edges through the PARENT's schema, so an unregistered parent leaves every masked child
  behind it queryable), keyed by the
  `aggregateName` string that every generated repository already assigns in its constructor
  (`this.aggregateName = 'OAuthAccessToken'`), populated by the app through the same
  composition path that already carries `{ schema, relations }` into the Drizzle engine. **No
  change to the generation contract and no change to any `packages/cli` template.**
- **NEW** — an explicit, branded exemption
  (`unsafeAllowMaskedPropertyQuery({ aggregate, properties, reason })`) that a caller must pass per
  call, naming the exact aggregate it is scoped to, the exact properties and a written reason. The
  brand is verified at runtime, not only by the compiler, because a single cast defeats a
  compile-time-only brand. Trust
  stops being implicit-by-layer: the two internal services that legitimately filter by
  `OAuthRefreshToken.token` declare an auditable exemption, and all new code is blocked by default.
- **NEW** — a translated error body so a rejection reaches the caller as a usable 403 instead of
  today's generic 500 (`QueryDslError` is a bare `Error`, thrown from one call site with no
  try/catch, no global exception filter and no Apollo `formatError`).
- **NEW** — a static contract test asserting (a) the registry covers every aggregate whose
  `FieldSchema` declares a masked property, and (b) the exemption call sites match a reviewed
  allowlist, so a new exemption cannot be added silently.
- **BREAKING** — the query surface for masked properties. A `where`, `order`, or `aggregation`
  clause naming `IamUser.password`, `IamUser.twoFactorAuthenticationSecret`,
  `IamUser.rememberToken`, `OAuthApplication.secret`, `OAuthAccessToken.token` or
  `OAuthRefreshToken.token` now returns 403 instead of executing. See "Impact — who could notice".
- **NOT in scope, recorded as a residual**: the CLI's `getRaw` handler template carries no `@Format`
  at all. All four masked-property aggregates exclude `getRaw` today, so nothing leaks — but if
  `getRaw` were ever enabled on such an aggregate the leak would be total, and this guard would not
  stop it (the guard rejects querying BY a masked property; it does not mask a returned value).
  Fixing the template is a generation-contract change and is deliberately left out.

## Capabilities

### New Capabilities

- `masked-property-query-guard`: a property declared `secret` or `password` is not referenceable
  from a query statement's `where`, `order`, or `aggregation` on any repository read operation,
  unless the call declares an explicit named exemption; the rejection is a translated 403; the
  Query DSL validator and the Drizzle criteria translation stay schema-agnostic.

### Modified Capabilities

- `oauth-token-confidentiality`: the requirement "An issued OAuth token is never returned by an API
  read surface" carries a "Residual exposure — not closed by this requirement" paragraph naming the
  five vectors. Those vectors are closed here, so the paragraph stops being true and must be
  replaced by the guarantee the code actually enforces plus the residuals that genuinely remain.
- `secret-property-type`: the requirement "server-side reads bypass masking; masking recurses
  through relations" grants a server-side repository read unconditional access to the raw value.
  Reading the value stays unconditional; *filtering, sorting or aggregating by* the property now
  requires the explicit exemption.

## Business rules affected

- `BR-OAUTH-ACCESSTOKEN-001` — **deroga**. Its `Enunciado` states as fact that five Query-DSL
  vectors are residual exposure, and its case table rows 7-11 record the raw value coming back.
  This change flips all five to a rejection, so those rows become false. Per the catalog convention
  (semantic change to the case table = derogate + create new) it is derogated, not edited in place.
  This is not a contradiction to halt on: the rule's own text names "un cambio de framework" as the
  closure path, and this is that change.
- `BR-OAUTH-APPLICATION-001` — **mantiene**. Its claim that `OAuthApplication.secret` "solo se
  compara, nunca se devuelve legible" is today falsifiable through the aggregation-alias vector.
  This change makes the claim enforceable without altering any row of its case table, so no
  derogation is required.
- `BR-IAM-USER-001` — **extiende**. Its case table is silent on `where` / `order` / `aggregation`,
  so nothing in it becomes false; the new query-surface behavior for `password`,
  `twoFactorAuthenticationSecret` and `rememberToken` is additive and belongs in a sibling rule.
- `BR-HUB-APP-003` — **mantiene**. `hubSanitizeEagerLoads()` (its layer 1) strips `relations` /
  `include` so `OAuthApplication` cannot be eager-loaded from a HUB read at all; this guard rejects
  masked-property *references*, which is a different construct. Layer 1 is neither redundant nor
  superseded, and all seven of its case rows stay true.

### Nuevas

- en `o-auth/access-token` — El `token` de `OAuthAccessToken`/`OAuthRefreshToken` se enmascara en
  toda lectura declarada y no es referenciable desde `where`, `order` ni `aggregation` (sucesora de
  BR-OAUTH-ACCESSTOKEN-001, sin la salvedad de exposición residual)
- en `iam/user` — Los campos sensibles de `IamUser` no son referenciables desde `where`, `order` ni
  `aggregation`, y su lectura cruda server-side exige una exención explícita y nominada

No new Harness Rule is proposed. The invariant is enforced mechanically — by the guard at the
repository seam and by the static contract test over the exemption allowlist — so an advisory HR
(five of the six active rules have no `detect` field and never auto-block) would add ceremony
without adding enforcement. This mirrors the judgment already recorded in
`systematize-translated-errors`, which declined an HR for the same reason.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking, `backend/src/@app/**`) — **COMPLY**. The two exemption call sites are
  hand-written protocol-flow services under `@app/o-auth/flows/` with no
  `@aurora-catalyst-generated` header; they are edited in place. No shadow module, no parallel file.
- `HR-MODES-001` (informational, `backend/src/@app/**`) — **COMPLY**. Framework mode: the guard, the
  registry and the exemption primitive are generalized reusable mechanisms in
  `packages/core-back`, consumed by the app. `packages/cli` is not touched.
- `HR-ACL-001` (blocking, `backend/src/@app/**`) — **COMPLY**. No `as unknown as` anywhere; the
  exemption is a branded interface produced by a factory, and the registry is typed
  `Record<string, FieldSchema[]>`.
- `HR-PERSISTENCE-001` (blocking, `backend/src/@app/**`) — **COMPLY**. Read-path only; no update
  payload is computed, so `Obj.diffAtomic` does not apply.
- `HR-FLOWS-001` (blocking, `backend/src/@app/**`) — **COMPLY**. The two edited files are existing
  services inside the already-established `o-auth/flows/` structure; no new flow, no new dispatch,
  no transport change.
- `HR-BARRELS-002` (blocking) / `HR-BARRELS-003` (informational) — **COMPLY**. The registration
  file imports each `*FieldSchema` from its module barrel (`@app/<bc>/<module>`), the sanctioned
  public surface. Inside `packages/core-back`, the repositories import the guard by deep path to the
  leaf file rather than through the `modules` barrel, so no barrel closes an import cycle.
- `HR-PORTS-001` (blocking, `backend/src/@aurora/**`) — **COMPLY**. The registration lives in
  `@config/` (app territory), not `@aurora/`, exactly as
  `@config/drizzle/aurora-drizzle-schema.ts` does and for the same recorded reason: it imports from
  `@app/**`, and `@aurora/` must stay wholesale-replaceable with zero app-specific knowledge.
  `@aurora/` only forwards an opaque options shape.

No active Harness Rule declares a `byPath` pattern matching `packages/core-back/**`,
`backend/test/**`, `scripts/**`, or `frontend/public/i18n/**`.

## Impact

**Code**

- `packages/core-back/src/modules/type-handlers/` — new masked-property registry, guard, exemption
  primitive, and error class (co-located with `formatRecord`, whose blind spot they close).
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts`
  — one shared assertion helper reading `this.aggregateName`.
- `.../drizzle.repository.ts` and `.../drizzle-catalyst.repository.ts` — the nine READ
  `composeStatement*` / `countStatementPaginate` hook defaults in each stop being no-ops and gain an
  optional exemption parameter, and FIVE write hooks of the same shape are added per class
  (`composeStatementUpdateByIdHook`, `…UpdateHook`, `…UpdateAndIncrementHook`, `…DeleteByIdHook`,
  `…DeleteHook`) — fourteen per class, twenty-eight in total. The read and write methods forward the
  exemption. Zero existing overrides, measured.
- `backend/src/@config/drizzle/aurora-field-schemas.ts` — the hand-written registration of EVERY
  aggregate the application exposes (60), not only the four that declare a masked property: the
  guard follows relation edges through the PARENT's schema, so an unregistered parent leaves every
  masked child reachable from it queryable. Follows the shape and the recorded placement rationale
  of its sibling `aurora-drizzle-schema.ts`.
- `backend/src/app.module.ts:35` — one added property on the existing `CoreModule.forRoot({ relations, schema })`
  call. `backend/src/@aurora/core.module.ts` needs no change at all: it forwards the options object
  verbatim, so it stays opaque to app specifics by construction.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts:145`
  and `.../revoke-token/services/o-auth-revoke-token.service.ts:39` — the only two internal call
  sites that filter by a masked property; both gain a named exemption with a written reason. The
  two sites that read the raw VALUE after a lookup —
  `o-auth-authenticate-application.function.ts:54` and
  `iam-find-user-by-username-password.service.ts:33` — do not filter by a masked property and are
  unaffected.
- `frontend/public/i18n/{en,es}.json` — one new root-scope `Errors.*` key.
- `backend/test/acceptance/o-auth/` — regression e2e for the measured vectors, plus the
  relation-bypass shapes, the write-path oracles and the malformed-statement shapes. The suite owns
  every fixture it touches (its own OAuth application/client, its own rows), because the deploy
  pipeline runs the acceptance suites in parallel workers against one database.
- `scripts/contracts/` — the registry-coverage, registry-VALUE and exemption-allowlist contract
  test, in the existing `test:contracts` suite.
- `packages/cli/src/templates/{backend,frontend}` — packager OUTPUT, regenerated by
  `node scripts/packager/publish.mjs`, so a newly scaffolded project inherits the registration and
  the locale key. Not a hand edit and not a generation-contract change.

**APIs — who could notice the BREAKING change**

- Nobody in this repository. Measured: ZERO `order` or `aggregation` blocks over a masked property
  anywhere in `backend/src` or `frontend/src`; exactly two `where` clauses (both exempted); no
  masked property is emitted as a data-table column, a GraphQL fragment field, or a form control,
  because the CLI's `isMaskedReadProperty` predicate already excludes them; no report cube
  references one.
- A third-party or satellite consumer of the hub API that filtered, sorted or aggregated by one of
  the six properties would start receiving 403. Token revocation from a satellite goes through the
  `/o-auth/token` flow services (exempted), not through a public `where` clause, so the supported
  flows are unaffected.
- An unregistered aggregate is NOT guarded — the registry lookup returns nothing and the query
  proceeds. That is a real fail-open, closed by the contract test in CI rather than at runtime; it
  is stated as such in the spec instead of being claimed away.

**Dependencies**

- Depends on nothing. Aligns with the OPEN change `systematize-translated-errors`, which owns the
  `translatedError()` factory, the migration of the 72 existing error bodies, the 44 i18n key
  renames and the CI contract guard for error bodies. This change does NOT build or absorb any of
  that: it authors ONE new error body that already conforms to that change's contract
  (`statusCode` present and equal to the real status, `params` never `placeholders`, key present in
  both `en` and `es`), and migrating that single throw site to the factory once it exists is
  recorded as a post-archive follow-up.
