---
id: AU-4.3
title: Sanear los 18 modulos que ya llevan emitida una relacion cruzada
status: To Do
assignee: []
created_date: '2026-09-08 12:58'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:framework'
  - 'kind:bug'
milestone: m-1
dependencies:
  - AU-4.1
  - AU-4.2
references:
  - docs/PRD-RELACIONES-CRUZADAS.md
  - backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md
parent_task_id: AU-4
priority: medium
type: bug
ordinal: 19000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
AU-4.2 impide que el generador vuelva a emitir la seleccion cruzada. No arregla el codigo ya emitido: 30 referencias cruzadas repartidas en unos 18 modulos y 12 parejas de contextos siguen pidiendo al backend una relacion que no puede resolver.

De esos 18 modulos, UNO esta parcheado. En `biller/billing-run` se retiraron la columna Cuenta y el bloque de navegacion del fragmento, y `frontend/src/app/domains/admin/apps/biller/billing-run/billing-run.cross-context.spec.ts` vigila que un regenerado no los devuelva. Los otros diecisiete siguen expuestos.

El reparto entre modulos que revientan y modulos que callan lo entrega AU-4.1. Sin ese dato esta subtarea no se puede dimensionar, y por eso depende de ella.

La regla de salida es binaria, sin termino medio: o el dato se resuelve por otra via (el escalar de clave ajena, o un puerto entre contextos segun `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`), o la columna desaparece. Una columna en blanco no es un resultado aceptable.

OJO con el regenerado: un borrado no tiene region de personalizacion donde vivir, asi que cada modulo saneado necesita su guardia, como la de `billing-run`.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/src/app/domains/
- cliter/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los 18 modulos afectados estan revisados uno a uno, no solo biller; la lista y el veredicto de cada uno quedan escritos
- [ ] #2 Ninguna columna de ningun listado muestra un valor vacio por una relacion que el backend no puede resolver
- [ ] #3 Cada modulo saneado por borrado lleva una guardia que falla si un regenerado devuelve la seleccion cruzada
- [ ] #4 Ningun listado perdio un dato que si era servible: donde habia informacion, sigue habiendola
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
