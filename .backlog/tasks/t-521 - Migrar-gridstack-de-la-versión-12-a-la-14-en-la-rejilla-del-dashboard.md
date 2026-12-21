---
id: T-521
title: Migrar gridstack de la versión 12 a la 14 en la rejilla del dashboard
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-21T09:05:46Z'
updated_date: '2026-12-21T11:39:31Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:dashboard
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/23
  - https://github.com/aurorajs-ai/catalyst/pull/43
  - https://github.com/aurorajs-ai/catalyst/pull/44
priority: low
type: chore
ordinal: 393001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: gridstack 14 rompe la compilación del frontend. Quita la opción `float` de `GridStackOptions`, de la que depende la gravedad vertical de la rejilla del dashboard, y añade tipos `null` nuevos. Mientras no se migre, el dashboard se queda en gridstack 12.

Evidencia: PR #23 de Dependabot (cerrado), job `app unit tests / front unit`: `TS2353: 'float' does not exist in type 'GridStackOptions'` y `TS2531: Object is possibly 'null'`. Uso de `float: false` en `dashboard-grid.component.ts:361`; su contrato, en `dashboard-grid.helpers.ts:94`.

Hecho cuando: el frontend usa gridstack 14 y el dashboard mantiene la misma colocación de widgets (gravedad vertical y empaquetado horizontal).

Test command: pnpm --filter aurora-front test --include=src/@aurora/modules/dashboard/**/*.spec.ts --watch=false

Files to touch:
- frontend/package.json
- pnpm-lock.yaml
- frontend/src/@aurora/modules/dashboard/components/dashboard-grid/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 frontend/package.json declara gridstack ^14 y pnpm-lock.yaml resuelve la 14
- [x] #2 La gravedad vertical que daba float:false se mantiene con la API de gridstack 14, cubierta por un test que falla si los widgets dejan de compactarse hacia arriba
- [x] #3 pnpm --filter aurora-front build compila sin errores y la suite del frontend pasa
- [x] #4 Dashboard revisado en el navegador: añadir, mover y redimensionar widgets se comporta igual que con gridstack 12
- [x] #5 Procesos y reglas de negocio de `dashboard` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #6 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #7 Manual de `dashboard` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Evidencias (commit b8d71a2597, rama task/T-521):
- AC#1: frontend/package.json:51 declara gridstack ^14.1.1; pnpm-lock.yaml resuelve solo gridstack@14.1.1. pnpm test:peer-singleton en verde.
- AC#2: float:false pasa a mode: DASHBOARD_GRID_MODE ('top', dashboard-grid.helpers.ts:10) en las tres rejillas (estándar, dock y grid-fixed). El test nuevo de dashboard-grid.component.spec.ts usa el GridStackEngine real: con 'float' falla (y=2 e y=5), con 'top' pasa.
- AC#3: pnpm --filter aurora-front build compila sin avisos de budget. Suite del frontend 4903/4903. test:packager 617/617 y cli:test 5798 sin fallos tras regenerar el espejo.
- AC#4: revisado en el navegador con pnpm dev del worktree. Dashboard: mover (cae en y=4 sin huecos), redimensionar (h 1→2) y añadir (entra en 0,0 y el resto se compacta), sin errores de consola y sin guardar. Launchpad: dock y grid-fixed con mode 'top' y tiles de 394 px.
- AC#5: dashboard no tiene processes.yaml; BR-DASHBOARD-LAYOUT-001/002 no tratan la colocación — sin cambios.
- AC#6: catalyst-docs-from-spec (modo B, tarea + PR #43) — sin cambios. La documentación no menciona gridstack ni anyComponentStyle (solo el budget initial, que no cambia), y la colocación de widgets es la misma.
- AC#7: manual actualizado — layout.md (es y en) decía que los demás widgets conservaban su posición al quitar uno; ahora dice que los de debajo suben. PR #44 (rama docs/dashboard-manual-remove-widget), con el espejo del packager regenerado.
- Decisión del usuario: budget anyComponentStyle a 7kB aviso / 12kB error (el CSS de gridstack 14 ocupa 6,1 kB).
- Revisión: judgment-day (un juez) APPROVED con una sugerencia aplicada (comentarios que citaban gridstack 12.6); /code-review medium solo señaló ruido del codegen de graphql.ts, descartado.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised, sesión interactiva con /task
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** PR #44
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #43
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-21T11:32:11Z

---

PR mergeado: tarea completada.

---

created: 2026-12-21T11:39:31Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
