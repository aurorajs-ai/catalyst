---
id: T-123
title: Crear el módulo de tipos de operación del portal
status: In Progress
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-21 17:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F6) exige un maestro de tipos de operación (nacional, intracomunitaria, extracomunitaria) que decide qué impuestos son elegibles en una factura. El portal no tiene ningún módulo para ello.
Evidencia: mapa de huecos del 2026-09-18, ningún YAML de cliter/ modela tipos de operación; PRD sección 2, F6.
Hecho cuando: el módulo existe generado desde su YAML, con listado, detalle y API CRUD, y su migración.

Test command: pnpm --filter aurora-back test -- business-partner-portal/operation-type

Files to touch:
- cliter/business-partner-portal/operation-type.aurora.yaml
- backend/src/@app/business-partner-portal/operation-type/
- backend/src/@api/business-partner-portal/operation-type/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El YAML declara código, nombre, descripción y flag de activo, validado con la skill catalyst-schema
- [ ] #2 catalyst generate emite backend y frontend del módulo sin ficheros .origin pendientes
- [ ] #3 La migración de la tabla está generada y pnpm db:check pasa
- [ ] #4 El módulo aparece en el menú del portal con sus claves i18n en español e inglés
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Path directo, tier medio. 1) Escribir operation-type.aurora.yaml con id, rowId, code unico, name, description, isActive y auditoria, con CRUD completo sin excluir update ni delete. 2) Compilar el CLI con pnpm cli:build y ejecutar catalyst generate back y front para el modulo. 3) Reconciliar ficheros .origin uno a uno y revertir cambios ajenos en seed, navigation e icons. 4) Generar la migracion con drizzle y ejecutar pnpm db:check. 5) Revisar claves i18n es y en y la entrada de menu. 6) Ejecutar el test declarado y una revision con un juez ciego.
<!-- SECTION:PLAN:END -->
