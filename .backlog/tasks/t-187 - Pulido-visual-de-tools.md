---
id: T-187
title: Pulido visual de tools
status: Done
assignee: []
created_date: '2026-09-24 15:44'
updated_date: '2026-09-24 16:19'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:tools'
dependencies: []
priority: low
type: chore
ordinal: 63001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las pantallas del BC tools tienen detalles visuales que el desarrollador quiere retocar.
Evidencia: sesión interactiva de /polish, guiada en el navegador con el overlay de anotación.
Hecho cuando: cada retoque aceptado queda en su propio commit y anotado en las notas.

Files to touch:
- frontend/src/app/domains/admin/apps/tools/
- backend/src/@app/tools/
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
- 702afca4d — key-value: columna «Caché habilitada» de 100 a 150 px para que la cabecera quepa entera.

- c9f8b3cbf — procedure: columna «ID de fila» de 90 a 110 px para que la cabecera no quede pegada al borde.

- Fuera de alcance: custom-field-definition /new y /edit en blanco (NG0950 por la regla createOnly del generador). Pasa a T-188.

- 16d8ece80 — menú de Campos personalizados: «Grupos», «Campos», «Opciones» y «Entidades» (es y en). Toca frontend/public/i18n/navigation/, fuera de Files to touch; mismo asunto y aprobado en sesión. El breadcrumb usa las mismas claves.

- 469adf387 — menú: el grupo «Campos personalizados» pasa a «Campos» (es) / «Fields» (en). Queda «Campos > Campos» con la entrada hija; aceptado así.

- ceab7a4da — nombres de entidad sin «de campo(s) personalizado(s)»: Grupo, Definición, Opción, Entidad (es y en). Afecta a los botones Nuevo/Eliminar y al título del detalle. Toca frontend/public/i18n/tools/, fuera de Files to touch; mismo asunto y aprobado en sesión.

Evidencia de cierre: los cinco retoques aceptados tienen su línea con commit arriba (702afca4d, c9f8b3cbf, 16d8ece80, 469adf387, ceab7a4da). Prettier --check limpio sobre los 6 ficheros; hr:lint-barrels limpio en cada commit; ng test de key-value.columns.spec.ts y procedure.columns.spec.ts: 2 ficheros, 29 tests en verde.

## Registro de ejecución

- **Modo:** supervisada — sesión de /polish guiada en el navegador; cada retoque lo acepta el desarrollador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 5 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #305
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 16:19
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
