---
id: T-99
title: Generar y descargar el PDF de la factura con la maqueta de Bip&Drive
status: To Do
assignee: []
created_date: '2026-09-15 21:42'
updated_date: '2026-09-15 21:43'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:biller'
milestone: m-9
dependencies:
  - T-98
documentation:
  - .backlog/docs/beep-and-drive/PRD_Facturador_BipDrive_PoC.md
  - .backlog/docs/beep-and-drive/factura_ejemplo.pdf
priority: medium
type: feature
ordinal: 89000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la factura no se puede entregar al cliente. No existe ninguna capacidad de render PDF en el repositorio y el panel no ofrece descarga, ni desde el listado ni desde el detalle.

Evidencia: `biller-pdf-worker.ts:15-19` es un no-op declarado por su propio comentario; ningún package.json declara dependencia de render (pdf, puppeteer, pdfkit); `storage-account` no está conectado al BC biller. La maqueta está especificada campo a campo en el PRD, sección 4b (líneas 259-353), y la muestra real es `.backlog/docs/beep-and-drive/factura_ejemplo.pdf`.

Hecho cuando: desde el listado y desde el detalle de una factura se descarga un PDF que reproduce la maqueta de Bip&Drive.

Decidido con el usuario el 2026-09-15: render bajo demanda, sin almacenar. La etapa `pdf` del ciclo sigue siendo no-op y el esquema de invoice no gana campo alguno.

No despachable: instalar la dependencia de render toca package.json y pnpm-lock.yaml, que están en la lista dura del despachador. Se trabaja en sesión interactiva.

Artefacto arquitectónico: la capacidad de render es una categoría nueva. Se presenta y se consiente en /opsx:explore; el ejecutor nunca la crea por iniciativa propia.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/biller/invoice/
- backend/src/@api/biller/invoice/
- frontend/src/app/domains/admin/apps/biller/invoice/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Desde el listado de facturas, una acción por fila descarga el PDF de esa factura
- [ ] #2 Desde el detalle de una factura, una acción descarga ese mismo PDF
- [ ] #3 El PDF reproduce la página 1 del PRD 4b.2: datos del cliente con IBAN enmascarado, información de la factura, resumen, totales, y cabecera y pie legales en todas las páginas
- [ ] #4 El PDF reproduce el detalle del PRD 4b.3: una sección por dispositivo con sus tránsitos y servicios, y la variante de cliente solo-app sin PAN
- [ ] #5 Se cumplen los cuadres del PRD 4b.5: la suma de las líneas del resumen es el total antes de impuestos, y el IVA es el 21 por ciento de ese total
- [ ] #6 El render es bajo demanda: la etapa pdf del ciclo sigue sin generar ficheros y el esquema de invoice no gana ningún campo
- [ ] #7 Un test cubre el cuadre aritmético del resumen sobre una factura de varias líneas y varios dispositivos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
