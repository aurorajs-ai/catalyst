## Why

When the codegen generates a frontend module, `code-writer.ts::generateFrontNavigation` (line 503) appends a new `NavItem` to `<bc>.navigation.ts` carrying an `icon: 'lucideXxx'` field. That icon must ALSO be registered in `nav-main.ts` (the sidebar shell) — imported from `@ng-icons/lucide` and added to its `provideIcons({...})` — or the sidebar renders an empty `<ng-icon>` with no SVG (silent visual bug, no runtime error). Today this sync is hand-maintained: every time the codegen adds a new icon to a bounded context's navigation, the developer has to manually keep `nav-main.ts` in step. The drift is silent and only surfaces when QA notices a missing icon (incidents observed 2026-05-08 with `lucideUserCog2` for Accounts and `lucideUsers` for Roles).

The fix is structural: codegen should own a generated aggregator file per bounded context (`<bc>-icons.providers.ts`) that exports the union of icons used in that BC's navigation. `nav-main.ts` consumes those aggregators with a spread, keeping framework-level icons (e.g., `lucideSquareTerminal`, `lucideChevronRight`) hand-maintained but BC-specific icons codegen-owned.

## What Changes

- **NEW codegen target**: `<bc>-icons.providers.ts`, emitted under the same directory as `<bc>.navigation.ts` (`frontend/src/app/domains/admin/bounded-contexts/<bc>/`). Exports a single const named `<bcCamel>Icons` whose shape is `{ lucideXxx, lucideYyy, ... }` (icon-name keys with their imported references as values, suitable for spreading into `provideIcons({...})`).
- **NEW code-writer helper**: `generateFrontIconsProviders(srcDir, boundedContextName)` invoked from `front.handler.ts` after `generateFrontNavigation`. It reads `<bc>.navigation.ts`, collects every `icon` field from the `NavItem` tree (root + `items[]`), and rewrites `<bc>-icons.providers.ts` deterministically (idempotent — full rewrite, no diff merging).
- **MODIFIED scaffold**: the `nav-main.ts` template under `src/templates/frontend/application/.../sidebar/nav-main.ts` is updated to import each generated aggregator (`import { iamIcons } from '../../bounded-contexts/iam/iam-icons.providers'`) and spread it into `provideIcons({ ...frameworkIcons, ...iamIcons, ... })`. Framework-level icons (sidebar chrome) stay declared inline in `nav-main.ts`.
- **NEW one-shot bootstrap**: when a brand-new bounded context is created (`load front bounded-context` or equivalent), the code-writer adds the `import` and the spread entry to `nav-main.ts` so the new aggregator is wired up automatically. Idempotent — re-running on an existing BC is a no-op.
- The existing `generateFrontNavigation` helper is unchanged; the new aggregator helper runs alongside it and depends on its output.

## Capabilities

### New Capabilities

_None._ The work belongs to the existing `frontend-module-generator` capability.

### Modified Capabilities

- `frontend-module-generator`: Adds requirements for emitting `<bc>-icons.providers.ts`, for the `nav-main.ts` aggregator wiring, and for the idempotent one-shot bootstrap that registers a new BC's aggregator into `nav-main.ts`.

## Impact

- **New code-writer method**: `generateFrontIconsProviders` in `src/generator/engine/code-writer/code-writer.ts` (or a dedicated module under `code-writer/`). Reads navigation file via ts-morph, collects icons, writes the aggregator file.
- **New bootstrap method (or extension)**: a code-writer method that mutates `nav-main.ts` once per BC to add the import and the spread. Likely `registerBcAggregatorInNavMain(boundedContextName)` invoked when the BC is first scaffolded (not on every module regen — the AST mutation is idempotent so re-runs are safe but unnecessary).
- **Scaffold template updated**: `src/templates/frontend/application/src/app/domains/admin/layout/sidebar/nav-main.ts` separates framework icons (kept inline) from BC icons (initially empty list, grown by bootstrap). Consumers regenerated from this template will see no BC icons unless the bootstrap has been run for at least one BC.
- **New file emitted in consumer apps**: `frontend/src/app/domains/admin/bounded-contexts/<bc>/<bc>-icons.providers.ts` per BC. Marked `@aurora-catalyst-generated` — full overwrites on regen.
- **Migration footprint** for existing apps (e.g., `aurora-catalyst`): one-time manual or scripted step to (a) run `generateFrontIconsProviders` for each existing BC, (b) refactor `nav-main.ts` to consume aggregators. After that, the codegen maintains the system automatically.
- **No breaking change** for runtime behaviour. The end result — icons registered in `provideIcons` — is identical to today; only the source of truth shifts.
- **Out of scope** (deferred):
  - Removal of framework icons (sidebar chrome icons like `lucideChevronRight`, `lucideLayoutDashboard`) into a separate aggregator. Those stay inline in `nav-main.ts` because they belong to the framework, not to any BC.
  - Aggregating icons from non-`<bc>.navigation.ts` sources (e.g., a future global navigation registry).
  - Pruning of unused icons across regens (the aggregator regenerates from current navigation, so removed nav items naturally drop their icons; no separate prune step needed).
  - Custom icon libraries beyond `@ng-icons/lucide` (the aggregator hardcodes the lucide import path; if a future BC uses a different icon library, that's a follow-up change).
