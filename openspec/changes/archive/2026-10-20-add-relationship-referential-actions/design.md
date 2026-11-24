## Context

See proposal.md (Why). Current state that shapes the approach:

- The Drizzle schema template emits `.references()` only for a many-to-one (or one-to-one with
  `field`) relationship whose `avoidConstraint` is false, in two branches: self-reference with a lazy
  `AnyPgColumn` callback (`…schema.ts.eta:109`) and cross-module (`…schema.ts.eta:113`). It never
  passes a second argument.
- `PropertyRelationship` (`packages/cli/src/generator/domain/model.ts:147-172`) has no action keys.
  The YAML loader is a permissive read: `schema-loader.ts` validates property types, flags and
  `modulePath`, but copies `relationship` keys through untouched, so new keys reach the templates with
  no loader change.
- The Sheets sync already treats `avoidConstraint` and `traversableInTenantScope` as YAML-owned:
  `SHEET_BLIND_NESTED_KEYS.relationship` (`sheets/sync/diff-engine.ts:69-75`) hides them from the
  diff, and the pull spreads the existing relationship before the sheet's columns
  (`sheets/sync/sheet-to-yaml.ts:820-829`), so a key with no column survives a pull.
- Both pivots are declared twice: `permission-role` in `blueprint/iam/permission.aurora.yaml:67-95` and
  `blueprint/iam/role.aurora.yaml:74-101`; `tenant-account` in `blueprint/iam/account.aurora.yaml:212-241`
  and `blueprint/iam/tenant.aurora.yaml:91-122`. Each copy renders the same
  `iam-drizzle-<pivot>.schema.ts`; today all eight columns declare `avoidConstraint: true`.
- Drizzle `1.0.0-rc.4` accepts `references(ref, { onDelete?, onUpdate? })` with
  `'cascade' | 'restrict' | 'no action' | 'set null' | 'set default'` (`pg-core/foreign-keys.d.ts:6`).

## Goals / Non-Goals

**Goals:**

- One declarative contract (YAML keys → one action map → one emission point per branch).
- Zero output change for every module that does not declare the keys.
- A migration path that leaves the development database with the four FKs and zero orphans.

**Non-Goals:**

- `iam_role_account`, `hub/app-account`, `reporting/report-favorite` and every other pivot keep their
  declaration (no measured incident). `reporting-system-report-loader.service.ts` is not touched.
- No change to the repository hooks that insert pivot rows (see Risks).
- No load-time validation pass for the new keys (D2).

## Decisions

### D1 — Model and action map

`config.ts` gains a const map `REFERENTIAL_ACTION` from the YAML spelling to Drizzle's
(`'no-action' → 'no action'`, `'set-null' → 'set null'`, `'set-default' → 'set default'`, the other
two identical) and the derived type `ReferentialAction = keyof typeof REFERENTIAL_ACTION`.
`PropertyRelationship` gains `onDelete?: ReferentialAction` and `onUpdate?: ReferentialAction`, with
JSDoc stating they apply only when `avoidConstraint` is false and that the generator never infers
them. Kebab-case in YAML matches every other enumerated value of the grammar (`many-to-one`,
`grid-select-element`); the map is the only place that knows Drizzle's spelling.

- Alternative: accept Drizzle's spelling (`no action`) in YAML. Rejected: a value with a space is the
  only one of its kind in the grammar and leaks the ORM into the contract.

### D2 — Emission (decision point 2)

`property-mappers.ts` gains `getReferenceActionsProperty(prop)`, returning `''` when neither key is
declared, or `, { onDelete: '<mapped>', onUpdate: '<mapped>' }` with only the declared keys, in that
order. The template appends its result inside both `.references(` calls (`…schema.ts.eta:109` and
`:113`), so the self-reference and the cross-module branch cannot diverge. Because the call sits
inside the existing `!prop.relationship.avoidConstraint` guard, `avoidConstraint: true` emits nothing
by construction. The same branch also serves a one-to-one with `field`; it gets the keys for free and
needs no extra code.

A value missing from the action map throws, naming the property and the five values: a lookup that falls
through would write `undefined` into a generated file, the failure mode `validatePropertyTypes`
documents as the worst one. This is the mapper's own correctness, not a second validation layer:
the JSON Schema enum (D4) is where an authoring mistake is born and caught in the editor, and the
loader is not touched (Golden rule 2: no net over the place the error is born; Golden rule 3: no
load-time pass without an incident).

- Alternative: inline the mapping in the `.eta`. Rejected: duplicated in two branches, and Eta
  JS blocks are where quoting bugs hide (eta-templating Rule 4b).

### D3 — Sheets sync (decision point 2, second half)

Follows the `avoidConstraint` / `traversableInTenantScope` precedent: `AuroraRelationship`
(`sheets/domain/types.ts:5-15`) gains both optional keys, and `SHEET_BLIND_NESTED_KEYS.relationship`
adds `'onDelete'` and `'onUpdate'`, with its comment updated. No sheet column is added, so nothing goes
into `REMOVED_PROPERTY_COLUMNS` (that list is for columns that once existed). The pull needs no change
(spread at `sheet-to-yaml.ts:822`).

### D4 — JSON Schema (separate repository, separate PR)

`aurora-json-schema/aurora-2.0.json` `relationshipDefinition` (`additionalProperties: false`,
`:307-370`) gains `onDelete` and `onUpdate` beside `avoidConstraint`, each
`{ "type": "string", "enum": [5 values], "description": … }`. Fixtures: one positive under
`test/aurora-2.0/` using both keys, one negative under `negative_test/aurora-2.0/` with
`onDelete: delete`; both start with the schema pragma line (`CLAUDE.md` of that repo). The key order of
`aurora-2.0.json` is authored: never run Prettier over it. Test: `npm test` in that repo. Branch
`task/T-297` there, PR to its `main`.

### D5 — YAML application and regeneration

Both columns of both pivots, in both copies: `avoidConstraint: false`, `onDelete: cascade`,
`onUpdate: cascade`. The two copies of a pivot must be identical in those keys, because whichever
owner is regenerated last writes the file.

Regeneration with the worktree's CLI (catalyst-cli skill): `pnpm --dir packages/cli install`,
`pnpm cli:build`, then `node <worktree>/packages/cli/bin/run.js generate back module
--name=iam/permission --force --noGraphQLTypes` and the same for `iam/account` (one owner per pivot;
`--noGraphQLTypes` avoids the `aurora.types.ts` format noise, which this change does not need).
Reconcile per file: accept the `.origin` of the two pivot `*.schema.ts` files only; reject every
other `.origin` (drift, unrelated to this change) and revert `iam.seed.ts` and the front BC files if
they changed. Then prove the other copy agrees by comparing the four pivot `relationship` blocks of
`role`/`tenant` against `permission`/`account` (a YAML load + deep-equal, no second regen).

### D6 — Redundant leaf-first delete: keep (decision point 8)

`iam-permission-writer.adapter.ts:81-86` deletes the `permission_role` rows before the permission.
With the cascade it becomes a no-op. It stays:

- It is still correct under the FK (deleting children first never violates a cascade).
- It is pinned by an active spec (`hub-app-deprovisioning`, requirement "Atomic OAuth deprovisioning
  on app deletion", scenario "Deletion order is pivot then permission then bounded context") and by
  the `### Enunciado` of `BR-HUB-APP-015` ("leaf-first: pivot antes que permiso").
- Removing it saves one no-op `DELETE` on a rare path, and costs a MODIFIED spec requirement, a
  `BR-HUB-APP-015` derogation and the rewrite of three adapter spec cases
  (`iam-permission-writer.adapter.spec.ts:145-198`). Nobody has tripped over it (Golden rule 3).

- Alternative: remove it so the YAML cascade is the only mechanism. Rejected for the cost above; it
  can be revisited the day that path is touched for another reason.

### D7 — Guards and stale comments (decision point 7)

The `BR-IAM-ROLE-003` guards stay. Their reason changes, not their behaviour: a permission id that
resolves to nothing would now be rejected by the FK, but the role repositories insert pivot rows
inside a `try/catch` that only logs (`iam-drizzle-role.repository.ts:51-63`), so without the guard a
non-SUDO caller would get a role with no links and no error instead of the domain 401. Comments to
rewrite (state the FK on `iam_permission_role`, keep the "no FK" statement only for
`iam_role_account`):

- `backend/src/@app/iam/role/application/create/iam-create-role.handler.ts:32-36` (region header) and
  `:46-49` (fail-closed).
- `backend/src/@app/iam/role/application/update/iam-update-role-by-id.handler.ts:109-111`.
- `iam-create-role.handler.spec.ts:~108` and `iam-update-role-by-id.handler.spec.ts:~172`.
- `backend/src/@app/iam/permission-role/application/create/iam-create-permissions-roles.handler.ts:~45`
  — exists only on T-296's branch; fixed after rebasing on `main` once T-296 merges.

Each rewritten function keeps (or gains) `@rule BR-IAM-ROLE-003` in its JSDoc.

### D8 — Migration (decision point 5)

Two drizzle-kit migrations, in this order, following the precedent of
`2026-10-20-add-rules-engine-line-fields-and-list-operators` (design, steps 1-4):

1. **Before** touching any YAML or `*.schema.ts`:
   `pnpm db:generate --name purge-iam-pivot-orphans --custom`. Its `snapshot.json` is chained by
   drizzle-kit and equals the previous one because the model has not changed yet. Fill `migration.sql`
   with four `DELETE … WHERE NOT EXISTS (SELECT 1 FROM <target> WHERE <target>.id = <pivot>.<col>)`
   (one per pivot column), separated by `--> statement-breakpoint`, headed by a comment with the
   counts measured on 2026-10-20 (25 + 0 in `iam_permission_role`, 1 + 0 in `iam_tenant_account`),
   in the style of `20260930204014_purge-tools-state-machine-permissions/migration.sql`.
2. YAML edits + regen (D5).
3. `pnpm db:generate --name add-iam-pivot-foreign-keys`: drizzle-kit emits the four
   `ADD CONSTRAINT … FOREIGN KEY … ON DELETE cascade ON UPDATE cascade`. Must come out with zero
   hints. Check the four constraint names stay under 63 characters (the longest,
   `iam_permission_role_permission_id_iam_permission_id_fkey`, is 56).
4. `pnpm db:check` exits 0.

Both run in the one transaction `migrate()` opens for all pending migrations, purge first (folder
timestamp order).

- Alternative: prepend the `DELETE`s to the generated `migration.sql`. Rejected: it hand-edits a
  generated file, which the catalyst-schema-migrations skill reserves for `--custom`; the snapshot
  would stay correct (DML does not change the schema) but the next reader cannot tell generated DDL
  from hand-written data work.
- Alternative: purge through the `tools` BC migrations table. Rejected: the purge must run before
  the constraint in the same deploy, and only drizzle-kit orders both.

### D9 — Test strategy (decision point 10)

TDD, test-first:

- **Generator** — runner `pnpm --dir packages/cli test test/codegen/backend/drizzle-schema-template.test.ts`
  (after `pnpm --dir packages/cli install`). New fixture
  `test/codegen/backend/__fixtures__/blueprint/iam/referential-actions-sample.aurora.yaml` with: a
  many-to-one declaring both actions; one declaring only `onDelete: set-null`; a self-reference with
  `onDelete: set-null`; a many-to-one with `avoidConstraint: true` + `onDelete: cascade`; a
  many-to-many whose pivot columns declare `avoidConstraint: false` + both `cascade`. New `describe`
  next to `composite primary key (pivot module)` (`drizzle-schema-template.test.ts:150-189`) asserts
  each exact column line and that the pivot keeps its `primaryKey({ columns })`. The undeclared case is
  already pinned byte-for-byte by the existing many-to-one assertion (`:101-103`,
  `.references(() => oAuthClientTable.id)` with its closing parenthesis) and the self-reference one
  (`:121-124`); they must stay green unchanged. One case renders an inline schema with
  `onDelete: 'delete'` and expects the throw.
- **Sheets** — same runner on `test/sheets/sync/diff-engine.test.ts`: one case beside
  "ignores traversableInTenantScope inside the relationship" (`:111`).
- **Backend** — one e2e, `backend/test/acceptance/iam/iam-permission-role-cascade.e2e-spec.ts`
  (convention: e2e per BC under `test/acceptance/<bc>/`): owns its fixture permission and role, links
  them, deletes the permission through `iamDeletePermissionById`, and reads `iam_permission_role`
  through `DRIZZLE_CONNECTION` to assert zero rows. Written before the migration it fails (row
  remains); green after. Runner: `pnpm --filter aurora-back test:e2e test/acceptance/iam/iam-permission-role-cascade.e2e-spec.ts`;
  it runs against the shared database, so the main session runs it, not CI.
- **Database evidence** (spec scenarios for role, tenant and account deletes, and zero orphans):
  `pnpm db:query` on `pg_constraint` (`confdeltype = 'c' AND confupdtype = 'c'` for the four FKs) and
  the four orphan counts. Testing Postgres's own cascade four times over adds no confidence; the
  constraint definition is the evidence.

No TDD on the regenerated `*.schema.ts` (CLI-generated) nor on the migrations.

### D10 — Mirror and ordering with T-296 (decision point 6, 12)

`node scripts/packager/publish.mjs` regenerates `packages/cli/src/templates/backend/packages/iam/`
(the two pivot schemas and the handler/spec comment fixes); the CLI template drift check fails
otherwise. T-296 (In Progress, PR #485) rewrites files in that same mirror, adds an
`iam-create-permissions-roles.handler.ts` comment that D7 must fix, and edits
`blueprint/iam/business-rules/role.md`. Order: merge T-296 first, rebase this branch on `main`, then fix
its comment and run `publish.mjs` last, so the mirror is generated from the merged tree. If T-296
merges after this PR, the second to merge re-runs `publish.mjs`.

### D11 — `BR-IAM-ROLE-003`: derogate and replace

The rule's case table stays true; two premises of its text stop being true for `iam_permission_role`
(see proposal, Business rules affected). The catalog forbids editing an `### Enunciado` in place, so
the proposal declares `deroga` plus a successor with the same cases, the corrected reason for
rejecting an unknown id (domain error before the FK), and the leftover-rows assumption narrowed to
`iam_role_account`. `/business-rules:promote` runs after archive; the successor body is written
from T-296's merged version of the rule.

## Risks / Trade-offs

- [A SUDO caller creating or updating a role with a permission id that resolves to nothing used to
  get a dangling pivot row; now the FK rejects the batch insert and the role repository hook logs and
  swallows it (`iam-drizzle-role.repository.ts:51-63`). On create, the role is saved with no
  permission links. On update, the hook inserts the added ids BEFORE it deletes the removed ones
  inside the same `try/catch` (`:91-112`), so the failed insert also skips the delete: the links the
  caller meant to remove stay granted while the API answers success. The account repository
  reconciles `iam_tenant_account` the same way. Inside a caller-supplied transaction (the
  business-partner-portal provisioning passes one through `IamAccountProvisionerAdapter`), the
  swallowed FK error leaves the transaction aborted: later statements fail with `25P02`, and if the
  pivot insert is the last statement the COMMIT becomes a silent ROLLBACK of everything the caller
  wrote. For `iam_permission_role`, reachable only by `iam.sudo` or by a permission deleted between
  the guard's lookup and the insert. For `iam_tenant_account`, any caller allowed to write an
  account's `tenantIds` (or a tenant's `accountIds`) reaches it with an id that does not exist: no
  handler checks those ids first.] → Accepted: no measured incident, and a fix
  belongs to the generator's pivot-reconcile hook for every many-to-many module (error propagation or
  delete-before-insert), out of scope here. Found by the 8.3 security review.
- [Booting this worktree applies both migrations to the shared development database before review
  (catalyst-schema-migrations, gotcha 2).] → Intended here: AC #5 is measured on that database. Run
  the e2e and the evidence queries after that boot, not before.
- [A project that installed the `iam` package gets the FKs on its next `catalyst add`/regen and
  generates its own migration; orphan rows there make the `ADD CONSTRAINT` fail at boot.] → Visible
  failure; the purge SQL of D8 is the recipe. No production data exists yet (deploy target notes).
- [`ON UPDATE CASCADE` on uuid primary keys never fires in practice.] → Declared anyway by decision;
  it costs nothing and keeps a renumbered id consistent.

## Migration Plan

Deploy is the normal migrate-on-boot (or `pnpm db:migrate` with `DATABASE_MIGRATE_ON_BOOT=false`):
purge, then constraints, in one transaction. Rollback: a new migration that drops the four
constraints; the purged rows referenced records that no longer exist and are not restored.
