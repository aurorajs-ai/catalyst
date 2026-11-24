## Context

See proposal.md — Why. The five YAML declarations are identical in shape to the `externalId` that
`support/issue` already declares (`varchar`, `maxLength: 64`, `nullable: true`); only the index kind
differs per module:

| Table                                 | Index kind | Current index name                          |
| ------------------------------------- | ---------- | ------------------------------------------- |
| `common_lang`                         | `index`    | `common_lang_custom_code`                   |
| `common_country`                      | `index`    | `common_country_custom_code`                |
| `common_administrative_area_level_1`  | `unique`   | `common_administrative_area_level_1_custom_code` |
| `common_administrative_area_level_2`  | `unique`   | `common_administrative_area_level_2_custom_code` |
| `common_administrative_area_level_3`  | `unique`   | `common_administrative_area_level_3_custom_code` |

The index names embed the column name, so the regenerated Drizzle schema renames them too.

`CoreLang` is not generated: it is declared by hand in
`backend/src/@aurora/modules/graphql/core.graphql` and codegen'd into `@api/graphql.ts`. Both
`CoreGetLangsService` adapters (JSON `coreLangs` and the `CommonLang` table mapper) serve that type,
so the rename crosses the port on both sides at once.

## Goals / Non-Goals

**Goals:**

- Every stored `custom_code` value survives as `external_id`.
- Both lang adapters keep serving the same `CoreLang` shape.

**Non-Goals:**

- A compatibility alias for `customCode` in GraphQL or REST. The API has no external consumer that
  asked for one; a client that reads the old name fails visibly at the query, which is where it must
  be fixed.
- Changing the declaration (length, nullability, index kind) while renaming it.

## Decisions

1. **Schema first, then regen.** Edit the five `blueprint/common/*.aurora.yaml` (`name: customCode` →
   `name: externalId`, description aligned with the `externalId` wording of the other BCs), then run
   `catalyst generate` per module. The generated DTOs, inputs, aggregate, Drizzle schema, frontend
   types, columns, forms and i18n keys follow from the YAML (HR-CODEGEN-001: `.origin` files are
   reconciled with the `catalyst-cli` procedure, generated files needing a manual touch are edited
   in place). Alternative rejected: a search-and-replace over the generated code — the next regen
   would restore `customCode`.

2. **Migration: RENAME COLUMN through `--hints`.** Run `pnpm db:generate --name
   rename-common-custom-code-to-external-id < /dev/null`; it exits with `missing_hints` and prints
   the expected JSON. Re-run it with five `{"type":"rename","kind":"column",...}` hints. Never answer
   `create`: it emits DROP + ADD and loses the data. The generated `migration.sql` must contain five
   `RENAME COLUMN` statements and no `DROP COLUMN`.

3. **Index names: accept what drizzle-kit emits, if it keeps the data.** The renamed index names
   are either `ALTER INDEX ... RENAME` or `DROP INDEX` + `CREATE INDEX`. Both keep every row; the
   second only rebuilds five small indexes. Which one drizzle-kit emits is measured at generation
   time, not assumed; a hand edit of the SQL is not needed in either case. The unique indexes stay
   unique, so the rebuild cannot fail on data that satisfied them before.

4. **Hand-written consumers change in the same commit as the regen.** `core.graphql` first (NestJS
   rewrites `@api/graphql.ts` from every `*.graphql` when the backend boots with
   `GRAPHQL_CREATE_DEFINITIONS=true`; the frontend `aurora.types.ts` follows with
   `pnpm --filter aurora-front graphql:types`), then `core-langs.ts`, `CommonLangSeeder`,
   `common-map-lang-row-to-core-lang.function.ts`, the frontend `lang.graphql.ts` and the
   legal-entity query. The type checker lists any missed consumer: a leftover `customCode` on a
   `CoreLang` literal is a compile error (HR-ACL-001: no cast hides it).

5. **Test strategy.** No new logic is written, so no new test is added. The existing specs that
   build `CoreLang` rows (`common-lang.seeder.spec.ts`, `common-get-langs-from-table.service.spec.ts`,
   `lang.service.spec.ts`) change their fixtures to `externalId` and must still pass. Runners:
   `pnpm --filter aurora-back test` for the backend; `npx ng test --include=<glob> --watch=false`
   from `frontend/` for `lang.service.spec.ts`. Verification closes with `tsc --noEmit` on both
   workspaces and `grep -rn customCode backend/src frontend/src` returning nothing.

6. **BR-COMMON-LANG-001 stays as it is.** It names no field (see proposal.md — Business rules
   affected).

## Risks / Trade-offs

- [The shared development database is migrated by whoever boots next] → The migration is a rename,
  so a session on an older branch that reads `custom_code` fails loudly at its first query instead
  of losing data; merge promptly after review.
- [drizzle-kit may emit the index change as DROP + CREATE] → No data loss; decision 3 accepts it.
- [A regen touches more than the renamed field (drift in the generated code)] → Reconcile each
  hunk by relevance: keep only what the rename causes, restore unrelated drift to `HEAD`.

## Migration Plan

1. Apply the migration with `pnpm --filter aurora-back db:migrate` on the development database.
2. Check one row per table: the value formerly in `custom_code` is in `external_id`.
3. Rollback: a reverse migration with the five `RENAME COLUMN ... TO "custom_code"` statements (and
   the index names), no data involved.
