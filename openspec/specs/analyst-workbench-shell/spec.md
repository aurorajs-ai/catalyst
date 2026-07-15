# analyst-workbench-shell Specification

## Purpose
TBD - created by archiving change add-gap-finder-analyst-workbench-backtesting. Update Purpose after archive.

## Requirements

### Requirement: Hand-authored workbench subtree survives codegen

The gap-finder analyst UI SHALL live in a hand-authored subtree `frontend/src/app/domains/admin/apps/gap-finder/workbench/` with its own `workbench.routes.ts` and `workbench.navigation.ts`, and MUST NOT carry the `@aurora-catalyst-generated` header so that `catalyst generate` never overwrites it. The 23 generated CRUD modules and their generated `gap-finder.routes.ts` / `gap-finder.navigation.ts` MUST remain untouched.

#### Scenario: catalyst generate does not overwrite the workbench

- **WHEN** `catalyst generate` runs for the gap-finder bounded context
- **THEN** every file under `apps/gap-finder/workbench/` is left intact (no header, not a codegen target) and no `.origin` sideline is created for it

#### Scenario: CRUD modules remain reachable by URL

- **WHEN** a user navigates directly to `/gap-finder/<crud-module>` (e.g. `/gap-finder/company`)
- **THEN** the generated CRUD route resolves and renders as before, even though it is no longer listed in the sidebar menu

### Requirement: Sidebar composes the workbench navigation, not the generated CRUD nav

The sidebar SHALL render the hand-authored workbench navigation (group label "Valuation Gap Finder") instead of the generated flat CRUD navigation, so that only ONE gap-finder group appears in the menu. The swap MUST happen in `frontend/src/app/domains/admin/navigation-data.ts` by replacing the `...gapFinderNavigation` spread in the `projects` array with `...gapFinderWorkbenchNavigation`.

#### Scenario: Only the workbench group shows in the sidebar

- **WHEN** the sidebar renders for a user with `gapFinder.access`
- **THEN** a single "Valuation Gap Finder" group is shown (workbench nav), and the flat 23-item CRUD group (`gapFinderNavigation`) is absent from the menu

#### Scenario: Backtesting item is permission-gated

- **WHEN** the workbench navigation is filtered against the current session permissions
- **THEN** the "Backtesting" item is visible only when the user holds `gapFinder.backtestRun.get`, and the group is visible only when the user holds `gapFinder.access`

### Requirement: Reusable workbench page-shell declares five states

The workbench SHALL provide a reusable `WorkbenchPageShell` component that declares exactly five states — `normal`, `loading`, `empty`, `error`, `degraded` — driven by a discriminated state input, so every future analyst view inherits the same scaffold. The state MUST be derivable from data queries (loading flag, error catch, empty result, coverage/source flag), NOT a manual prototype-only switch.

#### Scenario: Loading renders skeletons

- **WHEN** the shell receives state `loading`
- **THEN** it renders `hlm-skeleton` placeholders shaped like the real content, and does not render the projected content

#### Scenario: Error renders a destructive alert with retry and health link

- **WHEN** the shell receives state `error`
- **THEN** it renders an `hlm-alert` (variant destructive) with a "Reintentar" button that emits a `retry` output and a "Ver salud del sistema" link

#### Scenario: Empty renders the empty pattern with one action

- **WHEN** the shell receives state `empty`
- **THEN** it renders a title, a description, and a single outline `hlm-button` action

#### Scenario: Degraded renders an amber banner and "sin dato" chips

- **WHEN** the shell receives state `degraded`
- **THEN** it renders an amber (`--warning`) banner naming the downed source and its timestamp over the content, and affected fields render as a `— sin dato` chip (background `--muted`) rather than a zero or an empty cell

### Requirement: Workbench domain components stay local (Solution mode)

The net-new domain components SHALL live local to `workbench/ui/` and MUST NOT be promoted to `@aurora/components` (no stories, no Framework-mode overhead) in this change. Promotion is deferred until a component is demonstrably reused across views, as a separate Framework-mode decision.

#### Scenario: Domain components are not published to the platform layer

- **WHEN** the change is implemented
- **THEN** no `*.stories.ts` are added and no component is moved into `frontend/src/@aurora/components/` for the workbench domain components

### Requirement: Workbench imports honor the barrel convention

All cross-module imports from the workbench SHALL go through barrels (HR-BARRELS-001): `@aurora` via its single frontend barrel (`from '@aurora'`), Spartan via `@spartan-ng/helm/*`, and any reuse of the generated backtest-run config via the module barrel `.../gap-finder/backtest-run`. Deep-path imports to another module's implementation files (e.g. `.../backtest-run/data-access/*`) MUST NOT be used; imports internal to the workbench use relative `./` paths.

#### Scenario: Generated config consumed via module barrel

- **WHEN** the workbench data-access reuses `BACKTEST_RUN_LIST_CONFIG`
- **THEN** it imports it from the `.../gap-finder/backtest-run` module barrel, not from `.../gap-finder/backtest-run/data-access/backtest-run.graphql`
