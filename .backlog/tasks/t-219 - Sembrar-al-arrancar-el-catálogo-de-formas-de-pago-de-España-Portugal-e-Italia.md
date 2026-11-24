---
id: T-219
title: 'Sembrar al arrancar el catálogo de formas de pago de España, Portugal e Italia'
status: Done
assignee: []
created_date: '2026-09-29 09:12'
updated_date: '2026-09-29 09:41'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies:
  - T-216
priority: medium
type: feature
ordinal: 91001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una instalación nueva arranca con el catálogo payment-method vacío, y cada formulario de partner-payment-method obliga a crear antes sus formas de pago a mano.
Evidencia: backend/src/@app/business-partner-portal no tiene seeder de datos para payment-method; el catálogo fiscal ya se siembra así (FiscalCatalogSeeder). Lista de 17 formas aprobada en sesión el 2026-09-29.
Hecho cuando: un seeder de arranque crea las 17 formas de pago solo si la tabla está vacía, en una transacción, con ids literales fijos.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/

Files to touch:
- backend/src/@app/business-partner-portal/shared/services/
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- blueprint/business-partner-portal/CONTEXT.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un seeder de arranque de business-partner-portal crea las 17 formas de pago aprobadas (code, name, type, direction, isAccountNumberRequired, isRoutingInfoRequired, isRecurringSupported, sort, isActive true, description con el país en las locales)
- [x] #2 Solo siembra si no existe ninguna fila de payment-method (lectura limit 1); si existe alguna, no escribe nada y registra una línea de log
- [x] #3 Todas las escrituras van en una sola transacción de Drizzle; un fallo a mitad deja la tabla vacía
- [x] #4 Los ids son literales fijos uuidv5 de businessPartnerPortal.paymentMethod.<code> en el espacio de nombres 3eb6ecd7-2f06-4d41-934c-3f813c96982a; externalId queda vacío
- [x] #5 Tests unitarios del seeder y de los datos que fallarían si se rompe la puerta de tabla vacía, la transacción o la lista; CONTEXT.md documenta el catálogo por defecto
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
Evidencia (rama task/T-219): 1 seed.data.ts con 17 filas, 8 OUTGOING y 9 INCOMING, países en las descripciones de Confirming, RiBa y Multibanco; isActive true en el seeder. 2 seeder.ts lee limit 1 y sale con una línea de log si hay filas. 3 todas las escrituras dentro de db.transaction con el tx en repositoryOptions. 4 ids uuidv5 literales verificados en seed.data.spec.ts; sin externalId. 5 specs de seeder y datos; una mutación que quita campos del payload hace fallar el spec del seeder; CONTEXT.md con la sección del catálogo por defecto. Revisión: juez con un hallazgo de calidad de test arreglado en b0b6070b2; code-review medium sin hallazgos.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #352
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-29 09:41
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
