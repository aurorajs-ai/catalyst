---
id: T-330
title: Corregir los errores de tipos de los tests del backend
status: Done
assignee: []
created_date: '2026-10-29T07:55:00Z'
updated_date: '2026-10-29T08:51:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:backend
dependencies: []
references:
  - T-324
priority: low
type: chore
ordinal: 202001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `tsc --noEmit -p backend/tsconfig.json` da 55 errores, todos en ficheros de test. El build (`tsconfig.build.json`) da 0 y Vitest no comprueba tipos, así que los tests pasan, pero el editor marca esos ficheros en rojo y los tipos de sus fixtures y mocks ya no coinciden con el código real.
Evidencia: medido el 2026-10-29 en la rama task/T-324 (el mismo número que main, medido en T-328). 38 errores TS2307 `Cannot find module 'supertest/types'` en los e2e; 17 errores en 8 specs unitarios: fixtures sin `isTab` (tools/custom-field-group), `useFactory` sobre `Provider` sin estrechar, número de argumentos distinto de la firma, tipo de mock de `redirect` y la propiedad `address` que ya no existe en `TokenIdentity`.
Hecho cuando: `tsc --noEmit -p backend/tsconfig.json` termina sin errores y las suites unitaria y e2e siguen en verde.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/test/
- backend/src/@api/o-auth/flows/controllers/o-auth-authorize.controller.spec.ts
- backend/src/@api/o-auth/flows/controllers/o-auth-logout.controller.spec.ts
- backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-sender-empty.service.spec.ts
- backend/src/@app/queue-manager/infrastructure/adapters/bull-board-queue-inspector.adapter.spec.ts
- backend/src/@app/tools/custom-field-group/application/create/tools-create-custom-field-group.handler.spec.ts
- backend/src/@app/tools/custom-field-group/application/create/tools-create-custom-field-groups.handler.spec.ts
- backend/src/@aurora/modules/authentication/infrastructure/factory/authentication-strategy.factory.spec.ts
- backend/src/@aurora/modules/mailbox/microsoft-365/microsoft-365-token-cache.spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 tsc --noEmit -p backend/tsconfig.json termina con 0 errores
- [x] #2 Los e2e importan los tipos de supertest desde una ruta que existe en la versión instalada
- [x] #3 Los fixtures y mocks de los 8 specs unitarios usan los tipos actuales, sin casts a any ni @ts-expect-error
- [x] #4 pnpm --filter aurora-back test y la suite e2e siguen en verde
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
Evidencia (2026-10-29, rama task/T-330, commit 86738449d):
- AC1: `npx tsc --noEmit -p tsconfig.json` desde backend/ → 0 errores. Main ya tenía 57, no 55: dos specs nuevos de tools/key-value (assert-no-secret-aggregation, mask-secret) también se corrigen.
- AC2: los 38 e2e usan `import type { App } from 'supertest/types.js'`. El backend es ESM con `moduleResolution: nodenext`; `@types/supertest/types.d.ts` existe y `supertest` no tiene mapa `exports`, así que el subpath necesita la extensión. `import type` se borra en tiempo de ejecución.
- AC3: sin `any` ni `@ts-expect-error`. Fixtures con `isTab: false`; servicio vacío tipado como su puerto; `Microsoft365Connection` en una variable; mock de `res` con la sobrecarga `redirect(url)`, la única que llaman los controladores. Única línea de producción: `authenticationStrategyProvider` pasa de `: Provider` a `satisfies FactoryProvider<IAuthenticationStrategy>` (mismo objeto en tiempo de ejecución); su spec pasa argumentos tipados y comprueba `secretOrKey` con `toMatchObject`.
- AC4: unitarios 578 ficheros / 6977 tests en verde. e2e completa (--maxWorkers=4): 780/784 en verde, 3 skipped, 1 fallo intermitente en supplier-document-tenant-scoping (400 en vez de 404 en paralelo contra la BD compartida); el spec solo: 28/28 en verde.
- DoD2: Prettier limpio en el diff; `hr:lint-barrels` sin infracciones en los ficheros del diff (las 30 que informa ya existen en main).
- Espejo del CLI regenerado (`node scripts/packager/publish.mjs`); `pnpm test:packager` 366/366.
- Verificación: juez ciego (judgment-day, un juez) → 1 WARNING (real), espejo sin regenerar: verificado y corregido. `/code-review medium` → 0 bugs; 3 sugerencias de limpieza sin incidente detrás, no aplicadas.

PR: https://github.com/avvale/aurora-catalyst/pull/565

## Registro de ejecución

- **Modo:** supervisada — el propietario la trabajó en sesión con /task T-330
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #565
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T08:51:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
