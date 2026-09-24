---
id: T-192
title: Pulido visual de app
status: Done
assignee: []
created_date: '2026-09-24 18:54'
updated_date: '2026-09-24 21:32'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
dependencies: []
priority: low
type: chore
ordinal: 67001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las pantallas de la aplicación tienen detalles visuales que el desarrollador quiere retocar.
Evidencia: sesión interactiva de /polish, guiada en el navegador con el overlay de anotación.
Hecho cuando: cada retoque aceptado queda en su propio commit y anotado en las notas.

Files to touch:
- frontend/src/app/
- backend/src/@app/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada retoque aceptado está anotado en las notas con su commit
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
d99176794 — process: columnas «Requiere peso» y «Requiere equipo» de 100 a 150 px para que la cabecera quepa entera.

fc7c9caf6 — formulario de process: icono de información con tooltip junto a «Requiere equipo» (clave IsEquipmentRequiredHint, es y en). Toca frontend/public/i18n/production-planning/, fuera de Files to touch; mismo asunto y aprobado en sesión.

Evidencia de cierre: los dos retoques aceptados tienen su línea con commit arriba (d99176794, fc7c9caf6). Prettier --check limpio sobre los 4 ficheros; hr:lint-barrels limpio en cada commit; tsc --noEmit -p tsconfig.app.json con 0 errores. El módulo process no tiene specs, así que no hay test acotado que ejecutar. El espejo del packager quedó sin cambios tras publish.mjs.

## Registro de ejecución

- **Modo:** supervisada — sesión de /polish guiada en el navegador; cada retoque lo acepta el desarrollador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** el overlay se perdió con una recarga manual; resuelto con un bookmarklet de reinyección
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #315
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 21:32
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
