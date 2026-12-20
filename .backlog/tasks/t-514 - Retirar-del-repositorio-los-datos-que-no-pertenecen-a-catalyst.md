---
id: T-514
title: Retirar del repositorio los datos que no pertenecen a catalyst
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-20T09:55:24Z'
updated_date: '2026-12-20T18:08:40Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
priority: high
type: chore
ordinal: 386001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el árbol versionado contiene documentos, nombres y valores de proyectos que consumen catalyst. No son necesarios para el framework y el repositorio es público.

Hecho cuando: el árbol no contiene documentos ni identificadores de esos proyectos, y los tests usan datos ficticios.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- .backlog/
- .github/workflows/
- backend/src/@app/
- blueprint/
- frontend/src/
- openspec/
- packages/cli/
- scripts/packager/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El árbol versionado no contiene documentos ni nombres de proyectos consumidores
- [ ] #2 Los tests usan identificadores fiscales y nombres ficticios y pasan
- [ ] #3 Ningún workflow apunta a un entorno de otro proyecto
- [ ] #4 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
