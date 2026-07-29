# frontend-module-generator Delta Specification

## ADDED Requirements

### Requirement: Frontend barrel exports are gated by the module's excludedFiles

Frontend barrel emission SHALL omit the re-export of any generated file whose name is present in the module's `excludedFiles` list, so a barrel never forwards a binding to a file the generator did not write. This mirrors the backend barrels, where every export line is already gated against `excludedFiles` via `it.filters.isAllowPath(...)`. The file-write gate already skips excluded files; this requirement extends the same exclusion to the barrels that re-export them, closing the drift that otherwise produces a dangling import to a non-existent module (TS2307: `Cannot find module`).

The `features/index.ts` barrel SHALL gate each of its export lines — the named re-export of the list component, the named re-export of the detail component, and the `export *` of the form, form-embed, and list-actions-cell components — by the module's `excludedFiles`, in addition to the existing `detailMode` (`isDialog`) and `embedSupport` (`supportsEmbed`) shape flags. An export line whose corresponding `<mod>-<feature>.component.ts` is in `excludedFiles` MUST NOT be emitted.

The module barrel (`index.ts`) SHALL gate its `export * from './<mod>.columns'` line by the module's `excludedFiles`. When `<mod>.columns.ts` is in `excludedFiles`, that line MUST NOT be emitted. The `export * from './data-access'` and `export * from './features'` directory re-exports are OUT of scope for this gate: an empty directory barrel (all members excluded) is valid TypeScript and does not break the build, so those lines remain unconditional.

Matching between a barrel's bare file name (e.g. `user-detail.component.ts`, known inside the `.eta` template) and an `excludedFiles` entry (a repo-relative full path, e.g. `src/app/domains/admin/bounded-contexts/iam/user/features/user-detail.component.ts`) SHALL use suffix (`endsWith`) semantics — the same matching the file-write gate `isFilePathAllowed` already uses — exposed to templates as a template-callable helper on `it.filters`. The existing exact-match gate `isAllowPath` (and the backend barrels that depend on its exact semantics) MUST NOT be altered.

#### Scenario: features barrel omits an excluded feature component

- **WHEN** a module generates its `features/index.ts` and `<mod>-detail.component.ts` is in the module's `excludedFiles`
- **THEN** the barrel does NOT contain `export { default as <Mod>DetailComponent } from './<mod>-detail.component';`
- **AND** it still emits the export lines for the feature components that are NOT excluded

#### Scenario: features barrel omits an excluded list-actions-cell component

- **WHEN** a module generates its `features/index.ts` and `<mod>-list-actions-cell.component.ts` is in `excludedFiles`
- **THEN** the barrel does NOT contain `export * from './<mod>-list-actions-cell.component';`

#### Scenario: module barrel omits the columns re-export when columns are excluded

- **WHEN** a module generates its `index.ts` and `<mod>.columns.ts` is in `excludedFiles`
- **THEN** the barrel does NOT contain `export * from './<mod>.columns';`
- **AND** it still contains `export * from './data-access';` and `export * from './features';`

#### Scenario: a module with no excludedFiles emits every barrel export unchanged

- **WHEN** a module with an empty (or absent) `excludedFiles` list generates its barrels
- **THEN** `features/index.ts` and `index.ts` emit exactly the same export lines they emit today (gated only by the `detailMode` / `embedSupport` shape flags), with no line omitted by the excludedFiles gate

#### Scenario: directory re-exports are not gated by excludedFiles

- **WHEN** a module generates its `index.ts` and every feature and data-access member is in `excludedFiles`
- **THEN** the barrel STILL emits `export * from './features';` and `export * from './data-access';` (an empty directory barrel is valid TypeScript and is out of scope for this gate)

#### Scenario: bare file name matches a full excludedFiles path by suffix

- **WHEN** the barrel checks whether to emit `<mod>-detail.component.ts` and `excludedFiles` contains the repo-relative path `.../iam/user/features/user-detail.component.ts`
- **THEN** the suffix-matching helper resolves the bare name against the full path and the export is omitted
- **AND** a bare name that is only a textual suffix of an unrelated entry (e.g. `list.component.ts` vs an excluded `user-list.component.ts`) is NOT treated as excluded
