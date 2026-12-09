---
id: T-396
title: Pulido visual de production-planning
status: Done
assignee: []
created_date: '2026-11-12T21:38:00Z'
updated_date: '2026-11-13T06:00:00Z'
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
- frontend/public/i18n/production-planning/
- frontend/src/@aurora/modules/command-palette/command-palette-trigger.component.ts
- packages/cli/src/templates/frontend/application/src/@aurora/modules/command-palette/command-palette-trigger.component.ts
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
b00d222b4 — Panel del operario: en el móvil, los textos de cada lote suben un tamaño (peso y producto/lote a 16 px, código a 18 px); el escritorio no cambia.

6671bae7a — Panel del operario: en el móvil, el buscador de lotes pasa a 44 px de alto con texto de 18 px y lupa de 16 px; el escritorio no cambia.

4cf60f568 — Panel del operario: en el móvil, el título «Lotes» del panel lateral pasa de 14 px a 30 px (text-3xl); desde md vuelve a 14 px.

229f5d698 — Panel del operario: en el móvil, el hueco entre el título «Lotes» y el buscador pasa de 28 px a 14 px (cabecera con pb-0.5; desde md vuelve a pb-4).

41bad1cf7 — Panel del operario: el buscador de lotes tiene el botón X para borrar la búsqueda, el mismo de los listados (lucideX, aria-label ClearSearch); móvil y escritorio.

c9d678f09 — Panel del operario: en la columna de lotes del escritorio, el hueco entre el título «Lotes» y el buscador pasa de 24 px a 12 px (cabecera con pb-0).

0325c0490 — Panel del operario: en la columna de lotes del escritorio, el estado pasa a la línea del código (código a la izquierda, estado a la derecha); el producto y el lote usan todo el ancho. En el móvil sigue en la fila del peso.

8fa3f1b54 — Panel del operario: en el panel lateral de lotes (móvil), el botón de cerrar pasa de 32 px a 40 px y la X de 16 px a 24 px; solo en este panel, el componente compartido hlm-sheet-content no cambia.

dfa1b849b — Panel del operario: en el detalle del lote (móvil), el título pasa a 30 px, el código a 18 px y el botón de cerrar a 40 px con la X de 24 px, igual que el panel de lotes; desde md vuelven los tamaños anteriores.

875c8db5e — Panel del operario: los iconos del detalle del lote (producto, salas, peso) llevan shrink-0; el del producto se encogía a 17 px y se cortaba por la derecha cuando el nombre ocupaba dos líneas.

Fuera de alcance: el orden alfabético de procesos y salas y los selects con búsqueda del formulario «Nuevo evento» pasan a T-397 (Medium, vía directa).

b7450f4a9 — Panel del operario: el detalle del lote ya no repite el código del lote en la cabecera (estaba también en el bloque central grande); la cabecera ocupa menos alto.

e654eda23 — Panel del operario: en el formulario «Nuevo evento» (móvil), el título pasa a 30 px, la descripción a 18 px y el botón de cerrar a 40 px con la X de 24 px, igual que los otros paneles; desde md vuelven los tamaños anteriores.

9347bb2df — Diálogo de finalizar evento (móvil): los botones Cancelar y Confirmar pasan de 30 px a 56 px de alto con texto de 18 px, uno al lado del otro. Causa: el pie de hlmDialogFooter va en columna en el móvil y flex-1 encogía la altura; ahora el pie es flex-row. Desde md vuelven los tamaños de escritorio.

baf724cfa — Tarjetas de eventos (en curso y terminadas): ritmo vertical de 4 px dentro de un bloque y 12 px entre bloques; título con leading-tight; el chip de estado se alinea arriba con el título. Móvil y escritorio.

4414b991b — Diálogo del peso (móvil): los botones Cancelar y Continuar pasan de 22 px a 56 px de alto con texto de 18 px, uno al lado del otro (pie flex-row, misma causa que 9347bb2df). Desde md vuelven los tamaños de escritorio.

265243afa — Tarjetas de eventos reorganizadas en 4 bloques por relevancia: (1) proceso + chip del tipo de parada (terminadas) o del estado (en curso); (2) producto, código · lote y sala · equipo, en un ng-template compartido; (3) duración, peso y fin en tres columnas con etiqueta (terminadas) o contador centrado de 30 px y botones de 56 px (en curso); (4) observaciones. Se quita el chip «Finalizado» (toda tarjeta terminada es DONE). Nueva clave i18n dashboard.Duration. Se elimina formatEventPositionContext y sus 4 tests (sin uso). Tests de production-dashboard: 41/41. La tarjeta en curso no se vio en el navegador: no había eventos en curso.

4077557fb — Cabecera global (fuera de production-planning, aceptado en sesión): en el móvil (< 640 px) el botón de búsqueda de la paleta de comandos pierde fondo, borde y sombra y queda solo la lupa, como los otros iconos de la cabecera; escritorio sin cambios. Incluye la plantilla de aplicación del CLI. No visto a 375 px en el navegador: verificada solo la presencia de las reglas CSS.

d7c80c797 — Detalle del lote: la fila «Estado» lleva el icono lucideActivity, con la misma clase que producto, salas y peso.

Cierre de la sesión: tests del Test command 27 ficheros / 311 tests en verde; Prettier --check limpio en los 11 ficheros del frontend; hr:lint-barrels sin violaciones en cada commit; publish.mjs regenerado sin drift (git status limpio). AC #1: cada retoque aceptado tiene su línea con hash en estas notas. Fuente del overlay borrada del navegador (annotate-src).

PR abierto: https://github.com/avvale/aurora-catalyst/pull/704 (18 commits sobre main).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #704
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-13T06:00:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
