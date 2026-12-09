## Context

See `proposal.md` (Why) for the leak. The shape of the code that produces it, measured on this
branch:

- **Two relation registries that disagree.** Drizzle accepts any relation in
  `backend/src/@app/*/*.relations.ts`; `@Format` and the masked-property guard know only the
  `FieldSchema`. A script comparing both over every BC found 150 Drizzle relations, 140 declared in
  the `FieldSchema` of the same aggregate with the SAME target and cardinality (0 mismatches), and 10
  undeclared:
  - custom-field value → parent: `FixtureCustomFieldParentCustomFieldValue.customFieldParent`,
    `FixtureCustomFieldChildCustomFieldValue.customFieldChild`,
    `BusinessPartnerPortalLegalEntityCustomFieldValue.legalEntity`,
    `BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue.purchaseInvoiceHeader`,
    `BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue.purchaseInvoicePosition`,
    `IamTagCustomFieldValue.tag`;
  - i18n: `CommonCountry.countryI18n`, `CommonCountryI18n.country`,
    `FixtureCustomFieldParent.customFieldParentI18n`,
    `FixtureCustomFieldParentI18n.customFieldParent`.
  - `IamTagCustomFieldValue.tag` is a stale entry: `iam.relations.ts:113-115` declares it, but
    `iamTagCustomFieldValue` is not a key of `iamSchema` (`iam.relations.ts:18-29`) and
    `blueprint/iam/tag.aurora.yaml` no longer declares `hasCustomFields`. It is unreachable at runtime
    and this change does not touch it.
- **Where the walkers stop.** `formatRecord` iterates `FieldSchema` entries only
  (`packages/core-back/src/modules/type-handlers/functions/format-record.functions.ts:38-99`), so an
  undeclared relation key passes through raw. The masked guard skips any key it does not find in the
  schema: `assertRelationsBlockSafe` (`masked-property-query.guard.ts:276`
  `if (!field || !isFieldSchemaRelation(field)) continue;`), `assertWhereClauseSafe` (`:219`) and
  `assertDotPathSafe` (`:173`).
- **Which statement the guard sees (correction of the task brief).** The guard is NOT limited to
  `queryStatement`: every read hook receives `criteria.mergeQueryConstraintStatement(queryStatement,
  constraint)` (`drizzle.repository.ts:52-56, 102-106, 143-155, 186-190, 221-225`;
  `drizzle-catalyst.repository.ts:55-59` and siblings), a deep merge that keeps both sides'
  `relations` (`drizzle.criteria.ts:250-270`); the paginate total runs on `constraint` alone
  (`drizzle.repository.ts:45-49`). So `constraint` is already walked; what lets it through is the
  skip-unknown policy, not the missing statement.
- **The single choke point.** Every path from a DSL statement to SQL calls
  `DrizzleRepositoryBase.translateStatement` (`drizzle-base.repository.ts:134-144`): `executeFindMany`
  (`:374`), `executeFindFirst` (`:510`), `executeCount` (`:532`), `executeAggregate` (`:563`) and every
  write in `drizzle.repository.ts` (`:517, 583, 651, 740, 776`) and `drizzle-catalyst.repository.ts`
  (`:536, 603, 672, 762, 798`). No code in `backend/src` or `packages/core-back/src` calls
  `criteria.implements`/`translate` outside it; the direct `connection.query.<pivot>.findMany` calls in
  ten generated repositories are internal pivot synchronisation with no client statement.
- **The existing Drizzle guard.** `assertKnownRelationsInWith` / `assertKnownRelations`
  (`drizzle-base.repository.ts:329-368`) checks only the translated `with` (the `relations` block)
  against the Drizzle registry, throws a 500 "Unknown relation", and is a no-op when the connection
  has no registry.
- **The i18n consumer.** `CoreAddI18nConstraintService.add` (`core-add-i18n-constraint.service.ts:67`)
  writes `<module>I18n` (or `<relation>.<module>I18n`) into `constraint.relations`, and
  `rewriteI18nFieldReferences` (`:162`) rewrites `where` keys into a `<module>I18n` node (`:358`) and
  `order` fields into `<module>I18n.<field>` / `<relation>.<module>I18n.<field>` (`:411`). Its D7
  presence check (`:435`) reads `relations` on either statement. Under the new check every one of
  those relation references must be declared.
- **No i18n `FieldSchema` exists today.** The parent's `FieldSchema` already carries the translated
  columns flat (`common-country.field-schema.ts:104-136`) because the read services flatten
  `countryI18n[0]` onto the row before `@Format` runs. `getI18nTableAggregateName`
  (`packages/cli/src/generator/domain/i18n-table.ts:58-61`) already names "the companion's own
  GraphQL type / FieldSchema target, if ever needed", and `getI18nTableProperties` (`:120-140`)
  already computes the companion's column set. The two i18n repositories (`CommonCountryI18n`,
  `FixtureCustomFieldParentI18n`) are the reviewed unregistrable aggregates of
  `scripts/contracts/masked-property-guard.test.ts:70-83`, and none of their callers passes
  `relations` (measured on the create/update/delete services of `common/country`).

## Goals / Non-Goals

**Goals:**

- One check, at the one seam every statement crosses, that makes "declared in the `FieldSchema`" the
  only way to traverse a relation.
- Declare the single legitimate consumer (parent → i18n companion) so nothing that works today breaks.

**Non-Goals:**

- Removing the Drizzle back-relations (approach C, rejected by the owner) or touching the
  relations builder.
- Rejecting unknown COLUMNS. The check is about relations; an unknown column keeps today's criteria
  error. Columns the `FieldSchema` omits on purpose (`rowId`) stay filterable.
- Registering the i18n `FieldSchema` targets in `aurora-field-schemas.ts` or changing the masked
  guard's own fail-open branch.
- Cleaning the stale `iamTagCustomFieldValue` relations entry.

## Decisions

### D1 — Run the check inside `translateStatement`, before `criteria.implements`

`translateStatement` is the only path from a DSL statement to SQL (Context), it receives the
statement that will execute (merged, plus every server addition made before the repository), and it
is not a hook a subclass overrides. The check runs first in it, so its 400 wins over the criteria's
and Drizzle's 500s for the same statement.

Alternatives:

- **Inside `assertQueryAvoidsMaskedProperties` (hook seam).** Sees the merged statement too, but a
  subclass that overrides a `composeStatement*Hook` without delegating bypasses it — the residual the
  masked spec records. Rejected: the new invariant must not carry that residual.
- **Inside `executeFindMany` / `executeFindFirst` next to `assertKnownRelationsInWith`.** Covers only
  the `relations` block of two reads; a `where` EXISTS filter through a back-relation also runs in
  `executeCount`, `executeAggregate` and every write where. Rejected.
- **Inside `DrizzleCriteria` or `QueryDslValidator`.** Forbidden by the
  `masked-property-query-guard` requirement "The DSL validator and the criteria translation stay
  schema-agnostic". Rejected.

`assertKnownRelationsInWith` stays. It now fires only for a relation the `FieldSchema` declares but
the Drizzle registry lacks — a server misconfiguration, correctly a 500 — and it remains the guard
for a connection without a `FieldSchema` registry in unit tests. Ordering: masked guard (hook, 403)
→ this check (`translateStatement`, 400) → DSL validator and criteria → `assertKnownRelationsInWith`
(500). A masked reference behind a declared relation still answers 403; one behind an undeclared
relation now answers 400 (the masked guard skips it, this check rejects it).

### D2 — Classify `where` keys with the Drizzle registry; everything else with the `FieldSchema`

A `relations` key, and every non-final segment of an `order` / `aggregation` dot-path, is a relation
by DSL definition, so the `FieldSchema` alone decides: not a declared relation entry → 400. A `where`
key is ambiguous (column, logical connector or relation), and the `FieldSchema` cannot tell an
omitted column (`rowId`) from a relation. The walker therefore descends the Drizzle registry in
parallel (`resolveRelationsContext()` for the root, `tableRelations[name].targetTableName` per hop)
and treats a `where` key as a relation only when the current table's Drizzle relations contain it.
When the connection has no relations registry, a relation filter cannot compile at all
(`resolveRelationsContext` returns `undefined`), so there is nothing to classify in `where`.

The walker lives in a new leaf file beside the base repository
(`packages/core-back/src/infrastructure/persistence/drizzle/repositories/` — final name chosen at
apply), imports `getRegisteredSchema` / `getAggregateNameForSchema` by deep leaf path like the base
repository already does (`drizzle-base.repository.ts:14-18`, design D3 of the masked guard: no barrel
import on this seam), and reuses `DEFAULT_MAX_DEPTH`. It follows the masked guard's tolerant contract
(`unknown` input, skip what it cannot walk, iterative `indexOf` dot-path walk) so malformed shapes
reach the validator.

Alternatives:

- **Extend the masked guard.** Its policy is skip-unknown by design and it has no Drizzle registry;
  flipping it to reject-unknown is a policy switch on a security path, the exact reason the tenant
  classifier refused to share it (`tenant-query-classifier.ts:11-14`). Rejected.
- **Reuse the tenant classifier.** Deny-unknown for columns too, one hop only, opt-in per decorator.
  Different policy. Rejected.
- **Heuristic `where` classification without the registry** (an object value with no operator key
  is a relation). Wrong for jsonb-shaped values and unprovable. Rejected.

### D3 — Error shape: a translated 400, modelled on `TenantScopeQueryRejectedError`

A new error class extends `BadRequestException` with body `{ statusCode: 400, error: 'Bad Request',
message, translation: 'Errors.RelationNotQueryable', params: { relation, aggregate } }`, same shape
as `TenantScopeQueryRejectedError` (`tenant-scope.errors.ts:84-94`) and `MaskedPropertyQueryError`
(`masked-property-query.error.ts:23-33`), so the GraphQL pipeline carries `statusCode` and
`translation` in `extensions.originalError`. `relation` is the path the client sent (for example
`customFieldValues.customFieldParent`), `aggregate` is the owner of the schema being walked when the
rejection fires, resolved with `getAggregateNameForSchema` and falling back to the last known name
(same rule as the masked guard's `resolveOwningAggregateName`). The message never carries a value.
The key is added to `frontend/public/i18n/en.json` and `es.json` beside `MaskedPropertyNotQueryable`
(`:27`). 400 and not 403: the caller asked for a shape the API does not offer, it did not touch a
protected value.

### D4 — No registered `FieldSchema` + a relation reference → 500 (fail closed)

The masked guard fails open for an unregistered aggregate; doing the same here would re-open the
whole class for any aggregate someone forgets to register, and golden rule 2 forbids a guard that
switches itself off when its wiring is missing. A statement with no relation reference is unaffected,
so the two unregistrable i18n satellites keep working (their callers pass no `relations`). In this
repository every other aggregate is registered and `scripts/contracts/masked-property-guard.test.ts`
fails CI otherwise; in a scaffolded project `catalyst generate` registers each module in
`project.composition.ts` `projectFieldSchemas` (`backend/src/project.composition.ts:9, 69-77`, covered
by `packages/cli/test/generator/engine/code-writer/code-writer-field-schema-registry.test.ts`). The
cost is real and accepted: a `core-back` consumer that registers nothing and requests relations now
fails with a 500 naming the aggregate. The `maskedPropertySchemas` option doc
(`drizzle-config.module.ts:21-28`, "a consumer that registers nothing sees no behavior change") is
rewritten to the new contract. `DrizzleConfigModule` options are not renamed (no incident asks for it).

The two i18n satellites stay in `REVIEWED_UNREGISTRABLE_AGGREGATES`, but the reason the contract
test states for them (`scripts/contracts/masked-property-guard.test.ts:70-81`: "no `.eta` template
emits a dedicated FieldSchema export for an i18n-table companion") stops being true after D6. The
comment is rewritten to the present state: the companion's `FieldSchema` exists as the parent's
relation target, the satellite repositories are not registered under their own key, none of their
callers passes a relation, and this check fails closed if one ever does. Registering them is not
needed by any consumer (YAGNI).

Deviation found at apply: the contract test also scans every `export const <X>FieldSchema` and
demands a registry entry, so the two companion exports would fail it. The companion's `FieldSchema`
is a relation target reached through `target()`, never looked up in the registry, so the test now
skips `REVIEWED_UNREGISTRABLE_AGGREGATES` in the two export-driven assertions (the "declares a
masked property" attribution is file-level, which would also misattribute the fixture companion).

The core-back unit specs that pass `relations` through a repository without registering a schema
(`drizzle-base.repository.spec.ts`, `drizzle-catalyst.repository.spec.ts`,
`drizzle.repository.spec.ts`) register one in their setup and reset it after.

### D5 — Server-added relations: every one is declared once the i18n companion is

Inventory of code that adds a relation to a statement before the repository runs:

| Origin | Relations added | Declared today? |
| --- | --- | --- |
| `CoreAddI18nConstraintService.add` / `rewriteI18nFieldReferences`, called by the read and post-write handlers of `common/country` (`countryI18n`), `common/administrative-area-level-1/2/3`, `fiscal/tax`, `business-partner-portal/partner-address`, `business-partner-portal/legal-entity` (`country.countryI18n`), `fixture/custom-field-parent` (`customFieldParentI18n`), `fixture/custom-field-child` (`parent.customFieldParentI18n`) | `<module>I18n` in `relations`, `where`, `order` | **No** → declared by D6 |
| `@TenantConstraint` (`tenant-constraint.decorator.ts:133-135`) | none (adds a `where` predicate on the tenant column) | n/a |
| Hand-written handlers, services, workers and `@bridges` adapters (e.g. `relations: { state: { relations: { category: true } } }`, `{ user, roles, tenants }`, `{ clients }`, `{ application }`, `{ items }`, `{ columns, rows: { relations: { cells } } }`, `{ conditions: { relations: { field, operator } }, actions: { relations: { actionType } } }`, `{ tenant }`, `{ permissions }`) | the listed names | **Yes** — each is a Drizzle relation outside the 10 undeclared, and the 140 declared ones match target and cardinality |
| Generated frontend list/detail resolvers (`customFieldValues: true`, m2m entries) | `customFieldValues`, m2m names | **Yes** |

Consumers that request one of the 10 undeclared relations and would break: grep over `frontend/src`,
`backend/src`, `backend/test` and `packages/core-back/src` finds only the i18n companion — the
handlers above and three e2e specs
(`backend/test/acceptance/common/country-i18n-search.e2e-spec.ts:288`,
`backend/test/acceptance/business-partner-portal/legal-entity-country-search-sort.e2e-spec.ts:270`,
`backend/test/acceptance/business-partner-portal/legal-entity-country-relation.e2e-spec.ts:159`) — all
of which keep working after D6. No caller requests a back-relation. UNVERIFIED: callers outside this
monorepo (published-package consumers); they get a 400 that names the relation.

### D6 — Generator: declare parent → i18n companion, nothing else

In `packages/cli/src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta`,
when `i18nStrategy === 'table'` and the aggregate has `isI18n` properties (the same predicate as
`getI18nTableExcludedFiles` / `buildI18nTableRelationsModuleEntry`):

- append a relation entry `{ name: <getI18nTableRelationLabel>, type: 'relation', cardinality: 'many', target: () => <getI18nTableAggregateName>FieldSchema }`;
- emit `export const <AggregateName>I18nFieldSchema: FieldSchema[]` in the same file, built from
  `buildFieldSchemaEntries(getI18nTableProperties(schema), 'table')`, so translated columns keep the
  declared type and constraints — including a masked type, which the guard can now see through the
  companion.

The structure mirrors the existing `hasCustomFields` block of the same template (`:59-82`). A small
helper in `i18n-table.ts` exposes the predicate and the entries to the template through the existing
`it.i18nTable` namespace (`template-engine.ts:16, 96`). No change to `relations-builder.ts`,
`custom-field-value.ts` or any DTO/SDL. The new symbol reaches consumers through `domain/index.ts`'s
`export *`. `formatRecord` recursing into `countryI18n` is harmless: the read services delete that
key while flattening, and if it ever survives it is formatted with the companion's types.

Alternative: point the relation's target at the parent's own `FieldSchema` (it already lists the
translated columns). Rejected: it would declare the parent's relations as reachable from the
companion, which Drizzle does not have.

Affected modules: `blueprint/common/country.aurora.yaml` and
`blueprint/fixture/custom-field-parent.aurora.yaml` (the only `i18nStrategy: table` YAMLs). The five
`hasCustomFields: true` modules (`fixture/custom-field-parent`, `fixture/custom-field-child`,
`business-partner-portal/legal-entity`, `purchase-invoice-header`, `purchase-invoice-position`) are
regenerated to prove their `FieldSchema` does not change. `common` is a published package, so the
packager mirror changes.

### D7 — Rules and processes

- `BR-TOOLS-CUSTOM-FIELD-007` and `BR-IAM-USER-016` (active) describe invariants this check restores
  and complements; the new guard's JSDoc cites both with `@rule`. No rule changes, so no promote.
  `BR-OAUTH-ACCESSTOKEN-001` (and its successor `-002`) are derogated; nothing to declare.
- `BR-BPP-SUPPLIER-DOCUMENT-021`: `@TenantConstraint` runs before the handler, so its 400
  `Errors.TenantScopeQueryRejected` still answers first on the tenant reads.
- Harness: `HR-CODEGEN-001` (regen through `--force` and `.origin` reconciliation), `HR-BRIDGES-004`
  (the new target is same-file, no cross-BC import), `HR-BARRELS-005` (existing `export *`). The
  `packages/` paths match no harness `byPath` entry.
- Processes: there is no `blueprint/cli/processes.yaml`; no screen path changes in `common`, `fixture`,
  `business-partner-portal` or `tools`.
- Architectural Artifact Gate: the capability (core-back rejects undeclared relations with 400) is
  the owner's approach B; the new walker and error are files inside existing modules following their
  pattern; the new `FieldSchema` export follows the `hasCustomFields` precedent of the same template.

### D8 — Test strategy and runners

Test-first, in this order:

1. e2e (TDD red, AC1) in `backend/test/acceptance/fixture/` reusing the fixture of
   `custom-field-capability.e2e-spec.ts` (real `AppModule`, `ENCRYPTED` definition seeded): `POST
   /fixture/custom-field-parents/paginate` with `query.relations = { customFieldValues: { relations:
   { customFieldParent: { relations: { customFieldValues: true } } } } }` and assert no
   `valueEncrypted` value comes back — fails today (ciphertext returned). Same file, after the fix
   (AC2): 400 `Errors.RelationNotQueryable` for that read, for the same path sent in `constraint`,
   and for `where` / `order` through `customFieldParent`; declared relations
   (`customFieldValues: true`, the i18n reads) still pass. Runner:
   `pnpm --filter aurora-back test:e2e <file>` (script `test:e2e` in `backend/package.json:24`;
   e2e runs against the shared database, keep the run scoped to the file).
2. Unit, core-back, red first: the walker (each relation-reference position, depth, malformed
   shapes, bounded dot-path, unregistered aggregate) and the `translateStatement` wiring (rejects
   before `criteria.implements`; covers a write path; `assertKnownRelationsInWith` still 500s a
   declared-but-Drizzle-missing relation). Runner: `pnpm --filter @aurorajs.dev/core-back test <file>`
   (Vitest, `packages/core-back/package.json:26`).
3. CLI template test, red first, in `packages/cli/test/codegen/backend/` (next to
   `i18n-table-schema-template.test.ts`): a `table`-i18n fixture emits the relation entry and the
   companion target with the expected entries and no back-relation; an embedded / non-i18n fixture
   is byte-identical; a `hasCustomFields` fixture's value target has no relation entry. Runner:
   `pnpm cli:test`.

## Risks / Trade-offs

- [A published-package consumer that registers no `FieldSchema` and requests relations breaks with a
  500] → The message names the aggregate; the generated composition registers every module; the
  release is flagged breaking.
- [A future hand-written relation consumer forgets to declare its relation] → It fails at its first
  request with a 400 naming the relation — a visible failure at the change that introduced it, which
  is the point of the invariant.
- [`where` classification depends on the Drizzle registry matching the `FieldSchema` targets] →
  Measured: 140/140 declared relations match target and cardinality. A future divergence makes the
  walker check the next hop against the `FieldSchema` target, which is the stricter side.
- [A misspelled relation now answers 400 instead of 500] → Intended; it is a client error.
- [The masked guard still fails open for an unregistered aggregate] → Out of scope; with this check,
  such an aggregate can no longer traverse a relation at all.

## Migration Plan

Single PR: core-back check + CLI template + regenerated modules + mirror. No data migration. Rollback
is a revert of the PR; the regenerated `FieldSchema` additions are inert without the check.
