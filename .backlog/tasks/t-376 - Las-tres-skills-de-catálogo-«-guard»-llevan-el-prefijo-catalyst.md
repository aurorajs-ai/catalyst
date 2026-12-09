---
id: T-376
title: Las tres skills de catálogo «-guard» llevan el prefijo catalyst-
status: Done
assignee: []
created_date: '2026-11-08T17:42:00Z'
updated_date: '2026-11-08T21:09:00Z'
labels:
  - tier:minor
  - lane:local
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
priority: low
type: chore
ordinal: 248001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las skills processes-guard, business-rules-guard y harness-rules-guard vienen de catalyst, pero su nombre no lo dice; el resto de skills propias usan el prefijo catalyst-.

Evidencia: decidido en la sesión de exploración de T-371 (2026-11-08). 21 ficheros nombran processes-guard (skill, comandos /processes:*, openspec/config.yaml, docs/processes/, una rule y sus copias en packages/cli/src/templates/monorepo/); business-rules-guard y harness-rules-guard siguen el mismo patrón.

Hecho cuando: las tres skills se llaman catalyst-processes-guard, catalyst-business-rules-guard y catalyst-harness-rules-guard, ninguna referencia viva usa el nombre antiguo (los changes archivados no se tocan) y REGISTRY.md está regenerado.

Test command: rg -uu --glob '!**/archive/**' --glob '!**/node_modules/**' -e 'processes-guard|business-rules-guard|harness-rules-guard' | rg -v 'catalyst-(processes|business-rules|harness-rules)-guard'

Files to touch:
- .claude/skills/processes-guard/
- .claude/skills/business-rules-guard/
- .claude/skills/harness-rules-guard/
- .claude/skills/REGISTRY.md
- .claude/commands/
- .claude/rules/
- CLAUDE.md
- openspec/config.yaml
- docs/
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Las tres skills se llaman con el prefijo catalyst- en el repo y en las plantillas de la CLI
- [x] #2 Ninguna referencia fuera de changes archivados usa los nombres antiguos
- [x] #3 REGISTRY.md regenerado con catalyst-update-skill-registry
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
Evidencia (commit 76f87eb1e en task/T-376):
- AC1: git mv de las tres carpetas en .claude/skills/; publish.mjs reproduce catalyst-*-guard en packages/cli/src/templates/monorepo/.claude/skills/.
- AC2: el comando de la tarea solo devuelve tareas Done (T-186, T-350, T-353..T-374) y la propia T-376: registro histórico, igual que los changes archivados. Fuera de .backlog/tasks: 0 líneas.
- AC3: REGISTRY.md regenerado con catalyst-update-skill-registry: 44 entradas = 44 SKILL.md (20+12+11+1), filas de Aurora Domain en orden alfabético. Pie de CLAUDE.md y skills-triggers-index.json regenerados con generate-skills-index.ts.
- Pruebas: los 11 scripts de tooling-tests.yml en verde (test:backlog 1565, test:hooks 222, test:skills-index 21...), br:validate y processes:validate OK, test:packager 509/0, cli:test 5070 passing.
- Prettier: los ficheros tocados (.claude/, docs/, openspec/, scripts/) quedan fuera de los workspaces con Prettier; barrels sin cambio.

PR: https://github.com/avvale/aurora-catalyst/pull/664

## Registro de ejecución

- **Modo:** supervisada — toca .claude/ y el espejo del packager, que el despachador rechaza en los dos carriles
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #664
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-08T21:09:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
