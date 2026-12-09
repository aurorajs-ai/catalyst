---
id: T-413
title: Pulido visual de production-planning
status: Done
assignee: []
created_date: '2026-11-16T13:40:00Z'
updated_date: '2026-11-16T14:37:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:production-planning
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/734
type: chore
ordinal: 285001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sesión interactiva de retoques visuales menores (Minor) sobre las pantallas del BC production-planning, guiada en el navegador con el overlay de anotación (/polish). Cada retoque aceptado se commitea por separado y se anota en las notas.

Test command: pnpm --filter aurora-front test --include src/app/domains/admin/apps/production-planning

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/
- backend/src/@app/production-planning/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada retoque aceptado está anotado en las notas con su commit
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
18bc17d17 — Eventos: columna Estado movida entre ID de fila y Lote (columns.ts + spec del orden).

7610e7229 — Eventos: columna Operario fija a 220 px (sin minSize, que la dejaba en el ancho repartido de 143 px).

eec734666 — Eventos: columna Proceso fija a 220 px (sin minSize).

2d6459efd — Eventos: columna Observaciones oculta por defecto, visible desde el menú de columnas (Restablecer la vuelve a ocultar). Un usuario con distribución ya guardada en localStorage la sigue viendo hasta pulsar Restablecer.

## Registro de ejecución

- Vía: directa, supervisada (sesión /polish).
- Commits: 18bc17d17, 7610e7229, eec734666, 2d6459efd.
- Tests: `pnpm --filter aurora-front test --include src/app/domains/admin/apps/production-planning` → 337/337.
- Prettier y hr:lint-barrels: sin incidencias.
- PR: https://github.com/avvale/aurora-catalyst/pull/734
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-16T14:37:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
