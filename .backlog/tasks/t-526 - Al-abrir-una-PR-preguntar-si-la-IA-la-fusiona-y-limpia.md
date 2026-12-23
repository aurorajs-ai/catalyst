---
id: T-526
title: Al abrir una PR, preguntar si la IA la fusiona y limpia
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-23T10:20:48Z'
updated_date: '2026-12-23T10:54:07Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies: []
priority: medium
type: enhancement
ordinal: 398001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al abrir una PR, el desarrollador tiene que vigilar la CI, fusionar, avisar a la IA y confirmar la limpieza, aunque no vaya a revisar nada más.
Evidencia: T-525, 23-12-2026: dos PR (catalyst #16 y docs #61) y cuatro mensajes del desarrollador solo para fusionar y limpiar. Lo pide el propietario. `CLAUDE.md`, Worktree Gate, «On completion»; `openspec/specs/worktree-prune/spec.md`, «Orchestrator runs it after a confirmed merge».
Hecho cuando: al abrir una PR, la IA pregunta si la fusiona y limpia ella. Con un sí vigila la CI, fusiona si todo pasa y ejecuta `pnpm worktree:prune --yes`; si algo falla, avisa y no fusiona. Con un no, sigue el camino actual.

Límites: solo texto, sin scripts ni hooks. Las tareas despachadas no preguntan. El espejo se regenera con `node scripts/packager/publish.mjs`, nunca a mano.

Test command: pnpm test:packager

Files to touch:
- CLAUDE.md
- openspec/specs/worktree-prune/spec.md
- openspec/changes/offer-merge-on-pr-open/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El Worktree Gate de CLAUDE.md pide preguntar, al abrir una PR, si la IA la fusiona y limpia; el sí vale solo para esa PR
- [x] #2 Con un sí: vigila los checks en segundo plano, fusiona con merge commit solo si todos pasan y la rama no cambió, y ejecuta pnpm worktree:prune --yes sin volver a preguntar
- [x] #3 Si un check falla o la PR tiene conflictos: avisa con el check y el error, y no fusiona; un corte de red o una PR sin checks todavía no cuentan ni como fallo ni como éxito
- [x] #4 Con un no se conserva el camino actual: el desarrollador fusiona, avisa, ve la lista y confirma
- [x] #5 Una ejecución despachada (BACKLOG_DISPATCH_ACTIVE=1) no pregunta ni fusiona
- [x] #6 La spec worktree-prune recoge las dos vías
- [x] #7 Espejo del packager regenerado con scripts/packager/publish.mjs
- [x] #8 Procesos y reglas de negocio de harness revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #9 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios:
- #1 a #5: CLAUDE.md, Worktree Gate («Every time you open a PR») y «Headless execution».
- #6: openspec/specs/worktree-prune/spec.md, cuatro requisitos nuevos y uno modificado; change archivado en 2026-12-23-offer-merge-on-pr-open.
- #7: publish.mjs ejecutado tras el último cambio, sin deriva; test:packager 617, test:backlog 1684, cli:test 5798.
- #8: sin cambios. harness no tiene processes.yaml; br:check, 0 reglas afectadas.
- #9: pendiente, tras la fusión.

## Registro de ejecución

- **Modo:** supervisada — toca `CLAUDE.md`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #17

PR #17 fusionada (2d17bae31b) y limpieza hecha por la IA con el sí del desarrollador: primer uso real de la regla, sin bloqueos del modo auto.
Criterio #9: documentación actualizada en https://github.com/aurorajs-ai/docs/pull/62, pendiente de fusión.

Criterio #9: PR de docs #62 fusionada (cfb68801fb).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-23T10:48:26Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
