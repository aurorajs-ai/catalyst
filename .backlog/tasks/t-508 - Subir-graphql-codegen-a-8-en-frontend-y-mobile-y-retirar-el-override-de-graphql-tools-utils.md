---
id: T-508
title: >-
  Subir @graphql-codegen a 8 en frontend y mobile y retirar el override de
  @graphql-tools/utils
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-19T09:53:02Z'
updated_date: '2026-12-19T09:56:13Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:frontend
dependencies:
  - T-504
references:
  - https://github.com/aurorajs-ai/catalyst/pull/901
priority: medium
type: chore
ordinal: 380001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: frontend y mobile usan @graphql-codegen 6 (cli) y 5 (plugins typescript), que resuelven @graphql-tools/utils 11, con dos alertas altas. T-504 las tapó con un override en pnpm-workspace.yaml; el override debe desaparecer con la migración.

Evidencia: medido en T-504 (PR #901) al subir a cli ^8.0.0, typescript ^7.0.2 y typescript-operations ^7.0.5: en frontend, graphql:types falla con «Syntax Error: Expected Name, found "}"» al cargar src/**/*.{graphql,widgets}.ts; en mobile genera, pero aurora.types.ts cambia de forma (Exact deja de exportarse y aparecen tipos de input nuevos).

Hecho cuando: los dos proyectos generan con codegen 8, compilan, y el override ya no existe.

Test command: pnpm --filter aurora-front test

Files to touch:
- frontend/package.json
- mobile/package.json
- pnpm-lock.yaml
- pnpm-workspace.yaml
- frontend/codegen.ts
- mobile/codegen.ts
- frontend/src/app/aurora.types.ts
- mobile/src/app/aurora.types.ts
- scripts/packager/monorepo.test.mjs
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm graphql:types genera sin errores en frontend y en mobile con @graphql-codegen 8
- [ ] #2 El diff de aurora.types.ts está revisado y frontend y mobile compilan
- [ ] #3 El override @graphql-tools/utils@<12.0.2 y su comentario ya no están en pnpm-workspace.yaml, y el test del packager no lo espera
- [ ] #4 pnpm audit --audit-level high sigue saliendo con 0 en la raíz
- [ ] #5 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
