---
id: T-236
title: >-
  El e2e de la máquina de estados de facturas de compra obtiene su token con el
  fixture compartido
status: Done
assignee: []
created_date: '2026-10-02 12:01'
updated_date: '2026-10-02 12:10'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
dependencies: []
priority: medium
type: bug
ordinal: 107001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts falla en main en su beforeAll con '"jwtid" must be a string', así que sus 8 tests se omiten. El spec firma su token con jwtSigner.signAccess({ aci }) (línea ~187), el claim set anterior.

Evidencia: medido 2026-10-02. El spec nació en 5438cb507 (2026-10-01) en paralelo a e0090f0fd (mismo día), que cambió IJwtSigner.signAccess a { sub, jti, clientId } y exige una fila persistida del access token (el guard la lee en cada petición). Otros 15 e2e obtienen su token con backend/test/acceptance/authentication/authentication-access-token.fixture.ts, que crea la fila y firma el claim set completo.

Test command: pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts

Files to touch:
- backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El spec obtiene su token con el fixture compartido authentication-access-token.fixture.ts y ya no llama a signAccess directamente
- [x] #2 Los 8 tests del spec se ejecutan y pasan contra la BD de desarrollo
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
## Registro de ejecución

- **Modo:** supervisada — tier:minor abierta a petición del humano y trabajada en la misma sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #391
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-02 12:04
---
Evidencia: #1 el spec importa createAccessTokenFixture / deleteAccessTokenFixtures de authentication-access-token.fixture.ts (líneas 31-34, 191 y 214) y ya no llama a signAccess. #2 `pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts` contra la BD de desarrollo: 1 fichero, 8/8 tests pasan. Prettier limpio y sin hallazgos del lint de barrels en el fichero. El espejo del CLI no contiene este spec.
---

created: 2026-10-02 12:04
---
PR abierto a main: https://github.com/avvale/aurora-catalyst/pull/391
---

created: 2026-10-02 12:10
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
