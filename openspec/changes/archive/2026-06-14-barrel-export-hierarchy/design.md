# Design: barrel-export-hierarchy

## Context

`emit-cross-module-barrel-imports` (archived 2026-06-12) introduced the `features/index.ts` sub-barrel and pointed the detail component's cross-module embed at it. Its spec delta (now live in `frontend-module-generator/spec.md`, requirements at lines ~3326-3352) declares two things that, taken together, do not compile:

1. `features/index.ts` SHALL export the list with `export * from './<mod>-list.component'`.
2. The detail component SHALL embed the child list with `import { <Mod>ListComponent } from '../../<rel>/features'` (named).

The list component is `export default class <Mod>ListComponent` (verified: `__module_name__-list.component.ts.eta` line 377). **`export *` re-exports only NAMED bindings; it silently skips the `default` export** — this is ES-module semantics ([MDN: Re-exporting / Aggregating], TC39 spec §16.2). So the barrel forwards no `<Mod>ListComponent` binding, and the named import in (2) resolves to nothing. The actual emission, moreover, is a DEFAULT import (`__module_name__-detail.component.ts.eta` line ~310: `importsArray.push({ defaultImport: true, items: [gem.listClassName], path: gem.listImportPath })`), which fails with `Module '.../features/index' has no default export`.

Beyond that broken seam, the barrel hierarchy is inconsistent:

- `<module>/index.ts.eta` reaches PAST any leaf barrel — it `export *`s `./data-access/<mod>.graphql`, `./data-access/<mod>.list-config`, `./data-access/<mod>.resolvers`, `./<mod>.columns` directly. There is no `data-access/index.ts` leaf, and `features/` is not exported from the module barrel at all.
- `features/index.ts.eta` exports only the (non-forwarding) list line.

Verified export styles across the feature templates:

| File | Export | Consumed by |
|---|---|---|
| `<mod>-list.component.ts` | `export default class <Mod>ListComponent` | lazy route `loadComponent(() => import('./<mod>/features/<mod>-list.component'))` AND embedded as a child in detail components |
| `<mod>-detail.component.ts` | `export default class <Mod>DetailComponent` | lazy route only (view mode; not emitted in dialog mode) |
| `<mod>-form.component.ts` | `export class <Mod>FormComponent` (named) | imported by detail/list shells |
| `<mod>-form-embed.component.ts` | `export class <Mod>FormEmbedComponent` (named) | embed shells (only when `embedSupport: true`) |
| `<mod>-list-actions-cell.component.ts` | `export class <Mod>ListActionsCell` (named) | list column cell |

The `importManager` helper (`src/generator/utils/code-gen.ts` line ~66) emits `import <Name> from '<path>'` when `defaultImport: true`, and `import { <Name> } from '<path>'` otherwise. So flipping the child embed to named is mechanically just dropping the `defaultImport: true` flag.

## Goals / Non-Goals

**Goals:**

- A consistent per-module barrel HIERARCHY: each level composes the barrel of the level below (`module/index` → `data-access/index` + `features/index` + `columns`), never reaching into implementation files.
- The `features/index.ts` barrel actually exposes the route-target components by re-exporting their default AS NAMED, so upstream `export *` composition (the module barrel) works.
- The detail component's cross-module embed compiles: a NAMED import that the features barrel can satisfy.
- Route targets keep `export default` at the file so the ts-morph route writer's lazy `import()` per-screen chunking is untouched.

**Non-Goals:**

- Aggregating modules into the BC-level barrel (`iam/index.ts`, emitted by `module/index.ts.eta`). It exports `<bc>.navigation` + `<bc>.types` and nothing consumes a module-aggregating BC barrel. Out of scope; left as-is.
- Changing the public export style of any component. List/detail stay `export default` (the route writer depends on it); form/embed/cell stay named.
- The ts-morph route writer or its deep lazy `import()` (deliberate per-screen chunking).
- The resolver's and detail component's columns/list-config cross-module imports — those already go through the MODULE barrel (`../../<targetMod>`) as named const imports (`__module_name__-detail.component.ts.eta` lines ~198, ~218, ~258, ~269; resolvers ~line 47-53). They are correct and untouched. The ONLY broken cross-module import is the `grid-elements-manager` child-list embed.
- Backend templates (no equivalent barrel hierarchy issue).

## Decisions

### D1 — Re-export the default route targets AS NAMED in `features/index.ts` (the default-as-named technique)

`features/index.ts` becomes:

```ts
export { default as <Mod>ListComponent } from './<mod>-list.component';
// view mode only (detail not emitted in dialog mode):
export { default as <Mod>DetailComponent } from './<mod>-detail.component';
// genuinely named feature components that exist for this module:
export * from './<mod>-form.component';
export * from './<mod>-form-embed.component';        // only when embedSupport
export * from './<mod>-list-actions-cell.component';
```

**Why `export { default as X }` and not `export *`:** `export *` re-exports only named bindings and skips `default` (ES-module semantics). `export { default as <Mod>ListComponent } from './...'` reads the module's default export and rebinds it under a NAMED name in this barrel. The component keeps `export default class` at its own file — the default lives there for lazy routing; the barrel additionally exposes it as a named binding. This is the canonical "default-to-named re-export" pattern and is the SMALLEST change that makes the barrel composable.

**Why list AND detail stay `export default` at the file:** the ts-morph route writer emits `loadComponent: () => import('./<mod>/features/<mod>-list.component')`, which resolves the module's default export. The same applies to the detail route in view mode. If we made these named exports, every route's `loadComponent` would have to become `import('...').then(m => m.<Mod>ListComponent)` — a larger blast radius across the route writer for no benefit. Keeping the default at the file and re-exposing it as named at the barrel satisfies both consumers with one re-export line each.

**Detail conditionality:** the detail component is NOT emitted in `dialog` mode (`front.handler.ts` adds `<mod>-detail.component.ts` to `excludedFiles`). The features barrel must therefore export `<Mod>DetailComponent` only when the detail file exists — gated on `front.detailMode !== 'dialog'` in the template. Exporting a non-existent file would dangle (TS2307).

### D2 — The module barrel composes the leaf barrels (`export * from './data-access'` + `'./features'` + `'./<mod>.columns'`)

```ts
export * from './data-access';
export * from './features';
export * from './<mod>.columns';
```

Once `data-access/index.ts` and `features/index.ts` are real leaf barrels (and the latter re-exports the route targets as NAMED per D1), the module barrel composes them with `export *` and no longer hand-lists implementation files. Every public symbol of every level surfaces at the module barrel — which is what a sibling module importing `'../../<targetMod>'` (the resolver/detail consts) expects, and now the list/detail components surface there too.

`columns` stays a direct `export * from './<mod>.columns'` because it has no sub-barrel (it is a single root-level file, not a folder).

### D3 — NEW `data-access/index.ts` leaf barrel

```ts
export * from './<mod>.graphql';
export * from './<mod>.list-config';
export * from './<mod>.detail-config';
export * from './<mod>.resolvers';
```

The data-access files are all named const/function exports (`<MOD>_LIST_CONFIG`, `<MOD>_DETAIL_CONFIG`, `<mod>...Resolver`, GraphQL ops) — `export *` composes them cleanly, no default-as-named needed here. The template lists the data-access files the standard (non-pivot) module emits. Order mirrors the current module-barrel order for diff stability.

### D4 — Pivot modules must exclude `data-access/index.ts` (planner change)

Verified in `src/generator/domain/pivot.ts::getPivotFrontendExcludedFiles`: pivot frontend modules exclude the module `index.ts`, `<mod>.columns.ts`, and `<mod>.resolvers.ts` (pivot resolvers are dead code — no routes consume them). They KEEP only `data-access/<mod>.{list-config,detail-config,graphql}.ts`.

A `data-access/index.ts` that `export *`s `./<mod>.resolvers` would dangle for pivots (the resolvers file is not emitted → TS2307). Therefore the new `data-access/index.ts` MUST be added to the pivot exclusion list, exactly as the module `index.ts` already is and for the same reason. This is the one planner-code change. (Everything else — the three barrel templates and the detail edit — is template-only; the engine's `generateContents` directory scan emits the new `.eta` automatically, no registration needed, same as the existing sibling `index.ts.eta`.)

### D5 — Cross-module embed import: NAMED, through the features barrel (`'../../<childMod>/features'`)

The `grid-elements-manager` child-list import (`__module_name__-detail.component.ts.eta` line ~310) drops `defaultImport: true`:

```ts
// before (broken): import <Mod>ListComponent from '../../<childMod>/features'
importsArray.push({ defaultImport: true, items: [gem.listClassName], path: gem.listImportPath });
// after (named):   import { <Mod>ListComponent } from '../../<childMod>/features'
importsArray.push({ items: [gem.listClassName], path: gem.listImportPath });
```

The path (`gem.listImportPath`, built at line ~55-57: `../../<childMod>/features` same-BC, `../../../<childBc>/<childMod>/features` cross-BC) is UNCHANGED — it already targets the features sub-barrel. Only the default-vs-named flag changes. The comment at line ~301-303 is updated: the list is now imported as a NAMED re-export from the features barrel (the barrel re-exports the file's default under `<Mod>ListComponent` per D1), not as a default.

**Path choice — features sub-barrel vs module barrel.** The embed could import from the module barrel (`'../../<childMod>'`) instead, since D2 surfaces the list there too. We keep the **features sub-barrel** (`'../../<childMod>/features'`) because:
- It is the narrowest public surface that exposes a component — importing through it signals "I want the embeddable feature surface," not "the whole module's data-access + columns."
- It matches the surface the resolver/columns imports do NOT use (those want consts → module barrel), keeping a clean split: data-access consts ← module barrel; embeddable components ← features barrel.
- It is the path the live spec already names, and the existing test already asserts (`'../../tag/features'`). Minimal churn.

This is a deliberate public-API entry decision, recorded here so a future reader knows the module barrel COULD serve the same import but the features barrel is the chosen, narrower entry for component embeds.

## Rejected alternatives

### A1 — Barrel forwards a single default (`export { default } from './<mod>-list.component'`)

A features barrel could re-export the default AS a default (`export { default } from './<mod>-list.component'`). Rejected: a barrel can only have ONE default export, so it cannot also forward the detail component's default, and it does NOT compose upward — the module barrel's `export * from './features'` would skip that default (same ES-module rule), so the list/detail would never surface at the module barrel. The named re-export (D1) is the only form that survives `export *` aggregation. (This is precisely the trap the prior change fell into, in reverse.)

### A2 — Make list/detail components NAMED exports + `loadComponent(...).then(m => m.X)`

Drop `export default` on the route-target components, export them named, and rewrite every lazy route to `() => import('./...').then(m => m.<Mod>ListComponent)`. Rejected: far bigger blast radius — it touches the ts-morph route writer, every generated `<bc>.routes.ts`, and changes the public export style of two components that already work as defaults for lazy routing. The default-as-named re-export (D1) achieves barrel composition without touching routes at all.

### A3 — Keep hand-listing implementation files in the module barrel (no `data-access/index.ts`)

Leave the module barrel reaching into `./data-access/<mod>.graphql` etc. and just fix the features barrel + the detail import. Rejected: it would fix the compile error but leave the inconsistency the proposal targets — the module barrel still reaches past a (now-existing-for-features) leaf for data-access. A consistent hierarchy where every level composes the level below is the stated goal; a half-fix invites the next divergence. The cost (one new 4-line template + one pivot-exclusion line) is small.

## Risks / Trade-offs

- **[`data-access/index.ts` dangles for pivots if not excluded]** → Mitigated by D4: add it to `getPivotFrontendExcludedFiles` alongside the module `index.ts` that is already excluded for the same TS2307 reason. Covered by a pivot-exclusion test if a pivot fixture is available; otherwise asserted against the exclusion list directly.
- **[Detail-as-named export in the features barrel dangles in dialog mode]** → Mitigated by D1: gate the `<Mod>DetailComponent` re-export on `detailMode !== 'dialog'` in the template. Covered by the dialog-mode features-barrel test (e.g. `iam/tag` fixture, dialog).
- **[Existing test asserts the OLD broken contract]** → `cross-module-barrel-imports.test.ts` asserts `export * from './<mod>-list.component'` and the named-from-`/features` import against a barrel that does not forward. The named-import assertion stays valid; the barrel-content assertion must be updated to the `export { default as ... }` shape, and the embed must be re-asserted as truly compiling (named binding present). This is part of the TDD red phase, not a regression.
- **[Module barrel `export *` from a folder index pulls more into importers]** → Same tree-shaking posture the prior change accepted (consts/arrow resolvers are tree-shakable under the consumer's esbuild builder). Components reach importers only through the features barrel, which importers opt into explicitly. No new coupling beyond what the prior change already shipped.
- **[`pnpm build` required for dev-runner smoke (`dist/` copy)]** → Tests under `test/**` render from `src/` without rebuilding. Per repo rule, no routine builds during the change.
- **[Rebase friction with `migrate-codegen-to-signal-forms` on the detail template]** → Disjoint regions (cross-module import line + comment vs form bindings). Whichever lands second resolves trivially. Flagged in both proposals.

## Migration Plan

1. Red tests: features-barrel content (default-as-named for list + detail-when-view; named feature components), `data-access/index.ts` content, module barrel composes the leaf barrels, detail embed is a NAMED import that the barrel satisfies. Update the existing assertions that encode the old contract.
2. Green: NEW `data-access/index.ts.eta`; REWRITE `features/index.ts.eta`; REWRITE `__module_name__/index.ts.eta`; EDIT the detail template's embed import (drop `defaultImport: true`) + comment.
3. Pivot planner: add `data-access/index.ts` to `getPivotFrontendExcludedFiles`; its test.
4. Full `pnpm test` (lint via posttest); zero regressions.
5. Spec sync (the three MODIFIED requirements) + archive memo (consumer regen effect: three barrels rewritten per module, embed import fixed, routes/lazy chunks unchanged).

Rollback: revert templates + the pivot-exclusion line. Already-emitted projects that regenerated keep working (the named barrels are valid; the embed import is valid against the named features barrel).

## Open Questions

(none — the cross-module embed path choice (features sub-barrel vs module barrel) is resolved in D5; the default-as-named technique and the route-target export style are resolved in D1/A1/A2.)
