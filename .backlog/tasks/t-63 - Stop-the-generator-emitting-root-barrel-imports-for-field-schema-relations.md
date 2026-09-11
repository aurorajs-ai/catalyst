---
id: T-63
title: Stop the generator emitting root-barrel imports for field-schema relations
status: To Do
assignee: []
created_date: '2026-09-11 11:12'
updated_date: '2026-09-11 11:14'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
milestone: m-1
dependencies: []
references:
  - T-54
priority: medium
type: chore
ordinal: 64000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The generator emits every cross-module relation in a field-schema as an import from the target module's ROOT barrel. A module barrel executes whole at runtime, so two modules that relate to each other close a barrel-to-barrel cycle in the NestJS module graph — the failure HR-MODGRAPH-001 and HR-BARRELS-002 exist to prevent.

THE EMITTER. `packages/cli/src/generator/domain/property-mappers.ts:709`, inside `buildFieldSchemaImports`, builds the specifier as `@app/${entry.targetModulePath}`. The `.eta` template only spreads the result (`buildFieldSchemaImports(entries)` into `importsArray`), so the decision lives in that one line, not in the template.

MEASURED on a clean main, 2026-09-11: 54 of the 73 `*.field-schema.ts` files under `backend/src` carry at least one such import. The densest targets are `@app/iam/account` (16 importers), `@app/biller/customer` (6), and `@app/o-auth/client`, `@app/iam/tenant`, `@app/iam/role`, `@app/biller/device`, `@app/biller/billing-run`, `@app/business-partner-portal/business-partner` (5 each).

WHAT IS ALREADY SAFE, AND WHAT IS NOT. The VALUE reference is already lazy — the template emits `target: () => <Aggregate>FieldSchema`, a thunk, so nothing is dereferenced at module-evaluation time. The problem is only the import SPECIFIER: naming the root barrel pulls that module's application services and infrastructure into the importer's graph, which a narrower specifier would not. Do not "fix" the thunk; it is correct.

THE APPROACH IS OPEN — this is why the task is `path:sdd`. At least three designs deserve comparison before one is chosen:
- emit the module's `domain` sub-barrel (`@app/<module>/domain`), which today exports the field-schema and the module's types and appears side-effect-light;
- emit the field-schema file by deep path, which is narrowest but is exactly the shape HR-BARRELS-004 reports;
- restructure where field schemas live, so no module barrel ever has to carry one.
Whichever wins, verify it holds for EVERY module: a design that assumes a `domain/index.ts` exists, or that it exports the field-schema, must be checked against all 73, not against the two that motivated the task.

BLAST RADIUS. This changes what the generator emits for every bounded context, so it is a generation-contract change: the next `catalyst generate` rewrites all 54 files. Regenerate and inspect the diff before proposing to merge.

TWO HARD CONSTRAINTS ON DISPATCH, both measured:
- `packages/cli/src/templates/` is REFUSED on both lanes (`close.ts`'s `MIRROR_OUTPUT_PREFIX`) — it is the packager's own regenerated output. If the chosen design needs an `.eta` edit, the work cannot be dispatched at all and belongs in an interactive session.
- `packages/cli/` outside that prefix is on the SOFT list: admitted, and the close marks its pull request `harness-review` for a person to read.
Also note `packages/cli` is deliberately NOT a workspace member, so `pnpm --filter` matches nothing there.

WHY IT MATTERS NOW. T-54 documents ~20 backend deep-path imports as permanent exceptions precisely because this cycle makes the barrel form unsafe. Those exceptions exist to work around this defect. Fixing it here is what would let them go.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/property-mappers.ts

LEFTOVER FROM T-54. One comment still cites the derogated HR-BARRELS-003: `backend/src/@config/drizzle/aurora-field-schemas.ts:21`. T-54's worker left it deliberately — the file is outside that task's declared scope. It describes the very convention this task changes (`@app/<bc>/<module>`, the root-barrel form the generator emits), so update it here, with whatever specifier the chosen design settles on.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 buildFieldSchemaImports no longer emits a module root barrel for a relation target; the chosen specifier is justified against the two rejected designs
- [ ] #2 The design is verified against all 73 field-schema files, not only the motivating ones; any module that cannot satisfy it is named with its reason
- [ ] #3 After a full regeneration, no generated field-schema import opens a barrel-to-barrel edge between two modules that relate to each other (verified by grep over the regenerated output)
- [ ] #4 pnpm cli:test passes, and the regeneration diff over backend/src is reviewed file by file before the PR
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
