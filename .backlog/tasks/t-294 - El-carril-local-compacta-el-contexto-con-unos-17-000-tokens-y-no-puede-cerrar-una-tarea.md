---
id: T-294
title: >-
  El carril local compacta el contexto con unos 17 000 tokens y no puede cerrar
  una tarea
status: In Progress
assignee: []
created_date: '2026-10-19 10:38'
updated_date: '2026-10-19 12:09'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-292
  - T-61
priority: medium
type: bug
ordinal: 165001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un trabajador del carril local compacta el contexto mucho antes del límite declarado. En una tarea de un solo fichero el contexto se llena en menos de 3 turnos después de cada compactación, y Claude Code termina la sesión antes del informe final.
Evidencia: `.backlog/.dispatch/T-292/intento-2` (2026-10-19): 4 compactaciones con `pre_tokens` entre 15 908 y 22 230, y el mensaje `Autocompact is thrashing`. El carril declara `CLAUDE_CODE_MAX_CONTEXT_TOKENS: 48896` (T-61: 80 896 cargados menos 32 000 de `max_tokens`). Hipótesis sin medir: Claude Code resta otra vez la reserva de salida y su margen. LM Studio carga ahora el modelo con 262 144 tokens.
Hecho cuando: el umbral real de compactación del carril está medido y el valor declarado deja trabajar a un intento de un solo fichero sin compactaciones en cadena.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/lanes/local.settings.json
- scripts/backlog/launch.test.ts
- packages/cli/src/templates/monorepo/scripts/backlog/lanes/local.settings.json
- packages/cli/src/templates/monorepo/scripts/backlog/launch.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Está medido cómo Claude Code calcula el umbral de compactación a partir de CLAUDE_CODE_MAX_CONTEXT_TOKENS, con la evidencia anotada en la tarea
- [ ] #2 El valor declarado en local.settings.json sale de esa medida y del contexto que LM Studio carga, con la derivación anotada
- [ ] #3 launch.test.ts fija el valor nuevo y pnpm test:backlog pasa
- [ ] #4 La copia de la plantilla del CLI es igual que el fichero del repositorio
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
