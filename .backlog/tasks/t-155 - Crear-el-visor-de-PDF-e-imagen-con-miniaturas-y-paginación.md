---
id: T-155
title: Crear el visor de PDF e imagen con miniaturas y paginación
status: To Do
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-09 12:01'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 33001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la pantalla de edición del PRD IAG7 (F10) muestra el PDF o la imagen original junto al formulario, con miniaturas y paginación. El frontend no tiene ningún visor de documentos.
Evidencia: PRD IAG7 F10; los ficheros de supplier-document son privados y se sirven con URL firmada de 10 minutos (BR-BPP-SUPPLIER-DOCUMENT-004).
Hecho cuando: un componente recibe la URL firmada de un PDF, JPG o PNG y lo muestra con miniaturas, paginación y zoom.

Va supervisada: añade una dependencia al package.json del frontend, y su lugar (componente compartido o del portal) lo decide el propietario.

Test command: pnpm --filter aurora-front test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El visor muestra PDF de varias páginas con miniaturas y paginación, e imágenes JPG y PNG
- [ ] #2 El visor renueva la URL firmada cuando caduca, sin perder la página actual
- [ ] #3 El visor no conoce el concepto de factura
- [ ] #4 Revisión visual hecha por una persona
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
Presupuesto del bundle (2026-10-09): el check «Scaffold build check» falló con 2,01 MB de bundle inicial (límite 2 MB). Causa medida: el bundle inicial del scaffold llega al barrel `@aurora/components` y arrastraba el visor (+60 kB). Arreglo: el visor sale del barrel, igual que `chart`, y se importa desde `@aurora/components/pdf-viewer` (alias nuevo en tsconfig). Medido en local con catalyst new + add identity: 1,95 MB, igual que main. T-154 debe importar desde ese alias.
<!-- SECTION:NOTES:END -->
