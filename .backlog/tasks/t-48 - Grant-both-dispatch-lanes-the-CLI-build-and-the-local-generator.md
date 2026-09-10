---
id: T-48
title: Grant both dispatch lanes the CLI build and the local generator
status: Done
assignee: []
created_date: '2026-09-10 08:18'
updated_date: '2026-09-10 10:05'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/130'
  - T-44
  - T-46
  - T-36
modified_files:
  - scripts/backlog/lanes/frontier.settings.json
  - scripts/backlog/launch.test.ts
  - scripts/backlog/README.md
priority: high
type: chore
ordinal: 53000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A dispatched worker cannot run `catalyst generate`. T-46 — a task whose whole content is "lay out a form" — reached the schema edit and stopped there.

The commit `bf7faed9c` tried to fix it by adding `Bash(node packages/cli/bin/run.js:*)` and `Bash(pnpm cli:build:*)` to `.claude/settings.json`. That does the opposite of its intent. The dispatcher reads `.claude/settings.json` as the surface to TAKE AWAY, never as one to grant: `settingsAllowRulesToDeny` subtracts from it every rule the lane does not itself allow, and emits the remainder as `--disallowedTools`.

Measured 2026-09-10 against `origin/main` at `a418f3638`:

```
frontier: Bash(pnpm cli:build:*)                laneGrants=false  denied=true
frontier: Bash(node packages/cli/bin/run.js:*)  laneGrants=false  denied=true
local:    identical
```

So the two rules are now denied by an EXPLICIT rule instead of by omission. A worker still cannot build or run the generator.

The grant belongs in the lane files. PR #130 carried the right content for the frontier lane and was closed without merging; its branch is gone. Three rules, not two — it also added `Bash(pnpm --dir packages/cli install:*)`, which `packages/cli` needs because it is deliberately not a workspace member (root CLAUDE.md, D8).

Known trade-off, already decided in `bf7faed9c`: `pnpm cli:build` resolves through `packages/cli/package.json`, and `packages/cli/` is a HUMAN_REVIEW soft path — a worker may edit it. The reach is not new (`pnpm cli:test` already resolves through the same file). Closing that properly is T-36.

This task is NOT dispatchable: it edits `.claude/settings.json` (hard list, guard 1c) and a `.claude/` path (guard 1d, T-44). It runs in an interactive session by design.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes/frontier.settings.json
- scripts/backlog/lanes/local.settings.json
- .claude/settings.json
- scripts/backlog/launch.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 frontier.settings.json grants Bash(pnpm cli:build:*) and Bash(node packages/cli/bin/run.js:*)
- [x] #2 Bash(pnpm --dir packages/cli install:*) is NOT granted, and the README records the measurement that rules it out
- [x] #3 A measurement proves both rules reach a worker on the frontier lane: laneGrants=true and denied=false
- [x] #4 launch.test.ts asserts the new counts, and its covered-rule list grows to include both
- [x] #5 WRITABLE_TREE_RUNNERS catches BOTH rules and declares both as named exceptions, documented with their reason
- [x] #6 A test exercises the real refusal mechanism, and two mutations (a grown exception list, a widened match) turn the suite red
- [x] #7 local.settings.json is unchanged, and the H8 test (no standing pnpm rule) still passes untouched
- [x] #8 The README states the present state: both invariant breaks named, and the close's scope check recorded as NOT a barrier here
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
author: orchestrator
created: 2026-09-10 09:25
---
Alcance reducido a un solo carril. La implementacion escalo dos contradicciones verificadas: el prefijo 'node ' esta en WRITABLE_TREE_RUNNERS (launch.test.ts:709), y el carril local no lleva ninguna regla pnpm permanente (H8, launch.test.ts:563, README.md:305). Decision del humano: FRONTIER SI, con una excepcion estrecha y nombrada solo para packages/cli/bin/run.js, documentada, sin relajar la lista, y con un test que demuestra que cualquier otra regla node sigue rechazada. La sostienen tres hechos: el binario global catalyst apunta al checkout principal, asi que un slot correria el dist ajeno contra sus fuentes; Bash(pnpm cli:test:*) ya esta concedido y resuelve por el mismo packages/cli/package.json editable, luego el alcance no es nuevo; y la barrera real es el scope-check del cierre mas la marca de revision humana, no el fichero del carril. T-36 lo cierra bien. LOCAL NO: lane:local solo admite tier:minor y la tabla de triaje define Minor como 'NO catalyst CLI run', asi que la concesion no serviria a ningun caso y romperia H8. El test H8 queda intacto.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PR https://github.com/avvale/aurora-catalyst/pull/133, fusionada el 2026-09-10 10:03 UTC, merge commit `a2494d7507389c25f3156b082bc977481e2da289`. Sustituye a la #130, cerrada sin fusionar.

## Qué entrega

El carril frontier concede DOS reglas, ancladas a las fuentes del slot: `Bash(pnpm cli:build:*)` y `Bash(node packages/cli/bin/run.js:*)`. Van al slot y no al binario global porque `catalyst` resuelve, vía paquete enlazado, al `packages/cli` del checkout principal — nunca podría verificar un cambio hecho en el slot.

Medición tras el cambio: `laneAllow=28 composedDeny=30`, las dos reglas con `laneGrants=true` y `denied=false`.

## Alcance reducido dos veces, por medición

Se pidieron tres reglas en dos carriles. Salieron dos reglas en un carril.

- **`Bash(pnpm --dir packages/cli install:*)` fuera.** Su sufijo `:*` admite un segundo `--dir` y pnpm se queda con el último, así que alcanzaría cualquier ruta del disco, incluido el checkout principal desde el que corre el despachador. Medido: `pnpm --dir packages/cli install --dir /tmp/absent --dry-run` falla sobre `/tmp/absent`. `guards.ts` ya rechaza `install` como test command por la misma clase de razón.
- **Carril local fuera.** Solo admite `tier:minor`, y la tabla de triaje define Minor como «NO catalyst CLI run». Ninguna tarea legítima de ese carril puede necesitar el generador. La decisión H8 y su test quedan intactos.

## Las dos roturas del invariante, declaradas

Ambas reglas rompen «ningún comando concedido ejecuta un script del árbol que el worker puede escribir». Ninguna se cuela: las dos están en `WRITABLE_TREE_RUNNER_EXCEPTIONS` por nombre, y la lista de prefijos crece con `pnpm cli:` para que `pnpm cli:build` case en vez de esquivarla en silencio.

La comprobación se ejerce por un único helper, así que el test de estrechez usa el mecanismo real. Verificado con dos mutaciones aplicadas y revertidas: añadir una tercera excepción, y ensanchar la exención al prefijo `Bash(node ` completo. Las dos dejan la suite en ROJO.

## Dos correcciones sobre nuestro propio trabajo

La primera versión escribió una **justificación falsa en el código**: que la barrera real es el scope-check del cierre más la marca de revisión humana. No hay barrera ni detector. Ambos solo ven ficheros versionados (`collectChangedFiles` corre `git diff --name-only` y `git status --porcelain --untracked-files=all`, ninguno con `--ignored`) y `packages/cli/dist/` está gitignorado. Comentario y README reescritos al hecho medido. **T-49** queda abierta para cerrar el detector; T-36 cierra la otra mitad.

El primer test de estrechez **no probaba lo que su nombre prometía**: comparaba dos constantes del mismo fichero. Dos mutaciones lo dejaban verde.

También se corrigió el encuadre de «la exposición no es nueva»: `pnpm cli:test` se concede POR LANZAMIENTO y solo si esa tarea lo declaró; estas dos son PERMANENTES en todo lanzamiento frontier.

## README

Afirmaba en dos sitios que el carril no concede ningún runner `node` ni de script `pnpm`, y una de esas frases era la que justificaba que `Edit`/`Write` sobre `scripts/**` fuese seguro. Corregidas ambas, más el bloque `As shipped` y tres recuentos (44 reglas cargadas, 30 denegadas, 14 cubiertas).

## Verificación

- `pnpm test:backlog`: 1296/1296.
- Espejo del packager regenerado, idéntico a las fuentes.
- Prettier: no aplica, `scripts/` está fuera de `PRETTIER_WORKSPACES`.
- CI: los cinco checks en verde.

## Proceso

Dos revisiones en contexto fresco antes del commit — seguridad y tier — más una escalada del escritor que paró el trabajo ante dos contradicciones con invariantes documentados. Entre todo, ocho hallazgos corregidos en tres rondas.
<!-- SECTION:FINAL_SUMMARY:END -->
