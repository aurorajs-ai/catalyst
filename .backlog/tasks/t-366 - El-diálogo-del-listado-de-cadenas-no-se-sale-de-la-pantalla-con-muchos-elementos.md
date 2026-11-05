---
id: T-366
title: >-
  El diálogo del listado de cadenas no se sale de la pantalla con muchos
  elementos
status: Done
assignee: []
created_date: '2026-11-05T19:13:00Z'
updated_date: '2026-11-05T22:08:00Z'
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
- [x] #1 Con más líneas de las que caben, el diálogo de string-list mide como máximo 90vh y su pie con Cancelar y Aplicar queda visible
- [x] #2 En el modo «Añadir en bloque», el textarea toma scroll vertical cuando el diálogo llega a 90vh, en vez de crecer
- [x] #3 En el modo normal, la lista de elementos sigue con su scroll y el diálogo tampoco pasa de 90vh
- [x] #4 El modo inline (sin diálogo) no cambia de comportamiento
- [x] #5 Procesos y reglas de negocio de framework revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Catálogos: tier Minor de framework, sin proceso ni regla de negocio que toque el layout del diálogo. Reglas del harness: comprobar byPath de string-list.
2. Declaraciones: procesos None; reglas de negocio None; reglas del harness según byPath.
3. Diseño: hlm-dialog-content de string-list pasa a 'flex max-h-[90vh] flex-col' (sustituye el grid base); cabecera y pie shrink-0; el cuerpo 'flex min-h-0 flex-1 flex-col gap-3'. El textarea (min-h-16 explícito) y la lista (overflow-auto) encogen y toman scroll. bulkTpl, listTpl y hlmTextarea no cambian, así el modo inline queda igual. Alternativa descartada: max-h en hlmTextarea (cambia todos los textarea de la app y no limita el diálogo).
4. Test: Minor sin lógica, sin TDD (jsdom no mide layout). Evidencia de CA en el navegador real. Story nueva con muchas entradas.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (navegador real, localhost:4258, formulario de campo de plantilla de extracción, 80 líneas):
- CA1/CA2: modo en bloque con ventana de 873 px: diálogo 786 px = 90vh; textarea 550 px visibles de 1616 (scroll); pie en 773-805, dentro de la ventana.
- CA3: modo normal, 80 elementos: lista 298 de 2959 px (scroll), diálogo 590 px. Ventana de 383 px: diálogo 345 px = 90vh, lista encoge a 53 px, Aplicar en y=340.
- CA4: bulkTpl, listTpl y hlmTextarea sin cambios; solo cambian las clases del hlm-dialog-content y su cuerpo (rama dialog).
- CA5: sin cambios. framework no tiene processes.yaml ni reglas de negocio; ninguna regla por ruta de string-list.
- DoD: 93 tests acotados en verde; Prettier ok; hr:lint-barrels sin avisos en el diff (35 previos en main).

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #650

Nota: la intervención humana fue el login en la app local para medir el diálogo. El primer push falló en el CI por el espejo del packager sin regenerar; se corrigió con un commit en el mismo PR.
<!-- SECTION:NOTES:END -->
