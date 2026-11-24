## Why

`@TenantConstraint` adds the tenant predicate to the root `where` only. Every other path a caller can put in a read — a relation key inside `where` (compiled to an `EXISTS` with no tenant filter), the `relations` block, a dotted `order` path, a dotted aggregation field, the `field` argument of `sum`/`max`/`min`, and the same blocks inside the client-supplied `constraint` — reaches rows of other tenants. `total`/`count` turns any of them into a yes/no oracle, for example `legalEntity → businessPartners → partnerPaymentMethods.iban` (backlog T-241, found by the T-175 judgment-day; 18 decorated reads exposed, the standard partner-contact reads among them). T-175 closed it only for the four supplier-document `-tenant` reads, with a local allow-list; the protection belongs in core-back, once.

## What Changes

- `@TenantConstraint` (core-back) inspects the caller's `queryStatement`, the caller's `constraint` and, on `sum`/`max`/`min`, the aggregate `field` argument BEFORE the wrapped method runs, and rejects with a 400 any relation path the aggregate does not declare traversable. Deny by default; never strips. Keys are classified against the aggregate's `FieldSchema` (scalar → allowed; declared relation → allowed one hop; anything else → rejected). The root tenant predicate is then composed as today.
- New decorator options: `fieldSchema` (required), `allowedRelations` (default none), `queryStatementIndex` (required, `null` when the signature has no query argument) and `aggregateFieldIndex` (only for `sum`/`max`/`min`). New error `TenantScopeQueryRejectedError` (400, `Errors.TenantScopeQueryRejected`, discloses only the offending path). **BREAKING** for every `@TenantConstraint` call site: the options object and `fieldSchema` become mandatory.
- New YAML key `relationship.traversableInTenantScope: true` (aurora-json-schema `aurora-2.0.json`, backward-compatible). The generator emits `fieldSchema`, `allowedRelations` and the statement indices into every `@TenantConstraint` literal it writes. **BREAKING** behaviour: a `hasTenant: true` module that declares no traversable relation rejects every relation in its reads.
- The generator emits auto-increment properties (`rowId`) into every generated `*.field-schema.ts` as a `readOnly: true` scalar, instead of skipping them. Without this the classification would reject `order` by `rowId`, which the admin list sends. This widens the generation-contract change to every module's field schema; it is gated by a trial regeneration whose diff must show no effect beyond the new readOnly entry.
- `partner-contact` declares `tenant`, `businessPartner` and `account` traversable and is regenerated; the admin list (relations, dotted order, relation search) keeps working.
- supplier-document: its four hand-placed decorators receive `fieldSchema`, `queryStatementIndex` and no `allowedRelations`. The local function `businessPartnerPortalAssertTenantReadStatement` is reduced to the BC rule on the internal `notes` column (no filter, sort or aggregation by it); its relation, aggregation and shape checks are retired because core-back covers relations and shape. This is the written decision for AC3.
- Docs: `catalyst-schema` skill (the key), `catalyst-nestjs-primitives` skill (the relation contract, and its tenant inventory corrected to present state), the JSON-schema `description` of the key, CLI `CHANGELOG.md` and core-back release notes (consumer notice of both breaking changes).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tenant-scope-decorators`: adds the deny-by-default relation contract for tenant-scoped reads — declared one-hop relations only, classification by field declarations, a 400 that never strips and discloses only the path, across every query surface including the client `constraint`.
- `backend-module-generator`: adds the `traversableInTenantScope` relationship key, the emission of the field schema, the declared traversable relations and the statement positions into every generated `@TenantConstraint`, and the emission of auto-increment properties as readOnly scalar entries of every generated field schema.
- `catalyst-nestjs-primitives`: the skill's tenant-decorator contract section states the relation contract and the new arguments.
- `business-partner-portal-modules`: the supplier-document tenant reads take relation and shape rejection from the framework error; the BC keeps only the `notes` rule, now also over aggregation.

## Business rules affected

### Existentes

- BR-BPP-SUPPLIER-DOCUMENT-010 — deroga (owner decision D5: relation and shape rejection move to the framework error `Errors.TenantScopeQueryRejected`; `aggregation` over own non-internal columns stops being rejected; `notes` stays non-filterable, non-sortable and now non-aggregable with the BC key; a successor is declared below).
- BR-BPP-SUPPLIER-DOCUMENT-011 — mantiene (the tenant reads keep their portal permissions).
- BR-BPP-SUPPLIER-DOCUMENT-004 — mantiene (`tenant/find-by-id` still signs `file.url`).
- BR-BPP-005 — mantiene (partner-contact writes keep the caller-scope check of the target business partner; this change touches only the read-side query paths).
- BR-IAM-ACCOUNT-015 — mantiene (the scope still comes only from the authenticated `dTenants`).

### Nuevas

- en `business-partner-portal/supplier-document` — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-010: las lecturas tenant devuelven solo documentos del tenant del llamante; el framework rechaza con 400 cualquier relación porque el módulo no declara relaciones atravesables, y la columna interna `notes` no se puede filtrar, ordenar ni agregar y nunca sale en la respuesta

## Harness rules applicable

- HR-CODEGEN-001 — COMPLY: partner-contact is regenerated with the local CLI and every `.origin` is reconciled hunk by hunk; the generated resolvers/controllers are edited only through the regen, and the supplier-document hand-placed decorators are edited in place.
- HR-BARRELS-004 — COMPLY: generated and hand-written call sites import `<Aggregate>FieldSchema` from the module's `domain/index.js` barrel, never by deep path.
- HR-BARRELS-002 — COMPLY: no `@bridges` barrel is touched.
- HR-FLOWS-001 — COMPLY: no hand-written flow is added; the supplier-document `-tenant` reads keep one handler per operation shared by controller and resolver.
- HR-PERSISTENCE-001 — COMPLY: no write handler's delta computation changes.
- HR-ACL-001 — COMPLY: no `as unknown as` cast; the decorator narrows the untyped statement with type guards.
- HR-PORTS-001 — COMPLY: core-back imports no IAM or app type; it receives the aggregate's `FieldSchema` as an option.
- HR-ARTIFACTS-001 — COMPLY: the packager mirror under `packages/cli/src/templates/` is regenerated with `node scripts/packager/publish.mjs`, never hand-edited, and its drift gate stays green.

## Impact

- `packages/core-back`: `domain/decorators/tenant-constraint.decorator.ts`, `tenant-scope.errors.ts`, their specs and barrel exports; public API of `@TenantConstraint` (major bump at release time).
- `packages/cli`: `PropertyRelationship` model, `buildFieldSchemaEntries` (auto-increment entries), a helper next to `getTenantProperty`/`buildFieldSchemaEntries`, the `@api` and `additional-@api` controller/resolver `.eta` templates that emit `@TenantConstraint`, their tests, `CHANGELOG.md`.
- External repo `aurora-json-schema`: `aurora-2.0.json` `relationshipDefinition` plus positive and negative fixtures (own branch and PR).
- `blueprint/business-partner-portal/partner-contact.aurora.yaml` and the regenerated `backend/src/@api/business-partner-portal/partner-contact/**`.
- Every generated `backend/src/@app/*/*/domain/*.field-schema.ts` (and the CLI scaffold copies of the package field schemas) gains its auto-increment entry; `@ApplySchema`/`@Format`/`@Sanitize` see a readOnly `bigint` scalar they did not see before.
- `backend/src/@api/business-partner-portal/supplier-document/{controllers,resolvers}` (four `-tenant` reads), `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-assert-tenant-read-statement.function.ts` and its spec.
- e2e: `backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts` (new oracle and admin-shape cases), `supplier-document-tenant-scoping.e2e-spec.ts` (expectations move to the framework error).
- `frontend/public/i18n/{en,es}.json`: `Errors.TenantScopeQueryRejected`.
- Docs: `.claude/skills/catalyst-schema/`, `backend/.claude/skills/catalyst-nestjs-primitives/SKILL.md`, the packager mirror, `.claude/skills/REGISTRY.md`.
- Consumers: every `hasTenant: true` module must declare the relations its screens traverse and regenerate; every hand-written `@TenantConstraint` must pass `fieldSchema` and `queryStatementIndex`.
