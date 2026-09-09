---
id: T-43
title: >-
  La resolucion de la rama base de una subtarea es opcional en toda su cadena y
  ninguna puerta de CI la comprueba
status: To Do
assignee: []
created_date: '2026-09-09 22:57'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-15
  - T-31
priority: low
type: chore
ordinal: 49000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Detectado por la auditoria de la fusion de la PR #125 (T-31 absorbiendo T-15). No lo introdujo ninguno de los dos: viene de como T-15 (`eed864e31`) anadio el parametro.

Dos defectos del mismo sitio:

1. `resolveBaseBranch`/`resolveBaseRef` (`scripts/backlog/close.ts`), `BuildPrCreateArgsInput.tasksById` (`close.ts`) y `PrepareSlotInput.tasksById` (`scripts/backlog/slots.ts`) reciben `tasksById` de forma OPCIONAL, con caida documentada al `task/<parentId>` anterior a T-15. Un `tasksById` que no se pasa COMPILA y se degrada en silencio a la deduccion vieja, que es justo el fallo que T-15 arreglo. La fusion de la PR #125 tuvo exactamente esa forma en `dispatch.ts` y se resolvio bien, pero la trampa sigue puesta para la siguiente fusion que toque esos call sites. Hoy solo lo protege un test (`dispatch.test.ts`, "diffs the scope check against the parent's DECLARED branch"); no hay ninguna puerta de `tsc` sobre `scripts/` en ningun workflow.

2. `scripts/backlog/README.md:22` documenta la cadena de resolucion con DOS eslabones: "`taskBaseBranch`/`resolveTaskBase`, the ONE place a task's base branch is named (`task/<parentId>`, or `main`)". Tras T-15 son TRES: la rama DECLARADA del padre es el primer eslabon y el que decide. T-15 no toco el README (el fichero no aparece en el stat de `eed864e31`), asi que la version de `main` arrastra la misma desincronizacion. El README es lo que lee el siguiente que toque esta zona.

Opcion mas probable para (1): hacer `tasksById` obligatorio donde el valor siempre existe, de forma que la omision sea un error de tipos en vez de una degradacion silenciosa. Si algun call site no puede aportarlo, decir cual y por que antes de dejarlo opcional. Evaluar por separado si merece una puerta de `tsc --noEmit` sobre `scripts/` en CI — eso seria un artefacto nuevo (nueva categoria de puerta) y necesita consentimiento explicito, no se crea por iniciativa propia.

NO despachable: toca `scripts/backlog/`, que esta en la lista dura para los dos carriles. Sesion interactiva.

Artefactos nuevos permitidos: ninguno.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Omitir `tasksById` en la cadena de resolucion de la rama base deja de compilar donde el valor siempre existe, o queda escrito cual es el call site que no puede aportarlo y por que
- [ ] #2 scripts/backlog/README.md describe la cadena de tres eslabones, con la rama DECLARADA del padre como el primero
- [ ] #3 Si se propone una puerta de tsc sobre scripts/ en CI, queda registrada como decision pendiente de consentimiento, no creada
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
