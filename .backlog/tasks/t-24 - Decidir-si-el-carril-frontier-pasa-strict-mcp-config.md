---
id: T-24
title: Decidir si el carril frontier pasa --strict-mcp-config
status: In Progress
assignee: []
created_date: '2026-09-09 10:48'
updated_date: '2026-09-09 12:04'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
priority: low
type: chore
ordinal: 32000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Al retirar Engram (T-23) se descubrio que el carril frontier carga los servidores MCP por un motivo que ya no existe.

Medido por el revisor de T-23: tras la retirada, `scripts/backlog/lanes/frontier.settings.json` no concede NINGUNA regla `mcp__*`. El lanzamiento pasa `--permission-mode dontAsk`, bajo el cual una herramienta sin regla allow queda denegada (documentado en scripts/backlog/README.md:317 y :374). Ademas, `frontier-worker-addendum.md:75` le dice al worker que `worker-edit.ts --view` es su UNICA lectura del tablero.

Consecuencia: el worker frontier paga el prefill de 152 herramientas MCP (medido, README.md:659) por servidores cuyas herramientas tiene denegadas. Las cinco concesiones `mem_*` de Engram eran el unico motivo real de no pasar `--strict-mcp-config`.

DECISION PENDIENTE DEL DESARROLLADOR, no la tome la IA:
(a) Pasar `--strict-mcp-config` en el carril frontier, como ya hacen el carril local (launch.ts:735) y el revisor (reviewer.ts:95). Ahorra el prefill. Riesgo: si en el futuro se quiere conceder una herramienta MCP al worker frontier habra que revertirlo.
(b) Mantener el comportamiento a proposito, para que los servidores MCP de plugins sigan disponibles ante una concesion futura. Entonces el comentario debe decir ESO, y el test debe afirmar ese motivo.

T-23 dejo el comportamiento intacto y el comentario reescrito para no afirmar nada falso. Esta tarea solo se ejecuta despues de que el desarrollador elija (a) o (b).

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/launch.ts
- scripts/backlog/launch.test.ts
- scripts/backlog/README.md
- packages/cli/src/templates/monorepo/** (espejo: regenerar con node scripts/packager/monorepo.mjs, NUNCA a mano)
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El desarrollador ha elegido explicitamente la opcion (a) o la (b)
- [ ] #2 El comentario de launch.ts y el nombre del test afirman el motivo real elegido, verificable contra el codigo
- [ ] #3 Si se elige (a): el espejo del CLI esta regenerado con el packager y pnpm test:backlog pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
