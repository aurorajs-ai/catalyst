---
id: T-154
title: Construir la pantalla de detalle y edición de factura con el documento al lado
status: In Progress
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-11 17:07'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies:
  - T-155
  - T-126
  - T-127
  - T-148
  - T-135
  - T-171
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 32001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la revisión humana del PRD IAG7 (F10) corrige cabecera, líneas, impuestos y proveedor con el documento original a la vista. Es una pantalla a medida, fuera del patrón generado: la pieza T6 del PRD, 56 h.
Evidencia: PRD IAG7 F10 y sección 5.2; el detalle generado no tiene grid editable de líneas, selector múltiple de impuestos ni totales en vivo.
Hecho cuando: un revisor corrige una factura completa en una pantalla y, al guardar, la factura se re-evalúa en el motor de reglas.

Test command: pnpm --filter aurora-front test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El grid de líneas añade, modifica y borra líneas, con selector múltiple de impuestos alimentado por el catálogo
- [ ] #2 Subtotal, tabla de impuestos por tipo y total se recalculan en vivo con el mismo validador aritmético del backend
- [ ] #3 Guardar persiste cabecera, líneas e impuestos en una transacción y re-evalúa la factura en el motor de reglas
- [ ] #4 El formulario usa Signal Forms según el canon del proyecto
- [ ] #5 Los campos personalizados de la cabecera y de cada línea se ven y se editan con el componente compartido de captura; si se activa el plan de reserva, se editan las claves de meta
- [ ] #6 La pantalla abre siempre en solo lectura, con el documento y su representación en tablas; el botón Modificar pasa toda la factura (cabecera, líneas e impuestos) a edición, y guardar o cancelar la devuelven a solo lectura
- [ ] #7 Tras el envío a SAP el botón Modificar no está disponible y el backend rechaza la edición
- [ ] #8 La cabecera edita proveedor (selector priorizado por sociedad), número, fechas, forma de pago, tipo de operación y notas
- [ ] #9 Los datos fiscales del proveedor que se muestran son la copia guardada en la factura, nunca una lectura en vivo del maestro, y no tienen edición directa: se corrigen en el maestro y se vuelve a asignar el proveedor a la factura, lo que repite la copia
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
Sugerencia del propietario (2026-09-18), a valorar durante el desarrollo, NO es requisito: en lugar del acceso directo a la ficha del proveedor, abrir un dialog con el formulario del maestro que corresponde al dato. Requisito firme: los datos de facturación del proveedor nunca se editan de forma directa en la factura, siempre a través del maestro.

Corrección (2026-09-18): la factura es un documento inmutable y guarda copia desnormalizada de los datos del proveedor y de la sociedad. Anula cualquier lectura anterior de esta tarea que diga que la factura solo referencia al maestro. La sugerencia del dialog con el formulario del maestro sigue en pie: tras guardarlo, reasigna el proveedor.

Nota de T-142 (2026-10-06): el detalle muestra como aviso las líneas de trazabilidad de CIF de proveedor divergente (SUPPLIER_TIN_MISMATCH) y de CIF de cliente sin sociedad.

Nota de T-155 (2026-10-09): el visor compartido `@aurora/components/pdf-viewer` solo muestra PDF. Esta pantalla elige por tipo de fichero: PDF → `pdf-viewer`; JPG o PNG → `<img>`. La URL firmada caduca a los 10 minutos (BR-BPP-SUPPLIER-DOCUMENT-004): la rama `<img>` también la tiene que renovar.
<!-- SECTION:NOTES:END -->
