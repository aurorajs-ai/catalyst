## 1. Code-writer helper — `generateFrontIconsProviders`

- [x] 1.1 Add `generateFrontIconsProviders(srcDir, boundedContextName)` to `src/generator/engine/code-writer/code-writer.ts` (or a sibling helper module under `code-writer/` if the file exceeds the project's size threshold). Resolves the navigation file path the same way `generateFrontNavigation` does (`<srcDir>/<DASHBOARD_CONTAINER>/<bcKebab>/<bcKebab>.navigation.ts`); returns early if the file does not exist.
- [x] 1.2 Inside the helper, parse the navigation file via ts-morph (already used by neighbouring helpers). Locate the variable declaration `<bcCamel>Navigation` and traverse the `NavItem[]` array literal: for each `ObjectLiteralExpression`, read the `icon` property if present; recurse into nested `items: [...]` array literals. Collect a `Set<string>` of icon names.
- [x] 1.3 Emit `<srcDir>/<DASHBOARD_CONTAINER>/<bcKebab>/<bcKebab>-icons.providers.ts` with the format defined in the spec (file header, single `import { ... } from '@ng-icons/lucide'` with alphabetical identifiers, single `export const <bcCamel>Icons = { ... }` with the same identifiers as keys, alphabetical). When the icon set is empty, omit the import statement and emit `export const <bcCamel>Icons = {};`.
- [x] 1.4 Write the file via the same path used elsewhere in `code-writer.ts` (use existing `saveAndTrack` / file-writing infrastructure so the file flows through Prettier and lock-file hashing). Mark file as full overwrite — no preservation regions, no `.origin` review on regen because the content is fully derived from the navigation source.

## 2. Code-writer bootstrap — `registerBcAggregatorInNavMain`

- [x] 2.1 Add `registerBcAggregatorInNavMain(srcDir, boundedContextName)` to `code-writer.ts`. Resolves `<srcDir>/<DASHBOARD_CONTAINER>/../layout/sidebar/nav-main.ts` (relative path verified against the actual repo layout during implementation). If the file does not exist, return early.
- [x] 2.2 Parse `nav-main.ts` via ts-morph. Detect the canonical shape: `provideIcons` called inside the `@Component({ providers: [...] })` decorator, with a single argument that is an inline `ObjectLiteralExpression`. If the argument is anything else (variable reference, function call, etc.), log `[NAV-MAIN BOOTSTRAP SKIPPED] <reason>` and return without mutating the file.
- [x] 2.3 Insert the import: build the path `'../../bounded-contexts/<bcKebab>/<bcKebab>-icons.providers'`. If `nav-main.ts` already has `import { <bcCamel>Icons } from '<that path>'`, return early (idempotent). Otherwise add the import via ts-morph at the end of the existing import block.
- [x] 2.4 Insert the spread element: locate the `ObjectLiteralExpression` argument of `provideIcons`. Walk its elements; if a `SpreadAssignment` whose expression text is `<bcCamel>Icons` already exists, return early. Otherwise append a new `SpreadAssignment` (`...<bcCamel>Icons`) AFTER the last existing element (preserves order; matches design Decision 2).
- [x] 2.5 Save the file via `saveAndTrack` (Prettier flows through). Add tests covering: idempotent re-runs, non-canonical shape skip, multi-BC ordering preservation.

## 3. Wire helpers into `front.handler.ts`

- [x] 3.1 In `src/generator/handlers/front.handler.ts` near line 340 (after `safeRun('generateFrontNavigation', ...)`), add two `safeRun` invocations: `generateFrontIconsProviders` (always emits) and `registerBcAggregatorInNavMain` (idempotent bootstrap). Both pass `srcDir` and `schema.boundedContextName`.
- [x] 3.2 Verify ordering is correct: `generateFrontNavigation` appends the new NavItem first; `generateFrontIconsProviders` reads the updated navigation file and rewrites the aggregator; `registerBcAggregatorInNavMain` ensures `nav-main.ts` references the aggregator. Each step depends on the previous one's effect being on disk — confirm `saveAndTrack` (or equivalent) flushes synchronously before the next step reads.

## 4. Update scaffold template `nav-main.ts`

- [x] 4.1 In `src/templates/frontend/application/src/app/domains/admin/layout/sidebar/nav-main.ts`, remove all currently-inline BC-specific icons. Keep ONLY framework-level icons: `lucideSquareTerminal`, `lucideBot`, `lucideBookOpen`, `lucideSettings2`, `lucideLayoutDashboard`, `lucideChevronRight` (verify the exact list against the project's intent during implementation — anything that is sidebar chrome stays; anything that is BC-specific goes).
- [x] 4.2 Add an explanatory comment block above the `provideIcons({...})` call documenting that BC-specific icons are added automatically by the codegen via `registerBcAggregatorInNavMain` and should NOT be added inline.

## 5. Tests

- [x] 5.1 Add tests for `generateFrontIconsProviders` under `test/generator/engine/code-writer/` (mirror the existing test file structure). Cases: navigation with multiple icons → aggregator with sorted set; navigation with duplicate icons → deduplicated; navigation with no icons → empty aggregator; nested NavSubItems → walked recursively; navigation file missing → no-op return.
- [x] 5.2 Add tests for `registerBcAggregatorInNavMain`. Cases: first registration → import+spread added; second call same BC → no change; second call different BC → both spreads present, alphabetical order; nav-main.ts shape non-canonical → skip with warning, no mutation; nav-main.ts missing → no-op return.

## 6. Migration in aurora-catalyst (consumer)

- [x] 6.1 Trigger codegen once for the existing `iam` BC (`aurora load front module -n iam/<any module>` from the consumer working tree) to generate `iam-icons.providers.ts` and bootstrap `nav-main.ts`.
- [x] 6.2 Manually remove from `nav-main.ts` the BC-specific icons that now live in `iamIcons`: `lucideShield`, `lucidePuzzle`, `lucideTag`, `lucideGitFork`, `lucideUserCog2`, `lucideUsers`. Keep framework icons: `lucideSquareTerminal`, `lucideBot`, `lucideBookOpen`, `lucideSettings2`, `lucideLayoutDashboard`, `lucideChevronRight`.
- [ ] 6.3 Visual smoke-test: load the running frontend, expand the IAM section in the sidebar, verify every NavItem renders its icon (Accounts → user-cog2, Roles → users, BoundedContexts → puzzle, Tenants → git-fork, Permissions → shield, Tags → tag).

## 7. Documentation

- [x] 7.1 Update `CLAUDE.md` under "Frontend module emission matrix" or a dedicated "Sidebar icon registration" subsection: document that `<bc>-icons.providers.ts` is codegen-owned and emitted alongside `<bc>.navigation.ts`; that `nav-main.ts` consumes it via spread; that framework icons stay inline; and that the bootstrap is idempotent and runs on every module regen.
