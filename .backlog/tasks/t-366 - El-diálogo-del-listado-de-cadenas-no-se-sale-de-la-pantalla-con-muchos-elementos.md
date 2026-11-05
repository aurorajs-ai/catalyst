---
id: T-366
title: >-
  El diálogo del listado de cadenas no se sale de la pantalla con muchos
  elementos
status: In Progress
assignee: []
created_date: '2026-11-05T19:13:00Z'
updated_date: '2026-11-05T20:28:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:framework
milestone: m-11
dependencies: []
priority: medium
type: bug
ordinal: 238001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el diálogo de string-list, el modo «Añadir en bloque» crece con cada línea. Con muchos elementos, el diálogo sale de la pantalla y los botones Cancelar y Aplicar no se ven.
Evidencia: en ACME desarrollo (2026-11-05), el editor de celdas de una tabla de decisión («Fila 1, Supplier tax id (invoice) Is one of») con unas 40 líneas. Causa: hlmTextarea tiene field-sizing-content y no tiene altura máxima (frontend/libs/ui/textarea/src/lib/hlm-textarea.ts), y hlm-dialog-content de string-list tampoco (string-list.component.ts, plantilla del diálogo y bulkTpl).
Hecho cuando: el diálogo no pasa de 90vh; si el contenido llega a ese límite, el textarea (y la lista en modo normal) toma scroll y la cabecera y el pie quedan visibles.

Experimento T-351: sigue doc-14 (vía directa con plan; escribir el Implementation Plan antes de la primera delegación).

Test command: pnpm --filter aurora-front test --include=src/@aurora/components/string-list/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/@aurora/components/string-list/string-list.component.ts
- frontend/src/@aurora/components/string-list/string-list.stories.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con más líneas de las que caben, el diálogo de string-list mide como máximo 90vh y su pie con Cancelar y Aplicar queda visible
- [ ] #2 En el modo «Añadir en bloque», el textarea toma scroll vertical cuando el diálogo llega a 90vh, en vez de crecer
- [ ] #3 En el modo normal, la lista de elementos sigue con su scroll y el diálogo tampoco pasa de 90vh
- [ ] #4 El modo inline (sin diálogo) no cambia de comportamiento
- [ ] #5 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
1. Catálogos: tier Minor de framework, sin proceso ni regla de negocio que toque el layout del diálogo. Reglas del harness: comprobar byPath de string-list.
2. Declaraciones: procesos None; reglas de negocio None; reglas del harness según byPath.
3. Diseño: hlm-dialog-content de string-list pasa a 'flex max-h-[90vh] flex-col' (sustituye el grid base); cabecera y pie shrink-0; el cuerpo 'flex min-h-0 flex-1 flex-col gap-3'. El textarea (min-h-16 explícito) y la lista (overflow-auto) encogen y toman scroll. bulkTpl, listTpl y hlmTextarea no cambian, así el modo inline queda igual. Alternativa descartada: max-h en hlmTextarea (cambia todos los textarea de la app y no limita el diálogo).
4. Test: Minor sin lógica, sin TDD (jsdom no mide layout). Evidencia de CA en el navegador real. Story nueva con muchas entradas.
<!-- SECTION:PLAN:END -->
