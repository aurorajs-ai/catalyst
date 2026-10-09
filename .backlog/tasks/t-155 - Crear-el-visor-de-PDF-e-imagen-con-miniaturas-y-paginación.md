---
id: T-155
title: Crear el visor de PDF con miniaturas y paginación
status: In Progress
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-09 08:26'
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
Hecho cuando: un componente `pdf-viewer` recibe la URL firmada de un PDF y lo muestra con miniaturas, paginación y zoom.

Va supervisada: añade una dependencia al package.json del frontend.

Test command: pnpm --filter aurora-front test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El visor muestra PDF de varias páginas con miniaturas, paginación y zoom; solo muestra PDF
- [ ] #2 Cuando la URL cambia y el PDF es el mismo, el visor conserva la página actual y el zoom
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
Decisiones del propietario (2026-10-09, sesión supervisada):
- Lugar: `frontend/src/@aurora/components/pdf-viewer/` (opción A). Llega a las aplicaciones nuevas con `catalyst new`; las que ya existen se actualizan a mano, y el propietario lo acepta. Se descartó `core-front`: no tiene componentes visuales y no puede importar las primitivas helm de Spartan (copia local en `frontend/libs/ui`). Se descartó separar motor y carcasa: un fallo en la carcasa obliga a actualizar a mano igualmente.
- Librería: `pdfjs-dist` (capa `pdfjs-dist/web/pdf_viewer.mjs` para páginas, zoom y página actual). Las miniaturas no vienen en el paquete (`PDFThumbnailViewer` no se exporta); se pintan con la misma API. Barra de herramientas con Spartan.
- Alcance: solo miniaturas, paginación y zoom. Búsqueda, rotación y demás se añaden a la barra cuando haya necesidad.
- Solo PDF. `pdfjs-dist` rechaza un JPG o PNG suelto (`InvalidPDFException`). La pantalla de factura (T-154) elige: PDF → `pdf-viewer`; JPG o PNG → `<img>`. Se descartó convertir imágenes a PDF.

URL firmada (2026-10-09): el visor recibe solo `src`. Descarga el PDF entero una vez (`disableRange: true`, `disableStream: true`), así la caducidad de 10 minutos no interrumpe la lectura. Cuando `src` cambia, compara `fingerprints` del PDF nuevo con el anterior: mismo PDF → conserva página y zoom; otro PDF → página 1. Sin temporizadores ni función de renovación.
<!-- SECTION:NOTES:END -->
