## ADDED Requirements

### Requirement: In-place code-writer patchers honor the ignored-file marker and log every mutation

Every `CodeWriter` method that patches an existing file in place (ts-morph or JSON rewrite — `generateFrontRoutes`, `generateFrontNavigation`, `generateFrontNavigationTranslation`, `generateFrontTranslations`, `generateFrontIconsProviders`, `declareFrontBoundedContext`, `declareFrontComponents`, `declareBackApplicationItemsInModule`, `declareBackBoundedContextModuleInApplicationModule`, `declareBackSchemaInBcRelations`, `generateBackAppBoundedContextReferences`, `generateBackTestingForeignReferences`, `addSeedPermissions`, `registerBcInDrizzleAggregation`, `registerFrontNavigation`) SHALL honor the extension-aware `ignored file` sentinel — the same first-line marker `catalyst origin ignore` writes and `file-writer.ts` already checks — and SHALL skip the file entirely when it is present, leaving it byte-identical and reporting the skip. These patchers currently bypass the sentinel because the check lives only in the template-rendering path (`handleExistingFile`), so a file the developer has explicitly opted out of is still mutated on every regeneration, with no way to stop it.

Every in-place mutation that actually changes a file SHALL be logged with the patcher's name and the file's path, and the run's closing summary SHALL report how many files were patched in place. A run that finds nothing to change SHALL NOT write to disk and SHALL NOT log a mutation for that file. Today these writes are silent (`safeCodeWriterRun` logs only failures), which is how a `--force` sweep resurrected deliberately-deleted routes in two bounded-context route files without anyone noticing until the diff was read.

The generator SHALL NOT attempt to infer that a missing generated artifact was deliberately deleted: reconciliation stays declarative. The schema-first remedy for "this route must not exist" is `excludedOperations` in the aggregate's YAML (already honored by `generateFrontRoutes`); the whole-file remedy is the `ignored file` sentinel. No heuristic third mode is introduced.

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

### Requirement: The generator registers each generated bounded context in the masked-property field-schema registry

Every `catalyst generate back module` run SHALL upsert the generated module's bounded context into the application's masked-property field-schema registry (`backend/src/@config/drizzle/aurora-field-schemas.ts`) the same way it already upserts the ORM schema aggregation (`registerBcInDrizzleAggregation` writes `auroraDrizzleSchema` on every run), importing the bounded context's module barrel when it is absent and leaving an already-present entry untouched. Without this, a module generated after that registry was written joins the ORM schema automatically and never joins the guard's registry, so `masked-property-query-guard` fails open for it — the registry lookup returns nothing and the query proceeds. Closes residual 4 of `BR-OAUTH-ACCESSTOKEN-002`.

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
