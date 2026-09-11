---
id: T-55
title: Clear the 14 frontend HR-BARRELS-003 deep-path imports
status: In Progress
assignee: []
created_date: '2026-09-10 21:45'
updated_date: '2026-09-11 06:01'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies:
  - T-45
references:
  - T-45
priority: low
type: chore
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
14 HR-BARRELS-003 findings sit on hand-written frontend files that import another module by deep path instead of by its barrel. Measured on a clean main, 2026-09-10, with `pnpm hr:lint-barrels`. These are genuine violations: the rule applies, the barrel form is possible, and nobody fixed them.

Hygiene, not a blocker. The close runs the barrels linter scoped to the attempt's own changed files, so this debt only bites a task that touches one of these files. Split from T-45, which fixes a DIFFERENT problem in the same lint run (the rule misfires on Angular lazy routes).

The fix per finding: export the asset from the target module's `index.ts` (or from `<bc>/shared`), then import through it. Case 8 of HR-BARRELS-003 in `cliter/harness-rules/barrels.md`.

TWO OF THESE LIVE IN A ROUTES FILE AND ARE STILL REAL: `reporting.routes.ts:2-3` import resolvers by deep path with an ORDINARY STATIC import. T-45's carve-out covers only the dynamic `import()` of a lazy route, so these two stay violations and belong here. Do not confuse them with the five lazy-route findings T-45 clears.

Distribution: 7 findings in `production-planning`, 4 in `biller/billing-run/data-access`, 2 in `reporting` (the static resolver imports above), 1 in `reporting/report-catalog`.

DEPENDS ON T-45 for a clean measurement: until the carve-out lands, `pnpm hr:lint-barrels` also reports the five lazy-route findings, so the acceptance criterion below cannot be read unambiguously.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/admin/apps/biller/billing-run/data-access/
- frontend/src/app/domains/admin/apps/production-planning/
- frontend/src/app/domains/admin/apps/reporting/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm hr:lint-barrels reports zero HR-BARRELS-003 findings under frontend/, including reporting.routes.ts:2-3
- [ ] #2 Every fix goes through a module barrel or <bc>/shared; no lazy-route import() is changed (that is T-45's carve-out)
- [ ] #3 pnpm --filter aurora-front test passes
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) Medir hr:lint-barrels para confirmar los 14 hallazgos. 2) Delegar a un sub-agente la corrección: exportar cada asset desde el index.ts del módulo destino (o <bc>/shared) y cambiar el import a la forma de barrel, sin tocar ningún import() de ruta lazy. 3) Ejecutar pnpm --filter aurora-front test. 4) Revisar con /code-review (gate Medium, path directo). 5) Verificar pnpm hr:lint-barrels en cero y marcar los criterios de aceptación con evidencia.
<!-- SECTION:PLAN:END -->
