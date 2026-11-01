---
id: T-350
title: >-
  Catálogo de procesos por bounded context (processes.yaml) mantenido en todas
  las vías
status: In Progress
assignee: []
created_date: '2026-11-01T19:13:00Z'
updated_date: '2026-11-01T20:53:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
milestone: m-30
dependencies: []
documentation:
  - openspec/changes/add-bc-process-catalog/proposal.md
  - openspec/changes/add-bc-process-catalog/design.md
priority: medium
type: feature
ordinal: 221001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Los procesos de negocio (un objetivo del usuario que recorre varias pantallas) no tienen un sitio que describa el estado actual: nacen en el PRD y se quedan congelados, y el dosier del manual solo llega a los PRD citados por tareas. Medido el 2026-11-01: el dosier de tools y de iam no tenía PRD propio y la comprobación de cobertura de procesos salió vacía. El 62 % de las tareas va por path:direct y no actualiza specs. CONTEXT.md mezcla prosa de desarrollo con reglas repetidas y Main Flows a nivel de handler.

Change: openspec/changes/add-bc-process-catalog/ (proposal, design, specs, tasks).

Test command: pnpm test:processes && pnpm test:manual

Files to touch:
- openspec/changes/add-bc-process-catalog/
- scripts/processes/
- scripts/manual/dossier.ts
- scripts/manual/compile.ts
- scripts/backlog/guards.ts
- .claude/skills/processes-guard/
- .claude/commands/processes/
- .claude/rules/route-processes.md
- .claude/skills/catalyst-user-manual/
- .claude/commands/manual/
- .claude/skills/catalyst-backlog/SKILL.md
- .claude/skills/REGISTRY.md
- openspec/config.yaml
- docs/processes/README.md
- CLAUDE.md
- packages/cli/src/templates/monorepo/
- cliter/tools/processes.yaml, cliter/tools/CONTEXT.md, cliter/tools/manual/
- cliter/iam/processes.yaml, cliter/iam/CONTEXT.md, cliter/iam/manual/
- package.json

Allowed new artifacts: cliter/<bc>/processes.yaml, skill processes-guard, comandos /processes:check y /processes:document, regla .claude/rules/route-processes.md, scripts/processes/ (validador), docs/processes/README.md — aprobados por el owner en la exploración del 2026-11-01 (design.md D10).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm processes:validate valida esquema, ids únicos por BC, pantallas de la navegación y reglas del índice no derogadas, y corre en CI junto a br:validate
- [ ] #2 El dosier del manual incluye los procesos del BC y manual:compile falla si un proceso active no tiene su marcador <!-- process: <id> --> en cada idioma del manual
- [ ] #3 Existen la skill processes-guard, /processes:check, /processes:document y la regla por ruta, registrados en REGISTRY.md y distribuidos en las plantillas del CLI
- [ ] #4 Una tarea con bc:<bc> se crea con el criterio de revisión de procesos y reglas, y cliter/*/processes.yaml está en HUMAN_REVIEW_PATHS
- [ ] #5 openspec/config.yaml exige la sección ## Processes affected en las propuestas
- [ ] #6 tools e iam tienen processes.yaml validado, marcadores en su manual y CONTEXT.md sin Key Business Rules ni Main Flows
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #607
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-01T20:25:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
