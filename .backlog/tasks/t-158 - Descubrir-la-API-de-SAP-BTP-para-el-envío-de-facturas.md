---
id: T-158
title: Descubrir la API de SAP BTP para el envío de facturas
status: Blocked
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-15 07:48'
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

Test command: pnpm --filter aurora-back test sap-integration
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El documento fija protocolo, entidad destino, autenticación, formato del acuse y formato de los errores
- [ ] #2 Incluye una llamada real de creación de factura contra el entorno de pruebas de IAG7 y su respuesta
- [ ] #3 Fija cómo viajan las líneas, los impuestos y la consolidación bajo el proveedor español asociado
- [ ] #4 Dice si SapClient sirve tal cual para escribir o qué le falta
- [ ] #5 Responde, con una llamada de prueba por caso, qué hace el SAP de IAG7 cuando un impuesto llega sin indicador (solo sociedad y porcentaje): (a) un 0 % exento, intracomunitario, con inversión del sujeto pasivo o de importación; (b) una retención de IRPF, que en SAP es tipo + código (T059P/T059Z); (c) un recargo de equivalencia junto a un IVA en la misma línea
- [ ] #6 Fija qué viaja por cada impuesto: el indicador de SAP (tax.externalId), el porcentaje con el código de sociedad (legalEntity.externalId), o los dos; y si SAP compara importes o solo los recalcula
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
2026-09-28 (sesión de T-124): según el equipo de SAP de IAG7, su SAP deduce el indicador de impuesto con la sociedad y el porcentaje. De las respuestas de este spike depende activar legalEntity.sendWithUnmatchedTaxes en IAG7 (T-211) y el contenido por impuesto del envío (T-159). En SAP cada indicador es soportado o repercutido (T007A-MWART), y las retenciones son otra estructura (T059P/T059Z).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-15 07:48
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-158/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->
