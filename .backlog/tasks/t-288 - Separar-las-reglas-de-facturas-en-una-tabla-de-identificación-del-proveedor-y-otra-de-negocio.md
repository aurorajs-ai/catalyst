---
id: T-288
title: >-
  Separar las reglas de facturas en una tabla de identificación del proveedor y
  otra de negocio
status: Done
assignee: []
created_date: '2026-10-18 16:46'
updated_date: '2026-10-18 19:02'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
references:
  - >-
    .backlog/tasks/t-276 -
    Añadir-el-paso-2-de-extracción-un-modelo-que-contrasta-los-campos-del-perfil-y-los-poco-fiables.md
priority: high
type: feature
ordinal: 160001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: habrá facturas con un CIF extranjero que una regla asocia a un proveedor nacional (ASSOCIATE_TO_SUPPLIER). Hoy esa acción va en la única tabla de reglas, junto a DELETE, APPROVE, HOLD, FORWARD_PDF y MOVE_TO_STATE. El paso 2 de T-276 necesita el proveedor definitivo antes de correr, y las reglas de negocio necesitan los datos del paso 2: con una sola tabla no hay orden posible sin evaluar dos veces (dos correos de FORWARD_PDF, un APPROVE antes del modelo).
Evidencia: sesión de T-276 del 2026-10-18. El motor guarda cada definición por entityType y admite varias entidades por BC sin cambios (automation-rules-engine-registrar.port.ts); el panel lista las entidades del catálogo sin entityType fijo (rules-engine-definition-panel.resolvers.ts:42). El registrador nunca borra filas del catálogo, así que quitar la acción deja una fila huérfana que el panel sigue ofreciendo.
Hecho cuando: el portal evalúa dos entidades del motor en orden fijo (identificación con solo ASSOCIATE_TO_SUPPLIER, después negocio con el resto), sin el modelo todavía, y la tabla de negocio ya no ofrece ASSOCIATE_TO_SUPPLIER.

Artefactos nuevos permitidos: la segunda entidad del motor de reglas del portal (identificación del proveedor), sin máquina de estados. Aprobada por el propietario el 2026-10-18 en la sesión de T-276.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/database/migrations/drizzle/
- blueprint/business-partner-portal/
- backend/.claude/skills/catalyst-automation/SKILL.md
- .claude/skills/REGISTRY.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El portal registra una segunda entidad del motor de reglas, sin máquina de estados, cuya única acción es ASSOCIATE_TO_SUPPLIER; la entidad actual deja de declarar esa acción
- [x] #2 La identificación evalúa, en este orden: resolve, reglas de identificación, reglas de negocio, verdict, duplicado e impuestos; una asociación por regla llega al verdict como ASSIGNED_BY_RULE, con tests
- [x] #3 Al guardar una factura a mano corren las dos tablas en el mismo orden, con tests
- [x] #4 Una migración --custom borra del catálogo de la entidad actual el tipo de acción ASSOCIATE_TO_SUPPLIER y las acciones de regla que lo usan
- [x] #5 Las dos tablas comparten las declaraciones de campos de la factura y del maestro del proveedor, sin duplicarlas
- [x] #6 Una regla de negocio nueva sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-016 con el orden de dos tablas, y CONTEXT.md describe el pipeline nuevo
- [x] #7 La skill catalyst-automation documenta que un BC puede registrar varias entidades y que solo una lleva stateMachine; el registro de skills está regenerado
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
2026-10-18 — Evidencia de los criterios (cambio openspec/changes/archive/2026-10-18-split-purchase-invoice-rules-identification):
- #1 business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.ts (entidad propia, sin stateMachine, solo ASSOCIATE_TO_SUPPLIER); la entidad de negocio declara DELETE, APPROVE, FORWARD_PDF y HOLD. Specs de los dos registros.
- #2 business-partner-portal-purchase-invoice-identification.service.ts: resolve → identifySupplier() → main() → verdict → duplicados → impuestos; ASSIGNED_BY_RULE desde identifySupplier(). Spec del pipeline (orden exacto y ASSIGNED_BY_RULE).
- #3 edition.service.ts afterCommit(): identificación y luego negocio; specs de edición, guardado de revisión y actualización por id.
- #4 migración 20261018171544_remove-associate-to-supplier-from-invoice-business-rules: borra celdas, columnas, acciones y el tipo de acción, solo de la entidad de negocio; db:check sin deriva.
- #5 business-partner-portal-purchase-invoice-header-rules-engine-fields.service.ts compartido por las dos tablas.
- #6 BR-BPP-PURCHASE-INVOICE-HEADER-024 activa y -016 derogada; CONTEXT.md describe las dos tablas; br:validate 0 errores y 0 avisos.
- #7 backend/.claude/skills/catalyst-automation/SKILL.md documenta varias entidades por BC; REGISTRY.md actualizado.
Verificación: 1472 tests del BC en verde; prueba de arranque del AppModule en verde; conformidad con la especificación completa; judgment-day con dos jueces aprobado (riesgo aceptado por el propietario: un checkout antiguo puede recrear ASSOCIATE_TO_SUPPLIER en la base de desarrollo compartida, anotado en design.md); espejo regenerado, test:packager 345/345 y cli:test 4755 en verde.

## Registro de ejecución

- **Modo:** supervisada — toca `backend/.claude/skills/` y crea una entidad nueva del motor de reglas aprobada por el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #472
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 19:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
