## Why

Deleting a permission from its list leaves its rows in `iam_permission_role`: every pivot column
declares `avoidConstraint: true`, so no foreign key exists, and the YAML has no way to declare a
referential action (`ON DELETE` / `ON UPDATE`) even when the constraint is wanted. Measured on the
development database on 2026-10-20: 25 of 996 rows in `iam_permission_role` point to a deleted
permission, and 1 of 30 rows in `iam_tenant_account` points to a deleted account. Backlog task:
**T-297**.

## What Changes

- The YAML `relationship` block of a `many-to-one` property accepts two optional keys, `onDelete` and
  `onUpdate`, with the values `cascade`, `restrict`, `no-action`, `set-null`, `set-default`. They
  take effect only when `avoidConstraint` is `false`. Undeclared, the generated output is
  byte-identical to today (Postgres default `NO ACTION`). The framework never infers an action — not
  for pivots, not from any other key.
- The Drizzle schema template emits the declared keys as the second argument of `.references()`,
  mapped to Drizzle's spelling (`'no action'`, `'set null'`, `'set default'`), in both the
  cross-module and the self-reference branch.
- The Sheets sync treats `onDelete`/`onUpdate` as YAML-owned (no sheet column), like
  `avoidConstraint`.
- `aurora-2.0.json` (repository `aurora-json-schema`, separate PR) gains both keys on
  `relationshipDefinition`, with positive and negative fixtures.
- The two IAM pivots with a measured incident, `permission-role` and `tenant-account`, declare
  `avoidConstraint: false`, `onDelete: cascade`, `onUpdate: cascade` on both columns, in both YAML
  copies of each pivot. Every other pivot keeps its current declaration.
- A custom migration purges the orphan rows of both pivots; the generated migration that follows adds
  the four foreign keys.
- Comments that state `iam_permission_role` has no foreign key are corrected; the
  `BR-IAM-ROLE-003` guards they explain stay.
- The packager mirror is regenerated.

## Capabilities

### New Capabilities

- `iam-pivot-referential-integrity`: the `permission-role` and `tenant-account` pivots hold no row
  whose permission, role, tenant or account no longer exists — deleting either end removes its links.

### Modified Capabilities

- `backend-module-generator`: the module YAML grammar accepts `relationship.onDelete` /
  `relationship.onUpdate` (JSON Schema, Sheets sync ownership).
- `drizzle-codegen-schema`: the emitted foreign key carries the declared referential actions.

## Business rules affected

- `BR-IAM-ROLE-003` — `deroga`. The behaviour (every case of the table, including rejecting a
  permission id that resolves to nothing) does not change, but its `### Enunciado` justifies that
  rejection with "la tabla pivote no tiene clave foránea … el vínculo se activaría cuando se siembre
  ese permiso", and its `[ASUNCIÓN caso 1]` says deleting a role leaves its pivot rows behind. After
  this change `iam_permission_role` has a cascading FK on both columns, so both premises become false
  for that pivot (they stay true for `iam_role_account`). Semantic text cannot be edited in place.
- `BR-IAM-ACCOUNT-015` — `mantiene`. `dTenants` is derived from the direct membership in
  `iam_tenant_account`; the cascade only removes rows whose tenant or account no longer exists.
- `BR-IAM-ACCOUNT-007` — `mantiene`. `dPermissions` is rebuilt from the account's roles and their
  permissions; a deleted permission no longer leaves a pivot row behind.
- `BR-HUB-APP-015` — `mantiene`. The hub deprovision still deletes the `permission_role` rows before
  the permission (`iam-permission-writer.adapter.ts:81-86` is kept, see design D6).

### Nuevas

- en `iam/role` — Nadie concede un permiso que no tiene al escribir roles o permisos (sucesora de
  BR-IAM-ROLE-003: mismos casos; el id desconocido se rechaza para devolver el error de dominio en
  lugar de un fallo de clave foránea, y la asunción de filas heredadas queda acotada a
  `iam_role_account`)

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. The two pivot `*.schema.ts` files are regenerated with the worktree's
  CLI and reconciled per file; the `@aurora-catalyst-generated` role handlers are edited in place.
- `HR-BARRELS-005` — COMPLY. The new `.references()` targets are same-BC `@app/iam` leaf schema
  imports, exempt by case 11; no other import changes.
- `HR-BARRELS-002` — COMPLY. No `@bridges/` barrel or adapter export changes.
- `HR-PERSISTENCE-001` — COMPLY. No persistence delta is computed or changed.
- `HR-FLOWS-001` — COMPLY. No hand-written flow is added.
- `HR-ACL-001` — COMPLY. No `as unknown as` double cast is introduced.

## Impact

- **Generator** (`packages/cli/`): `generator/domain/model.ts` (`PropertyRelationship`),
  `generator/domain/config.ts` + `property-mappers.ts` (action map), the Drizzle schema `.eta`
  template, `sheets/domain/types.ts`, `sheets/sync/diff-engine.ts`, tests and fixtures under
  `packages/cli/test/`.
- **JSON Schema** (`aurora-json-schema`, separate PR): `aurora-2.0.json` `relationshipDefinition`
  plus fixtures.
- **YAML**: `cliter/iam/{permission,role,account,tenant}.aurora.yaml` (pivot blocks only).
- **Backend**: regenerated `iam-drizzle-permission-role.schema.ts` and
  `iam-drizzle-tenant-account.schema.ts`; two migrations under
  `backend/src/database/migrations/drizzle/`; comment fixes in the role create/update handlers and
  specs (plus T-296's `iam-create-permissions-roles.handler.ts` once merged); one e2e spec under
  `backend/test/acceptance/iam/`.
- **Mirror**: `packages/cli/src/templates/backend/packages/iam/` via `node scripts/packager/publish.mjs`.
- **Downstream**: a project that installs the `iam` package gets the FKs in its schema and must
  generate its own migration; orphan rows there make that migration fail until purged.
- **Dependency**: T-296 (In Progress) touches the same IAM mirror and `cliter/iam/business-rules/role.md`.
