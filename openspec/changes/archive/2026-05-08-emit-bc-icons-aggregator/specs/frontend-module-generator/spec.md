## ADDED Requirements

### Requirement: Per-bounded-context icons aggregator file emission

The codegen SHALL emit a per-bounded-context aggregator file `<bc>-icons.providers.ts` under the same directory as `<bc>.navigation.ts` (`frontend/src/app/domains/admin/bounded-contexts/<bc>/`). The file is fully rewritten on every frontend module regen and is marked `@aurora-catalyst-generated`. Hand-modifications are not preserved.

The file's shape:

```ts
/**
 * @aurora-catalyst-generated
 * @source frontend/src/app/domains/admin/bounded-contexts/<bcKebab>/<bcKebab>.navigation.ts
 */
import { lucideXxx, lucideYyy /* alphabetical */ } from '@ng-icons/lucide';

export const <bcCamel>Icons = {
  lucideXxx,
  lucideYyy,
};
```

The icon set is derived from the `icon` fields of every `NavItem` and `NavSubItem` in the corresponding `<bc>.navigation.ts` (root + nested `items[]`), deduplicated and sorted alphabetically. Both the `import` list and the object literal preserve alphabetical order.

When the navigation file declares zero icons, the aggregator file SHALL still be emitted, with an empty object literal:

```ts
export const <bcCamel>Icons = {};
```

This guarantees `nav-main.ts` can spread `...<bcCamel>Icons` unconditionally without runtime errors.

The helper that performs the emission lives at `src/generator/engine/code-writer/code-writer.ts` (or a dedicated helper module under `code-writer/`) and is exposed as `generateFrontIconsProviders(srcDir, boundedContextName)`. It is invoked from `front.handler.ts` after the existing `generateFrontNavigation` call.

#### Scenario: aggregator emitted with sorted icon set

- **WHEN** `<bc>.navigation.ts` declares NavItems with icons `lucideShield` (root), `lucideTag` (sub), `lucideUsers` (sub)
- **THEN** the codegen writes `<bc>-icons.providers.ts` containing:
  - exactly one import statement from `@ng-icons/lucide`
  - listing identifiers in alphabetical order: `lucideShield`, `lucideTag`, `lucideUsers`
  - exporting `<bcCamel>Icons` whose object literal contains the same three keys in the same order

#### Scenario: aggregator emitted empty when no icons declared

- **WHEN** `<bc>.navigation.ts` declares NavItems with no `icon` fields
- **THEN** the codegen writes `<bc>-icons.providers.ts` with no `@ng-icons/lucide` import
- **AND** the exported `<bcCamel>Icons` is an empty object literal `{}`

#### Scenario: aggregator deduplicates icons used in multiple NavItems

- **WHEN** `<bc>.navigation.ts` declares two NavItems both using `icon: 'lucideShield'`
- **THEN** the emitted aggregator imports `lucideShield` exactly once
- **AND** the exported object literal contains `lucideShield` exactly once

#### Scenario: aggregator regenerates after icon is removed from navigation

- **GIVEN** `<bc>-icons.providers.ts` was previously emitted with icons `[A, B, C]`
- **WHEN** the developer removes a NavItem (and its icon `B`) from `<bc>.navigation.ts` and triggers a regen
- **THEN** the next emission of `<bc>-icons.providers.ts` contains only icons `[A, C]`
- **AND** there is NO incremental-prune logic — the aggregator is fully rewritten from the current navigation file

#### Scenario: hand-modifications to the aggregator are not preserved

- **GIVEN** a developer hand-edited `<bc>-icons.providers.ts` to add a manual icon import not present in the navigation file
- **WHEN** the next regen runs
- **THEN** the manual icon is removed from the aggregator (full rewrite)
- **AND** the developer is expected to add the icon to `<bc>.navigation.ts` instead

### Requirement: One-shot bootstrap of `nav-main.ts` to consume per-BC aggregators

When the codegen regenerates a frontend module, it SHALL ensure that `nav-main.ts` (under `frontend/src/app/domains/admin/layout/sidebar/`) imports the bounded context's aggregator and spreads it into the `provideIcons({...})` argument object. The bootstrap is idempotent — re-running on a `nav-main.ts` already wired up is a no-op.

The expected post-bootstrap shape of `nav-main.ts`:

```ts
// (existing imports preserved)
import { <bcCamel>Icons } from '../../bounded-contexts/<bcKebab>/<bcKebab>-icons.providers';

@Component({
  providers: [
    provideIcons({
      // framework icons (hand-maintained — sidebar chrome)
      lucideSquareTerminal,
      // ... any other framework icons preserved verbatim
      ...<bcCamel>Icons,
      // ... other BC aggregators in alphabetical order by BC name
    }),
  ],
  // (rest of @Component metadata preserved)
})
```

The bootstrap operates exclusively on:

- The top-level `import` list — adding a new `import { <bcCamel>Icons } from '...'` if absent. Insertion position: after the last existing import statement (preserves the developer's import sort order; perfectionist may resort on save, which is fine).
- The object literal passed to `provideIcons(...)` — adding a new `...<bcCamel>Icons` spread element if absent. Insertion position: after the last existing spread element; or at the end of the object literal if no spread exists yet.

The bootstrap MUST NOT:

- Reorder, rename, or remove existing imports.
- Reorder, rename, or remove existing icon entries (framework or BC).
- Modify any other `@Component` metadata (`imports`, `template`, `selector`, etc.).

The helper exposed as `registerBcAggregatorInNavMain(srcDir, boundedContextName)` lives in `code-writer.ts`, is invoked from `front.handler.ts` immediately after `generateFrontIconsProviders`.

#### Scenario: first module regen for a BC adds the import and spread

- **GIVEN** `nav-main.ts` has no reference to `iamIcons`
- **WHEN** the codegen runs `registerBcAggregatorInNavMain(srcDir, 'iam')`
- **THEN** `nav-main.ts` gains an `import { iamIcons } from '../../bounded-contexts/iam/iam-icons.providers'` statement
- **AND** the `provideIcons({...})` argument gains a `...iamIcons` spread element
- **AND** existing framework icons remain in their original order

#### Scenario: subsequent regens are no-ops

- **GIVEN** `nav-main.ts` already imports `iamIcons` and spreads `...iamIcons`
- **WHEN** the codegen runs `registerBcAggregatorInNavMain(srcDir, 'iam')` again
- **THEN** `nav-main.ts` is unchanged byte-for-byte

#### Scenario: registering a new BC does not affect existing BC wiring

- **GIVEN** `nav-main.ts` already imports `iamIcons` and spreads it
- **WHEN** the codegen runs `registerBcAggregatorInNavMain(srcDir, 'commerce')` for a new BC `commerce`
- **THEN** `nav-main.ts` gains `import { commerceIcons } from '../../bounded-contexts/commerce/commerce-icons.providers'`
- **AND** the `provideIcons({...})` argument gains `...commerceIcons` after `...iamIcons`
- **AND** the existing `iamIcons` import and spread remain unchanged

#### Scenario: developer-customized provideIcons argument falls back to no-op + warning

- **GIVEN** `nav-main.ts` invokes `provideIcons(allIcons)` where `allIcons` is a developer-defined variable, not an inline object literal
- **WHEN** the bootstrap runs
- **THEN** the bootstrap does NOT mutate `nav-main.ts`
- **AND** the codegen logs a `[NAV-MAIN BOOTSTRAP SKIPPED]` warning indicating the file shape is non-canonical
- **AND** the aggregator file is still emitted normally (the developer can wire it up by hand)

### Requirement: Scaffold template `nav-main.ts` separates framework icons from BC aggregators

The application-template `nav-main.ts` at `src/templates/frontend/application/src/app/domains/admin/layout/sidebar/nav-main.ts` SHALL declare ONLY framework-level icons inline (sidebar chrome icons such as `lucideSquareTerminal`, `lucideBot`, `lucideBookOpen`, `lucideSettings2`, `lucideLayoutDashboard`, `lucideChevronRight`). It SHALL NOT declare any BC-specific icons inline; those are added by the bootstrap as BCs are scaffolded.

Newly-scaffolded projects (via `aurora init` or equivalent) start with framework icons only and grow per-BC aggregators automatically as `aurora load front module ...` runs.

#### Scenario: fresh scaffold contains only framework icons

- **WHEN** a new Aurora project is scaffolded from the application template
- **THEN** the resulting `nav-main.ts` imports framework icons (e.g., `lucideSquareTerminal`, `lucideChevronRight`) inline
- **AND** the `provideIcons({...})` argument contains those framework icons only
- **AND** there are no `import { *Icons } from '../../bounded-contexts/...'` statements yet
- **AND** there are no `...*Icons` spread entries yet

#### Scenario: scaffold template removes BC-specific icons that previously lived inline

- **WHEN** the scaffold template is updated to enforce the framework-icons-only invariant
- **THEN** any previously-inline BC-specific icon (e.g., `lucideShield` if used by `iam`'s navigation) is removed from the template
- **AND** the migration plan documented in the design covers manual cleanup of existing apps' `nav-main.ts`
