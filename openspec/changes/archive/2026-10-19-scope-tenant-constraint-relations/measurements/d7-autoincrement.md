# D7 measurement: auto-increment properties emitted as readOnly scalar entries

Gate for task 1.4. Generator change under trial: `buildFieldSchemaEntries` no longer skips
`autoIncrement` properties; it emits `{ kind: 'scalar', name, type, readOnly: true }`.

## Baselines (untouched branch, task 1.1)

| Suite | Result |
| --- | --- |
| `pnpm --filter @aurorajs.dev/core-back test` | 65 files, 1125 tests, all green |
| `pnpm cli:test` | 4755 passing |
| `pnpm --filter aurora-back test` | 1 failing of 5595: `src/@config/drizzle/aurora-field-schemas.spec.ts` "registers every aggregate..." expects 98 registered schemas, receives 102. Pre-existing on this branch, unrelated to D7 (reproduced identically after the trial, see below). |

## Trial regeneration

Local binary after `pnpm cli:build`:
`node packages/cli/bin/run.js generate back module --name=<bc/module> --force` for
`business-partner-portal/partner-contact`, `iam/account`, `common/country`.

Every module diverged from its lockfile hash, so the regen wrote `.origin` files next to the
tracked files instead of overwriting them (partner-contact: 42, iam/account + common/country: 56).
Each `.origin` file was diffed against its tracked counterpart.

### `*.field-schema.ts` diffs (the only auto-increment effect)

All three are the same single added entry, right after `id`:

```diff
+  {
+    name: 'rowId',
+    type: 'bigint',
+    nullable: false,
+    readOnly: true,
+  },
```

- `common-country.field-schema.ts` (applied in place by the regen).
- `iam-account.field-schema.ts` (applied in place by the regen).
- `business-partner-portal-partner-contact.field-schema.ts` (landed as `.origin.ts`; the entry was
  inserted by hand into the tracked file to run the tests, reverted afterwards).

### Every other file that changed

- `blueprint/<bc>/.locks/back/<module>.lock.json` for the three modules: integrity hashes only.
- `backend/src/@app/iam/iam.seed.ts` (`iam/account` regen, "1 shared file patched in place"):
  adds `iam.roleAccount.*` and `iam.tenantAccount.*` permission blocks. Pivot-module permission
  drift, not caused by the auto-increment entry.
- `.origin` files for handlers, DTOs, resolvers, controllers, services, repositories, barrels. Their
  diffs against the tracked files are the hand-written customizations the template does not know
  (for example the `password` DTO field and `#region` blocks of partner-contact; the `@ApplySchema`
  scaffolds of the `iam/account` `additionalApis` handlers). `rowId` appears in none of them, and no
  `@ApplySchema` / `@Format` / `@Sanitize` line differs because of it.
- `@api/graphql` typings: unchanged for partner-contact (`generate-typings` reported an update but
  no tracked file changed). The `iam/account` typings step failed ("Unable to merge GraphQL type
  Query: iamMeAccount changed type") because the stray `iam-account.origin.graphql` duplicated the
  Query type; an artifact of the `.origin` files, gone once they were deleted.

All `.origin` files were deleted afterwards.

## The four checks

1. `@Format` output of `rowId`: PASS. `BigintTypeHandler`
   (`packages/core-back/src/modules/type-handlers/handlers/bigint.type-handler.ts`) defines no `format`,
   and `formatRecordInPlace` skips a handler without `format`. Probed with `formatRecord` on a
   schema with and without the entry, for `rowId` = `42`, `'42'`, `'9007199254740993'`: output
   identical, same JS type.
2. `@ApplySchema` / `@Sanitize` on create/update payloads: PASS. Probed with `sanitizeRecord`
   (`create` and `update`): a payload WITHOUT `rowId` sanitizes to the identical object with and
   without the entry; a payload WITH `rowId: 1` passes before and now throws 400
   `rowId: property is readonly and cannot be written by a client.` (the `readOnly` branch at
   `sanitize-record.function.ts:143`, the consequence already declared in design D7). No
   generated input carries `rowId`: it appears only in the output type of
   `business-partner-portal-partner-contact.graphql:12`, `iam-account.graphql:16`,
   `common-country.graphql:18` and `partner-contact.dto.ts:24` (the response DTO), never in the
   create/update inputs or DTOs.
3. Typed `@api/graphql` surface: PASS. No tracked `@api/graphql` file changed.
4. DTO surface: PASS. The regen diffs of the DTOs are customization-only (the `password` field);
   nothing related to `rowId`.

## Tests with the three entries applied

- `pnpm --filter aurora-back test`: 1 failed of 5595, the same pre-existing 98 vs 102 assertion as
  the baseline; nothing new.
- e2e `partner-contact-tenant-scoping` and `supplier-document-tenant-scoping`
  (`vitest run --config ./vitest.config.e2e.ts <both files>`): 2 files, 36 tests, all green.

## Verdict

PASS. The only effect of the auto-increment entry is `rowId` becoming a readOnly scalar in the
field schema. No effect on `@Format`; `@ApplySchema` / `@Sanitize` change only for a payload that
carries `rowId`, which no generated input does. Implementation continues.

## Cleanup

The reference modules were reverted (`git checkout` of their files, deletion of every `.origin`
file). Only the generator change and its two test updates remain modified; partner-contact's
field schema is regenerated in group 5.
