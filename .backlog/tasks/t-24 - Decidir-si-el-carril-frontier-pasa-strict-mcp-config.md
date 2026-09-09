---
id: T-24
title: Decidir si el carril frontier pasa --strict-mcp-config
status: Done
assignee: []
created_date: '2026-09-09 10:48'
updated_date: '2026-09-09 13:01'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/120'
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
- [x] #1 El desarrollador ha elegido explicitamente la opcion (a) o la (b)
- [x] #2 El comentario de launch.ts y el nombre del test afirman el motivo real elegido, verificable contra el codigo
- [x] #3 Si se elige (a): el espejo del CLI esta regenerado con el packager y pnpm test:backlog pasa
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
Decision del desarrollador: opcion (a), pasar --strict-mcp-config en el carril frontier. PR #120 fusionado (merge 93c2d4641). Medido antes y despues con claude -p sobre el evento system/init: sin la bandera 101 herramientas, 68 de ellas mcp__, con seis servidores declarados de los que solo cuatro aportaron herramientas (chrome-devtools 29, backlog 20, spartan-ng-mcp 14, angular-cli 5; context7 fallo y thesvg quedo pendiente); con la bandera 30 herramientas, 0 mcp__, ningun servidor. Las 26 reglas allow de frontier.settings.json no conceden ninguna herramienta mcp__, asi que esas 68 se cargaban solo para ser denegadas por omision bajo --permission-mode dontAsk. Las once reglas deny de los conectores personales se mantienen a proposito como defensa en profundidad; si la bandera tambien impediria que carguen queda marcado como NO VERIFICADO en el README, con el motivo (la sonda de T-24 corrio en un shell donde una fuente de autenticacion ya los tenia desactivados). TDD real: el test se invirtio primero y se vio fallar. Cobertura comprobada quitando la bandera: tres tests en rojo. Revision adversarial en contexto limpio reprodujo la sonda entera y encontro dos imprecisiones de prosa, corregidas. Derivada: T-25.
<!-- SECTION:FINAL_SUMMARY:END -->
