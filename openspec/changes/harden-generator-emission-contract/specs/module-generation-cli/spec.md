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
