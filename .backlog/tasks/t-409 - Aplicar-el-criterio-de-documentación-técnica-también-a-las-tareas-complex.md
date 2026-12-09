---
id: T-409
title: Aplicar el criterio de documentación técnica también a las tareas complex
status: Done
assignee: []
created_date: '2026-11-16T08:39:00Z'
updated_date: '2026-11-16T09:11:00Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
priority: medium
type: chore
ordinal: 281001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el criterio «Documentación técnica revisada» solo se crea en tareas tier:medium. Una tarea complex que toca framework, harness, CLI o core no lo lleva: el archive pide el paso de docs, pero nada lo registra ni bloquea la PR.
Evidencia: .claude/skills/catalyst-backlog/SKILL.md:277 («a tier:medium task, on either path»). T-408 (complex, toca frontend/src/@aurora/) se creó el 16-11-2026 sin el criterio.
Hecho cuando: la regla cubre tier:medium y tier:complex, T-408 lleva el criterio y el espejo del packager está regenerado.

Test command: pnpm test:packager

Files to touch:
- .claude/skills/catalyst-backlog/SKILL.md
- packages/cli/src/templates/monorepo/.claude/skills/catalyst-backlog/SKILL.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 catalyst-backlog crea el criterio «Documentación técnica revisada» en tareas tier:medium y tier:complex que tocan framework, harness, CLI o core
- [x] #2 T-408 lleva el criterio «Documentación técnica revisada con catalyst-docs-from-spec — sin cambios | actualizada <PR de docs>»
- [x] #3 Espejo del packager regenerado con scripts/packager/publish.mjs
- [x] #4 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
## Evidencia de los criterios

- AC #1: `.claude/skills/catalyst-backlog/SKILL.md:277` — «a `tier:medium` or `tier:complex` task, on either path». PR #726.
- AC #2: T-408 lleva el criterio #15 «Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>».
- AC #3: `node scripts/packager/publish.mjs` OK; solo cambió `packages/cli/src/templates/monorepo/.claude/skills/catalyst-backlog/SKILL.md`.
- AC #4: sin cambios — `harness` no tiene `blueprint/harness/` (ni `processes.yaml` ni reglas de negocio).
- DoD #1: `pnpm test:packager` 514/514.
- DoD #2: el diff solo toca Markdown de skills, fuera de los workspaces con Prettier y sin barrels.
- REGISTRY.md: sin regenerar; el cambio es del cuerpo, no del frontmatter que alimenta el registro.

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised; sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #726
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-16T09:11:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
