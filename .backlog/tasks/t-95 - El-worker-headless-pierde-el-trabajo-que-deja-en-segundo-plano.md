---
id: T-95
title: El worker headless pierde el trabajo que deja en segundo plano
status: In Progress
assignee: []
created_date: '2026-09-15 20:05'
updated_date: '2026-09-15 20:07'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
dependencies: []
references:
  - T-86
priority: high
type: bug
ordinal: 85000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un worker headless lanza un agente o un comando en segundo plano y termina su turno para esperar el aviso. En modo headless el fin del turno cierra la sesión y mata ese trabajo, así que el intento se pierde entero.

Evidencia: cuatro intentos con `"status":"killed"` en `stream.jsonl` justo después de un turno que dice que espera: `.backlog/.dispatch/T-86/intento-1` (bloqueo ac-check-failed con la rama vacía), `T-88/intento-2`, `T-54/intento-3` y `T-6.1/intento-1`. Ni `launch.ts` ni `frontier-worker-addendum.md` lo impiden. Candidato sin medir: `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS` en el `env` del carril.

Hecho cuando: el trabajo que un worker delega en segundo plano llega a su fin antes de que la sesión headless termine, o el worker no puede delegarlo así.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes/frontier.settings.json
- scripts/backlog/lanes/local.settings.json
- scripts/backlog/launch.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Queda escrita la medición de qué mecanismo mantiene vivo o impide el trabajo en segundo plano en una sesión headless
- [ ] #2 Un worker que lanza un agente en segundo plano no pierde su resultado cuando termina el turno
- [ ] #3 Un worker que lanza un comando Bash en segundo plano no pierde su resultado cuando termina el turno
- [ ] #4 Un test de launch fija el mecanismo elegido en los dos carriles
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
