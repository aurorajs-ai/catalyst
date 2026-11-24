---
id: T-350
title: >-
  Catálogo de procesos por bounded context (processes.yaml) mantenido en todas
  las vías
status: Done
assignee: []
created_date: '2026-11-01T19:13:00Z'
updated_date: '2026-11-02T08:15:00Z'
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
- blueprint/tools/processes.yaml, blueprint/tools/CONTEXT.md, blueprint/tools/manual/
- blueprint/iam/processes.yaml, blueprint/iam/CONTEXT.md, blueprint/iam/manual/
- package.json

Allowed new artifacts: blueprint/<bc>/processes.yaml, skill processes-guard, comandos /processes:check y /processes:document, regla .claude/rules/route-processes.md, scripts/processes/ (validador), docs/processes/README.md — aprobados por el owner en la exploración del 2026-11-01 (design.md D10).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 pnpm processes:validate valida esquema, ids únicos por BC, pantallas de la navegación y reglas del índice no derogadas, y corre en CI junto a br:validate
- [x] #2 El dosier del manual incluye los procesos del BC y manual:compile falla si un proceso active no tiene su marcador <!-- process: <id> --> en cada idioma del manual
- [x] #3 Existen la skill processes-guard, /processes:check, /processes:document y la regla por ruta, registrados en REGISTRY.md y distribuidos en las plantillas del CLI
- [x] #4 Una tarea con bc:<bc> se crea con el criterio de revisión de procesos y reglas, y blueprint/*/processes.yaml está en HUMAN_REVIEW_PATHS
- [x] #5 openspec/config.yaml exige la sección ## Processes affected en las propuestas
- [x] #6 tools e iam tienen processes.yaml validado, marcadores en su manual y CONTEXT.md sin Key Business Rules ni Main Flows
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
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

Evidencia de los criterios (PR #608, commit be5234da2):
#1 scripts/processes/validate.ts (27 tests, pnpm test:processes); paso en .github/workflows/business-rules-check.yml tras br:validate.
#2 scripts/manual/dossier.ts (processes) y assertProcessCoverage en scripts/manual/compile.ts (92 tests, pnpm test:manual); manual:compile también en CI.
#3 .claude/skills/processes-guard, .claude/commands/processes/{check,document}.md, .claude/rules/route-processes.md; REGISTRY.md; copia en packages/cli/src/templates/monorepo (pnpm test:packager 471).
#4 catalyst-backlog SKILL.md (criterio por etiqueta bc:); HUMAN_REVIEW_PATHS contiene '/processes.yaml' (el matcher es por subcadena; solo blueprint/<bc>/processes.yaml existe con ese nombre).
#5 openspec/config.yaml, regla de ## Processes affected (openspec instructions proposal la devuelve).
#6 blueprint/{tools,iam}/processes.yaml (processes:validate: 2 ficheros), marcadores en es y en, CONTEXT.md sin Key Business Rules ni Main Flows.
Verificación: conformidad 7.1 sin huecos; judgment-day APPROVED; code-review high corregido.

DoD: tests test:processes 27, test:manual 92, test:backlog 1565, test:packager 471 en verde. Prettier/barrels: el diff no toca backend/ ni frontend/; scripts/ y blueprint/ quedan fuera de Prettier; los dos ficheros de packages/cli ya fallaban Prettier en main. Promoción de reglas en 1709063d6.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-01T20:25:00Z

---

PR mergeado: tarea completada.

---

created: 2026-11-02T08:15:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
