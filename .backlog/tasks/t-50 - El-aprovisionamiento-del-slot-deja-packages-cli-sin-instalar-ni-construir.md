---
id: T-50
title: El aprovisionamiento del slot deja packages/cli sin instalar ni construir
status: In Progress
assignee: []
created_date: '2026-09-10 10:27'
updated_date: '2026-09-10 11:23'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-46
  - T-48
  - T-49
priority: high
type: bug
ordinal: 55000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El aprovisionamiento de un slot deja `packages/cli` sin dependencias y sin `dist`, así que un worker despachado no puede ejecutar el generador. Cualquier tarea que regenere un módulo se bloquea, y borrar el slot para recrearlo no cambia nada: nace igual.

Medido 2026-09-10:

- `provisionSlot` (`slots.ts:577-593`) corre `git worktree add --detach origin/main`, luego `bash scripts/worktree-link.sh`, luego `pnpm install` en la RAÍZ del slot. Nada más.
- `packages/cli` no es miembro del workspace a propósito (root `CLAUDE.md`, D8), así que ese install de la raíz no lo alcanza.
- Estado real de los dos slots existentes: `packages/cli/node_modules` NO, `packages/cli/dist` NO, en `dispatch-a` y en `dispatch-b`.

Consecuencia: `pnpm cli:build` no compila (sin dependencias) y `node packages/cli/bin/run.js` no arranca (sin `dist`), aunque la PR #133 conceda ambas reglas al carril frontier. T-46 gastó sus tres intentos contra esto, con tres diagnósticos distintos y ninguno acertado.

El aprovisionamiento es el sitio CORRECTO para esto: lo ejecuta el despachador desde el checkout principal, no el worker dentro de su caja. Por eso T-48 negó `pnpm --dir packages/cli install` al worker — esa decisión sigue en pie, y esta tarea es su otra mitad.

Dos detalles a resolver, no decididos:

1. El disparador. Hoy `needsInstall` sale de un hash del lockfile de la raíz. `packages/cli` tiene el suyo propio, así que hay que decidir si el hash lo cubre también o si el install y el build del CLI corren siempre que corra el install de la raíz.
2. El coste. Construir el CLI alarga el aprovisionamiento de cada slot. Medir cuánto antes de dar por bueno el enfoque.

Efecto lateral conocido, no bloqueante: esto hace que `packages/cli/dist` exista en el slot, que es la superficie que T-49 registra como invisible al cierre. No es exposición nueva: el worker ya puede construirlo por su cuenta con la regla que la #133 concede.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/slots.ts
- scripts/backlog/slots.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Provisioning installs packages/cli dependencies when the CLI lockfile changed or packages/cli/node_modules is missing
- [ ] #2 Provisioning never runs pnpm cli:build: the worker builds the CLI in its own slot, after checkout, with the rule PR 133 grants it
- [ ] #3 The CLI install runs AFTER prepareSlot resets, cleans and checks out, so the dispatcher only executes a git-restored tree
- [ ] #4 A repo with no packages/cli skips the CLI step entirely, and the root lockfile hash is still computed so the root install keeps running
- [ ] #5 The trigger decision itself is testable and tested: inverting it turns the suite red
- [ ] #6 The added provisioning cost is measured and recorded with its date and method
- [ ] #7 The README records that the first acquisition of each slot after this lands always fires, once, and self-corrects
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
