---
id: T-128
title: Adaptar supplier-document como documento recibido en bruto
status: Done
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-22 11:50'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-129
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 6001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: supplier-document es el documento en bruto del PRD IAG7, extraído del buzón o subido a mano, pero exige tenant y proveedor, que un PDF llegado por correo no tiene hasta su identificación. Tampoco registra el canal ni la sociedad receptora.
Evidencia: blueprint/business-partner-portal/supplier-document.aurora.yaml, tenantId y businessPartnerId con nullable false; decisión del propietario del 2026-09-18 de reutilizarlo.
Hecho cuando: el documento admite entrada sin proveedor ni tenant, guarda canal y sociedad, y ocrData conserva la extracción original sin cambios posteriores.

Test command: pnpm --filter aurora-back test -- business-partner-portal/supplier-document

Files to touch:
- blueprint/business-partner-portal/supplier-document.aurora.yaml
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-partner-portal/CONTEXT.md
- backend/src/@app/business-partner-portal/supplier-document/
- backend/src/@api/business-partner-portal/supplier-document/
- backend/test/acceptance/business-partner-portal/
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
- [x] #1 tenantId y businessPartnerId admiten null y un documento sin ellos se crea por el endpoint estándar
- [x] #2 El documento tiene canal de entrada (correo, manual, portal) y relación many-to-one con legal-entity
- [x] #3 Una segunda escritura de ocrData sobre un documento que ya lo tiene se rechaza, con test que falla si se quita la guarda
- [x] #4 Los dos handlers upload-files llevan ApplySchema con BusinessPartnerPortalSupplierDocumentFieldSchema
- [x] #5 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
- [x] #6 CONTEXT.md y las reglas BR-BPP-SUPPLIER-DOCUMENT describen el documento como documento recibido en bruto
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
El criterio sobre los endpoints -tenant pasó a T-175 como criterio 5 el 2026-09-21, por decisión del propietario: las lecturas -tenant son andamios que devuelven siempre una lista vacía, y un e2e sobre ellas no prueba nada. Los criterios restantes se renumeran.

Parada el 2026-09-21 en espera de T-129. El módulo legal-entity nunca se generó y la relación legalEntityId no compila sin él. Trabajo guardado en la rama task/T-128, commit temporal 657a4deb1: YAML editado, backend regenerado y 67 origin conciliados. Falta la guarda de ocrData, ApplySchema en upload-files, la migración, los tests, el frontend y la documentación. Al retomar, rebasar sobre main con T-129 fusionada y regenerar supplier-document.

Evidencia de los criterios (rama task/T-128, 2026-09-22). 1: tenantId y businessPartnerId nullable en YAML, field-schema y migración; test del handler create con tenantId y businessPartnerId null explícitos y control negativo (con nullable false falla). 2: receptionChannel EMAIL|MANUAL|PORTAL NOT NULL y legalEntityId many-to-one a legal-entity, en backend, GraphQL, formulario, listado y migración 20260922101424_adapt-supplier-document-raw-document (encadenada tras legal-entity). 3: guarda de escritura única en el handler update-by-id; cinco tests (primera escritura, valor distinto 409, eco idéntico, ocrData ausente, null sobre valor guardado 409) con control negativo. 4: @ApplySchema con BusinessPartnerPortalSupplierDocumentFieldSchema en las dos subidas; tests de valor inválido con control negativo; canal MANUAL y PORTAL fijado en servidor y comprobado. 5: security-review sin hallazgos altos; un medio anterior a esta rama (permiso update compartido entre la subida del proveedor y la edición de administración) anotado en T-175, hoy sin rol de portal que lo tenga; un bajo (carrera entre dos escritores) sin incidente. 6: CONTEXT.md, glosario y BR-BPP-SUPPLIER-DOCUMENT-005 describen el documento recibido en bruto; br:validate limpio. Puertas: judgment-day con dos jueces más re-juicio, todos los hallazgos reales arreglados; el CRITICAL de la migración sin relleno no aplica por decisión del propietario (tabla vacía, sin instalación desplegada). Arranque completo en verde con la migración.

## Registro de ejecución

- **Modo:** supervisada — tarea del PRD IAG7 trabajada en sesión interactiva; esperó a T-129 y T-180 por una relación sin destino generado
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #278
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-22 11:50
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
