---
id: T-141
title: >-
  Adoptar la máquina de estados en la factura de compra con la configuración
  inicial del PRD
status: Done
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-01 18:51'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-133
  - T-125
  - T-132
  - T-224
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 19001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el estado de la factura es un enum del ciclo de pagos (DRAFT, PAID, OVERDUE), que el PRD IAG7 excluye. La factura debe usar la máquina de estados transversal con los once estados de la sección 3 del PRD.
Evidencia: blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml, enum status de 8 valores; PRD sección 3, tabla de estados.
Hecho cuando: la factura guarda una referencia a su estado, el portal declara sus siete categorías y siembra los once estados con sus transiciones, y el listado filtra por estado y por categoría.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-header

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@app/business-partner-portal/shared/
- backend/src/@bridges/
- backend/src/database/migrations/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El portal declara las categorías entrada, revisión, espera, listo_envío, enviado, error y archivado
- [x] #2 La siembra crea los once estados del PRD con sus transiciones, y Pendiente de aprobación queda reservado sin transición que lo active
- [x] #3 El enum status desaparece de la cabecera y una migración de datos traslada las filas existentes
- [x] #4 Todo cambio de estado de la factura pasa por el puerto de la máquina, con test que rechaza una transición no configurada
- [x] #5 El listado muestra nombre y color del estado y filtra por estado y por categoría
- [x] #6 Una factura en un estado de categoría enviado o archivado rechaza la edición
- [x] #7 La entrada de una factura en un estado de categoría revisión emite el aviso factura en revisión, salvo cuando ese estado tiene aviso propio (bloqueada sin proveedor, duplicada)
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
Decisión 2026-10-01 (criterio #3): no hay ninguna instalación en producción y la tabla tiene 0 filas medidas en desarrollo. La migración elimina status y añade state_id NOT NULL sin traslado de datos; una base de datos con filas falla de forma visible al migrar. Las transiciones manuales se siembran sin roles (fail-closed) hasta que un administrador los asigne.

Evidencia de los criterios (rama task/T-141):
- #1 Siete categorías: backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:57; spec y e2e las comprueban.
- #2 Once estados y 17 transiciones en el mismo fichero (:66-171); PENDING_APPROVAL sin aristas de entrada ni de salida; spec y e2e.
- #3 YAML sin status; migración backend/src/database/migrations/drizzle/20261001164933_purchase-invoice-header-state-machine (DROP status e índice, ADD state_id NOT NULL; sin traslado, decisión anotada).
- #4 Creación con enter y transición con transition en el endpoint businessPartnerPortalTransitionPurchaseInvoiceHeader; stateId readOnly; el e2e rechaza RECEIVED→SENT_TO_SAP contra la máquina real.
- #5 Columna de estado con nombre y color (purchase-invoice-header-state-badge.component.ts) filtrable, y columna de categoría filtrable (purchase-invoice-header.columns.ts:312-352).
- #6 El update por id rechaza las categorías SENT y ARCHIVED con 409 y la clave business-partner-portal.error.purchaseInvoiceNotEditable; unit y e2e. El bloqueo de líneas e impuestos lo cubre T-154 #7.
- #7 Aviso INVOICE_IN_REVIEW tras el commit al entrar en REVIEW, salvo BLOCKED_WITHOUT_SUPPLIER y DUPLICATE (backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts).
Verificación: 66 tests unitarios del módulo, e2e 8/8, 39 tests de front, ng build, espejo del packager (264 tests). Revisión de seguridad sin hallazgos; judgment-day con dos jueces APPROVED tras corregir el reenvío de la cuenta en create.

PR: https://github.com/avvale/aurora-catalyst/pull/383 (rama task/T-141).

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised de la tarea
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day, humano
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #383
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-01 18:51
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
