---
id: T-49
title: El cierre no ve los ficheros gitignorados que el worker escribe y ejecuta
status: To Do
assignee: []
created_date: '2026-09-10 09:44'
updated_date: '2026-09-10 09:45'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-48
  - T-36
priority: high
type: bug
ordinal: 54000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El scope-check del cierre solo ve ficheros versionados, asi que una escritura en una ruta gitignorada no aparece en ningun diff, no marca la PR para revision humana y no bloquea el intento. Medido 2026-09-10 en el worktree de T-48: collectChangedFiles en close.ts:358-362 une git diff --name-only con git status --porcelain --untracked-files=all, y ninguno de los dos lleva --ignored; packages/cli/dist esta gitignorado segun packages/cli/.gitignore:5, y el binario packages/cli/bin/run.js carga dist, no src, porque el campo oclif.commands apunta a ./dist/commands; el carril frontier concede Write sobre el slot y, desde T-48, Bash(node packages/cli/bin/run.js:*). Consecuencia: un worker escribe su carga en packages/cli/dist/commands, la ejecuta con la regla concedida, y ese proceso corre sin restriccion de rutas, shell ni red, de modo que puede escribir en el checkout principal, leer backend/.keys o salir a Internet, y termina el intento con el diff limpio: ni scope-check, ni marca de revision, ni rastro en el comentario Blocked. T-48 se fusiono sabiendo esto, porque la misma fuga ya existe via el Test command declarado, que el README llama the standing hole this dispatcher has always had; esta tarea cierra el DETECTOR y T-36 cierra la otra mitad. Dos vias a evaluar, ninguna decidida: primera, anadir --ignored a la mitad status de collectChangedFiles y clasificar lo ignorado en su propio cubo, lo que cambia el volumen de lo que el cierre lee en TODOS los intentos, node_modules incluido; segunda, poner packages/cli/dist en la lista dura, que solo cubre esta ruta y chocaria con un pnpm cli:build legitimo, que escribe dist. Medir cual no rompe el uso normal antes de elegir. Test command: pnpm test:backlog. Files to touch: scripts/backlog/close.ts, scripts/backlog/close.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El cierre detecta un fichero gitignorado escrito por el intento dentro del slot
- [ ] #2 Un pnpm cli:build legitimo, que escribe packages/cli/dist, no falla el intento por esa deteccion
- [ ] #3 Un test cubre las dos: la deteccion del fichero ignorado y el build legitimo que pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
