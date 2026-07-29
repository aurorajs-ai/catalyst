# Archive memo: emit-cross-module-barrel-imports

Transient consumer-facing notes for this change (regen effects, rollout hints).

## Effect on consumer projects at next `catalyst generate`

- **Module barrels (`<mod>/index.ts`) are regenerated with the `list-config` export.** Consumers that hand-added that export during the aurora-catalyst HR-BARRELS sweep (2026-06-12) will see the regen CONVERGE with their manual edit — the `.origin` flow may surface a trivial diff (line order) once, then stabilize.
- **A new `features/index.ts` appears in every module** (both `detailMode` cells). It is net-new — no collision with hand-written files is expected. It exports ONLY the list component; form/detail components deliberately stay off it (they are consumed by the lazy route writer).
- **Resolvers and detail components emit barrel imports** (`../../<targetMod>`, `../../../<targetBc>/<targetMod>`, `../../<childMod>/features`) instead of deep paths. Modules regenerated after this change satisfy the consumer's `hr:lint-barrels` with zero generated-section findings for these sites.
- **Lazy route `import()` deep paths are UNCHANGED** (ts-morph writer, deliberate per-screen chunking). They remain visible in the consumer lint's generated-informational section by design.

## Coordination

- `migrate-codegen-to-signal-forms` (active at the time of this change) touches `__module_name__-detail.component.ts.eta` only in form-binding sections; this change touched only its import-emission sections. Whichever lands second rebases trivially.

## Follow-up pointers

- Consumer-side: the aurora-catalyst lint (HR-BARRELS-001/002) treats generated findings as informational; after consumers regenerate all modules, the generated section for resolvers/detail sites should read empty.
- The emission of `features/index.ts.eta` relies on the engine's directory scan (`file-manager.ts::generateContents`) — no planner registration exists or is needed (see design.md D5).
