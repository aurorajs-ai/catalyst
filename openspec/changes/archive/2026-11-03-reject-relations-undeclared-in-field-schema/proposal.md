## Why

A read can load a relation that the Drizzle relations registry accepts but the aggregate's
`FieldSchema` does not declare. `@Format` (`formatRecord`) and the masked-property query guard only
walk `FieldSchema`-declared relations, so everything below such a relation is returned raw and can be
filtered or sorted without the guard noticing. Measured on `main`: `POST
/business-partner-portal/legal-entities/paginate` with `relations` reaching
`customFieldValues.legalEntity.businessPartners.partnerPaymentMethods` returns the stored ciphertext of
`iban`, `accountNumber`, `routingNumber` and `swiftCode`. GraphQL is protected only by accident (the
custom-field-value SDL type has no back-relation field), not by design. Of the 150 Drizzle relations
in `backend/src/@app/*/*.relations.ts`, 10 are not declared in the matching `FieldSchema`: the
custom-field-value back-relations and the i18n companion relations in both directions.

## What Changes

- **BREAKING (core-back)**: every read and write that turns a query statement into SQL rejects, with
  a translated HTTP 400, any relation the aggregate's `FieldSchema` does not declare — at any depth,
  in `relations`, in a relation key of `where` (including under `and`/`or`/`not` and inside relation
  nodes), and in a dot-path of `order` or `aggregation`. It runs on the statement that actually
  executes, which is the merge of the client `queryStatement` and `constraint` (and the `constraint`
  alone for the paginate total). Invariant: no relation the ORM accepts in a read can bypass
  `@Format` or the masked-property guard.
- **BREAKING (core-back)**: a statement that references a relation on an aggregate with no
  registered `FieldSchema` fails with a 500 that names the aggregate (a wiring defect), instead of
  running unchecked. A statement with no relation reference is unaffected.
- New translated error key `Errors.RelationNotQueryable` in the frontend locale files.
- The CLI declares the parent → i18n companion relation (`<module>I18n`, cardinality many) in the
  `FieldSchema` of every `i18nStrategy: table` aggregate, with a new `<Aggregate>I18nFieldSchema`
  target emitted in the same file. This is the only undeclared relation with a legitimate consumer:
  the framework's i18n constraint and rewrite service adds it to `relations`, `where` and `order`.
- Back-relations (custom-field value → parent, i18n companion → parent) stay undeclared and are
  therefore rejected. No relation without a consumer is declared.
- Regenerate the two `i18nStrategy: table` modules (`common/country`,
  `fixture/custom-field-parent`), confirm the `hasCustomFields: true` modules regenerate without a
  `FieldSchema` diff, and sync the packager mirror.

## Capabilities

### New Capabilities

- `declared-relation-query-guard`: the repository-level rejection of any query relation the
  aggregate's `FieldSchema` does not declare — coverage (every statement-to-SQL path, both
  statements), where it looks (relations, where keys, order and aggregation dot-paths, at any
  depth), the translated 400, and the behavior for an aggregate with no registered schema.

### Modified Capabilities

- `field-schema-generator`: an `i18nStrategy: table` aggregate's `FieldSchema` declares its i18n
  companion relation and the companion's own `FieldSchema` target.

## Processes affected

None. No screen is added, removed or reordered in any bounded context; the change only rejects
query shapes no screen sends.

## Business rules affected

- `BR-TOOLS-CUSTOM-FIELD-007` — mantiene. Its statement ("ninguna lectura de la API lo devuelve",
  incluidas las cargas de `customFieldValues`) is violated today through the back-relation path; this
  change restores it without changing it.
- `BR-IAM-USER-016` — mantiene. The masked-property guard keeps rejecting masked `IamUser` references;
  a relation that escaped the guard's walk is now rejected before it.
- `BR-BPP-SUPPLIER-DOCUMENT-021` — mantiene. `@TenantConstraint` still rejects every relation of the
  tenant reads with its own 400 before the repository runs.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. The regenerated `field-schema.ts` files are edited only through
  `catalyst generate --force`; any `.origin` is reconciled hunk by hunk.
- `HR-BRIDGES-004` — COMPLY. The new i18n `FieldSchema` target lives in the same generated
  `domain/*.field-schema.ts` file as its parent; no new cross-BC import.
- `HR-PERSISTENCE-001` — COMPLY. No update handler or persistence delta changes.
- `HR-FLOWS-001` — COMPLY. No hand-written flow is added.
- `HR-ACL-001` — COMPLY. No `as unknown as` double cast is introduced.
- `HR-BARRELS-002` — COMPLY. No `@bridges` barrel is touched.
- `HR-BARRELS-005` — COMPLY. The new `FieldSchema` export reaches consumers through the module's
  existing `domain/index.ts` `export *`.

## Impact

- `packages/core-back` (supervised-only path, worked interactively): the Drizzle repository base
  (`translateStatement`), a new guard and error beside it, the `DrizzleConfigModule` option
  documentation, and the unit specs that request relations without registering a schema.
- `packages/cli`: the `field-schema.ts.eta` template, an i18n-table helper, template tests.
- `backend/src/@app/common/country/domain/`, `backend/src/@app/fixture/custom-field-parent/domain/`
  (regenerated), `backend/test/acceptance/fixture/` (new e2e), `frontend/public/i18n/{en,es}.json`,
  `scripts/contracts/masked-property-guard.test.ts` (comment on the i18n satellites).
- `packages/cli/src/templates/` mirror via `node scripts/packager/publish.mjs`.
- API: a client that requests a back-relation (`customFieldValues.<parent>`, `<module>I18n.<parent>`)
  or a misspelled relation gets 400 `Errors.RelationNotQueryable` instead of data or a 500. No
  frontend query, backend caller or existing test requests one (measured in design).
- A published `core-back` release is a breaking change for a consumer that registers no
  `FieldSchema` and requests relations; it is released through the package's own release flow.
