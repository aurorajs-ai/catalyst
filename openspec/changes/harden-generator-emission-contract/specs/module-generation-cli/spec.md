## ADDED Requirements

### Requirement: In-place code-writer patchers honor the ignored-file marker and log every mutation

Every one of the seventeen `CodeWriter` methods that patches an existing file in place — fifteen via ts-morph, two via direct JSON rewrite — SHALL honor the extension-aware `ignored file` sentinel, the same first-line marker `catalyst origin ignore` writes and `file-writer.ts` already checks. These patchers currently bypass it because the check lives only in the template-rendering path (`handleExistingFile`), so a file the developer has explicitly opted out of is still mutated on every regeneration, with no way to stop it.

What honoring the sentinel MEANS is decided by the target file, in exactly two shapes. The discriminator is not the write shape but the consequence of a missing entry:

**FULL-REWRITE targets** — a module still WORKS without the entry (a missing route is a dead link, a missing translation key renders as the key), so "this file is fully hand-maintained now" is a coherent opt-out. Ten patchers: `generateFrontRoutes`, `declareFrontBoundedContext`, `generateFrontNavigation`, `registerFrontNavigation`, `generateFrontIconsProviders`, `registerBcAggregatorInNavMain`, `generateFrontTranslations`, `generateFrontNavigationTranslation`, `declareFrontComponents`, `generateBackTestingForeignReferences`. On the marker they SHALL skip the file entirely, leaving it byte-identical and reporting the skip.

**REQUIRED-APPEND targets** — the module cannot function without the entry, so a silent skip ships a broken module. Seven patchers, with what a missing entry costs:

| Patcher | Target | Missing entry means |
| --- | --- | --- |
| `addSeedPermissions` | `@app/<bc>/<bc>.seed.ts` | every `@Auth`-guarded endpoint of the module is unreachable |
| `declareBackSchemaInBcRelations` | `@app/<bc>/<bc>.relations.ts` | the module's table is outside the bounded context's relations graph |
| `registerBcInDrizzleAggregation` | `@config/drizzle/aurora-drizzle-schema.ts` | the bounded context never joins the ORM schema |
| `registerModuleInFieldSchemaRegistry` | `@config/drizzle/aurora-field-schemas.ts` | `masked-property-query-guard` fails OPEN for the aggregate |
| `declareBackApplicationItemsInModule` | `@api/<bc>/<bc>.module.ts` | the module's resolvers and controllers are never registered — the app boots fine and every endpoint is simply absent |
| `declareBackBoundedContextModuleInApplicationModule` | `app.module.ts` | `<Bc>Module` is never imported by `AppModule` |
| `generateBackAppBoundedContextReferences` | `@app/<bc>/index.ts` | handlers, services and repository never enter the bounded context's arrays — NestJS DI fails at boot |

On the marker these SHALL abort the run with an actionable error naming the file, what it needed to append, and the remedy — never a silent skip.

The hard stop SHALL fire only when the generator ACTUALLY has something to append. A required-append patcher SHALL evaluate its own idempotency FIRST: when its entry is already present and byte-correct, the run SHALL continue silently against the ignored file, with no error and no write. "The file is an append target" is not the trigger; "an append is due" is. Otherwise a consumer who adopted one of the seven with `catalyst origin ignore` — a documented, supported action — could no longer generate ANY module of that bounded context, and the error would claim an append was needed when none was.

The error message SHALL NOT promise a protection the target does not have. Three of the seven are in `AVOID_OVERWRITING_FILES` and the other four are rendered by no template at all, so NONE of them can ever produce an `.origin`: `.origin` is written only by the template path, which never reaches these files. The module lock is a separate matter and DOES cover several of them — a run without `--force` records a lock entry for `<bc>.seed.ts`, `@app/<bc>/index.ts` and `@api/<bc>/<bc>.module.ts`, and 27 of this repository's 53 back lock files carry the seed entry today. What a lock entry buys here is detection, not protection: with no template rendering over the file there is nothing for the integrity check to gate, so what actually keeps hand edits is that nothing rewrites these files wholesale.

Every in-place mutation that actually changes a file SHALL be logged with the patcher's name and the file's path (gated by `--verbose`), and the run's closing summary SHALL report how many files were patched in place (always, regardless of `--verbose`). A run that finds nothing to change SHALL NOT write to disk and SHALL NOT log a mutation for that file. Today these writes are silent (`safeCodeWriterRun` logs only failures), which is how a `--force` sweep resurrected deliberately-deleted routes in two bounded-context route files without anyone noticing until the diff was read.

The generator SHALL NOT attempt to infer that a missing generated artifact was deliberately deleted: reconciliation stays declarative. The schema-first remedy for "this route must not exist" is `excludedOperations` in the aggregate's YAML (already honored by `generateFrontRoutes`); the whole-file remedy is the `ignored file` sentinel, valid on a FULL-REWRITE target. No heuristic third mode is introduced.

#### Scenario: A route file marked as ignored is never patched

- **GIVEN** `frontend/src/app/domains/admin/apps/iam/iam.routes.ts` starts with the `// ignored file` marker
- **WHEN** `catalyst generate front module --name=iam/user --force` runs
- **THEN** the routes file is left byte-identical
- **AND** the run reports the file as ignored
- **AND** no route is inserted, removed, or reordered in it

#### Scenario: An effective in-place patch is logged and counted

- **GIVEN** a bounded-context routes file without the ignored marker and without this module's list route
- **WHEN** the frontend module codegen runs
- **THEN** the run logs the patch naming the patcher and the file path
- **AND** the closing summary counts the file among those patched in place

#### Scenario: A no-op reconciliation writes nothing and logs no mutation

- **GIVEN** a bounded-context routes file already containing exactly the routes this module expects
- **WHEN** the frontend module codegen runs
- **THEN** the file's mtime and content are unchanged
- **AND** no in-place mutation is logged for it

#### Scenario: An ignored required-append target with the entry MISSING aborts the run

- **GIVEN** `backend/src/@app/o-auth/o-auth.seed.ts` starts with the `// ignored file` marker and carries no permission block for `o-auth/access-token`
- **WHEN** `catalyst generate back module --name=o-auth/access-token` runs
- **THEN** the run aborts with an error naming the file, the permission block it needed to append, and the remedy
- **AND** the ignored file is left byte-identical

#### Scenario: An ignored required-append target with the entry ALREADY PRESENT is a silent no-op

- **GIVEN** `backend/src/@app/o-auth/o-auth.seed.ts` starts with the `// ignored file` marker and already carries a byte-correct permission block for `o-auth/access-token`
- **WHEN** `catalyst generate back module --name=o-auth/access-token` runs
- **THEN** the run does NOT abort
- **AND** the ignored file is left byte-identical
- **AND** no mutation is logged for it

#### Scenario: A run aborted by the hard stop leaves a consistent lock and says what landed

- **GIVEN** a generation whose required-append hard stop fires after the `@app` and `@api` files have already been written
- **WHEN** the run aborts
- **THEN** the module lock is persisted for every file already written
- **AND** the run reports how many files it had already emitted before aborting
- **AND** the next `--force` regeneration does NOT report those files as user-modified

### Requirement: The generator registers each generated aggregate in the masked-property field-schema registry

Every `catalyst generate back module` run SHALL upsert the generated module's AGGREGATE into the application's masked-property field-schema registry (`backend/src/@config/drizzle/aurora-field-schemas.ts`), importing the aggregate's field schema when it is absent and leaving an already-present entry untouched. It fires from the same call site as the ORM schema aggregation but writes a DIFFERENT shape: `registerBcInDrizzleAggregation` writes one spread per BOUNDED CONTEXT, while this one writes one named property per AGGREGATE, because the runtime guard looks an aggregate up by the exact `aggregateName` its repository assigns. A pivot registers under its own aggregate name too. Without this, a module generated after that registry was written joins the ORM schema automatically and never joins the guard's registry, so `masked-property-query-guard` fails open for it — the registry lookup returns nothing and the query proceeds. Closes residual 4 of `BR-OAUTH-ACCESSTOKEN-002`.

The upsert SHALL be idempotent across runs — a second generation of the same module adds no duplicate import and no duplicate entry — and SHALL be additive only: it SHALL NOT prune, reorder, or repair entries it did not write. Reconciling the registry a scaffolded project inherits from the packager (which ships it referencing bounded contexts the scaffold does not contain, exactly as its sibling `aurora-drizzle-schema.ts` does) is NOT closed by this requirement and belongs to the packager.

#### Scenario: A newly generated bounded context joins the registry

- **GIVEN** an application whose `aurora-field-schemas.ts` has no entry for the bounded context `foo`
- **WHEN** `catalyst generate back module --name=foo/bar` runs
- **THEN** the file imports `foo`'s module barrel
- **AND** `foo`'s aggregate field-schemas are present in the exported registry

#### Scenario: Regenerating the same module changes nothing

- **GIVEN** the registry already contains the generated module's bounded context
- **WHEN** the same module is generated again
- **THEN** the file gains no duplicate import and no duplicate registry entry

#### Scenario: Entries the run did not write are left alone

- **GIVEN** a registry containing entries for bounded contexts unrelated to the module being generated
- **WHEN** the module codegen runs
- **THEN** those entries are unchanged, neither pruned nor reordered

### Requirement: An emitted import of a surface the run excluded is reported, never silent

The generator SHALL report every emitted import of an `@api/graphql` type whose sole declaring artifact was excluded from this run by the aggregate's `excludedFiles`, naming the `<bc>/<module>`, the excluded artifact, the importing file and the imported type. Today the create service/handler templates import `<Bc>Create<Mod>Input` unconditionally while `excludedFiles` can remove both the create DTO/resolver/controller and the module's SDL file — the exact state of `o-auth/credential`, which is why `OAuthCreateCredentialInput` had to be hand-added to a hand-maintained SDL before the emitted code compiled. The generator already decides per path whether the declaring artifact is emitted (`isFilePathAllowed` / `isPathAllowedByExclusions`); it simply never asks that question on the import side.

The generator SHALL NOT abort on this condition and SHALL NOT omit the import. `excludedFiles` over an SDL declares that the consumer maintains that file, so the type MAY legitimately exist in the hand-maintained replacement — which the generator cannot read. Emitting the import and naming the obligation is therefore correct; omitting it would break the compile for a reason further from the cause. The count SHALL appear in the run's closing summary and the per-occurrence detail under `--verbose`, matching the visibility contract of the in-place patchers.

#### Scenario: An excluded declaring artifact is reported at generation time

- **GIVEN** an aggregate whose `excludedFiles` removes both its create DTO/resolver/controller and its `graphql/<bc>-<module>.graphql` SDL file
- **WHEN** the backend module codegen runs
- **THEN** generation completes and the create service still imports `<Bc>Create<Mod>Input` from `@api/graphql`
- **AND** the run reports the module, the excluded SDL artifact, the importing file and the imported type
- **AND** the closing summary counts the occurrence

#### Scenario: No exclusion, no report

- **GIVEN** an aggregate that excludes none of the artifacts declaring the types its emitted files import
- **WHEN** the backend module codegen runs
- **THEN** no such report is emitted

### Requirement: The module lock preserves the entries of tracked files the run did not render

`saveLockFiles` SHALL merge the run's rendered entries into the lock it loaded, preserving verbatim the entry of every tracked path this run did not render, instead of replacing the whole `files` array with what the template renderer happened to write. Only `writeFile` pushes to `result.lockFiles`, so today two paths silently lose their entry: a path removed by `excludedOperations` (the file walker skips it before `writeFile` is ever called) and a bounded-context file only ever patched in place by the `CodeWriter` (`addSeedPermissions` receives no result object and never pushes). Measured on 2026-09-02: a forced regeneration of `o-auth/access-token` and `o-auth/refresh-token` dropped five entries across their two back lock files — the two `create` handler/service paths and `o-auth.seed.ts` in both locks — and the hand restoration did not survive the next run.

A dropped entry is not inert: the existing-file path treats a missing lock entry as "unmodified" and overwrites the file with NO `.origin` and NO warning, which uninstalls the reconciliation protection for that file. An entry whose file no longer exists on disk SHALL be dropped, so a rename or a deletion does not make the lock grow forever. This requirement complements, and does not replace, the in-place-patcher requirement above: that one makes the `CodeWriter`'s writes visible and opt-out-able, this one makes the lock survive a run that legitimately rendered nothing for a tracked path.

#### Scenario: An operation excluded by the schema keeps its lock entry

- **GIVEN** a module lock containing an entry for `application/create/<bc>-create-<module>.service.ts`
- **AND** the aggregate's `excludedOperations` includes `create`
- **WHEN** the backend module codegen runs
- **THEN** the entry is still present in the saved lock, with its integrity unchanged

#### Scenario: A bounded-context file patched only in place keeps its lock entry

- **GIVEN** a module lock containing an entry for `<bc>.seed.ts`, a file only the in-place patchers touch
- **WHEN** the backend module codegen runs
- **THEN** the entry is still present in the saved lock

#### Scenario: A rendered file's entry is refreshed

- **GIVEN** a module lock containing an entry for a file the run renders
- **WHEN** the codegen runs
- **THEN** that entry's integrity is replaced by the hash of the newly rendered content

#### Scenario: An entry whose file is gone is dropped

- **GIVEN** a module lock containing an entry for a path that no longer exists on disk
- **WHEN** the codegen runs
- **THEN** the saved lock no longer contains that entry
