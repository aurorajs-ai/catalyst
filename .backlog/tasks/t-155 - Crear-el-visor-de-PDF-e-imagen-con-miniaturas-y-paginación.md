---
id: T-155
title: Crear el visor de PDF con miniaturas y paginación
status: Done
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-09 12:12'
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
- [x] #1 El visor muestra PDF de varias páginas con miniaturas, paginación y zoom; solo muestra PDF
- [x] #2 Cuando la URL cambia y el PDF es el mismo, el visor conserva la página actual y el zoom
- [x] #3 El visor no conoce el concepto de factura
- [x] #4 Revisión visual hecha por una persona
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
Decisiones del propietario (2026-10-09, sesión supervisada):
- Lugar: `frontend/src/@aurora/components/pdf-viewer/` (opción A). Llega a las aplicaciones nuevas con `catalyst new`; las que ya existen se actualizan a mano, y el propietario lo acepta. Se descartó `core-front`: no tiene componentes visuales y no puede importar las primitivas helm de Spartan (copia local en `frontend/libs/ui`). Se descartó separar motor y carcasa: un fallo en la carcasa obliga a actualizar a mano igualmente.
- Librería: `pdfjs-dist` (capa `pdfjs-dist/web/pdf_viewer.mjs` para páginas, zoom y página actual). Las miniaturas no vienen en el paquete (`PDFThumbnailViewer` no se exporta); se pintan con la misma API. Barra de herramientas con Spartan.
- Alcance: solo miniaturas, paginación y zoom. Búsqueda, rotación y demás se añaden a la barra cuando haya necesidad.
- Solo PDF. `pdfjs-dist` rechaza un JPG o PNG suelto (`InvalidPDFException`). La pantalla de factura (T-154) elige: PDF → `pdf-viewer`; JPG o PNG → `<img>`. Se descartó convertir imágenes a PDF.

URL firmada (2026-10-09): el visor recibe solo `src`. Descarga el PDF entero una vez (`disableRange: true`, `disableStream: true`), así la caducidad de 10 minutos no interrumpe la lectura. Cuando `src` cambia, compara `fingerprints` del PDF nuevo con el anterior: mismo PDF → conserva página y zoom; otro PDF → página 1. Sin temporizadores ni función de renovación.

Build `legacy/` de pdfjs-dist (2026-10-09, juicio ronda 1): la build moderna usa `Map.prototype.getOrInsertComputed` sin polyfill; la `legacy/` lo incluye. Imports en `pdfjs-dist/legacy/build/pdf.mjs` y `pdfjs-dist/legacy/web/pdf_viewer.mjs`; assets de `angular.json` desde `node_modules/pdfjs-dist/legacy/{web,build}` a `/pdfjs/`.

Evidencia de los criterios:
- #1: `pdf-viewer.component.ts` (miniaturas en `ng-scrollbar` vertical con `role="region"`, paginación y zoom en la barra); `pdf-viewer.component.spec.ts`. Solo PDF: `pdfjs-dist` rechaza imágenes; la elección PDF/`<img>` queda en T-154.
- #2: `pdf-viewer.component.ts` compara `fingerprint`; `pdf-viewer.engine.spec.ts` prueba la restauración en `pagesinit` y que el reajuste de ancho no pisa un zoom del usuario. Prueba de mutación: quitar la restauración rompe 3 tests.
- #3: ninguna referencia a factura en `frontend/src/@aurora/components/pdf-viewer/`; entrada única `src`.
- #4: revisión visual del propietario el 2026-10-09 en una ruta de demo temporal (no commiteada): mismo PDF con URL nueva, otro PDF, URL rota, tema claro y oscuro. Resultado: se quitó el scroll horizontal de las miniaturas (`orientation="vertical"`).

Verificación: judgment-day (1 juez + re-juicio) APROBADO; `/code-review medium` sin cambios necesarios (1 refutado, resto INFO). 34/34 tests acotados (`ng test --include='src/@aurora/components/pdf-viewer/**/*.spec.ts'`), `tsc` limpio, `ng build` OK, Prettier y `hr:lint-barrels` limpios en el diff (`angular.json` ya fallaba Prettier en main).

Ajeno a la tarea: la suite completa (`pnpm --filter aurora-front test`) no compila en main desde `ae69c4b84` (2026-10-08): `isDuplicateForced` pasó a obligatorio en `aurora.types.ts` y rompe `purchase-invoice-header-supplier-document.view.spec.ts:42`.

PR: https://github.com/avvale/aurora-catalyst/pull/428 (commits `963965b2f` visor + espejo del packager).

Presupuesto del bundle (2026-10-09): el check «Scaffold build check» falló con 2,01 MB de bundle inicial (límite 2 MB). Causa medida: el bundle inicial del scaffold llega al barrel `@aurora/components` y arrastraba el visor (+60 kB). Arreglo: el visor sale del barrel, igual que `chart`, y se importa desde `@aurora/components/pdf-viewer` (alias nuevo en tsconfig). Medido en local con catalyst new + add identity: 1,95 MB, igual que main. T-154 debe importar desde ese alias.

## Registro de ejecución

- **Modo:** supervisada — añade una dependencia (`pdfjs-dist`) al package.json del frontend
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: rescate de rama
- **Fallos de entorno:** reinicio del ordenador
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #428
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-09 12:12
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
