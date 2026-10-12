---
id: T-154
title: Construir la pantalla de detalle y edición de factura con el documento al lado
status: Done
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-12 17:32'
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
- [x] #1 El grid de líneas añade, modifica y borra líneas, con selector múltiple de impuestos alimentado por el catálogo
- [x] #2 Subtotal, tabla de impuestos por tipo y total se recalculan en vivo con el mismo validador aritmético del backend
- [x] #3 Guardar persiste cabecera, líneas e impuestos en una transacción y re-evalúa la factura en el motor de reglas
- [x] #4 El formulario usa Signal Forms según el canon del proyecto
- [x] #5 Los campos personalizados de la cabecera y de cada línea se ven y se editan con el componente compartido de captura; si se activa el plan de reserva, se editan las claves de meta
- [x] #6 La pantalla abre siempre en solo lectura, con el documento y su representación en tablas; el botón Modificar pasa toda la factura (cabecera, líneas e impuestos) a edición, y guardar o cancelar la devuelven a solo lectura
- [x] #7 Tras el envío a SAP el botón Modificar no está disponible y el backend rechaza la edición
- [x] #8 La cabecera edita proveedor (selector priorizado por sociedad), número, fechas, forma de pago, tipo de operación y notas
- [x] #9 Los datos fiscales del proveedor que se muestran son la copia guardada en la factura, nunca una lectura en vivo del maestro, y no tienen edición directa: se corrigen en el maestro y se vuelve a asignar el proveedor a la factura, lo que repite la copia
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
Sugerencia del propietario (2026-09-18), a valorar durante el desarrollo, NO es requisito: en lugar del acceso directo a la ficha del proveedor, abrir un dialog con el formulario del maestro que corresponde al dato. Requisito firme: los datos de facturación del proveedor nunca se editan de forma directa en la factura, siempre a través del maestro.

Corrección (2026-09-18): la factura es un documento inmutable y guarda copia desnormalizada de los datos del proveedor y de la sociedad. Anula cualquier lectura anterior de esta tarea que diga que la factura solo referencia al maestro. La sugerencia del dialog con el formulario del maestro sigue en pie: tras guardarlo, reasigna el proveedor.

Nota de T-142 (2026-10-06): el detalle muestra como aviso las líneas de trazabilidad de CIF de proveedor divergente (SUPPLIER_TIN_MISMATCH) y de CIF de cliente sin sociedad.

Nota de T-155 (2026-10-09): el visor compartido `@aurora/components/pdf-viewer` solo muestra PDF. Esta pantalla elige por tipo de fichero: PDF → `pdf-viewer`; JPG o PNG → `<img>`. La URL firmada caduca a los 10 minutos (BR-BPP-SUPPLIER-DOCUMENT-004): la rama `<img>` también la tiene que renovar.

Evidencia de los criterios (cambio OpenSpec add-bpp-purchase-invoice-review-screen, rama task/T-154):

- #1 Grid de líneas: purchase-invoice-lines-grid.component.ts (añadir, borrar, reordenar, descripción e importe editables, selector múltiple de impuestos del catálogo fiscal del país de la sociedad). Plan de escritura en business-partner-portal-build-purchase-invoice-review-write-plan.function.ts (17 tests). E2e «replaces the stored lines» y verificación en navegador con la factura 2026/000001.
- #2 Recalculo en vivo: la previsualización del backend reutiliza businessPartnerPortalValidatePurchaseInvoiceTaxes y el redondeo (derive-purchase-invoice-review.function.ts); el frontend no calcula importes y la pide con debounce de 300 ms (spec del formulario con fake timers). Total calculado y guardado por decisión del propietario.
- #3 Guardado: save handler en una transacción (cabecera, líneas, impuestos, desglose, campos personalizados, trazas de copia) y después solo el motor de reglas (spec del handler con registro de orden y de transacción; e2e «atomic save» y «rolls the whole save back»).
- #4 Signal Forms: un único form() con linkedSignal y applyEach sobre líneas y campos personalizados (purchase-invoice-header-form.component.ts).
- #5 Campos personalizados de cabecera y de cada línea con au-custom-field-capture-form (panel desplegable bajo la fila); guardados en la misma transacción (spec del save handler, e2e). La mitad de meta queda fuera de alcance: T-166 no activó el plan de reserva.
- #6 Solo lectura por defecto con el documento al lado (PDF o imagen, URL firmada renovada); Modificar, Guardar y Cancelar (spec del detalle; verificado en navegador).
- #7 Bloqueo: Modificar oculto para SENT y ARCHIVED (spec del detalle) y 409 en el backend antes de escribir (spec del save handler; e2e «answers 409 for an invoice in SENT_TO_SAP»). Las tablas hijas ya no tienen endpoints de escritura (e2e «retired child operations»).
- #8 Cabecera: proveedor filtrado por la sociedad (decisión del propietario: filtra, no prioriza) mostrando siempre el valor actual, sociedad (ampliación decidida por el propietario), número, fechas, forma de pago OUTGOING, posición fiscal como tipo de operación y notas (spec del formulario; e2e 400 para INCOMING).
- #9 Datos fiscales: se muestran desde la copia de la factura, sin edición; elegir el proveedor o la sociedad en el selector, aunque sea el mismo, repite la copia y su traza (spec del servicio de edición; e2e «copies once on a change, not on an untouched selector, and again on a re-selection»).

Puertas: conformidad con las specs en contexto limpio (hallazgos corregidos), /security-review sin hallazgos de código (PDF con datos personales sacado del historial y /private ignorado), judgment-day con dos jueces aprobado tras una ronda de arreglos. Backend BC 1252 tests, frontend BC 250 tests (comando declarado, acotado), componentes compartidos 510 tests, e2e y sonda de arranque 46/46, tsc limpio, Prettier y lint de barrels sin violaciones bloqueantes, br:validate limpio, hr:validate con 1 aviso previo ajeno a la rama (HR-BRIDGES-002 apunta a backend/eslint.config.mjs, que no existe en main).

Tareas derivadas: T-258 (hueco del CLI en excludedOperations) y T-259 (conciliar en la extracción los importes de línea con impuestos incluidos).

## Registro de ejecución

- **Modo:** supervisada — tier complex con decisiones de diseño reservadas al propietario y verificación visual en navegador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 24 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #438
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-12 15:27
---
PR mergeado: tarea completada.
---

created: 2026-10-12 17:28
---
Done escrito a mano revertido a In Progress: la rama task/T-154 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).
---

created: 2026-10-12 17:32
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
