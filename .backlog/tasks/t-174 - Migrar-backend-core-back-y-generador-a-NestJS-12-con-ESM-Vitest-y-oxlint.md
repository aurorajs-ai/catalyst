---
id: T-174
title: 'Migrar backend, core-back y generador a NestJS 12 con ESM, Vitest y oxlint'
status: In Progress
assignee: []
created_date: '2026-09-19 17:22'
updated_date: '2026-09-19 17:22'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:framework'
dependencies: []
priority: high
type: chore
ordinal: 51001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el backend, core-back y el código que emite el generador son CommonJS + Jest + ESLint. NestJS 12 es solo ESM y su plantilla oficial es "type": "module" + Vitest + TypeScript 6 + oxlint. Seguir en CJS obliga a mantener apaños (eval en main.ts, require diferidos, sub-barrels por jose, --experimental-vm-modules).
Evidencia: mediciones del 2026-09-19 en sondas desechables y en un worktree real: todos los peers aceptan Nest 12; TS rechaza imports sin extensión (TS2307); moduleResolution bundler falla al arrancar; unos 11.400 especificadores por reescribir; Vitest 4.1.11 resuelve la inyección por constructor sin plugin; oxlint ejecuta eslint-plugin-boundaries.
Hecho cuando: backend, core-back y las plantillas del CLI siguen la plantilla ESM oficial de Nest 12, sin apaños, con todas las suites en verde.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/
- packages/core-back/
- packages/cli/
- scripts/backlog/
- .claude/skills/
- backend/.claude/skills/
- .github/workflows/
- pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 backend y core-back declaran type module y compilan sobre NestJS 12 y TypeScript 6 con nest build y tsc
- [ ] #2 La aplicación arranca y la suite e2e pasa contra la base de datos de desarrollo
- [ ] #3 Las suites unitarias de backend (línea base 243 suites) y de core-back (línea base 61 suites) pasan con Vitest, y Jest y ts-jest no figuran en ningún package.json de ambos
- [ ] #4 Ningún import relativo ni por alias queda sin extensión explícita en backend/src, backend/test y packages/core-back/src
- [ ] #5 Desaparecen el eval de main.ts, los require diferidos de las pruebas e2e y los moduleNameMapper de uuid y mime
- [ ] #6 oxlint sustituye a ESLint en backend y core-back, y HR-BRIDGES-002 sigue detectando un import cruzado entre BC sembrado a propósito
- [ ] #7 Un módulo regenerado con catalyst generate compila sin ediciones a mano, y pnpm cli:test pasa
- [ ] #8 core-back queda preparado como 4.0.0 solo ESM
- [ ] #9 Las skills que citan Jest y el Test command por defecto del despachador reflejan Vitest
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
