---
id: T-504
title: >-
  Eliminar las vulnerabilidades altas y críticas de las dependencias de
  desarrollo
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-18T08:27:09Z'
updated_date: '2026-12-19T08:53:59Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:ci
dependencies: []
references:
  - https://github.com/aurorajs-ai/catalyst/pull/876
priority: medium
type: chore
ordinal: 377001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las dependencias de desarrollo tienen 77 altas y 4 críticas en la raíz, y 6 altas y 2 críticas en packages/cli. Se ejecutan en las máquinas del equipo y en los runners de CI.

Evidencia: `pnpm audit` medido en T-479 (PR #876). Origen principal: `@spartan-ng/cli` (Nx y sus servidores de desarrollo). Resto: concurrently (shell-quote), eslint-plugin-boundaries (handlebars), @graphql-codegen/cli, vitest (immutable), cz-conventional-changelog, sharp (dev de core-back); en el CLI, oclif y shx (cross-spawn) y typedoc (markdown-it).

Hecho cuando: `pnpm audit --audit-level high` sale con 0 en la raíz y en packages/cli, o cada alerta restante queda justificada.

Test command: pnpm --filter aurora-front test

Files to touch:
- package.json
- pnpm-lock.yaml
- frontend/package.json
- backend/package.json
- mobile/package.json
- packages/cli/package.json
- packages/cli/pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm audit --audit-level high sale con 0 en la raíz o cada alerta restante queda justificada
- [ ] #2 pnpm audit --audit-level high sale con 0 en packages/cli o cada alerta restante queda justificada
- [ ] #3 Decidido con el equipo si @spartan-ng/cli sigue instalado o se ejecuta con pnpm dlx
- [ ] #4 El gate dependency-audit pasa a auditar también las dependencias de desarrollo, si quedan a 0
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
