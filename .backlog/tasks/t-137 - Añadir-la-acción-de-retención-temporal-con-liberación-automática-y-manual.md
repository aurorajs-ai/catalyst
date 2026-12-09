---
id: T-137
title: Añadir la acción de retención temporal con liberación automática y manual
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-10 21:03'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-17
dependencies:
  - T-134
  - T-141
  - T-132
  - T-135
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 15001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F8) retiene N días las facturas de ciertos proveedores antes del envío a SAP. Hace falta un job diferido que libere la factura al vencer el plazo, y una liberación manual.
Evidencia: PRD IAG7 F8 y estado Retenida de la sección 3.
Hecho cuando: la acción pone la factura en el estado de espera, un job la libera al vencer y un usuario puede liberarla antes; ambas liberaciones emiten el aviso retención liberada.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Los días de retención son un parámetro de la acción, configurable por regla
- [x] #2 El job diferido usa el Queue Manager y sobrevive a un reinicio del backend
- [x] #3 La liberación manual es una additionalApi declarada en el YAML, con permiso propio
- [x] #4 Una factura ya liberada a mano no se libera dos veces cuando vence el job, con test
- [x] #5 La acción está inscrita en la declaración de entidad de la factura que crea T-135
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
Evidencia de los criterios (PR #434):
- #1 `days` (`NUMBER`, obligatorio, entero > 0) en la acción `HOLD`: `rules-engine.registration.spec.ts` › HOLD.
- #2 cola BullMQ `business-partner-portal-invoice-hold-release` con job retrasado, encolado tras el commit: `hold-release-producer.service.spec.ts`, `rules-evaluation.service.spec.ts` › HOLD, `business-partner-portal-queue.module.spec.ts`, `queue-registry.spec.ts`. Persistencia tras reinicio = Redis (sin test con Redis real).
- #3 `additionalApi` `release-hold` en el YAML y permiso `businessPartnerPortal.purchaseInvoiceHeader.releaseHold` en seed, controller y resolver: `release-hold…handler.spec.ts`.
- #4 `hold-release.worker.spec.ts` › «does not release twice…»; al quitar la comprobación fallan cuatro tests.
- #5 `HOLD` en el array `actions` de la única declaración de T-135.

## Registro de ejecución

- **Modo:** supervisada — el usuario la lanzó con /task en una sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #434
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-02 11:33
---
Vuelve a To Do sin trabajo hecho. Depende ahora de T-135: la acción se declara dentro de registerEntity de la factura, que crea T-135, y el motor no admite registrar la misma entidad dos veces en un proceso.
---

created: 2026-10-10 21:03
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
