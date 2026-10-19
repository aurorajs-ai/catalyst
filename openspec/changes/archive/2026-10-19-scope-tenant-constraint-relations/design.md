## Context

See proposal.md (Why). Current state that shapes the approach:

- `@TenantConstraint` (`packages/core-back/src/domain/decorators/tenant-constraint.decorator.ts`) resolves the account, builds `{ and: [callerWhere, tenantWhere] }` and writes it to `args[constraintIndex]`, keeping the caller constraint's `relations`/`order`/`limit`/`offset`. It never reads the caller `queryStatement`.
- The repository deep-merges query and constraint (`DrizzleCriteria.mergeQueryConstraintStatement`), and `QueryDslValidator` tells a leaf from a relation by SHAPE only (`query-dsl-validator.ts` ~200-206). A relation key in `where` compiles to an untenanted `EXISTS`; `$count` turns it into an oracle.
- Six caller-controlled surfaces reach a relation: (a) a relation key in `where`; (b) the `relations` block, including a relation node's own `where`/`order`/`relations`; (c) a dotted top-level `order`; (d) a dotted `aggregation.fields[].field`/`groupBy`; (e) all of the above inside the client `constraint`; (f) the `field` argument of `sum`/`max`/`min`, which `executeAggregate` (`drizzle-base.repository.ts` ~538) turns into `aggregation.fields[].field`.
- The query argument's position varies: `find-by-id` has `id` at index 1, `update-by-id` and `delete-by-id` have no query, `update` has it at index 2, `sum`/`max`/`min` shift everything by the `field` at index 0.
- Every generated module emits `<Aggregate>FieldSchema` (scalars plus `{ name, type: 'relation', cardinality, target }`). `buildFieldSchemaEntries` (`packages/cli/src/generator/domain/property-mappers.ts` ~582) skips auto-increment properties, so `rowId` is absent; the admin partner-contact list sorts by it.
- Tenancy exists only as the decorator literal the generator emits for `hasTenant: true` (`getTenantProperty`, the `@api` and `additional-@api` templates). partner-contact is the only generated `hasTenant: true` module; the four supplier-document `-tenant` reads carry hand-placed decorators.
- `masked-property-query.guard.ts` already walks `where`/`order`/`aggregation`/`relations` against FieldSchema, iteratively and depth-capped by `DEFAULT_MAX_DEPTH`.

## Goals / Non-Goals

**Goals:**

- One check, in core-back, that rejects every undeclared relation path on every tenant-scoped operation, before any data is read.
- Declaration lives in the YAML; the generator carries it into the decorator; nothing is inferred.
- The admin partner-contact list keeps working with the relations it uses today.

**Non-Goals:**

- Tenant-scoping the TARGET of a declared relation: declaring it traversable is the developer's decision.
- Multi-hop traversal (no measured need).
- Changing `QueryDslValidator` or `DrizzleCriteria`: the check runs before them.
- Publishing the new grammar to SchemaStore; that follows the `aurora-json-schema` publish procedure separately.
- Custom fields on tenant-scoped modules: `customFieldValues` has no YAML property to carry the key, and the generated list and detail always request `relations: { customFieldValues: true }`, so every load of a module combining `hasTenant: true` and `hasCustomFields: true` is rejected with 400. No module combines the two flags today.

## Decisions

### D1 — Deny by default with an explicit declared allow-list (approach B)

A tenant-scoped read may cross only the relations the aggregate declares; everything else is rejected.

- Rejected A, reject every relation: breaks the admin list (relations, `businessPartner.tin` order, relation search) — AC4.
- Rejected C, auto-scope relation targets by detecting a tenant column: infers tenancy from a column name (golden rule 1), leaves tenant-less hops such as `legalEntity` open, and must be built in four translation paths (RQB `with`, `EXISTS`, scoped to-many order, core-fallback join).

### D2 — The check lives in `@TenantConstraint`, before the wrapped method

Order inside the wrapper: resolve the account (missing principal stays `TenantScopeMisconfiguredError`, 500); classify the caller `queryStatement`, the caller `constraint` and the aggregate `field` argument; throw on the first violation; compose the root tenant predicate as today; call the method. Update and delete endpoints that carry the decorator are covered by the same code.

- Rejected: checking in the repository. It sees the merged statement and the exact Drizzle relations, but needs a new channel to carry the allow-list through the CQRS query, and the decorator would still have to exist for the predicate.

### D3 — Classification by FieldSchema, not by shape

For each key at the root: logical `and`/`or` (must be arrays) and `not` (must be an object) recurse; a scalar entry is allowed, and its value is left to `QueryDslValidator`; a relation entry is allowed only if it is in `allowedRelations`, and then its value is classified against `target()` with relations forbidden (one hop); any other key is rejected. Dotted paths (`order[].field`, `aggregation.fields[].field`, `groupBy[]`, the aggregate `field` argument) are classified segment by segment: one scalar segment; or a declared relation followed by exactly one target scalar. A relation node accepts `where` (target scalars only), `order` (target scalar names, no dots), `limit`, `offset`; a nested `relations` key or any other key is rejected. Statement level: `null`/`undefined` is absent; a non-object is rejected; top-level keys outside `where`, `relations`, `order`, `aggregation`, `limit`, `offset` are rejected; `order` must be an array. Logical nesting is capped at `DEFAULT_MAX_DEPTH`, and going past it is rejected.

The walker is new code in `domain/decorators/`, modelled on the masked-property guard (iterative dot-path walk, `unknown`-typed narrowing, same depth constant). It is NOT extracted into a shared walker with that guard: an unknown key means "skip" there and "reject" here, so a shared walker would need a policy switch on a security path. It imports `type FieldSchema` and the pure predicate `isFieldSchemaRelation` from `modules/type-handlers/shared/type-handler.types.ts`, which imports nothing, so no cycle appears. HR-ACL-001: narrowing uses type guards, never a double cast. HR-PORTS-001: no IAM or app type enters core-back.

### D4 — YAML key `relationship.traversableInTenantScope: true`, one hop

The key goes on a relation's `relationship` block (FK side `field` or `type: relationship` navigation side). The generator turns it into `allowedRelations` and emits the options into every `@TenantConstraint` literal. Owner consent was given for this generation-contract change, scoped to the aurora-json-schema key, CLI model and property filters, the controller/resolver templates, regenerating partner-contact, the decorator options and docs. A module that declares nothing is not inert: it rejects every relation. This BREAKING behaviour is recorded in `packages/cli/CHANGELOG.md` [Unreleased] and in the core-back release notes (precedent `RELEASE_NOTES-3.0.0.md`); the version bump itself happens at release time (`pnpm release:core-back`). partner-contact declares `tenant`, `businessPartner` and `account`.

- The names in `allowedRelations` are produced by the same naming `buildFieldSchemaEntries` applies to relation entries (`toCamelCase(prop.name)` for navigation properties, `resolveFieldName(prop)` for FK properties). A CLI test asserts that every emitted name exists as a relation entry of the emitted field schema.
- Grammar: added in place to `aurora-2.0.json` `relationshipDefinition` (`additionalProperties: false` today). This repo's YAMLs carry no `$schema` pragma, and the catalog default is 2.0. It is backward-compatible, so no new version is earned (repo rule).

### D5 — supplier-document: core-back takes relations and shape, the BC keeps `notes`

The four hand-placed decorators get `fieldSchema: BusinessPartnerPortalSupplierDocumentFieldSchema`, `queryStatementIndex` (1 for paginate, `null` for find-by-id) and no `allowedRelations`. `businessPartnerPortalAssertTenantReadStatement` is reduced to one BC rule: `notes` cannot appear in `where` (at any logical depth), `order`, `aggregation.fields[].field` or `aggregation.groupBy`. Same 400 key `businessPartnerPortal.error.tenantReadStatementNotAllowed`. Aggregation over other own columns is accepted (owner decision): the root is tenant-scoped and only `notes` is internal. Without the aggregation clause, `max(notes)` would leak the column. The IBAN-oracle e2e stays as proof that core-back covers the case; its expected key becomes `Errors.TenantScopeQueryRejected`. This is the written AC3 decision. Rule impact: BR-BPP-SUPPLIER-DOCUMENT-010 is derogated and replaced by the successor declared in proposal.md, applied by `/business-rules:promote` after archive. Until then the reduced function cites `@rule BR-BPP-SUPPLIER-DOCUMENT-010`, which stays active during the PR, and the promote step moves the citation to the successor id.

### D6 — Documentation

- `.claude/skills/catalyst-schema/types-reference.md` (with a pointer from `SKILL.md`, Relationship Fields): the key, one hop, deny by default.
- `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md`: the relation contract and the new options. Its tenant inventory is corrected to the present state (partner-contact is `hasTenant: true`).
- The JSON-schema `description` of the key.
- The packager mirror is regenerated (HR-ARTIFACTS-001) and `REGISTRY.md` is refreshed via `catalyst-update-skill-registry`.

### D7 — `rowId` missing from FieldSchema: emit auto-increment properties as readOnly scalars (option A)

`buildFieldSchemaEntries` stops skipping `autoIncrement` properties and emits a scalar entry with the declared type and `readOnly: true`, so the field schema lists every queryable column and deny-by-default can keep rejecting unknown keys.

- Rejected B, a decorator option listing extra scalar columns: a net over an incomplete FieldSchema (golden rule 2). The field schema stays wrong for every other consumer, and the next missing column needs another patch.
- Rejected C, stop rejecting unknown keys and reject only undeclared FieldSchema relations: measured hole. Drizzle relations exist that are not in FieldSchema. `countryI18n` is declared in `backend/src/@app/common/common.relations.ts:24`, but `CommonCountryFieldSchema` has no entry for it, and the same holds for every i18n-table companion. Such a key would pass as a "scalar" and compile to an untenanted `EXISTS`. `customFieldValues`, by contrast, IS emitted in FieldSchema.
- Consequence, with owner consent: the generation contract widens to every module's `*.field-schema.ts`. `sanitize-record.function.ts` rejects a PRESENT readOnly key in a write payload, so a payload that carried `rowId` now gets a 400 instead of passing. The trial regeneration (an early task) measures this before anything relies on it. Any effect on `@Format` output or on `@ApplySchema`/`@Sanitize` beyond "`rowId` becomes a readOnly scalar" stops implementation and goes back to the owner.

### D8 — Decorator options and error

- `fieldSchema: FieldSchema[]` — required. An omitted schema fails type-checking instead of switching the check off (golden rule 2).
- `allowedRelations?: readonly string[]` — default empty, which means deny all.
- `queryStatementIndex: number | null` — required; `null` when the signature has no query argument. A defaulted index would silently leave a query unchecked.
- `aggregateFieldIndex?: number` — emitted only on `sum`/`max`/`min`.
- The options object becomes mandatory. This is BREAKING for every call site: 14 generated partner-contact sites (regenerated) and 4 supplier-document sites (by hand).
- `TenantScopeQueryRejectedError extends BadRequestException` in `tenant-scope.errors.ts`: body `{ statusCode: 400, error: 'Bad Request', message, translation: 'Errors.TenantScopeQueryRejected', params: { path } }`. `statusCode` in the body is required for the GraphQL `originalError` to carry it. `path` is the dot-path of the offending node in the caller's input (for example `query.where.legalEntity`); no tenant id or stored value is included. The translation goes in `frontend/public/i18n/{en,es}.json` (precedent `MaskedPropertyNotQueryable`).

### D9 — Test strategy (TDD, red → green → refactor)

| Area | Test | Runner |
| --- | --- | --- |
| core-back decorator | `tenant-constraint.decorator.spec.ts`. One failing case per surface (a)–(f), plus nested `and`/`or`/`not`, a relation node `where` and nested `relations`, a second hop, an unknown key, a malformed statement, and the allowed shapes. Each rejection asserts the wrapped method was NOT called and the error body (400, key, path), so removing the check makes it fail. | `pnpm --filter @aurorajs.dev/core-back test` |
| core-back error | `tenant-scope.errors.spec.ts` asserts `statusCode` in `getResponse()` | same |
| CLI | `buildFieldSchemaEntries` tests (readOnly auto-increment entry); the traversable-names helper; template rendering tests for the `@api` and `additional-@api` controller/resolver `.eta` (options and indices per signature). Never the generated output. | `pnpm --dir packages/cli install` once, then `pnpm cli:test` |
| supplier-document BC | reduced function spec: `notes` in where/order/aggregation/groupBy rejected; aggregation over own columns allowed | `pnpm --filter aurora-back test` |
| e2e | partner-contact oracle (AC2) and admin shape (AC4); supplier-document expectations moved to the framework key | backend e2e (`vitest.config.e2e.ts`) scoped to `test/acceptance/business-partner-portal/` |

### D10 — Aggregation and relations are mutually exclusive (option A)

Finding: a tenant-scoped read could forge the parent id of an aggregated row. With `aggregation: { fields: [{ fn: 'max', field: 'notes', as: 'id' }] }` plus `relations: { businessPartner: true, account: true, tenant: true }`, the statement routes to the core fallback, the `as` alias becomes the selection key, and `row.id` is a client-planted value. `attachRelations` then re-queries the table with `{ id: { in: [row.id] } }` without the tenant predicate and copies the foreign row's relations onto the response.

Decision: `QueryDslValidator` rejects a non-empty `relations` block together with `aggregation`, for every read (not only tenant-scoped ones), with its existing `QueryDslError` at `$.relations`. Reason: an aggregated row has no row identity, so shaping relations onto it is meaningless and lets the client choose the id the relations are loaded from. The validator sees the merged statement (`DrizzleCriteria.implements` runs after `mergeQueryConstraintStatement`), so relations arriving from the constraint are covered. An empty `relations: {}` shapes nothing and is accepted. The synthesized statement of `max`/`min`/`sum` drops `relations` like it already drops `order`/`limit`/`offset`, so the port keeps ignoring a caller `relations` there.

- Rejected B, the classifier rejects an `as` equal to a FieldSchema name: patches one trick and leaves `attachRelations` trusting a client id.
- Rejected C, AND the original `where` into the `attachRelations` query: a safety net over a visible problem (golden rule 2).
- Measured: no production code sends `aggregation` together with `relations` (the frontend sends no aggregation; backend uses do not combine them), so the break is confined to the exploit shape.

## Risks / Trade-offs

- [The auto-increment entry changes `@Format`/`@ApplySchema` behaviour somewhere] → the trial regeneration is measured first, and any effect beyond the readOnly entry stops the work (D7).
- [A future `hasTenant: true` module forgets to declare its relations] → visible 400 on the first screen load; the CLI changelog, the skill and the error key name the cause.
- [i18n-table tenant module: its companion relation is not in FieldSchema and is rejected] → no such module exists; it surfaces as a visible 400 if one appears.
- [Consumers pinned to the old decorator signature] → compile error at every call site (intended); release notes list the migration.
- [Editors flag the new key until SchemaStore publication] → cosmetic; validation in this repo does not depend on the editor schema.

## Migration Plan

1. Release core-back with the new decorator (major, via `pnpm release:core-back`) and the CLI with the new templates.
2. Consumers: add `traversableInTenantScope: true` to the relations their tenant-scoped screens traverse, regenerate with `--force`, reconcile `.origin` files, and pass `fieldSchema` + `queryStatementIndex` at every hand-written `@TenantConstraint`.
3. Rollback: revert the change; no data or migration is involved.
