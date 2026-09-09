---
id: T-31
title: >-
  Partir FORBIDDEN_PATHS por mecanismo: bloquear en la cola lo que se ejecuta,
  dejar pasar con revision lo que es inerte
status: Blocked
assignee: []
created_date: '2026-09-09 17:19'
updated_date: '2026-09-09 21:19'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-9
  - T-15
  - T-25
  - T-30
priority: high
type: enhancement
ordinal: 37000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cuatro workers gastados por la misma causa: T-9, T-15, T-30 y (evitado a mano) T-25 declaran ficheros que estan en FORBIDDEN_PATHS. El despachador los acepta y lo descubre en el cierre, cuando checkScope mide el diff real.

Medido el 2026-09-09 sobre el tablero: de 27 tareas con "Files to touch", 15 declaran al menos un fichero prohibido. Los 34 aciertos se concentran en dos entradas: `scripts/backlog/` (19) y `packages/cli/` (13). Las otras siete entradas de la lista nunca se activaron.

Dos defectos distintos, y el segundo lo demuestra T-30:

1. Ninguna de las nueve puertas de `evaluateGuards` (`scripts/backlog/guards.ts:833`) compara los ficheros DECLARADOS contra `FORBIDDEN_PATHS`. La regla existe en prosa (la descripcion de cada tarea, el comentario de `close.ts:66`), y la prosa no ejecuta nada. El despachador solo filtra por estado: `tasks.filter((task) => task.status === TASK_STATUS.QUEUED)` (`entry.ts:391`).

2. La justificacion de `scripts/backlog/` en la lista es falsa en tiempo de ejecucion. Su comentario dice "un intento que edite cualquiera de ellos edita a su propio examinador". Verificado: el despachador corre como `tsx scripts/backlog/dispatch.ts` desde el checkout PRINCIPAL (`package.json:38`) e importa `close.js` de alli; `workerEditCommand` (`worker-edit.ts:408`) resuelve el wrapper con `path.join(mainCheckoutPath, …)` y el tablero vive solo en el principal (`BOARD_CWD_ENV`, `:428`); `slots.ts:491-516` hace `reset --hard`, `clean` y `fetch` antes de cada despacho. Una edicion en el slot no se ejecuta en ese run ni alcanza el siguiente.

Lo que si es cierto de esa entrada es una POLITICA: un cambio al despachador lo lee una persona. Y esa politica ya se cumple sin la lista, porque el cierre solo hace `gh pr create` y nunca fusiona.

El criterio que separa las dos cosas es si el fichero SE EJECUTA en el slot durante el intento o el cierre:

- Dura (se ejecuta): `.claude/settings.json`, `.claude/settings.local.json`, `.claude/hooks/`, `.claude/scripts/`, `.husky/`, `package.json`, `pnpm-lock.yaml`, `node_modules/`, `.backlog/`.
- Blanda (inerte durante el run, solo importa cuando una persona fusiona): `scripts/backlog/`, `packages/cli/`, `CLAUDE.md`.

Lo que este cambio NO arregla, y no se oculta: el `Test command` de cualquier tarea es codigo arbitrario que corre en el slot. Ese agujero existe hoy en todas las tareas y sigue igual.

NO despachable: toca `scripts/backlog/`, que es justo la trampa que cierra. Sesion interactiva, TDD, code-review en contexto fresco, espejo del CLI regenerado con el packager y PR a main.

Artefactos nuevos permitidos: la segunda lista de rutas con su semantica dura/blanda, su razon en `GUARD_BLOCK_REASON`, y la etiqueta `harness-review` de GitHub. Consentidos explicitamente por el usuario el 2026-09-09 tras exponer alcance y necesidad.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- .claude/skills/catalyst-backlog/SKILL.md
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 FORBIDDEN_PATHS queda partido en dos listas con su semantica documentada: la dura contiene solo rutas que se ejecutan en el slot durante el intento o el cierre
- [ ] #2 Un guard previo al despacho bloquea en la cola toda tarea cuyos ficheros declarados toquen la lista dura, con su propia razon en GUARD_BLOCK_REASON y un mensaje que nombra el fichero
- [ ] #3 El scope check del cierre no falla por un diff que solo toca la lista blanda
- [ ] #4 Un intento que toca la lista blanda deja su PR marcada para revision humana; si el revisor no se puede asignar, el cierre lo registra en vez de fallar en silencio
- [ ] #5 Las listas y el guard viven en guards.ts y close.ts las consume, sin ciclo de imports, siguiendo el patron ya establecido por SECURITY_PATH_PATTERNS
- [ ] #6 scripts/backlog/README.md y catalyst-backlog/SKILL.md describen las dos listas; ninguna documentacion sigue describiendo una sola
- [ ] #7 El espejo del CLI esta regenerado con node scripts/packager/monorepo.mjs, nunca a mano
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 21:19
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-31/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->
