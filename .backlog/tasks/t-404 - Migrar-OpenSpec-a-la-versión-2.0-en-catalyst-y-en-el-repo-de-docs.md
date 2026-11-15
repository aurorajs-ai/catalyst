---
id: T-404
title: Migrar OpenSpec a la versión 2.0 en catalyst y en el repo de docs
status: In Progress
assignee: []
created_date: '2026-11-15T10:39:00Z'
updated_date: '2026-11-15T21:47:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:harness
dependencies: []
priority: medium
type: chore
ordinal: 276001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: OpenSpec 2.0.0 (11-11-2026) elimina los comandos /opsx:* y mueve las skills a .agents/skills/ con enlaces en .claude/skills/. Seguimos en 1.11.0, y el harness, la plantilla de scaffolds y el repo de docs nombran /opsx:* en sus reglas.
Evidencia: notas de v2.0.0 (gh release view v2.0.0 -R Fission-AI/OpenSpec). Prueba con 2.0 sobre una copia: config.yaml se lee igual (rules.tasks incluido), validate verde en 223 specs, archive y formato de specs sin cambios; openspec update --dry-run borra los 5 .claude/commands/opsx/*.md. Riesgos sin medir: (1) la guía de tareas de 2.0 («sin grupo final de tests/docs», «## Workflow follow-up») frente a nuestras reglas de verificación final y de documentación post-archive; (2) el packager copia .claude/** pero no .agents/, posibles enlaces rotos en scaffolds.
Hecho cuando: catalyst y docs están en 2.0, ninguna regla ni página nombra /opsx:*, y los dos riesgos están medidos y resueltos.

Test command: pnpm test:packager

Files to touch:
- .agents/skills/
- .claude/commands/opsx/
- .claude/skills/
- CLAUDE.md
- openspec/config.yaml
- .claude/hooks/check-required-setup.ts
- scripts/backlog/prompt.ts
- scripts/packager/
- packages/cli/src/templates/monorepo/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 OpenSpec 2.0 instalado en global y openspec update aplicado en catalyst y en el repo de docs
- [ ] #2 Medido con un change real cómo encaja la guía de tareas de 2.0 con nuestras reglas de verificación final y de documentación post-archive; el resultado queda en config.yaml
- [ ] #3 Medido el packager tras el update: los scaffolds reciben skills válidas, sin enlaces rotos
- [ ] #4 Ningún CLAUDE.md, skill, hook, script ni plantilla de scaffold nombra /opsx:*
- [ ] #5 Repo de docs: catalyst-docs-from-spec, README, CLAUDE.md y las 6 páginas (ES y EN) sin /opsx:*
- [ ] #6 REGISTRY.md regenerado con catalyst-update-skill-registry
- [ ] #7 Procesos y reglas de negocio de `harness` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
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
Paquete (5.3): hipótesis D6 confirmada, packager sin cambios (skills como ficheros regulares, sin enlaces simbólicos ni .agents/ en el espejo; commands/opsx eliminado; test:packager 513/0).

Revisión de procesos y reglas (7.1): /processes:check → sin cambios; /business-rules:check → sin cambios (0 reglas impactadas; el diff no toca ningún BC).
<!-- SECTION:NOTES:END -->
