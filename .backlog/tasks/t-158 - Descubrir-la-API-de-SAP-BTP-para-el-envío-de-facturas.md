---
id: T-158
title: Descubrir la API de SAP BTP para el envío de facturas
status: To Do
assignee: []
created_date: '2026-09-18 20:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:sap-integration'
milestone: m-19
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: spike
ordinal: 36001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F12) no fija el mecanismo de envío a SAP. Una sesión acotada debe identificar la API disponible, la entidad destino, el formato del acuse y la autenticación. De su resultado depende el diseño del conector, estimado entre 32 y 56 h.
Evidencia: PRD IAG7 F12 y sección 7, riesgo API de SAP/BTP.
Hecho cuando: un documento en .backlog/docs/iag7 describe la API, con una llamada real de prueba y su respuesta.

Test command: pnpm --filter aurora-back test -- sap-integration
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El documento fija protocolo, entidad destino, autenticación, formato del acuse y formato de los errores
- [ ] #2 Incluye una llamada real de creación de factura contra el entorno de pruebas de IAG7 y su respuesta
- [ ] #3 Fija cómo viajan las líneas, los impuestos y la consolidación bajo el proveedor español asociado
- [ ] #4 Dice si SapClient sirve tal cual para escribir o qué le falta
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
