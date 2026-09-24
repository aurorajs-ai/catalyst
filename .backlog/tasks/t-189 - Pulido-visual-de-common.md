---
id: T-189
title: Pulido visual de common
status: Done
assignee: []
created_date: '2026-09-24 16:29'
updated_date: '2026-09-24 16:49'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:common'
dependencies: []
priority: low
type: chore
ordinal: 64001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las pantallas del BC common tienen detalles visuales que el desarrollador quiere retocar.
Evidencia: sesión interactiva de /polish, guiada en el navegador con el overlay de anotación.
Hecho cuando: cada retoque aceptado queda en su propio commit y anotado en las notas.

Files to touch:
- frontend/src/app/domains/admin/apps/common/
- backend/src/@app/common/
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
- e04aefecd — submenú de Common en español: «Idiomas», «Países», «Áreas administrativas 1/2/3». Toca frontend/public/i18n/navigation/es.json, fuera de Files to touch; mismo asunto y aprobado en sesión. El breadcrumb usa las mismas claves.

- 70fe0a6b2 — lang: título de la pantalla «Langs» → «Idiomas» (common.lang.Title, es). Toca frontend/public/i18n/common/es.json, fuera de Files to touch; mismo asunto y aprobado en sesión.

Evidencia de cierre: los dos retoques aceptados tienen su línea con commit arriba (e04aefecd, 70fe0a6b2). El diff solo toca dos JSON de i18n, sin código: no hay test que ejecutar. Prettier --check limpio; hr:lint-barrels limpio en cada commit; cada retoque verificado en el navegador.

## Registro de ejecución

- **Modo:** supervisada — sesión de /polish guiada en el navegador; cada retoque lo acepta el desarrollador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #308
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-24 16:49
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
