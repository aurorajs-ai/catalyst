---
id: T-79
title: El cierre bloquea al siguiente intento con el espejo que el mismo commiteo
status: Done
assignee: []
created_date: '2026-09-14 07:41'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-78
priority: high
type: bug
ordinal: 33500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el paso `mirror-regen` del cierre regenera el espejo del scaffold y lo commitea en la rama del intento. El paso `scope-check` del SIGUIENTE intento lee la rama entera y rechaza el prefijo del espejo en cualquier carril. El cierre bloquea así al reintento con su propia salida, y el trabajador no puede arreglarlo: tiene prohibido tocar esos ficheros.

Evidencia — incidente real en T-78, 2026-09-14.

El orden de los pasos es board-check -> scope-check -> format-lint-test -> mirror-regen -> revisor -> ac-check -> open-pr (`scripts/backlog/close.ts:1841`). Correcto dentro de UN intento: el diff del trabajador se juzga antes de que el cierre añada su espejo.

Intento 1 de T-78 pasó scope-check (el espejo aún no estaba en la rama) y falló después en ac-check por agotar la sesión. Su cierre dejó el espejo commiteado en 2b3cecddf: «espejo del scaffold regenerado (4 ficheros bajo packages/cli/src/templates/); viajan en el commit del intento».

Intento 2 heredó esa rama. Verificó la implementación, ejecutó la suite y marcó los 5 criterios con evidencia en 109 segundos, sin escribir código. Su cierre lo bloqueó en el PRIMER paso:

    scope-check-failed
    Ficheros fuera del alcance declarado:
      packages/cli/src/templates/monorepo/scripts/backlog/dispatch.test.ts
      packages/cli/src/templates/monorepo/scripts/backlog/dispatch.ts
      packages/cli/src/templates/monorepo/scripts/backlog/maintenance.ts

Ficheros que el intento 2 nunca tocó.

Causa medida, en dos puntos:
- close.ts:338 — scope-check lee `git diff --name-only -z <base>...HEAD`, es decir la rama COMPLETA desde main, no el trabajo del intento.
- close.ts:118 — isMirrorOutput clasifica `packages/cli/src/templates/` como prohibido, y classifyChangedPaths lo comprueba antes que ninguna lista de rutas, «en cualquier carril».

Alcance del fallo: afecta a TODA tarea que toque una raíz espejada (scripts/backlog/**, backend/**, frontend/**, .claude/** y el resto del filtro de .github/workflows/cli-template-drift-check.yml) y necesite un segundo intento. El primer intento pasa; el reintento muere antes de empezar. La tarea no avanza sin que una persona edite la rama a mano — que es lo que se hizo en T-78 (commit 65d0381c1, devolver el espejo al estado de main).

Ojo con la solución: borrar los ficheros del espejo de la rama NO sirve. Una supresión también aparece en `git diff --name-only`, así que scope-check los seguiría viendo, y además la rama dejaría el espejo desincronizado respecto a main. El criterio tiene que distinguir el espejo que produjo un cierre anterior del que escribió un trabajador, no el fichero presente del ausente.

Hecho cuando: un reintento cuyo intento previo regeneró el espejo pasa scope-check sin intervención humana, y un trabajador que escriba a mano bajo packages/cli/src/templates/ sigue siendo rechazado.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un reintento cuyo intento previo regenero el espejo pasa scope-check sin intervencion humana
- [ ] #2 Un trabajador que escribe a mano bajo packages/cli/src/templates/ sigue siendo rechazado por scope-check
- [ ] #3 Existe un test que reproduce el incidente: rama con el espejo commiteado por un cierre anterior mas cambios del intento actual, scope-check pasa
- [ ] #4 El criterio queda documentado junto a isMirrorOutput en close.ts, explicando por que el espejo de un cierre previo no es una violacion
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
## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-79/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 08:17
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
