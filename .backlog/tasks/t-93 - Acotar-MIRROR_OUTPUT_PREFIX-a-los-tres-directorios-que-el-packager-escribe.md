---
id: T-93
title: Acotar MIRROR_OUTPUT_PREFIX a los tres directorios que el packager escribe
status: Done
assignee: []
created_date: '2026-09-15 12:18'
updated_date: '2026-09-15 14:24'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-8
dependencies: []
references:
  - T-76
priority: high
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: close.ts:608 define MIRROR_OUTPUT_PREFIX como packages/cli/src/templates/ y lo comprueba con un startsWith plano en close.ts:131, antes que las dos listas de rutas. Pero templates/codegen/ NO es salida del packager: son 944 KB de plantillas .eta escritas a mano, la fuente propia del CLI. El resultado es que el cierre rechaza en duro una superficie de escritura legitima.

Evidencia: el propio CI lo dice. El workflow cli-template-drift-check.yml:11-13 excluye templates/codegen/ del chequeo de deriva a proposito, con el motivo escrito: hand-written .eta templates, the CLI own source, not packager output. Los destinos reales del packager son templates/backend/, templates/frontend/ y templates/monorepo/, y su propio test destinations.test.mjs comprueba que todo CLI_DEST cae dentro de templates/.

Incidente: intento-1 de T-76, en .backlog/.dispatch/T-76/intento-1. La tarea declaraba una ruta bajo templates/codegen/ y el intento quedo bloqueado.

Coste medido, y es peor de lo que parece: la comprobacion del espejo vive SOLO en el cierre. guards.ts la menciona en un comentario (guards.ts:212-214) y apunta a close.ts, pero la guarda 1c de la cola lee otra lista (SLOT_EXECUTED_PATHS). Asi que una tarea que declare esa ruta no se rechaza al encolarla: se despacha, corre entera, y el cierre la tumba al final. Se gasta un slot de frontier completo por intento.

Hecho cuando: el prefijo cubre exactamente los tres directorios que el packager escribe, y hay un test que muere si el estrechamiento se rompe en cualquiera de los dos sentidos.

FUERA DE ALCANCE, y deliberadamente: llevar esta comprobacion tambien a la guarda 1c de la cola, para que el fallo sea barato en vez de costar un slot. Es una decision de diseno aparte y merece su propia tarea; esta solo corrige el prefijo.

Nota sobre el hito: la asignacion a m-8 es por ORIGEN, no por contenido. El incidente salio del intento-1 de T-76, que vive en m-8. Esta tarea no toca ningun flag de escritura del esquema: toca el cierre del despachador.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
- scripts/backlog/guards.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 MIRROR_OUTPUT_PREFIX ya no cubre packages/cli/src/templates/codegen/, y el cierre admite una escritura a mano ahi como cualquier otra ruta de la lista blanda
- [x] #2 Los tres directorios que el packager SI escribe (templates/backend/, templates/frontend/, templates/monorepo/) siguen rechazados en duro en los dos carriles
- [x] #3 Hay un test por cada sentido del estrechamiento: uno que falla si codegen/ vuelve a rechazarse, y otro que falla si el espejo real deja de rechazarse
- [x] #4 El comentario de guards.ts que apunta a este prefijo describe el alcance resultante
- [x] #5 pnpm test:backlog pasa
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
MIRROR_OUTPUT_PREFIXES en close.ts:610 pasa de un unico prefijo packages/cli/src/templates/ a tres: backend/, frontend/ y monorepo/. codegen/ queda fuera y cae en la lista blanda packages/cli/ (marcado, no rechazado). isMirrorOutput y el filtro mirrorFiles de runMirrorRegen usan la nueva lista. guards.ts:212-215 describe el alcance resultante. Tests nuevos en close.test.ts: un describe que verifica que un hand-write en codegen/ pasa (ok:true, humanReviewFiles) en ambos carriles, y otro que verifica que backend/, frontend/ y monorepo/ siguen rechazados (ok:false, violatingFiles) en ambos carriles. pnpm test:backlog: 1438 tests, 1438 pass, 0 fail.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-93/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 12:27
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/212
---

created: 2026-09-15 14:24
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
