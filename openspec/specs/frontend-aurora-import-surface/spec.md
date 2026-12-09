# frontend-aurora-import-surface Specification

## Purpose

Defines the public import surface of the frontend `@aurora` framework layer — which subpaths resolve, which deliberately do not, and the production eager-payload budget that surface has to keep — so the barrel convention is enforced by the compiler rather than by review.

## Requirements

### Requirement: Declared `@aurora` sub-barrel subpaths resolve and undeclared ones do not

`frontend/tsconfig.json` SHALL declare one explicit path alias per public `@aurora` surface, and MUST NOT declare a wildcard `@aurora/*` alias. Every declared alias resolves to that surface's own barrel (`index.ts`) or, where the surface is a single file that IS the whole group, to that file. A subpath that is not declared does not resolve, so an import naming an internal implementation file fails to compile. The declared set covers the eight group surfaces (`components`, `composables`, `directives`, `lib`, `pipes`, `query-dsl`, `types`, `validators`) and the nine framework modules (`authentication`, `dashboard`, `graphql`, `health`, `lang`, `report-viewer`, `session`, `theme`, `widget`). The `modules` group barrel is deliberately NOT aliased, because it re-exports all nine modules and every legitimate consumer is served by a per-module alias. This alias table is the mechanism referenced by HR-BARRELS-003.

#### Scenario: A declared group surface resolves

- **WHEN** a file imports a symbol `from '@aurora/components'`
- **THEN** the specifier resolves to `frontend/src/@aurora/components/index.ts` and the build compiles

#### Scenario: A declared module surface resolves

- **WHEN** a file imports `HealthService` `from '@aurora/modules/health'`
- **THEN** the specifier resolves to `frontend/src/@aurora/modules/health/index.ts` and the build compiles

#### Scenario: An implementation-file subpath does not resolve

- **WHEN** a file imports `from '@aurora/components/data-table/cells/boolean-cell.component'`
- **THEN** the specifier resolves to no alias and the build fails with an unresolved-module error
- **AND** this guarantee is scoped to the `@aurora/*` namespace: the pre-existing `@src/*` wildcard alias still resolves the same file when addressed as `@src/src/@aurora/...`, and only the informational lint catches that shape

#### Scenario: The `modules` group barrel is not reachable by alias

- **WHEN** a file imports `from '@aurora/modules'`
- **THEN** the specifier resolves to no alias and the build fails, so no consumer can drag all nine modules through one specifier

#### Scenario: No wildcard alias exists

- **WHEN** the `compilerOptions.paths` map in `frontend/tsconfig.json` is inspected
- **THEN** it contains no `@aurora/*` entry, and each `@aurora/...` key names exactly one surface

### Requirement: The `@aurora` root barrel keeps its full surface

The root alias `@aurora` MUST keep resolving `frontend/src/@aurora/index.ts`, and that barrel MUST keep re-exporting all nine groups. Adding sub-barrel aliases is additive: any consumer that imports `from '@aurora'` today keeps compiling unchanged, so the roughly 288 lazy-only consumers need no migration and no import in the repository becomes unresolvable as a result of this change.

#### Scenario: Existing root-barrel consumers are unaffected

- **WHEN** a lazily-loaded component imports several symbols `from '@aurora'`
- **THEN** it compiles unchanged and its behaviour is identical to before the change

#### Scenario: Root barrel still exposes every group

- **WHEN** `frontend/src/@aurora/index.ts` is inspected
- **THEN** it re-exports `components`, `composables`, `directives`, `lib`, `modules`, `pipes`, `query-dsl`, `types`, and `validators`

### Requirement: No eagerly-loaded file imports the `@aurora` root barrel

Every file reachable from the application bootstrap without a dynamic `import()` MUST import framework symbols through a declared sub-barrel alias, never through the `@aurora` root barrel, because the root barrel re-exports Angular component classes that the build cannot tree-shake. The eager set comprises the application config, the root routes, the Aurora provider, the widget-provider aggregator, and the bounded-context widget registries the aggregator pulls.

#### Scenario: The application config imports a module surface

- **WHEN** `frontend/src/app/app.config.ts` is inspected
- **THEN** it imports `HealthService` from a declared `@aurora` module sub-barrel and contains no bare `from '@aurora'` specifier

#### Scenario: The root routes import a module surface

- **WHEN** `frontend/src/app/app.routes.ts` is inspected
- **THEN** it imports its route guards from a declared `@aurora` module sub-barrel and contains no bare `from '@aurora'` specifier

#### Scenario: The Aurora provider imports only narrow surfaces

- **WHEN** `frontend/src/app/aurora.provider.ts` is inspected
- **THEN** every framework symbol it uses comes from a declared `@aurora` sub-barrel alias and it contains no bare `from '@aurora'` specifier

#### Scenario: Widget registries import the widget surface

- **WHEN** the bounded-context widget registries reachable from `frontend/src/app/aurora-widget.providers.ts` are inspected
- **THEN** each imports its widget factories and types from the declared `@aurora` widget module sub-barrel and contains no bare `from '@aurora'` specifier

#### Scenario: No framework barrel appears in the eager graph

- **WHEN** the production build's static import graph rooted at the application bootstrap is examined
- **THEN** `frontend/src/@aurora/index.ts` is not among the statically imported modules

### Requirement: The current-account adapter is reachable through a bounded sub-barrel

The IAM account module SHALL expose its current-account adapter through a public sub-barrel — a directory carrying its own `index.ts` that exports the adapter and nothing else — and the Aurora provider MUST import the adapter from that sub-barrel rather than from the module barrel. Importing it from the module barrel drags the module's `features` (component classes) into the eager graph; importing it from the module's broad data-access sub-barrel drags the sibling bounded-context module barrels its resolvers reference. Importing from a bounded public sub-barrel is already sanctioned by the barrels rule and does not depend on the rule change in this proposal.

#### Scenario: The adapter has a dedicated public sub-barrel

- **WHEN** the IAM account module directory is inspected
- **THEN** it contains an adapters sub-barrel whose `index.ts` exports only the current-account adapter

#### Scenario: The provider imports from the sub-barrel

- **WHEN** `frontend/src/app/aurora.provider.ts` is inspected
- **THEN** it imports the current-account adapter from that sub-barrel, not from the IAM account module barrel and not from a deep path to the adapter file

#### Scenario: The module barrel still exposes the adapter

- **WHEN** an existing consumer imports the current-account adapter from the IAM account module barrel
- **THEN** it still resolves, because the module barrel re-exports the adapters sub-barrel in place

#### Scenario: The cut is measurable on its own

- **WHEN** only this edge is cut and a production build is run
- **THEN** the reported `Initial total` raw size drops by roughly 180 kB from the pre-change baseline, independently of any other cut in this change

### Requirement: The production initial payload stays at the narrowed floor

The production build MUST report an `Initial total` raw size no greater than 1.10 MB, down from the 1.93 MB raw / 394.81 kB transfer baseline, with the measured floor at 972.50 kB raw / 217.52 kB transfer. The `initial` budget thresholds in `frontend/angular.json` SHALL be re-set so the achieved figure passes with no budget warning and a regression beyond modest headroom fires one, replacing today's `maximumWarning: 1.5MB` / `maximumError: 2MB` pair, which the 1.93 MB baseline slid under in silence.

#### Scenario: Production build reports the narrowed payload

- **WHEN** the frontend production build is run and its `Initial total` line is read
- **THEN** the RAW figure — the first of the line's two columns, not the trailing transfer figure — is no greater than 1.10 MB

#### Scenario: Budgets bracket the new floor

- **WHEN** the `initial` budget entry in `frontend/angular.json` is inspected after the change
- **THEN** its `maximumWarning` sits above the achieved figure with modest headroom and below the previous 1.5 MB, and its `maximumError` sits above `maximumWarning` and below the previous 2 MB

#### Scenario: A regression fires the alarm

- **WHEN** a later change pushes the initial payload back above the re-set `maximumWarning`
- **THEN** the build reports a budget warning naming the `initial` budget

#### Scenario: Exit code is not the signal

- **WHEN** a build exceeds an `initial` budget threshold
- **THEN** the build still exits 0, so acceptance is judged from the reported figure and the presence of the budget line, never from the exit code

### Requirement: The application boots after the barrel reshaping

The application MUST be observed to boot and render after the import surface changes, not merely to compile. A barrel that closes a dependency cycle can crash Angular dependency injection at boot with an undefined parameter type while the production build stays green, so a successful build SHALL NOT be accepted as evidence that this change is safe.

#### Scenario: The app boots and renders

- **WHEN** the built application is served and loaded in a browser
- **THEN** it bootstraps with no dependency-injection error in the console, the sidebar renders, and a lazily-loaded route navigates successfully

#### Scenario: A green build alone is insufficient

- **WHEN** the production build completes with no errors but the application has not been loaded
- **THEN** the change is not considered verified

### Requirement: The harness catalog sanctions the sub-barrel convention

The harness-rules catalog MUST record the convention change: `HR-BARRELS-001` moves to state `derogated` with a derogation note, and a replacement rule `HR-BARRELS-003` is created with a new identifier and state `active`, differing from the derogated rule only in its frontend clause and the corresponding frontend case, which now permit imports through declared `@aurora` sub-barrel aliases while still forbidding a path to an implementation file. Identifiers SHALL NOT be reused. `HR-BARRELS-002` is not modified, because it governs the backend `@bridges` two-surface policy and neither its statement nor any of its cases concerns the frontend.

#### Scenario: The old rule is derogated, not edited

- **WHEN** `blueprint/harness-rules/barrels.md` is read after the change
- **THEN** `HR-BARRELS-001` carries state `derogated`, a derogation note naming its replacement, and its original statement and case matrix unchanged

#### Scenario: The replacement rule is active

- **WHEN** the regenerated `blueprint/harness-rules-index.json` is inspected
- **THEN** it lists `HR-BARRELS-003` with state `active`, and lists `HR-BARRELS-001` with state `derogated`

#### Scenario: The replacement permits declared sub-barrel aliases

- **WHEN** the frontend clause and frontend cases of `HR-BARRELS-003` are read
- **THEN** they permit importing from a declared `@aurora` sub-barrel alias and still forbid an import naming an implementation file

#### Scenario: The bridges rule is untouched

- **WHEN** `HR-BARRELS-002` is compared before and after the change
- **THEN** its state, severity, statement, and case matrix are identical

#### Scenario: The catalog validates

- **WHEN** the harness-rules catalog is regenerated and validated
- **THEN** generation succeeds and validation reports no structural error

### Requirement: The import surface is mirrored to generated applications

The alias table and the `@aurora` barrel layout MUST be propagated to the CLI application template through the packager, never by hand-editing the template files, so every application the generator emits inherits the same enforceable surface. The packager run SHALL be idempotent: running it twice in a row leaves the mirrored tree unchanged.

#### Scenario: The template carries the alias table

- **WHEN** the packager has run and the mirrored frontend application template's `tsconfig.json` is inspected
- **THEN** it contains the same explicit `@aurora` sub-barrel alias entries as the source project and no `@aurora/*` wildcard

#### Scenario: The packager is idempotent

- **WHEN** the packager is run a second time immediately after the first
- **THEN** the mirrored tree is byte-identical and the working tree shows no further change

#### Scenario: The mirror gate passes

- **WHEN** the packager test suite is run after the mirror
- **THEN** it passes with no drift reported between source and template
