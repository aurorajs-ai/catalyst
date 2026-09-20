---
id: T-174
title: 'Migrar backend, core-back y generador a NestJS 12 con ESM, Vitest y oxlint'
status: Done
assignee: []
created_date: '2026-09-19 17:22'
updated_date: '2026-09-20 17:27'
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
- [x] #1 backend y core-back declaran type module y compilan sobre NestJS 12 y TypeScript 6 con nest build y tsc
- [x] #2 La aplicación arranca y la suite e2e pasa contra la base de datos de desarrollo
- [x] #3 Las suites unitarias de backend (línea base 243 suites) y de core-back (línea base 61 suites) pasan con Vitest, y Jest y ts-jest no figuran en ningún package.json de ambos
- [x] #4 Ningún import relativo ni por alias queda sin extensión explícita en backend/src, backend/test y packages/core-back/src
- [x] #5 Desaparecen el eval de main.ts, los require diferidos de las pruebas e2e y los moduleNameMapper de uuid y mime
- [x] #6 oxlint sustituye a ESLint en backend y core-back, y HR-BRIDGES-002 sigue detectando un import cruzado entre BC sembrado a propósito
- [x] #7 Un módulo regenerado con catalyst generate compila sin ediciones a mano, y pnpm cli:test pasa
- [x] #8 core-back queda preparado como 4.0.0 solo ESM
- [x] #9 Las skills que citan Jest y el Test command por defecto del despachador reflejan Vitest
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
Evidencia de los criterios de aceptación, medida el 2026-09-20 sobre el commit e35721d25 de la rama task/T-174. El bloque completo de 20 comprobaciones está en openspec/changes/migrate-backend-to-nestjs-12-esm/evidence.md.

1. type module y compilación: backend y core-back declaran type module; pnpm core:build y pnpm --filter aurora-back build terminan con 0 errores sobre NestJS 12.0.3 y TypeScript 6.
2. Arranque y e2e: node dist/src/main.js llega a Nest application successfully started sin ningún indicador experimental, las migraciones quedan al día y GET /api/health responde 200. e2e: 20 de 21 ficheros y 229 de 232 pruebas, 0 fallos. La línea base en NestJS 11 era 17 de 21 y 211 de 232.
3. Vitest: backend 244 ficheros y 2157 pruebas; core-back 61 ficheros y 1012 pruebas. Ni jest ni ts-jest figuran en ninguno de los dos package.json.
4. Imports explícitos: pnpm esm:specifiers con --check sale con código 0 sobre backend/src, backend/test, backend/scripts y packages/core-back/src.
5. Apaños retirados: main.ts ya no tiene eval; ni backend/src ni backend/test ni core-back/src contienen require, __dirname ni moduleNameMapper. Los dobles de uuid y mime se borraron porque ninguna suite los necesitaba.
6. oxlint y HR-BRIDGES-002: los dos scripts lint invocan oxlint y no existe ningún eslint.config.mjs. Un import cruzado entre contextos sembrado por alias queda marcado por boundaries(dependencies). pnpm back:lint sale con código 1 por 59 errores no-unused-vars, el 100 % dentro de los 18 andamios de additionalApis sin implementar, que ya fallaban en main con ESLint; los recoge T-175.
7. Generador: pnpm cli:test da 2991 pruebas y 0 fallos. Las sondas de regeneración sobre iam/tag, common/country, iam/role, o-auth/access-token y tres módulos de tools dieron ficheros idénticos byte a byte y compilación limpia sin ediciones a mano.
8. core-back solo ESM: exports sin condición require, version 3.0.0 en la rama y fijación ^4.0.0 en el andamiaje. La 4.0.0 la produce pnpm release:core-back con major tras el merge, y el CLI se publica después.
9. Skills y Test command: ninguna skill ni CLAUDE.md cita Jest; worker-system-prompt.md nombra Vitest; el Test command por defecto sigue siendo pnpm --filter aurora-back test.

## Registro de ejecución

- **Modo:** supervisada — toca `packages/core-back/`, los `package.json` y `.claude/`, que ningún carril del despachador puede escribir
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 5 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 15 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #270
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-20 17:27
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
