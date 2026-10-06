---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/purchase-invoice-header
last_updated: 2026-10-05
keywords:
  - purchase invoice
  - factura de compra
  - invoice number
  - número de factura interno
  - sequence
  - secuencia
  - trigger
  - yearly reset
  - reinicio anual
  - purchase invoice extracted
  - factura extraída
  - extension event
  - evento de extensión
  - emitAsync
  - handler failure
  - fallo de manejador
  - invoice trace
  - traza de factura
  - in review
  - en revisión
  - extra fields
  - campos adicionales
paths:
  - backend/src/@app/business-partner-portal/purchase-invoice-header/**
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/**
  - backend/src/database/procedures/business_partner_portal_set_purchase_invoice_header_invoice_number/**
  - backend/src/database/procedures/business_partner_portal_trg_set_purchase_invoice_header_invoice_number/**
  - backend/src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql
  - cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
---

# Reglas de Purchase Invoice Header

> **Glosario**:
>
> - **Número interno (`invoiceNumber`)**: número de la factura en nuestro sistema, distinto del `supplierInvoiceNumber` que imprime el proveedor.
> - **Evento «factura extraída»**: aviso síncrono (el flujo espera a sus oyentes) que las extensiones de cliente escuchan para completar campos no estándar antes de la identificación y las reglas.
> - **Campos adicionales**: los nombres que la clave key-value `businessPartnerPortal.documentExtraction.extraFieldNames` pide al OCR; el núcleo no nombra ninguno.

> **Estados de los agregados involucrados**:
>
> | Agregado               | Estados que usa esta regla                 |
> | ---------------------- | ------------------------------------------ |
> | Purchase Invoice Header | `RECEIVED`, `EXTRACTED`, `IN_REVIEW`      |

---

## BR-BPP-PURCHASE-INVOICE-HEADER-001 — El número interno de la factura lo genera la base de datos con formato `YYYY/NNNNNN` y reinicio anual, y ningún cliente puede escribirlo

| Campo      | Valor                                                                 |
| ---------- | --------------------------------------------------------------------- |
| Estado     | `active`                                                              |
| Severidad  | `blocking`                                                            |
| Origen     | Backlog T-147 (volcado de la extracción a la factura estructurada)    |
| Trigger en | business-partner-portal/purchase-invoice-header (inserción)           |
| Efecto en  | business-partner-portal/purchase-invoice-header (columna `invoiceNumber`) |

### Enunciado

Un trigger `BEFORE INSERT` (`set_purchase_invoice_header_invoice_number`) asigna `invoiceNumber` con el año actual y el siguiente valor de la secuencia `public.purchase_invoice_header_counter_seq`, con relleno de ceros a 6 cifras (`2026/000001`). Cuando el último número generado (el de mayor `row_id` con formato `YYYY/NNNNNN`) es de un año anterior, o no existe, la secuencia se reinicia en 1 antes de consumirla. El trigger sobrescribe siempre el valor entrante, y la columna es `readOnly` en el esquema: ni la API genérica de creación ni la de actualización la aceptan. La secuencia vive en una migración (`0005_create_purchase_invoice_header_invoice_number_sequence.sql`), no en el procedimiento, porque es estado: reinstalar la función no debe reiniciar el contador; la migración alinea la secuencia con los números `YYYY/NNNNNN` del año en curso que ya existan. Los números con otro formato (anteriores o escritos a mano) no cuentan para el año ni para la alineación.

### Casos exhaustivos

| # | Situación al insertar | `invoiceNumber` resultante |
| - | --------------------- | -------------------------- |
| 1 | Primera factura de la historia | `YYYY/000001` del año actual |
| 2 | Última factura generada del año actual | El siguiente de la secuencia |
| 3 | Última factura generada de un año anterior | `YYYY/000001`: la secuencia se reinicia |
| 4 | Existen facturas con números de otro formato (p. ej. `PINV-2024-001`) | Se ignoran; no rompen el trigger |
| 5 | La migración se aplica con números `2026/000041` ya guardados | El siguiente número es `2026/000042` |
| 6 | El insert trae un `invoiceNumber` | Se sobrescribe con el generado |

### Asunciones a verificar

- **[ASUNCIÓN]**: el reinicio anual lee la última factura y reinicia la secuencia sin bloqueo, igual que `production-order-header.code`; dos inserciones concurrentes justo al cambiar de año pueden repetir un número y el índice único rechaza la segunda. No hay incidente medido.
- **[ASUNCIÓN]**: el trigger y la secuencia solo existen en la base de datos tras activar y ejecutar los procedimientos y las migraciones del BC `tools`; hasta entonces el insert de una factura falla por `invoice_number` nulo.

### Implementa

- `backend/src/database/procedures/business_partner_portal_set_purchase_invoice_header_invoice_number/1.sql` — función del trigger
- `backend/src/database/procedures/business_partner_portal_trg_set_purchase_invoice_header_invoice_number/1.sql` — trigger `BEFORE INSERT`
- `backend/src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql` — secuencia y `setval` de alineación
- `cliter/business-partner-portal/purchase-invoice-header.aurora.yaml` — `invoiceNumber` con `readOnly: true`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the mapped header with the document legal entity and no supplier relation'` — el servicio no envía `invoiceNumber`.
- Sin prueba automática del SQL: se comprobó a mano contra un Postgres desechable (casos 1 a 6).

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-012** — crea la factura sin número; el trigger se lo da al insertar.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-002 — Tras crear la factura se emite y se espera el evento «factura extraída»; después pasa a `EXTRACTED`, y a `IN_REVIEW` si el documento era dudoso o un oyente falló

| Campo      | Valor                                                                 |
| ---------- | --------------------------------------------------------------------- |
| Estado     | `active`                                                              |
| Severidad  | `blocking`                                                            |
| Origen     | Backlog T-147 (volcado de la extracción a la factura estructurada)    |
| Trigger en | business-partner-portal/supplier-document (job de extracción, tras BR-BPP-SUPPLIER-DOCUMENT-012) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`); business-partner-portal/purchase-invoice-trace (fila `EXTRACTION_HANDLER_ERROR`) |

### Enunciado

Cuando la transacción de BR-BPP-SUPPLIER-DOCUMENT-012 se ha confirmado, el flujo emite `businessPartnerPortal.purchaseInvoiceHeader.extracted` e invoca a todos sus oyentes esperándolos con `Promise.allSettled` (no con `emitAsync`, que rechaza en el primer oyente que falla mientras los demás siguen ejecutándose, ni con `@EmitEvent`, que usa `emit` y no espera). La carga lleva el id de la factura (`purchaseInvoiceHeaderId`), los campos adicionales que el OCR encontró (`extraFields`: nombre, valor, confianza) y los nombres configurados que no encontró (`missingExtraFieldNames`). Solo cuando los oyentes han terminado, la factura pasa de `RECEIVED` a `EXTRACTED` con una transición automática: es el punto de entrega a la identificación y a las reglas. Si el documento era `DOUBTFUL`, la factura pasa después de `EXTRACTED` a `IN_REVIEW`. Si un oyente falla, la factura no se pierde: cada error se escribe en su traza (una fila `EXTRACTION_HANDLER_ERROR` por oyente fallido, sin cuenta, con el nombre del evento y el error), pasa por `EXTRACTED` y acaba en `IN_REVIEW`, y el job NO falla. Los nombres de los campos adicionales salen solo de la configuración key-value: el núcleo no nombra ningún campo de cliente. Las extensiones DEBEN registrarse con el decorador `BusinessPartnerPortalOnPurchaseInvoiceExtracted` (`@OnEvent(nombre, { suppressErrors: false })`): con un `@OnEvent` simple Nest traga y registra el error del oyente y el flujo no lo vería.

### Casos exhaustivos

| # | Documento | Oyentes | Estado final de la factura | Traza |
| - | --------- | ------- | -------------------------- | ----- |
| 1 | `INVOICE` | Todos terminan bien | `EXTRACTED`, después de que terminen | Sin fila |
| 2 | `DOUBTFUL` | Todos terminan bien | `IN_REVIEW` (pasando por `EXTRACTED`) | Sin fila |
| 3 | `INVOICE` | Alguno falla | `IN_REVIEW` (pasando por `EXTRACTED`) | Una fila `EXTRACTION_HANDLER_ERROR` por oyente fallido |
| 4 | `DOUBTFUL` | Alguno falla | `IN_REVIEW`, una sola vez | Una fila `EXTRACTION_HANDLER_ERROR` |
| 5 | cualquiera | Ninguno registrado | `EXTRACTED` (o `IN_REVIEW` si era dudoso) | Sin fila |
| 6 | cualquiera | — | Falta el estado `EXTRACTED` o `IN_REVIEW` en la máquina | El flujo falla con un error que nombra el estado; la factura queda en `RECEIVED` |

### Asunciones a verificar

- **[ASUNCIÓN]**: `emitAsync` rechaza en el PRIMER oyente que falla mientras los demás siguen ejecutándose, por eso el flujo usa `Promise.allSettled` sobre `listeners()`: espera a todos y traza todos los errores.
- **[ASUNCIÓN]**: si el job falla después de confirmar la factura (caso 6), el reintento no repite nada porque el documento ya está `PROCESSED`; la factura queda en `RECEIVED`, visible en el listado.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:63` — `main()`: invocación de oyentes, espera, trazas y transiciones
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extracted.event.ts` — nombre del evento y tipo de la carga, exportados desde el barrel `shared` del BC
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:190` — el job llama al flujo tras la transacción

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'moves to EXTRACTED only after a slow async handler has finished'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'carries the invoice id, the extra fields the OCR found and the configured names it did not find'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'goes EXTRACTED and then IN_REVIEW, after the handlers'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'writes the error to the invoice trace, with no account, before the invoice moves on'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'does not make the flow throw, so the extraction job does not fail'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-012** — crea la factura y confirma la transacción que precede a este flujo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura sobre la que corre este flujo.
