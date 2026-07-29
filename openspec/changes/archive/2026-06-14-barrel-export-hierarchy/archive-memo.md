# Archive Memo: barrel-export-hierarchy

## Consumer transition (one-time, first regen after this change)

Regenerating any frontend module after this change rewrites its barrel structure:

- **`<module>/index.ts`** — now composes three leaf barrels (`./data-access`, `./features`, `./<mod>.columns`) instead of directly re-exporting individual data-access files. Old form: `export * from './data-access/<mod>.list-config'`. New form: `export * from './data-access'`.
- **`features/index.ts`** — now re-exports list and detail components as NAMED bindings (`export { default as <Mod>ListComponent }`) instead of `export *`. Strictly additive for downstream consumers that import named symbols; `export *` of a default was a no-op anyway.
- **`data-access/index.ts`** (new file) — leaf barrel aggregating `<mod>.graphql`, `<mod>.list-config`, `<mod>.detail-config`, `<mod>.resolvers`. Did not exist before; created on first regen.

## Named GEM import in parent detail

A `grid-elements-manager` parent's detail component now imports the child list as a NAMED import:

```typescript
// Before (wrong — default import from barrel):
import TagListComponent from '../../tag/features';

// After (correct — named binding from features barrel):
import { TagListComponent } from '../../tag/features';
```

The real production trigger was `iam/bounded-context` → `iam/permission` (and the `iam/permission` barrel work that preceded it).

## Reconciliation via `.origin`

Consumers regenerate affected modules with `catalyst generate front module --name=<bc>/<module>`. Because the barrel files change structure, the lock integrity will NOT match → `.origin` files are created. Review with `catalyst origin diff` and accept the proposals (the diff shows only barrel restructuring — no business logic changes).

## Pivot modules: no `data-access/index.ts`

Pivot modules are exempted from `data-access/index.ts` emission (they don't emit `resolvers` or the module `index.ts`). A pivot regen produces no new file here — no action needed.

## What changed

- **`<module>/index.ts`**: switched from flat data-access re-exports to leaf-barrel composition.
- **`features/index.ts`**: switched from `export *` (no-op for defaults) to explicit named re-exports of list and detail components; genuinely named components (`form`, `form-embed`, `list-actions-cell`) continue as `export *`.
- **`data-access/index.ts`**: new leaf barrel emitted for non-pivot modules.
- **Cross-module NAMED import**: embedded child list in `grid-elements-manager` parent now uses named import form from `features` sub-barrel.
