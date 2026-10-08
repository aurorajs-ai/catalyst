---
id: T-139
title: Construir el panel de administración visual del motor de reglas
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-08 14:39'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:rules-engine'
milestone: m-17
dependencies:
  - T-134
  - T-247
references:
  - openspec/changes/add-rules-engine-decision-tables
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: low
type: feature
ordinal: 17001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en la Fase 1 IAG7 administra las reglas con las pantallas generadas. La Fase 2 del PRD (F16) pide un panel de composición visual para gestionar reglas, condiciones, acciones, orden y destinos sin ayuda del equipo.
Evidencia: PRD IAG7 F16 y sección 5.3, pieza T5 de 40 h.
Hecho cuando: un usuario compone una regla completa en una sola pantalla y cambia el orden de ejecución.

Test command: pnpm --filter aurora-front test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una definición (tabla de decisión) con sus columnas y sus filas se crea y se edita en una sola pantalla, con controles tipados y sin JSON
- [x] #2 El orden de las definiciones y de las filas dentro de cada definición se cambia arrastrando desde el panel
- [x] #3 El panel solo ofrece los campos, operadores y acciones inscritos para la entidad elegida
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
Consentimiento del propietario (2026-10-07, sesión de T-139): a la pregunta «¿Das tu consentimiento explícito a estos seis artefactos (A1–A6 de openspec/changes/add-rules-engine-decision-tables/proposal.md) para pasar a /opsx:apply con T-246?» respondió «si».

Pasada visual (3.13, 2026-10-08): el propietario probó el ciclo en pnpm dev del worktree (puerto 4287). Cambios pedidos y hechos: condiciones y acciones separadas (577812878), listado y detalle en pantallas distintas con spec y diseño actualizados (38aead02b, 90499e440), «Condición/Acción incompleta». Confirmación: «tiene muy buena pinta, de momento lo dejamos así». El pulido visual y los tooltips quedan en T-251.

Evidencia de los criterios (rama task/T-139):
- #1: página de detalle `features/rules-engine-definition-detail.page.ts` (rutas `new?entityId=` y `:id`) con el editor `ui/rules-engine-definition-editor.component.ts`: estructura y filas en una pantalla, un solo Guardar; controles tipados en `ui/rules-engine-definition-cell.component.ts` (lista, referencia, número, interruptor, lista de textos), nunca JSON. Tests: detail.page.spec, editor.spec, cell.spec.
- #2: arrastre de definiciones en el listado y de filas dentro de cada tabla (`features/rules-engine-definition-panel.page.ts`, `ui/rules-engine-definition-table.component.ts`), con orden optimista y restauración si falla. Tests: panel.page.spec, table.spec.
- #3: catálogo filtrado por entityId en `data-access/rules-engine-definition-panel.resolvers.ts` (operadores globales). Tests: panel.page.spec, editor.spec.
Puertas: conformidad con la spec 6/6 requisitos y 12/12 escenarios; judgment-day APPROVED (arreglo a21a2a60f); 193/193 tests; Prettier y hr:lint-barrels limpios en el diff (los HR-BARRELS-004 informativos son de T-247 y ya están en main).

PR: https://github.com/avvale/aurora-catalyst/pull/421

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #421
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-08 14:39
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
