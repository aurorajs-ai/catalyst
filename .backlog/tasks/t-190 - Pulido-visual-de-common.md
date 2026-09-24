---
id: T-190
title: Pulido visual de common
status: Done
assignee: []
created_date: '2026-09-24 17:01'
updated_date: '2026-09-24 17:25'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:common'
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/310'
type: chore
ordinal: 65001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sesión interactiva de retoques visuales pequeños sobre las pantallas del bounded context `common` (country, lang, administrative-area-level-1/2/3), abierta con `/polish common`. Cada retoque es Minor: 1–2 ficheros, sin `catalyst generate`, sin lógica nueva; lo mayor se deriva a una tarea nueva.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/admin/apps/common/
- frontend/public/i18n/common/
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
- 85383237b: `common.lang.Lang` en `frontend/public/i18n/common/es.json` pasa de «Lang» a «Idioma» (botón «Nuevo Idioma» y diálogo «Eliminar Idioma»).

- 3dc1d7995: cabeceras de la lista de idiomas en `frontend/public/i18n/common/es.json` (bloque `lang`) traducidas: RowId → ID de fila, Name → Nombre, Image → Imagen, IsActive → Activo, Sort → Orden, Dir → Dirección.

- Derivado a T-191: renombrar `customCode` → `externalId` en los 5 módulos de `common`, con migración de base de datos (Medium, vía OpenSpec). No es un retoque Minor.

- Cierre: `pnpm --filter aurora-front test` en verde (168 ficheros, 1887 tests); prettier OK sobre `public/i18n/common/es.json`. Los dos retoques aceptados (85383237b, 3dc1d7995) están anotados arriba con su commit.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #310
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 17:25
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
