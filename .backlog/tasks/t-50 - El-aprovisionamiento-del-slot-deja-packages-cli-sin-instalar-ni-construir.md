---
id: T-50
title: El aprovisionamiento del slot deja packages/cli sin instalar ni construir
status: Done
assignee: []
created_date: '2026-09-10 10:27'
updated_date: '2026-09-10 13:25'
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
modified_files:
  - scripts/backlog/slots.ts
  - scripts/backlog/entry.ts
  - scripts/backlog/dispatch.ts
  - scripts/backlog/types.ts
  - scripts/backlog/README.md
  - .claude/skills/catalyst-backlog/frontier-worker-addendum.md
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
- [x] #1 Provisioning installs packages/cli dependencies when the CLI lockfile changed or packages/cli/node_modules is missing
- [x] #2 Provisioning never runs pnpm cli:build: the worker builds the CLI in its own slot, after checkout, with the rule PR 133 grants it
- [x] #3 The CLI install runs AFTER prepareSlot resets, cleans and checks out, so the dispatcher only executes a git-restored tree
- [x] #4 A repo with no packages/cli skips the CLI step entirely, and the root lockfile hash is still computed so the root install keeps running
- [x] #5 The trigger decision itself is testable and tested: inverting it turns the suite red
- [x] #6 The added provisioning cost is measured and recorded with its date and method
- [x] #7 The README records that the first acquisition of each slot after this lands always fires, once, and self-corrects
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
PR https://github.com/avvale/aurora-catalyst/pull/134, fusionada el 2026-09-10 13:24 UTC, merge commit `32005c06dfcaa7e03a29a1b55184873ee8d1c1c8`.

## Qué entrega

El aprovisionamiento del slot instala las dependencias de `packages/cli`; el worker construye. El despachador garantiza dependencias porque corre desde el checkout principal — es la otra mitad de T-48, que negó `install` al worker. Construir es del worker: ya tiene el permiso (PR #133), solo él sabe si su tarea necesita el generador, y construye las fuentes que acaba de checkoutear.

Gatillo del install: falta `packages/cli/node_modules`, o cambió el lockfile del CLI.

## Tres invariantes que el diseño tuvo que ganarse

**El paso corre después del `checkout`.** `provisionSlot` va antes del `reset --hard`/`clean -fd`/`checkout -B` de `prepareSlot`, y liberar un slot solo hace `checkout --detach`. Instalar ahí ejecutaría los lifecycle scripts del `packages/cli/package.json` del ocupante ANTERIOR — un manifiesto que el `deny` del carril no cubre, porque lleva la ruta desnuda `Edit(package.json)`. El paso vive ahora en `entry.ts`, tras el checkout y tras la guarda de `branch-in-use`.

**El `dist` heredado se borra.** `packages/cli/dist` está gitignorado y `git clean -fd` va sin `-x`, así que sobrevive al reciclado del slot: la tarea B habría generado con las plantillas de la tarea A, en silencio. El paso lo borra incondicionalmente. Un worker que ejecute el generador sin construir falla ruidosamente.

**El hash del CLI es suyo y se escribe cuando su install triunfa.** Un hash combinado con el de la raíz se persiste en el momento del éxito de la raíz, que no es el mismo: si el pase salía por `branch-in-use`, o el install del CLI lanzaba, el gatillo quedaba consumido sin usarse y el CLI se quedaba con dependencias viejas de forma permanente y silenciosa.

## Monorepo generado

Un proyecto generado consume el CLI publicado en npm — verificado: la plantilla no tiene directorio `packages/` ni declara el CLI. Sin `packages/cli` el paso se salta entero, y el hash de la raíz se sigue calculando: leer un lockfile inexistente devolvía `null`, y con `null` el `pnpm install` de la raíz dejaba de correr para siempre en todos los slots.

## Coste

`pnpm --dir packages/cli install`: 2,30 s y 3,41 s en dos ejecuciones (2026-09-10, `/usr/bin/time -p`; la variación es el caché del store de pnpm). Los ~8,2 s del build salen del aprovisionamiento y los paga la tarea que los necesita, dentro del worker.

## Verificación

- `pnpm test:backlog`: 1319/1319 (base 1296).
- Espejo del packager regenerado, idéntico en los cinco ficheros.
- Prettier: no aplica, `scripts/` está fuera de `PRETTIER_WORKSPACES`.
- CI: los cinco checks en verde.
- Cuatro mutaciones comprobadas, aplicadas y revertidas: invertir el gatillo (2 rojos), quitar el borrado de `dist` (2 rojos), quitar la llamada y su persistencia en `entry.ts` (3 rojos), moverla antes del checkout (2 rojos).

## Proceso

Tres rondas y dos revisiones adversariales en contexto fresco. Los dos fallos graves venían del diseño que dio el orquestador, no de la implementación: instalar antes de limpiar el slot, y plegar dos artefactos en un solo hash. La primera revisión forzó el rediseño; la segunda encontró que el hash combinado consumía su propio gatillo y que trasladar el build al worker no venía con el contrato que lo sostuviera — cero menciones de `cli:build` en el prompt del worker, medido.

El informe final del sub-agente llegó sin las dos líneas del contrato de delegación, así que el orquestador verificó a mano el orden de persistencia, el borrado incondicional, el espejo y las cuatro mutaciones en vez de aceptar lo reportado.
<!-- SECTION:FINAL_SUMMARY:END -->
