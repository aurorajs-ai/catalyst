---
id: T-25
title: Decirle al worker frontier que no dispone del MCP de Backlog
status: In Progress
assignee: []
created_date: '2026-09-09 12:24'
updated_date: '2026-09-09 13:08'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
priority: low
type: chore
ordinal: 500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Detectado por el revisor de T-24. El bloque generado de `CLAUDE.md` (lineas ~326-354) le dice a TODO agente que lea el fichero: "This project uses Backlog.md MCP for all task and project management activities... You MUST read the overview resource", y nombra `backlog://workflow/overview` y `backlog.get_backlog_instructions()`.

El worker frontier lee `CLAUDE.md` — su propio anexo lo dice: "The project CLAUDE.md and every skill it points at still apply". Pero desde T-24 no carga ningun servidor MCP, asi que esos dos manejadores no existen para el.

No lo introdujo T-24: antes tampoco podia usarlos, estaban denegados por omision bajo `--permission-mode dontAsk` (README.md:317 y :374). T-24 solo convierte "cargado y rechazado" en "ausente". El coste real es que el worker gasta turnos intentando algo imposible, o escala una duda que no lo es.

El carril local ya lo resuelve: `worker-system-prompt.md:6` le dice explicitamente "no MCP server loads for you". El anexo del carril frontier no dice nada equivalente.

Opcion mas probable: anadir a `frontier-worker-addendum.md` una linea que anule el bloque de Backlog MCP del CLAUDE.md, igual que ya anula la lectura del tablero indicando que `worker-edit.ts --view` es su unica lectura. Sin tocar el bloque generado de CLAUDE.md, que sirve a las sesiones interactivas donde el MCP si carga.

Test command: pnpm test:backlog

Files to touch:
- .claude/skills/catalyst-backlog/frontier-worker-addendum.md
- packages/cli/src/templates/monorepo/** (espejo: regenerar con node scripts/packager/monorepo.mjs, NUNCA a mano)
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El anexo del carril frontier anula explicitamente el bloque de Backlog MCP del CLAUDE.md
- [ ] #2 El bloque generado de CLAUDE.md queda intacto: sigue siendo cierto para sesiones interactivas
- [ ] #3 El espejo del CLI esta regenerado con el packager
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
