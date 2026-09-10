---
id: T-31
title: >-
  Partir FORBIDDEN_PATHS por mecanismo: bloquear en la cola lo que se ejecuta,
  dejar pasar con revision lo que es inerte
status: Done
assignee: []
created_date: '2026-09-09 17:19'
updated_date: '2026-09-09 22:27'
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
- [x] #1 FORBIDDEN_PATHS queda partido en dos listas con su semantica documentada: la dura contiene solo rutas que se ejecutan en el slot durante el intento o el cierre
- [x] #2 Un guard previo al despacho bloquea en la cola toda tarea cuyos ficheros declarados toquen la lista dura, con su propia razon en GUARD_BLOCK_REASON y un mensaje que nombra el fichero
- [x] #3 El scope check del cierre no falla por un diff que solo toca la lista blanda
- [x] #4 Un intento que toca la lista blanda deja su PR marcada para revision humana; si el revisor no se puede asignar, el cierre lo registra en vez de fallar en silencio
- [x] #5 Las listas y el guard viven en guards.ts y close.ts las consume, sin ciclo de imports, siguiendo el patron ya establecido por SECURITY_PATH_PATTERNS
- [x] #6 scripts/backlog/README.md y catalyst-backlog/SKILL.md describen las dos listas; ninguna documentacion sigue describiendo una sola
- [x] #7 El espejo del CLI esta regenerado con node scripts/packager/monorepo.mjs, nunca a mano
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 21:19
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-31/, y con updated_date de hace 4.0h (umbral 4.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PR #125 → https://github.com/avvale/aurora-catalyst/pull/125 (rama `feat/dispatcher-forbidden-paths-split`, commit 2a1f9bfae).

Ejecutada en sesion interactiva sobre un worktree, no despachada: la tarea toca `scripts/backlog/`, que es justo la trampa que cierra.

AC #1-#7 cumplidos. Las listas y la clasificacion viven en `guards.ts` (`SLOT_EXECUTED_PATHS`, `SLOT_EXECUTED_BASENAMES`, `HUMAN_REVIEW_PATHS`, `LOCAL_FORBIDDEN_PATHS`, `classifyChangedPaths`), y `close.ts` las consume — sin ciclo, siguiendo el precedente de `SECURITY_PATH_PATTERNS`. Guard 1c (`slot-executed-path`) bloquea en la cola. El espejo del CLI regenerado con el packager.

Dos correcciones de fondo que las revisiones forzaron sobre el diseno original, ambas medidas:

1. La premisa "la lista blanda es inerte durante el intento" era FALSA por dos vias. La triada del cierre lanza el `Test command` de la tarea con cwd en el slot (`close.ts` plan: `scope-check` -> `format-lint-test`), y un intento fallido empuja su arbol a `task/<id>` con `git add -A` y el reintento lo restaura con `checkout -B task/<id> origin/task/<id>`. Consecuencia: `CLAUDE.md` vuelve a DURO en los dos carriles, porque el revisor del carril local hace descubrimiento de ficheros de instrucciones dentro del slot (`reviewer.ts` no pasa `--bare`) y un fichero de instrucciones restaurado alcanza al ejecutor siguiente. La clasificacion de `scripts/backlog/` y `packages/cli/` no cambio; lo que cambio es la certificacion, que ahora declara los dos mecanismos en vez de negarlos.
2. La enumeracion hacia atras (que ruta se ejecuta de verdad en el slot) no se habia hecho. Al hacerla apareceron `scripts/packager/` — `publish.mjs` hace glob de su propio directorio via `import.meta.url` y lanza cada `.mjs` con el env heredado — y `scripts/harness-rules/`, que `pnpm hr:lint-barrels` resuelve en el slot. Ambas a la lista dura. La ruta del system prompt del worker local (`--append-system-prompt-file`) era RELATIVA y se resolvia contra el slot: ahora es absoluta bajo el checkout principal, como ya hacia el carril frontier.

Puertas ejecutadas, todas en contexto fresco: `/security-review` (2 bloqueantes, los dos arreglados), conformidad con el spec, `judgment-day` con dos jueces ciegos en dos rondas, y una revision estrecha con shell sobre el codigo nuevo de la ronda 2 con verificacion por mutacion. Tres tandas de arreglo. Los arreglos de la primera tanda introdujeron cinco defectos propios (tres comentarios que certificaban la premisa ya refutada, dos de comportamiento), lo que justifico las rondas siguientes.

`pnpm test:backlog`: 1234 tests, 0 fallos (linea base 1122). Cada test nuevo visto en ROJO o verificado por mutacion. `openspec validate --strict` valido. `tsc --noEmit --strict` limpio sobre `scripts/backlog/*.ts`.

DoD #2 no marcado a proposito: `prettier` no es resoluble desde la raiz del worktree y `scripts/` esta fuera de `PRETTIER_WORKSPACES` por convencion del proyecto, asi que la mitad de Prettier no es verificable como esta redactada; `hr:lint-barrels` solo reporta hallazgos preexistentes en `frontend/src/app/domains/admin/apps/tools/`, ajenos a este diff, que no toca ningun barrel.

Residual reportado, no oculto: el call site real de `resolveWorkerSystemPromptPath` vive dentro de `main()` (sin exportar), asi que mutarlo no pone ningun test en rojo; el invariante `assertAbsoluteWorkerSystemPrompt` en `buildLaunch` lo caza en tiempo de ejecucion. Cubrir el cableado exigiria una categoria de test nueva (escaneo de fuentes), que necesita consentimiento humano.

Seguimiento registrado, no construido: T-35 (hueco del guard 1c en local), T-36 (el `Test command` es codigo arbitrario en el slot), T-37 (el carril frontier no tiene lista blanca: una ruta blanda sin declarar pasa marcada — pregunta abierta), T-38 (ruta relativa de `worker-edit.ts` en el ejemplo del SKILL.md).
<!-- SECTION:FINAL_SUMMARY:END -->
