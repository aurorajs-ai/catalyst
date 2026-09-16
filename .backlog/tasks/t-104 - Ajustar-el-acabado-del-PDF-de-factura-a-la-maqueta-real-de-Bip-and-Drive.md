---
id: T-104
title: Ajustar el acabado del PDF de factura a la maqueta real de Bip and Drive
status: To Do
assignee: []
created_date: '2026-09-16 07:48'
updated_date: '2026-09-16 10:59'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:biller'
milestone: m-9
dependencies: []
references:
  - T-99
priority: medium
type: enhancement
ordinal: 91000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el contenido del PDF de factura es correcto y los cuadres son exactos, pero el acabado no imita a la factura de muestra. La nuestra se lee como una hoja de cálculo con bordes; la real es un documento sin bordes con bandas.

Diferencias medidas comparando ambos renders lado a lado:

- Las tablas de la página 1 llevan borde en todas las celdas; la real no lleva ninguno.
- Las bandas de título se ciñen al texto en vez de ocupar el ancho del bloque con esquinas redondeadas.
- `TOTAL FACTURA` y `TOTAL A PAGAR` deberían ser bandas grises de ancho completo, con el importe a la derecha.
- Las dos cabeceras del resumen son bloques turquesa separados, no una fila continua.
- Las filas del resumen van sin bordes y con el importe a la derecha.
- La real respira mucho más entre bloques.

Dato ya medido, para no redescubrirlo: pdfmake ignora `fillColor` fuera de una celda de tabla, el fondo de un nodo de texto se pinta con `background`, y los bordes se quitan poniendo `hLineWidth` y `vLineWidth` a cero en el `layout` de la tabla.

Referencia visual: `.backlog/docs/beep-and-drive/factura_ejemplo.pdf` y la sección 4b.1 del PRD del facturador.

Cómo mirar un PDF en esta máquina: no hay `pdftoppm`. Para la página 1, `sips` con formato png. Para páginas posteriores, extraerla primero con Quartz vía `osascript` y luego `sips` sobre ese PDF de una página.

Solo maquetación. Ningún importe, consulta, orden ni autorización cambia.

Test command: pnpm --filter aurora-back test

Files to touch:
- backend/src/@app/biller/flows/application/render-invoice-document/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La página 1 no dibuja bordes de celda, igual que la factura de muestra
- [ ] #2 Las bandas de título ocupan el ancho del bloque
- [ ] #3 `TOTAL FACTURA` y `TOTAL A PAGAR` son bandas grises de ancho completo con el importe a la derecha
- [ ] #4 Las cabeceras del resumen son dos bloques separados y sus filas van sin bordes
- [ ] #5 Los tests existentes sobre valores siguen pasando sin tocarlos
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
Al cerrar T-105 quedo un aviso de formato de Prettier en biller-build-device-detail.function.ts, en la linea de deviceSections que quedo larga tras la edicion. Es cosmetico: ni CI ni el pre-commit vigilan Prettier, asi que no justifica una PR propia. Se arregla de paso en esta tarea, que toca ese mismo directorio, corriendo prettier --write sobre los ficheros que se editen.
<!-- SECTION:NOTES:END -->
