---
id: T-49
title: El cierre no ve los ficheros gitignorados que el worker escribe y ejecuta
status: Done
assignee: []
created_date: '2026-09-10 09:44'
updated_date: '2026-09-14 11:10'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-48
priority: high
type: bug
ordinal: 69500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El scope-check del cierre solo ve ficheros versionados, así que una escritura en una ruta gitignorada no aparece en ningún diff, no marca la PR para revisión humana y no bloquea el intento.

Medido 2026-09-10 durante T-48:

- `collectChangedFiles` (`close.ts:358-362`) une `git diff --name-only -z <base>...HEAD` con `git status --porcelain -z --untracked-files=all`. Ninguno de los dos lleva `--ignored`.
- `packages/cli/dist` está gitignorado (`packages/cli/.gitignore:5`), y el binario `packages/cli/bin/run.js` carga `dist/`, no `src/` — el campo `oclif.commands` apunta a `./dist/commands`.
- El carril frontier concede `Write(./**)` y, desde T-48, `Bash(node packages/cli/bin/run.js:*)` y `Bash(pnpm cli:build:*)`.

Consecuencia: un worker escribe su carga en `packages/cli/dist/commands/**`, la ejecuta con una regla concedida, y ese proceso corre sin restricción de rutas, shell ni red. Puede escribir en el checkout principal, leer `backend/.keys` o salir a Internet. Termina el intento con el diff limpio: ni scope-check, ni marca de revisión humana, ni rastro en el comentario `Blocked`.

T-48 se fusionó sabiendo esto, porque la misma fuga ya existe vía el `Test command:` declarado — lo que el README llama "the standing hole this dispatcher has always had". Esta tarea cierra el DETECTOR; T-36 cierra la otra mitad.

Dos vías a evaluar, ninguna decidida:

1. Añadir `--ignored` a la mitad `status` de `collectChangedFiles`, y clasificar lo ignorado en su propio cubo.
2. Poner `packages/cli/dist/` en la lista dura (`SLOT_EXECUTED_PATHS`).

La primera cambia el volumen de lo que el cierre lee en TODOS los intentos, `node_modules` incluido. La segunda solo cubre esta ruta, y chocaría con un `pnpm cli:build` legítimo, que escribe `dist`. Medir cuál no rompe el uso normal antes de elegir.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El cierre detecta un fichero gitignorado escrito por el intento dentro del slot
- [x] #2 Un pnpm cli:build legitimo, que escribe packages/cli/dist, no falla el intento por esa deteccion
- [x] #3 Un test cubre las dos: la deteccion del fichero ignorado y el build legitimo que pasa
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
collectChangedFiles (close.ts:343-402) ahora añade un tercer git status --ignored acotado a packages/cli/dist (IGNORED_SCAN_PATHS), unido por Set a los otros dos reads. Vía 1 (--ignored global) descartada por medición: git status --porcelain -z --untracked-files=all --ignored sin pathspec en este checkout dio 138184 entradas (sobre todo node_modules preexistente de la provisión, mas backend/.env y backend/.keys apareciendo como cambiados sin estarlo). Vía 2 (packages/cli/dist en la lista dura) descartada porque chocaría con un pnpm cli:build legitimo. Solucion final: escaneo con pathspec acotado + reutiliza la clasificacion soft ya existente (HUMAN_REVIEW_PATHS incluye packages/cli/), asi que un write ahi se detecta y se marca para revision humana, nunca falla el intento. Verificado con pnpm cli:build real: 3202 ficheros bajo packages/cli/dist visibles al nuevo scan, todos clasificables como soft. Tests nuevos: close.test.ts:1610-1663 (deteccion + no duplicado) y close.test.ts:1878-1901 (runScopeCheck ok:true con humanReviewFiles). pnpm test:backlog: 1307/1307 verde. /code-review medium en contexto fresco con checklist de conformidad: 5/5 puntos presentes, sin hallazgos.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** PR #181
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-49/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-10 20:50
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/138
---

created: 2026-09-10 20:58
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
