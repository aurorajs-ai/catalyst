# Proposal: barrel-export-hierarchy

## Why

The frontend codegen's per-module barrels are inconsistent AND broken for default exports. This change revises `emit-cross-module-barrel-imports` (archived 2026-06-12), which introduced the `features/index.ts` sub-barrel but built it on a faulty assumption.

Three concrete defects, all verified in the templates:

- **The module barrel reaches into implementation files.** `<module>/index.ts.eta` does `export *` directly from `./data-access/<mod>.graphql`, `./data-access/<mod>.list-config`, `./data-access/<mod>.resolvers`, and `./<mod>.columns`. There is NO `data-access/index.ts` leaf barrel, and the module barrel does NOT export the `features/` surface at all. The composition is ad-hoc: each barrel level hand-lists the implementation files below it instead of composing the barrel of the level below.
- **The `features/index.ts` barrel exposes nothing.** It emits `export * from './<mod>-list.component'`, but the list component is `export default class <Mod>ListComponent` (a lazy-route target). **`export *` does NOT re-export a default export** — that is ES-module semantics, not a bug we can patch around. So today the features barrel forwards an empty set: any consumer importing the list through it gets nothing.
- **The detail component's cross-module embed is a default import that the barrel cannot satisfy.** When an aggregate embeds a related module's list (a `grid-elements-manager` widget — the real failing case is `iam/bounded-context` which has a `grid-elements-manager` relation targeting `iam/permission`; in the test fixtures the equivalent is `iam/tenant` embedding `iam/tag`), the detail template (`__module_name__-detail.component.ts.eta`, line ~310, with an explanatory comment at line ~301-303) emits `import <Mod>ListComponent from '<rel>/features'` — a DEFAULT import. Because the features barrel does not forward the default (previous point), TypeScript fails with `Module '.../features/index' has no default export`. The contract the prior change wrote into the spec (named `import { <Mod>ListComponent } from '../../<rel>/features'` plus `export *` in the barrel) is internally contradictory and does not compile.

The root cause is a single ES-module fact the prior change missed: `export *` skips default exports. The fix is a clean per-module barrel HIERARCHY where the route targets are re-exported AS NAMED, so `export *` composes cleanly at every level — and the cross-module embed import becomes the named import the spec already (incorrectly, today) describes.

## What Changes

- **NEW template `data-access/index.ts.eta`** — a leaf barrel that `export *`s the data-access files the module emits (`<mod>.graphql`, `<mod>.list-config`, `<mod>.detail-config`, `<mod>.resolvers`). This is the missing leaf the module barrel should compose instead of reaching past it.
- **REWRITE `features/index.ts.eta`** — re-export the default-exported route targets AS NAMED so they survive `export *` aggregation upstream: `export { default as <Mod>ListComponent } from './<mod>-list.component';` and, when the detail component is emitted (view mode), `export { default as <Mod>DetailComponent } from './<mod>-detail.component';`. Plus `export *` for the genuinely named feature components that exist (form, form-embed, list-actions-cell). The default still lives at the file for lazy routing; the barrel re-exposes it as a named binding for composition.
- **REWRITE `__module_name__/index.ts.eta` (module barrel)** — compose the leaf barrels instead of hand-listing implementation files: `export * from './data-access';` + `export * from './features';` + `export * from './<mod>.columns';`.
- **CHANGE the cross-module embed import in `__module_name__-detail.component.ts.eta`** from a DEFAULT import to a NAMED one: `import { <Mod>ListComponent } from '../../<childMod>/features'` (and the cross-BC depth variant). Mechanically this is dropping `defaultImport: true` from the `importsArray.push(...)` at line ~310. Update the ~line-301 comment to reflect that the list is consumed as a named re-export through the features barrel, not as a default.
- **Emission planner (`front.handler.ts` + `pivot.ts`)** — register the new `data-access/index.ts` in the pivot exclusion list (`getPivotFrontendExcludedFiles`). Pivots already exclude the module `index.ts` and the `resolvers.ts` they don't emit; a data-access barrel that `export *`s a non-emitted resolvers file would dangle (TS2307) for pivots, so the data-access barrel must be excluded for pivots too. No other planner change is needed — the engine's directory scan (`generateContents`) emits any new `.eta` automatically.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `frontend-module-generator`: MODIFIED requirements — the cross-module embed reference is emitted as a NAMED import (not default); the module barrel composes a per-module HIERARCHY (`data-access` leaf barrel + `features` barrel + `columns`) rather than reaching into implementation files; the `features/index.ts` barrel re-exports the default-exported route targets (list, and detail in view mode) AS NAMED so `export *` composition works, alongside the genuinely named feature components.

## Impact

- **Templates:** NEW `src/templates/codegen/frontend/module/__module_name__/data-access/index.ts.eta`; REWRITE `.../features/index.ts.eta`; REWRITE `.../index.ts.eta`; EDIT `.../features/__module_name__-detail.component.ts.eta` (the cross-module embed import + its comment only — NOT the form-binding sections owned by `migrate-codegen-to-signal-forms`).
- **Generator code:** `src/generator/domain/pivot.ts` (add `data-access/index.ts` to the pivot frontend exclusion list); `front.handler.ts` consumes it — no logic change there.
- **Tests:** the existing `test/codegen/frontend/cross-module-barrel-imports.test.ts` asserts the OLD (broken) contract for the features barrel and the child embed — those assertions must be updated to the named-re-export shape; add coverage for the new `data-access/index.ts` barrel and the named (non-default) child import.
- **Public component export style is UNCHANGED:** list and detail components keep `export default class` for the lazy route writer; form / form-embed / list-actions-cell keep their named `export class`.
- **Routes are UNCHANGED:** the ts-morph route writer keeps `loadComponent: () => import('./<mod>/features/<mod>-list.component')` — the default lives at the file for per-screen lazy chunking; the barrel exposes it as named purely for composition.
- **Consumer effect:** regenerating any module rewrites its three barrels (all fully generated, no preservation regions) and the detail component's embed import. Modules that embed a sibling list (e.g. `iam/tenant` → `iam/tag`) compile again. Lazy route chunks are unaffected. `.origin` reconciliation surfaces the barrel rewrites on the next regen per module.
- **Coordination:** `migrate-codegen-to-signal-forms` touches `__module_name__-detail.component.ts.eta` only in form-binding sections; this change touches only its cross-module import line and comment. Disjoint regions — whichever lands second rebases trivially.
- **NON-GOAL:** aggregating modules into the BC-level barrel (`iam/index.ts`, emitted by `module/index.ts.eta`, which today exports only `<bc>.navigation` + `<bc>.types`). Nothing consumes a module-aggregating BC barrel; leaving it as-is keeps the change surface tight. Stated as a non-goal in design.md.
