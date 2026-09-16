---
id: T-53
title: La via interactiva no verifica los criterios antes de abrir la PR
status: Done
assignee: []
created_date: '2026-09-10 17:26'
updated_date: '2026-09-10 20:38'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-52
priority: medium
type: chore
ordinal: 82500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
La vía despachada comprueba mecánicamente que los criterios de aceptación estén marcados antes de abrir la PR; la interactiva no comprueba nada. `evaluateAcceptanceGate` (`close.ts:1300`) se niega a abrir la PR si queda un criterio sin marcar, y esa puerta solo la ejecuta el cierre del despachador. En sesión interactiva la PR se abre con `gh pr create` a mano, sin nadie que mire.

Medido el 2026-09-10: T-52 abrió su PR (#136) con los ocho criterios sin marcar. Lo detectó una persona al revisar, no el harness. En T-44, T-48 y T-50 se marcaron al cerrar, por costumbre, no por mecanismo.

Es el mismo patrón que la barra del tablero ya expone: `In Progress` con la barra llena significa "quien trabajó la tarea declaró que cumplió", y en la vía interactiva esa declaración puede no llegar nunca.

## Lo que hay que escribir

Una regla en la Worktree Gate del `CLAUDE.md`, junto a la línea que ya manda cerrar el ciclo con una PR: antes de abrirla, marcar cada criterio de aceptación con su evidencia. Nombrar el porqué en una frase — la vía despachada lo verifica con `evaluateAcceptanceGate` y la interactiva no tiene esa puerta — para que el lector entienda que no es ceremonia.

Breve. La gate ya es larga, y una regla que nadie termina de leer no se cumple.

## Alternativa evaluada y DESCARTADA por decisión humana, 2026-09-10

Un punto de entrada único que encadenara `evaluateAcceptanceGate`, `buildPrCreateArgs` (`close.ts:1023`) y `buildPrBodyArgs` (`close.ts:1073`), invocado por la sesión interactiva en lugar de `gh pr create`. Habría hecho de abrir la PR y comprobar los criterios una sola acción, con un mecanismo y dos llamadores en vez de un mecanismo y una costumbre.

Se descarta a propósito. Una puerta dura que impida abrir la PR huele a problemas: se interpone entre la sesión y `gh` en casos que hoy se resuelven a mano — PR contra la rama del padre en vez de `main`, reutilizar una PR ya abierta — y el precio de un falso bloqueo lo paga cada cambio, no solo los que olvidan marcar. La regla escrita se lleva un porcentaje muy alto del problema, y la decisión es reversible: si la experiencia dice que no basta, se endurece entonces, con datos.

No re-proponer sin datos nuevos. Un dato nuevo sería que la regla se incumpla varias veces después de estar escrita.

## Vía también descartada: un chequeo en CI

Parece la respuesta obvia y no funciona. Los criterios se marcan en el checkout principal y la rama lleva su propia copia de `.backlog/`, congelada al crearse. CI leería esa copia rancia y vería los criterios sin marcar aunque estuviesen puestos. El tablero y la rama de código van por caminos separados.

## No es despachable

Edita `CLAUDE.md`, que está en la lista dura por basename: el guard 1c lo bloquea en la cola. Sesión interactiva.

Test command: pnpm test:backlog

Files to touch:
- CLAUDE.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La Worktree Gate del CLAUDE.md manda marcar cada criterio con su evidencia antes de abrir la PR, y nombra en una frase por que la via interactiva lo necesita y la despachada no
- [x] #2 La regla ocupa dos frases o menos: la gate ya es larga
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: orchestrator
created: 2026-09-10 17:29
---
Evidencia. AC1: CLAUDE.md, vinieta nueva bajo On completion de la Worktree Gate, justo donde el lector esta cuando va a abrir la PR. Manda marcar cada criterio con su evidencia antes de abrirla, y nombra el porque: la via despachada no puede saltarselo porque evaluateAcceptanceGate se niega, y la interactiva no tiene esa puerta. AC2: dos frases exactas. Espejo del packager regenerado, CLAUDE.md identico a su copia en packages/cli/src/templates/monorepo. pnpm test:backlog en 1303/1303. Esta misma tarea estrena la regla: los criterios se marcan ANTES de abrir su PR, no despues.
---

author: orchestrator
created: 2026-09-10 20:37
---
Definition of Done, con evidencia. DoD1: pnpm test:backlog en 1303/1303. DoD2: no aplica Prettier, el script format solo cubre aurora-back y aurora-front y el diff son dos CLAUDE.md; barrels lint sin hallazgos en los ficheros del diff. DoD3: los dos criterios marcados con su evidencia en el comentario anterior. DoD4: PR 137 abierta contra main, los checks en verde. El commit lleva exactamente dos ficheros, la fuente y su espejo; la salida de compilacion de core-back que aparecia sin commitear era del pnpm install del worktree y quedo revertida.
---

created: 2026-09-10 20:38
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
