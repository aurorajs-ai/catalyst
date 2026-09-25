---
id: T-198
title: Puertos propios de backend y frontend en cada worktree
status: In Progress
assignee: []
created_date: '2026-09-25 07:46'
updated_date: '2026-09-25 07:46'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
dependencies: []
priority: medium
type: enhancement
ordinal: 73001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dos worktrees con pnpm dev usan los mismos puertos (9080 y 4200) y el segundo arranque falla con el puerto ocupado.

Evidencia: backend/src/main.ts:116 lee APP_PORT del backend/.env, que worktree-link.sh enlaza al del checkout principal; frontend/package.json start:local fija --port 4200; frontend/src/environments/environment.local.ts fija http://localhost:9080.

Hecho cuando: cada worktree arranca con pnpm dev en su propio par de puertos, y su frontend llama a su backend.

Test command: pnpm test:dev-ports

Files to touch:
- scripts/dev-ports.ts
- scripts/dev.ts
- package.json
- frontend/package.json
- frontend/angular.json
- frontend/src/environments/environment.local.ts
- frontend/src/environments/environment.type.ts
- CLAUDE.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El checkout principal arranca con pnpm dev en 9080 (backend) y 4200 (frontend), como hoy
- [ ] #2 Un worktree arranca con pnpm dev en un par de puertos distinto, estable para la misma ruta del worktree
- [ ] #3 El frontend de un worktree llama por GraphQL y REST al backend de ese mismo worktree
- [ ] #4 El backend de un worktree acepta por CORS el origen de su frontend y redirige el login a su frontend
- [ ] #5 El cálculo de puertos tiene tests que fallan si se rompe la regla principal=base / worktree=desplazamiento estable
- [ ] #6 La sección del Worktree Gate de CLAUDE.md documenta los puertos de cada worktree
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
