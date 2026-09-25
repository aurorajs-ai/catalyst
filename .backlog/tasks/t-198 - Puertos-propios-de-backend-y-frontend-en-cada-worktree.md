---
id: T-198
title: Puertos propios de backend y frontend en cada worktree
status: Done
assignee: []
created_date: '2026-09-25 07:46'
updated_date: '2026-09-25 08:32'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/319'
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
- [x] #1 El checkout principal arranca con pnpm dev en 9080 (backend) y 4200 (frontend), como hoy
- [x] #2 Un worktree arranca con pnpm dev en un par de puertos distinto, estable para la misma ruta del worktree
- [x] #3 El frontend de un worktree llama por GraphQL y REST al backend de ese mismo worktree
- [x] #4 El backend de un worktree acepta por CORS el origen de su frontend y redirige el login a su frontend
- [x] #5 El cálculo de puertos tiene tests que fallan si se rompe la regla principal=base / worktree=desplazamiento estable
- [x] #6 La sección del Worktree Gate de CLAUDE.md documenta los puertos de cada worktree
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
Evidencia de criterios: AC1 scripts/dev.ts deja process.env y pnpm front:dev intactos en el checkout principal. AC2 y AC5 pnpm test:dev-ports 10 de 10, con dos tests que fallaron al romper la logica a proposito. AC3 bundle servido en 4245 contiene localhost:9125. AC4 APP_CORS_ORIGIN y URLs del frontend inyectadas en el worktree, health 200 en 9125. AC6 CLAUDE.md, Worktree Gate. pnpm test:packager 264 de 264. Revision: juez ciego + code-review medium, 5 hallazgos corregidos, rejuicio APPROVED.

Barrels lint: 55 avisos previos en main, ninguno en ficheros de este cambio. Prettier limpio en los ficheros tocados.

## Registro de ejecución

- **Modo:** supervisada — toca `package.json` y `scripts/packager/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** PR abierto
- **Rondas de corrección:** 1 — revisor: judgment-day (un juez) + code-review medium
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: decisión de diseño
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #319
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-25 08:32
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
