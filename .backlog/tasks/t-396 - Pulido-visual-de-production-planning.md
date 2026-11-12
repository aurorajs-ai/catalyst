---
id: T-396
title: Pulido visual de production-planning
status: In Progress
assignee: []
created_date: '2026-11-12T21:38:00Z'
updated_date: '2026-11-12T21:59:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:production-planning
dependencies: []
type: chore
ordinal: 268001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sesión interactiva de retoques visuales pequeños sobre las pantallas de production-planning (/polish). Cada retoque es Minor: 1-2 ficheros, sin catalyst generate y sin lógica nueva. Lo que crezca más se convierte en una tarea propia, referenciada desde esta.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/
- packages/cli/src/templates/frontend/packages/production-planning/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada retoque aceptado está anotado en las notas con su commit
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
b00d222b4 — Panel del operario: en el móvil, los textos de cada lote suben un tamaño (peso y producto/lote a 16 px, código a 18 px); el escritorio no cambia.

6671bae7a — Panel del operario: en el móvil, el buscador de lotes pasa a 44 px de alto con texto de 18 px y lupa de 16 px; el escritorio no cambia.

4cf60f568 — Panel del operario: en el móvil, el título «Lotes» del panel lateral pasa de 14 px a 30 px (text-3xl); desde md vuelve a 14 px.

229f5d698 — Panel del operario: en el móvil, el hueco entre el título «Lotes» y el buscador pasa de 28 px a 14 px (cabecera con pb-0.5; desde md vuelve a pb-4).

41bad1cf7 — Panel del operario: el buscador de lotes tiene el botón X para borrar la búsqueda, el mismo de los listados (lucideX, aria-label ClearSearch); móvil y escritorio.

c9d678f09 — Panel del operario: en la columna de lotes del escritorio, el hueco entre el título «Lotes» y el buscador pasa de 24 px a 12 px (cabecera con pb-0).

0325c0490 — Panel del operario: en la columna de lotes del escritorio, el estado pasa a la línea del código (código a la izquierda, estado a la derecha); el producto y el lote usan todo el ancho. En el móvil sigue en la fila del peso.

8fa3f1b54 — Panel del operario: en el panel lateral de lotes (móvil), el botón de cerrar pasa de 32 px a 40 px y la X de 16 px a 24 px; solo en este panel, el componente compartido hlm-sheet-content no cambia.
<!-- SECTION:NOTES:END -->
