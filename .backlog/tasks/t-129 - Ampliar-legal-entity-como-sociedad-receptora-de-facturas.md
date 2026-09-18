---
id: T-129
title: Ampliar legal-entity como sociedad receptora de facturas
status: To Do
assignee: []
created_date: '2026-09-18 20:30'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-14
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 7001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F13) configura cada sociedad del holding con su código de sociedad en SAP, su buzón de recepción y su SFTP de archivado. legal-entity tiene CIF, código y país, pero nada de eso.
Evidencia: cliter/business-partner-portal/legal-entity.aurora.yaml, 21 propiedades, sin buzón, SFTP ni código SAP. PRD sección 1.2 y F13.
Hecho cuando: la ficha de la sociedad guarda esos datos y sus credenciales quedan cifradas con la capacidad key-value de tools, nunca en claro en la tabla.

Test command: pnpm --filter aurora-back test -- business-partner-portal/legal-entity

Files to touch:
- cliter/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/legal-entity/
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
- [ ] #1 La sociedad tiene código de sociedad SAP, dirección del buzón de recepción, host y ruta base del SFTP de archivado
- [ ] #2 Las credenciales del buzón y del SFTP se guardan como SECRET por el puerto TOOLS_KEY_VALUE_CONFIG y ninguna lectura de la API las devuelve
- [ ] #3 La sociedad tiene un indicador de configuración incompleta visible en el listado y en la ficha
- [ ] #4 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
- [ ] #5 Los ficheros .origin están conciliados, la migración está generada y pnpm db:check pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
