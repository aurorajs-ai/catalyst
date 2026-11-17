---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/purchase-invoice-header
  - business-partner-portal/business-partner
last_updated: 2026-11-17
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
  - clave de CIF
  - tin keys
  - normalización de CIF
  - tax id normalization
  - identificación de factura
  - invoice identification
  - veredicto
  - verdict
  - factura duplicada
  - duplicate invoice
  - estado contable del ERP
  - ERP accounting status
  - report-erp-status
  - erpStatusId
  - forzar duplicada
  - force duplicate
  - impuesto sin casar
  - unmatched tax
  - impuesto ambiguo
  - ambiguous tax
  - cuota de impuesto
  - tax amount
  - retención
  - withholding
  - suplido
  - pass-through
  - suma de líneas
  - totals check
  - tolerancia de redondeo
  - rounding tolerance
  - discrepancia
  - discrepancy
  - campo de línea
  - line field
  - campo personalizado de línea
  - line custom field
  - aprobar y reprocesar
  - approve and reprocess
  - issue
  - motivo de parada
  - reprocesar
  - reprocess
  - timeout
  - archivado
  - archive
  - bloqueo
  - hold
paths:
  - backend/src/@app/business-partner-portal/purchase-invoice-header/**
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/**
  - backend/src/database/procedures/business_partner_portal_set_purchase_invoice_header_invoice_number/**
  - backend/src/database/procedures/business_partner_portal_trg_set_purchase_invoice_header_invoice_number/**
  - backend/src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql
  - cliter/business-partner-portal/purchase-invoice-header.module.yaml
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/**
  - backend/src/@app/business-partner-portal/business-partner/application/create/business-partner-portal-create-business-partner.handler.ts
  - backend/src/@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.handler.ts
  - backend/src/database/migrations/drizzle/20261006161538_business_partner_tin_keys/**
  - backend/src/database/migrations/drizzle/20261006162708_backfill-business-partner-tin-keys/**
  - backend/src/database/migrations/drizzle/20261006231856_add-purchase-invoice-header-is-duplicate-forced/**
  - cliter/business-partner-portal/business-partner.module.yaml
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/**
  - cliter/business-partner-portal/purchase-invoice-trace.module.yaml
  - backend/src/@app/business-partner-portal/shared/extraction-step-two/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/**
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/**
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/**
  - backend/src/@app/business-partner-portal/legal-entity/application/test-archive-connection/**
  - backend/src/@api/business-partner-portal/purchase-invoice-header/**
  - backend/src/database/migrations/drizzle/20261023203110_remove-move-to-state-and-state-field-from-invoice-business-rules/**
---

# Reglas de Purchase Invoice Header

> **Glosario**:
>
> - **Número interno (`invoiceNumber`)**: número de la factura en nuestro sistema, distinto del `supplierInvoiceNumber` que imprime el proveedor.
> - **Evento «factura extraída»**: aviso síncrono (el flujo espera a sus oyentes) que las extensiones de cliente escuchan para completar campos no estándar antes de la identificación y las reglas.
> - **Campos adicionales**: los nombres que se piden al OCR, que son las `key` de las definiciones activas de campos personalizados de la cabecera y de la línea de factura; el núcleo no nombra ninguno ni crea definiciones.
> - **Issue**: motivo por el que la factura se para en un estado (por ejemplo `TAX_ERROR` en `IN_REVIEW`); se guarda en `issues`, cada uno pertenece a un único estado y nunca es una fase (BR-BPP-PURCHASE-INVOICE-HEADER-051).
> - **Rutina compartida**: identificar, decidir otra vez el paso 2 y mover a `EXTENDING` o `EXTRACTED`; la usan el fin de la extracción, la liberación por alta de proveedor y Reprocesar (BR-BPP-PURCHASE-INVOICE-HEADER-040).
> - **Campo personalizado**: campo definido por el cliente en runtime (`tools`, `hasCustomFields`) sin cambiar el esquema; se identifica por la `key` inmutable de su definición.

> **Estados de los agregados involucrados**:
>
> | Agregado               | Estados que usa esta regla                 |
> | ---------------------- | ------------------------------------------ |
> | Purchase Invoice Header | `RECEIVED`, `EXTENDING`, `EXTRACTED`, `PROCESSING`, `IN_REVIEW`, `BLOCKED`, `APPROVED`, `SENT`, `ARCHIVED`, `ERROR` |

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
- `cliter/business-partner-portal/purchase-invoice-header.module.yaml` — `invoiceNumber` con `readOnly: true`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the mapped header with the document legal entity and no supplier relation'` — el servicio no envía `invoiceNumber`.
- Sin prueba automática del SQL: se comprobó a mano contra un Postgres desechable (casos 1 a 6).

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-012** — crea la factura sin número; el trigger se lo da al insertar (derogada; la sustituye **BR-BPP-SUPPLIER-DOCUMENT-013**).

---

## BR-BPP-PURCHASE-INVOICE-HEADER-002 — Tras crear la factura se emite y se espera el evento «factura extraída»; después pasa a `EXTRACTED`, y a `IN_REVIEW` si el documento era dudoso o un oyente falló

| Campo      | Valor                                                                 |
| ---------- | --------------------------------------------------------------------- |
| Estado     | `derogated`                                                              |
| Severidad  | `blocking`                                                            |
| Origen     | Backlog T-147 (volcado de la extracción a la factura estructurada); derogada por BR-BPP-PURCHASE-INVOICE-HEADER-015    |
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

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:57` — `main()`: invocación de oyentes, espera, trazas y transiciones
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — extiende: tras sus casos 1 y 5 (factura limpia en `EXTRACTED`) la hace seguir la identificación; los casos 2 a 4 (`DOUBTFUL` u oyente fallido, `IN_REVIEW`) no la ejecutan.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — sustituye a BR-BPP-SUPPLIER-DOCUMENT-012 (derogada), que se cita arriba.

### Derogación

Derogada el 2026-10-11 por **BR-BPP-PURCHASE-INVOICE-HEADER-015** (Backlog T-165).
Razón: los nombres de los campos adicionales ya no salen de la configuración key-value sino de las definiciones activas de campos personalizados, y el flujo guarda ahora los valores extraídos de las definiciones de cabecera antes de emitir el evento; el Enunciado original («salen solo de la configuración key-value») ya no describe el comportamiento.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-003 — Dos CIF coinciden si comparten una de sus dos claves normalizadas (completa y sin las dos primeras letras)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142, decisión D11) |
| Trigger en | business-partner-portal/purchase-invoice-header (pasos «resolver» y liberación por maestro); business-partner-portal/business-partner (creación y actualización del socio) |
| Efecto en  | business-partner-portal/purchase-invoice-header (decide qué proveedor y qué sociedad se asignan); business-partner-portal/business-partner (columna `tinKeys`) |

### Enunciado

Un CIF se normaliza pasándolo a mayúsculas y eliminando TODO carácter fuera de `A-Z` y `0-9` (espacios, guiones, puntos, barras, paréntesis, etc.; solo ASCII, a propósito, para que el SQL de la migración de relleno defina lo mismo). Cada CIF normalizado produce dos claves: el valor completo y el valor sin sus dos primeros caracteres cuando ambos son letras (prefijo de país). Dos CIF coinciden cuando comparten al menos una clave; un CIF nulo o sin letras ni dígitos no coincide con nada. Una etiqueta impresa (`RNC`, `NIF`) NO se elimina: se conserva como letras, límite conocido. Los socios de negocio guardan sus claves en `business-partner.tinKeys` (`varchar[]`, índice GIN, `readOnly`, `NULL` cuando no hay ninguna clave), que calculan los manejadores de creación y de actualización por id a partir del `tin` resultante y que rellenó una migración Drizzle personalizada para los socios existentes; así la búsqueda de proveedor por CIF es un solapamiento de arrays indexado (BR-BPP-PURCHASE-INVOICE-HEADER-059) y no hay columna normalizada en las facturas.

### Casos exhaustivos

| # | CIF A | CIF B | ¿Coinciden? | Motivo |
| - | ----- | ----- | ----------- | ------ |
| 1 | `B-70000013` | `b70000013` | Sí | Misma clave completa tras normalizar mayúsculas y guion |
| 2 | `B 70000013` o `B.70000013` | `B70000013` | Sí | Espacios y puntos se eliminan |
| 3 | `B/70000013` o `(B)70000013` | `B70000013` | Sí | Cualquier carácter fuera de `A-Z0-9` se elimina |
| 4 | `ESB70000013` | `B70000013` | Sí | La clave sin prefijo de A (`B70000013`) es la clave completa de B |
| 5 | `FR 12 345678901` | `12345678901` | Sí | Prefijo `FR` de dos letras: la clave sin prefijo coincide |
| 6 | `ESB70000013` | `FRB70000013` | Sí | Comparten la clave sin prefijo `B70000013`; el prefijo de país no se compara |
| 7 | `B70000013` | `B70000013` | Sí | Una sola clave (sus dos primeros caracteres no son ambos letras), la misma |
| 8 | `B70000013` | `B70000010` | No | Ninguna clave en común |
| 9 | `RNC 101500156` | `101500156` | No | La etiqueta no se elimina: las claves son `RNC101500156` y `C101500156` (límite conocido) |
| 10 | Nulo, vacío o solo separadores (`-. `, `/_()`) | Cualquiera | No | No produce ninguna clave |
| 11 | `ES` | `ES` | Sí | Dos letras sin nada detrás: solo clave completa, no se genera clave vacía |
| 12 | Socio creado o actualizado con `tin` que produce claves | — | `tinKeys` = esas claves | Las calcula el manejador a partir del `tin` resultante (el del payload, o el guardado si el payload no lo trae) |
| 13 | Socio con `tin` nulo o sin letras ni dígitos | — | `tinKeys` = `NULL`, nunca un array vacío | — |
| 14 | Payload de creación o actualización que trae `tinKeys` | — | Se rechaza: el valor del cliente no llega al servicio | La columna es `readOnly` |
| 15 | Socio existente al aplicar la migración | — | `tinKeys` rellenada con la misma definición (SQL `regexp_replace(upper(tin), '[^A-Z0-9]', '', 'g')`) | Migración aplicada en el arranque; deja `NULL` si `tin` es nulo o queda vacío |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.ts:9` — `businessPartnerPortalTinKeys`: normalización ASCII y las dos claves
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.ts:19` — `businessPartnerPortalTinsMatch`: intersección de claves no vacía
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.ts:29` — `businessPartnerPortalTinKeysColumn`: valor de `tinKeys` (`NULL`, nunca vacío)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/index.ts:3` — el barrel exporta solo los tipos y la función pura
- `backend/src/@app/business-partner-portal/business-partner/application/create/business-partner-portal-create-business-partner.handler.ts:82` — creación: calcula `tinKeys` desde `payload.tin`
- `backend/src/@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.handler.ts:92` — actualización por id: recalcula desde el `tin` resultante y escribe `tinKeys` solo si cambia
- `backend/src/@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.schema.ts:25` — columna `tin_keys` (`varchar[]`) y, en `:42`, su índice GIN `bpp_business_partner_tin_keys`
- `backend/src/database/migrations/drizzle/20261006161538_business_partner_tin_keys/migration.sql` — columna e índice
- `backend/src/database/migrations/drizzle/20261006162708_backfill-business-partner-tin-keys/migration.sql` — relleno de los socios existentes
- `cliter/business-partner-portal/business-partner.module.yaml:77` — `tinKeys` con `readOnly: true`, GIN

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeys' > 'removes every character outside A-Z and 0-9: %j becomes the single key B70000013'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeys' > 'does not strip a printed label: RNC 101500156 does not match 101500156 (documented limit)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeys' > 'yields the full key and the key without a two-letter country prefix'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeys' > 'strips the prefix only when both leading characters are letters'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeys' > 'yields no prefix-less key when nothing follows the two letters'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeys' > 'yields no key for %j'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinsMatch' > 'matches the same CIF written in different forms'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinsMatch' > 'matches a CIF with a country prefix against the same CIF without it, in both directions'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinsMatch' > 'matches a French VAT number against its bare number'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinsMatch' > 'does not match different CIFs'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinsMatch' > 'matches nothing when either side is null or blank'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeysColumn' > 'is the keys of the tin'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeysColumn' > 'is NULL (not an empty array) for %j'`
- `backend/src/@app/business-partner-portal/business-partner/application/create/business-partner-portal-create-business-partner.handler.spec.ts:'tinKeys (system-computed from tin)' > 'stores the keys computed from the tin, inside the transaction, after the tenant provisioning'`
- `backend/src/@app/business-partner-portal/business-partner/application/create/business-partner-portal-create-business-partner.handler.spec.ts:'tinKeys (system-computed from tin)' > 'stores NULL, not an empty array, when the tin is NULL or has no letter or digit'`
- `backend/src/@app/business-partner-portal/business-partner/application/create/business-partner-portal-create-business-partner.handler.spec.ts:'tinKeys (system-computed from tin)' > 'rejects a payload that carries tinKeys: the client value never reaches the service'`
- `backend/src/@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.handler.spec.ts:'tinKeys' > 'recomputes the keys from the tin of the payload'`
- `backend/src/@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.handler.spec.ts:'tinKeys' > 'stores NULL keys when the tin is set to NULL'`
- `backend/src/@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.handler.spec.ts:'tinKeys' > 'recomputes the keys from the STORED tin when the payload carries none (heals a row without keys)'`
- `backend/src/@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.handler.spec.ts:'tinKeys' > 'rejects a payload that carries tinKeys: the client value never reaches the service'`
- Sin prueba automática del SQL de relleno (caso 15): su paridad con la función se midió una vez contra la base de datos con `db:query` sobre 7 casos (design.md D11).

### Asunciones a verificar

- **[ASUNCIÓN]**: `tinKeys` solo se mantiene en los dos manejadores del socio (único camino de escritura hoy); una escritura directa en SQL o por otro camino debe recalcular las claves con la misma expresión que la migración de relleno, o se desincroniza (design.md, riesgos).

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — usa esta comparación (y el solapamiento indexado de `tinKeys`) para casar proveedor y sociedad.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la liberación por alta de proveedor filtra con la misma comparación las facturas en revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-041** — la divergencia con el proveedor del canal PORTAL es «no coinciden» según esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-044** — la identificación que usa esta comparación sigue al fin de la extracción.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-004 — El paso «resolver» asigna proveedor y sociedad por CIF, con el canal PORTAL y la sociedad del canal como excepciones derivadas de los datos, sin bloquear ni avisar

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142) |
| Trigger en | business-partner-portal/purchase-invoice-header (cualquiera de las cuatro entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`businessPartnerId`, `legalEntityId`, campos copiados); business-partner-portal/purchase-invoice-trace (líneas de copia) |

### Enunciado

La identificación corre en dos pasos ordenados sobre una factura en `EXTRACTED`: «resolver» y «veredicto» (BR-BPP-PURCHASE-INVOICE-HEADER-014). El paso «resolver» asigna `businessPartnerId` y `legalEntityId` y copia los datos fiscales del maestro (BR-BPP-PURCHASE-INVOICE-HEADER-006), decidiendo solo con los datos actuales (sin contador ni marca de evaluaciones previas); NUNCA mueve la factura ni envía avisos: entrega un resultado (`outcome`) que es la única entrada del veredicto. Todas sus escrituras (cabecera y líneas de traza de copia) confirman o se revierten juntas, y no llama al OCR ni a ninguna IA.

El proveedor se decide así, en este orden: (1) sin proveedor en la factura y con proveedor en el documento de origen (canal PORTAL), se asigna ese, sea cual sea el CIF leído y su tipo; (2) con proveedor asignado cuyo `tin` en el maestro coincide con `supplierTin` de la factura, o cuyo maestro no tiene `tin`, se mantiene sin copiar; (3) en otro caso se busca por `supplierTin` entre los socios de negocio con una consulta `tinKeys` solapa con las claves del CIF de la factura (BR-BPP-PURCHASE-INVOICE-HEADER-003, índice GIN) y `type` contiene `SUPPLIER`, sin cargar todos los proveedores ni filtrar en memoria: uno solo se asigna; varios o ninguno (o sin CIF) dejan `businessPartnerId` a `NULL`. La sociedad se decide: (1) la asignada cuyo `tin` coincide con `legalEntityTin` se mantiene sin copiar; (2) una única sociedad cuyo `tin` coincide se asigna aunque el canal fijara otra; (3) con varias, ninguna o sin CIF se conserva la asignada (la del canal al crear), se copia sobre la factura y el resultado informa del CIF leído.

### Casos exhaustivos

| # | Dimensión | Situación al evaluar | `businessPartnerId` / `legalEntityId` resultante | Estado en el `outcome` | ¿Copia del maestro? |
| - | --------- | -------------------- | ------------------------------------------------ | ---------------------- | ------------------- |
| 1 | Proveedor | Sin proveedor en la factura y el documento trae uno (PORTAL), con cualquier CIF leído y cualquier `type` | El del canal | `ASSIGNED_BY_CHANNEL` (con la divergencia de BR-BPP-PURCHASE-INVOICE-HEADER-008 si procede) | Sí |
| 2 | Proveedor | Asignado y `supplierTin` coincide con el `tin` del maestro | El asignado | `KEPT` | No |
| 3 | Proveedor | Asignado y el maestro no tiene `tin` | El asignado | `KEPT` (un maestro sin `tin` no contradice nada; una factura PORTAL reevaluada nunca da `NOT_FOUND`) | No |
| 4 | Proveedor | Asignado con CIF que ya no coincide, o sin asignar: la consulta (`tinKeys` solapa + `type` contiene `SUPPLIER`) devuelve un único socio | Ese socio | `ASSIGNED_BY_TIN` | Sí |
| 5 | Proveedor | La consulta devuelve dos o más socios | `NULL` | `SEVERAL` | No |
| 6 | Proveedor | La consulta no devuelve ninguno, o la factura no trae CIF (sin claves no se consulta) | `NULL` (quita un proveedor asignado cuyo CIF ya no coincide) | `NOT_FOUND` | No |
| 7 | Proveedor | El CIF solo coincide con un socio sin `SUPPLIER` en `type` (p. ej. `CUSTOMER`): la consulta lo excluye | `NULL`; no es candidato | `NOT_FOUND` | No |
| 8 | Sociedad | La asignada tiene `tin` y coincide con `legalEntityTin` | La asignada | `KEPT` | No |
| 9 | Sociedad | Una única sociedad coincide con `legalEntityTin`, aunque el canal fijara otra | Esa sociedad | `ASSIGNED_BY_TIN` | Sí |
| 10 | Sociedad | Varias o ninguna coinciden, o no hay CIF de cliente, y hay sociedad asignada | La asignada | `WITHOUT_LEGAL_ENTITY` con el CIF leído | Sí: sobrescribe el CIF leído, así la siguiente evaluación coincide |
| 11 | Sociedad | Igual que el 10 pero sin sociedad asignada | `NULL` | `WITHOUT_LEGAL_ENTITY` con el CIF leído | No |
| 12 | Escritura | Hay ids o campos que cambian, o líneas de traza | Cabecera y trazas en UNA transacción; si falla la traza no queda nada | — | — |
| 13 | Escritura | Nada cambia (`KEPT` y `KEPT`) | Sin transacción | — | No |

### Diagrama de cascada

```
entrada de identificación (BR-...-007)
  │
  ▼
resolver ── lee factura + documento de origen (+ maestros)
  │   decide proveedor y sociedad con los datos actuales
  │   ┌── transacción única ─────────────────────────┐
  │   │ cabecera (ids + campos copiados)             │
  │   │ trazas SUPPLIER_/LEGAL_ENTITY_DATA_COPIED    │
  │   └──────────────────────────────────────────────┘
  ▼
outcome { proveedor, sociedad, divergencia }  ──►  veredicto (BR-...-014)
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:70` — `main()`: lee factura y documento, resuelve proveedor y sociedad sobre los valores leídos antes de copiar y devuelve el `outcome`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:104` — transacción única (la apertura está en `:105`): actualización de cabecera y líneas de traza
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:144` — proveedor, caso 1: canal PORTAL
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:167` — proveedor, caso 2: asignado que coincide o sin `tin`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:179` — proveedor, caso 3: consulta `tinKeys` solapa con las claves del CIF + `type` contiene `SUPPLIER` (el resultado ES el conjunto de candidatos)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:222` — sociedad, caso 1: la asignada coincide
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:235` — sociedad, caso 2: coincidencia única (las sociedades, tabla pequeña de configuración, se comparan en memoria)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:253` — sociedad, caso 3: se conserva la asignada y se informa del CIF leído
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.ts:28` — tipo del `outcome`, la única entrada del veredicto; la evaluación del motor de reglas (BR-BPP-PURCHASE-INVOICE-HEADER-032) puede sustituir su `supplier` por `ASSIGNED_BY_RULE` sin discrepancia
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:32` — `main()`: resolver, evaluación del motor de reglas (BR-BPP-PURCHASE-INVOICE-HEADER-032) y veredicto; el `outcome` pasa sin cambios salvo tras una asociación por regla

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'assigns the channel supplier even when the CIF read belongs to another one, and reports the mismatch'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'assigns the channel supplier even when it is not of type SUPPLIER'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'keeps the assigned supplier without a copy when the CIF matches its tin'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'keeps an assigned supplier whose master tin is NULL: a PORTAL re-evaluation never reports NOT_FOUND'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'searches by the stored keys of the invoice CIF among the SUPPLIER partners and assigns the only candidate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'sends every key of the CIF, prefix included, to the overlap'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'uses the result of the query as the candidate set: no second filter in memory'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'does not filter on `tin`: the previous null check is gone'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'assigns none and reports SEVERAL when two candidates share the CIF'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'reports NOT_FOUND and leaves the id NULL when the query finds no candidate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'clears a previously assigned supplier whose CIF no longer matches anything'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'reports NOT_FOUND without searching when the invoice carries no CIF'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'keeps the assigned legal entity without a copy when the customer CIF matches'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'lets a unique customer CIF match override the channel legal entity and copies it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'keeps the assigned one, copies it and reports the CIF read when %s'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'treats a missing customer CIF like one without a legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'copies nothing when no legal entity is assigned and none matches'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'persistence' > 'writes the header update and the copy trace lines in one transaction with the transaction in the repository options'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'persistence' > 'persists nothing when a trace write rejects'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'has no OCR provider among its dependencies: re-running never repeats the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'runs resolve with the invoice and the origin, then the rules, then hands the outcome to the verdict unchanged, then checks duplicates, then validates the taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'does not run the verdict when resolve fails'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — extiende: la identificación empieza cuando esa regla deja la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — comparación de CIF y claves almacenadas (`business-partner.tinKeys`) que usan todas las decisiones de esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — veredicto: consume el `outcome` de este paso y es quien mueve y avisa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — define qué se copia del maestro cuando este paso asigna.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las cuatro entradas desde las que corre este paso.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — divergencia de CIF del proveedor del canal (caso 1 de esta regla).
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — las tablas de identificación y de negocio del motor de reglas se evalúan, por ese orden, entre este paso y el veredicto.
- **BR-BPP-SUPPLIER-DOCUMENT-003** — el documento de origen aporta el canal y la sociedad por el vínculo 1:1 con la factura.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-038**. Razón breve: el resolver ya no asigna el proveedor del canal cuando el CIF leído lo contradice, y una sociedad sin coincidencia única ya no se copia.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-005 — El paso «veredicto» bloquea sin proveedor, manda a revisión con varios proveedores o CIF de cliente sin sociedad, y el proveedor tiene prioridad

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142; derogada por BR-BPP-PURCHASE-INVOICE-HEADER-014) |
| Trigger en | business-partner-portal/purchase-invoice-header (resultado del paso «resolver», BR-BPP-PURCHASE-INVOICE-HEADER-004) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`); business-partner-portal/purchase-invoice-trace (`CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SUPPLIER_TIN_MISMATCH`); avisos a los contactos de la sociedad (`BLOCKED_WITHOUT_SUPPLIER`, `SUPPLIER_TIN_MISMATCH`, `INVOICE_IN_REVIEW`) |

### Enunciado

El veredicto actúa solo sobre el `outcome` del paso «resolver», sin releer los campos copiados, con esta prioridad: sin proveedor (`NOT_FOUND`), la factura pasa a `BLOCKED_WITHOUT_SUPPLIER` y se avisa `BLOCKED_WITHOUT_SUPPLIER` a la sociedad de la factura, y este caso gana a cualquier otro; con varios proveedores (`SEVERAL`) o CIF de cliente sin sociedad (`WITHOUT_LEGAL_ENTITY`), pasa a `IN_REVIEW`; en otro caso se queda en `EXTRACTED`. Un CIF de cliente sin sociedad escribe SIEMPRE una traza `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` con el CIF leído, sea cual sea el estado final. Los movimientos son transiciones automáticas; las trazas se escriben primero (en una transacción) porque registran lo que vio la evaluación aunque el movimiento falle; los avisos salen solo después de confirmado el movimiento y solo si la factura tiene sociedad.

### Casos exhaustivos

| # | Proveedor | Sociedad | Estado final | Traza `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` | Aviso |
| - | --------- | -------- | ------------ | ----------------------------------------- | ----- |
| 1 | `NOT_FOUND` | Resuelta (`KEPT` o `ASSIGNED_BY_TIN`) | `BLOCKED_WITHOUT_SUPPLIER` | No | `BLOCKED_WITHOUT_SUPPLIER` a la sociedad |
| 2 | `NOT_FOUND` | `WITHOUT_LEGAL_ENTITY` | `BLOCKED_WITHOUT_SUPPLIER` (el proveedor gana) | Sí | `BLOCKED_WITHOUT_SUPPLIER` a la sociedad del canal |
| 3 | `SEVERAL` | Resuelta | `IN_REVIEW` | No | Solo el `INVOICE_IN_REVIEW` de la entrada al estado |
| 4 | Resuelto (`KEPT`, `ASSIGNED_BY_CHANNEL`, `ASSIGNED_BY_TIN`) | `WITHOUT_LEGAL_ENTITY` | `IN_REVIEW` | Sí | Solo el `INVOICE_IN_REVIEW` de la entrada al estado |
| 5 | `SEVERAL` | `WITHOUT_LEGAL_ENTITY` | `IN_REVIEW` | Sí | Solo el `INVOICE_IN_REVIEW` |
| 6 | Resuelto | Resuelta | Se queda en `EXTRACTED` | No | Ninguno, sin movimiento |
| 7 | `NOT_FOUND` | Sin sociedad en la factura | `BLOCKED_WITHOUT_SUPPLIER` | Según la sociedad (sí si `WITHOUT_LEGAL_ENTITY`) | Ninguno: sin sociedad no se avisa |
| 8 | `NOT_FOUND` y el movimiento falla (p. ej. estado sin configurar) | cualquiera | La factura no se mueve y el error se propaga | Se conserva lo ya escrito | Ninguno: se avisa después del movimiento |
| 9 | Proveedor del canal con divergencia de CIF | cualquiera | El que dicten las filas 1 a 6; la divergencia no mueve por sí misma | Según la sociedad | Ver BR-BPP-PURCHASE-INVOICE-HEADER-008 |

### Diagrama de cascada

```
outcome del resolver
  │
  ▼
trazas de revisión (una transacción)  ── CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY, SUPPLIER_TIN_MISMATCH
  │
  ▼
¿proveedor NOT_FOUND? ── sí ──► mover a BLOCKED_WITHOUT_SUPPLIER (automático)
  │ no                              │
  ▼                                 ▼ (tras confirmar el movimiento, con sociedad)
¿SEVERAL o WITHOUT_LEGAL_ENTITY? ─ sí ─► mover a IN_REVIEW (automático) ─► entrada de estado: aviso INVOICE_IN_REVIEW
  │ no                              aviso BLOCKED_WITHOUT_SUPPLIER
  ▼
queda en EXTRACTED (sin aviso)
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:37` — `main()`: el veredicto completo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:51` — trazas de revisión, escritas antes del movimiento en una transacción
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:80` — prioridad: `NOT_FOUND` bloquea; `SEVERAL` o `WITHOUT_LEGAL_ENTITY` mandan a `IN_REVIEW`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:86` — sin sociedad no hay avisos
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:104` — aviso `BLOCKED_WITHOUT_SUPPLIER` tras el movimiento
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:105` — `moveTo()`: transición automática por código de estado; falla nombrando el estado si no está configurado
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:40` — entrada a un estado de revisión: envía `INVOICE_IN_REVIEW` salvo `BLOCKED_WITHOUT_SUPPLIER`/`DUPLICATE` y facturas sin sociedad

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'blocks an invoice without supplier and notifies its legal entity after the move resolves'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'lets a missing supplier win over a customer CIF without legal entity, and still traces the CIF read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sends several suppliers to review without a notice of its own (state entry sends it)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sends a customer CIF without legal entity to review and traces the CIF read, inside a transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'leaves a fully identified invoice alone: no move, no notice, no trace'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sends no notice of any kind when the invoice has no legal entity, but still moves and traces'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'keeps the trace lines and sends no notice when the move fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'has no OCR provider among its dependencies: re-running never repeats the OCR'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'notice on entering a review state' > 'does not emit INVOICE_IN_REVIEW for %s (its own notice is emitted elsewhere)'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-002** — extiende: esa regla deja la factura en `EXTRACTED`; esta decide si sigue ahí, se bloquea o va a revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — paso «resolver», productor del `outcome` que consume esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — el CIF de cliente leído se sobrescribe con la copia; por eso el `outcome` lo lleva aparte.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — entradas que invocan el veredicto.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la divergencia de CIF se traza y avisa desde este mismo paso, sin mover.
- **BR-AUTOMATION-STATE-MACHINE-003** — los movimientos usan las aristas automáticas sembradas.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-10 por **BR-BPP-PURCHASE-INVOICE-HEADER-014** (Backlog T-135).
Razón: el veredicto solo mueve y avisa del bloqueo mientras la factura sigue en `EXTRACTED` (una acción del motor de reglas puede haberla movido antes) y trata como resuelto un proveedor asignado por una regla; el Enunciado original («sin proveedor gana a cualquier otro») ya no describe ese comportamiento.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-006 — Al asignar proveedor o sociedad se vuelcan los datos fiscales del maestro y un cambio posterior del maestro no toca la factura

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142) |
| Trigger en | business-partner-portal/purchase-invoice-header (asignación por el paso «resolver» o por un usuario en la actualización por id, o por el revisor al seleccionar proveedor o sociedad en el guardado de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`supplierLegalName`, `supplierTin`, `fiscalPositionId`, `legalEntityLegalName`, `legalEntityTin`); business-partner-portal/purchase-invoice-trace (`SUPPLIER_DATA_COPIED`, `LEGAL_ENTITY_DATA_COPIED`) |

### Enunciado

Cada vez que el paso «resolver» o un usuario asigna un proveedor o una sociedad, se copian del maestro vigente en ese momento: del proveedor, `supplierLegalName` = nombre del `tenant` del socio, `supplierTin` = `tin` del socio solo si lo tiene, y `fiscalPositionId` = `purchasesFiscalPositionId` solo si la factura no tiene posición fiscal (sigue siendo editable); de la sociedad, `legalEntityLegalName` = `legalName` si existe y, si no, `name`, y `legalEntityTin` = `tin` solo si lo tiene. Un `tin` nulo en el maestro nunca borra el CIF que ya lleva la factura, y la dirección del proveedor nunca se toca (la lee el OCR). Cada copia deja UNA línea de traza con el origen (`IDENTIFICATION`, `MANUAL_ASSIGNMENT` o `RE_IDENTIFICATION`), el id asignado y el valor anterior y nuevo de cada campo escrito, en la misma transacción que la copia; la cuenta es la del usuario en una asignación manual y `NULL` cuando actuó el sistema. Asignar de nuevo repite la copia con los valores actuales; un cambio posterior en el maestro NO modifica ninguna factura asignada, porque nada escucha esos cambios salvo la liberación de BR-BPP-PURCHASE-INVOICE-HEADER-007, que solo toca facturas `BLOCKED_WITHOUT_SUPPLIER` (sin proveedor).

En la asignación manual (actualización por id), la copia solo corre cuando `businessPartnerId` o `legalEntityId` del payload es no nulo y distinto del guardado; los valores copiados ganan a los `supplier*`/`legalEntity*` del mismo payload, y la copia y sus trazas se confirman en la misma transacción que el resto de la actualización. En el guardado de la revisión, además de un id que cambia, la copia corre cuando el revisor selecciona el proveedor o la sociedad en su selector (`isSupplierSelected` / `isLegalEntitySelected`), aunque sea el mismo: es una decisión explícita del revisor de repetir la copia con los valores actuales del maestro, con origen `MANUAL_ASSIGNMENT` y la cuenta del revisor. Un selector sin tocar no copia, y un cambio posterior del maestro sigue sin modificar ninguna factura por sí solo.

### Casos exhaustivos

| # | Quién asigna | Situación | Resultado en la factura | Traza |
| - | ------------ | --------- | ----------------------- | ----- |
| 1 | Resolver o usuario | Proveedor con `tenant` de nombre «Acme Supplies SL» y `tin` `B70000013` | `supplierLegalName` = «Acme Supplies SL», `supplierTin` = `B70000013`; la dirección conserva lo leído | `SUPPLIER_DATA_COPIED` con previo/nuevo de cada campo |
| 2 | Resolver o usuario | El `tin` del proveedor es `NULL` | `supplierTin` no se escribe: se conserva el CIF leído | La línea no incluye `supplierTin` |
| 3 | Resolver o usuario | El socio no tiene `tenant` con nombre | `supplierLegalName` no se escribe | La línea no incluye `supplierLegalName` |
| 4 | Resolver o usuario | Factura sin posición fiscal y proveedor con `purchasesFiscalPositionId` P | `fiscalPositionId` = P | Incluida en la línea |
| 5 | Resolver o usuario | La factura ya tiene posición fiscal Q (o el payload la trae), o el proveedor no tiene ninguna | `fiscalPositionId` se conserva (Q) | No incluida |
| 6 | Resolver o usuario | Sociedad con `legalName` «ACME Norte SA» y `name` «ACME Norte» | `legalEntityLegalName` = «ACME Norte SA» | `LEGAL_ENTITY_DATA_COPIED` |
| 7 | Resolver o usuario | Sociedad con `legalName` `NULL` y `name` «ACME Sur» | `legalEntityLegalName` = «ACME Sur» | `LEGAL_ENTITY_DATA_COPIED` |
| 8 | Resolver o usuario | El `tin` de la sociedad es `NULL` | `legalEntityTin` no se escribe | La línea no incluye `legalEntityTin` |
| 9 | Resolver o usuario | Se asigna de nuevo tras corregir el `tin` en el maestro | La factura recibe el `tin` corregido | Nueva línea con los valores actuales |
| 10 | Cualquiera | El maestro cambia (`tin`, nombre del `tenant`) tras la asignación | La factura conserva lo copiado | Ninguna |
| 11 | Usuario (actualización por id) | `businessPartnerId` o `legalEntityId` cambia a un valor no nulo | Copia; los valores copiados ganan a los `supplier*`/`legalEntity*` del mismo payload; todo en una transacción | Origen `MANUAL_ASSIGNMENT` con la cuenta del usuario |
| 12 | Usuario (actualización por id) | El id no cambia y se corrige, p. ej., `supplierLegalName` | No hay copia; se guarda el nombre editado | Ninguna |
| 13 | Usuario (actualización por id) | El proveedor se borra (`businessPartnerId` nulo) | No es una asignación: no hay copia | Ninguna |
| 14 | Usuario (actualización por id) | Se asigna un socio cuyo `type` no incluye `SUPPLIER` | Se acepta y se copia (la asignación manual no filtra por tipo) | `SUPPLIER_DATA_COPIED` |
| 15 | Usuario (guardado de la revisión) | El revisor selecciona un proveedor en el selector (`isSupplierSelected`), aunque sea el mismo que ya tiene la factura | Copia de nuevo del maestro vigente: `supplierLegalName`, `supplierTin` y `fiscalPositionId` solo si la factura no tiene (como en los casos 1 a 5); los valores copiados ganan a los del mismo payload | `SUPPLIER_DATA_COPIED` con origen `MANUAL_ASSIGNMENT` y la cuenta del revisor |
| 16 | Usuario (guardado de la revisión) | El revisor selecciona una sociedad en el selector (`isLegalEntitySelected`), aunque sea la misma; también asigna una a una factura que no tiene | Copia de nuevo `legalEntityLegalName` y `legalEntityTin` del maestro vigente (como en los casos 6 a 8) | `LEGAL_ENTITY_DATA_COPIED` con origen `MANUAL_ASSIGNMENT` y la cuenta del revisor |
| 17 | Usuario (guardado de la revisión) | El selector no se toca (`isSupplierSelected` / `isLegalEntitySelected` falso) y el id no cambia | No hay copia: se conserva lo guardado, incluido un valor editado a mano o un CIF anterior | Ninguna |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.ts:59` — `supplier()`: valores del proveedor y línea de traza (devuelve, no persiste)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.ts:114` — `legalEntity()`: valores de la sociedad y línea de traza
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:104` — el resolver persiste valores y trazas en una transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:112` — `Obj.diffAtomic`: solo un id que cambia es una asignación
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:121` — copia de la asignación manual, con la cuenta del usuario y la posición fiscal resultante del payload
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:152` — los valores copiados se mezclan sobre el delta del payload (ganan)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:163` — delta y trazas en una única transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:142` — `prepare()`: `supplierId` / `legalEntityId` toman el id del payload cuando cambia o cuando el revisor lo selecciona (`isSupplierSelected` / `isLegalEntitySelected`), aunque sea el mismo (:144 la sociedad); la copia lleva origen `MANUAL_ASSIGNMENT` y la cuenta
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:139` — el guardado de la revisión pasa a `prepare()` las dos banderas del selector, que el payload de update-by-id no tiene

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'reads the partner with its tenant relation'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'copies the tenant name, the master tin and the fiscal position, and leaves the address out'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'keeps the invoice CIF out of the result when the master tin is NULL'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'does not preselect the fiscal position when the invoice already has one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'does not write a fiscal position when the partner has none'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'builds a trace line with origin, id and previous/new value of every written field'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'copies the CURRENT master values when the supplier is assigned again after the master changed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'prefers the legal name over the name'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'falls back to the name when the legal name is NULL'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'leaves the invoice customer CIF out of the result when the master tin is NULL'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'copies the CURRENT master values when the legal entity is assigned again after the master changed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'builds a trace line with previous and new values'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'freeze after the assignment' > 'does not rewrite the invoice when the master changes later: a kept supplier is never copied again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'persistence' > 'records the origin it was called with'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'assignment of a supplier or a legal entity' > 'copies the master data of a changed supplier, with its trace, in one transaction and with the account'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'assignment of a supplier or a legal entity' > 'lets the copied values win over the supplier values of the same payload'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'assignment of a supplier or a legal entity' > 'copies the master data of a changed legal entity and traces it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'assignment of a supplier or a legal entity' > 'does not copy when the id is unchanged: the edited name is stored as sent'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'assignment of a supplier or a legal entity' > 'does not copy when the supplier is cleared (a null id is not an assignment)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'assignment of a supplier or a legal entity' > 'accepts a partner that is not of type SUPPLIER: the manual assignment has no type filter'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'prepare' > 'repeats the copy, with its MANUAL_ASSIGNMENT trace, when the same supplier is selected again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'prepare' > 'does not copy when the supplier is unchanged and no selection is reported'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'prepare: legal-entity selection' > 'repeats the legal-entity copy, with its MANUAL_ASSIGNMENT trace, when the same legal entity is selected again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'prepare: legal-entity selection' > 'does not copy an unchanged legal entity when no selection is reported'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler' > 'legal entity and supplier selection' > 'derives from the legal entity of the payload and copies its master data when it is selected, even unchanged'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler' > 'legal entity and supplier selection' > 'an untouched selector copies nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler' > 'legal entity and supplier selection' > 're-selecting the same supplier repeats the copy with the trace of the reviewer'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'business-partner-portal — purchase invoice review: preview and save (e2e)' > 'save' > 'supplier master-data copy' > 'copies once on a change, not on an untouched selector, and again on a re-selection of the same supplier'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — paso «resolver»: decide cuándo se asigna y llama a esta copia.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto usa el CIF de cliente leído ANTES de que esta copia lo sobrescriba.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — la liberación por maestro solo mueve facturas bloqueadas sin proveedor, por eso no rompe el congelado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — la acción `ASSOCIATE_TO_SUPPLIER` de la tabla de identificación del motor de reglas también asigna proveedor y repite esta copia con origen `RULES_ENGINE`; ese caso lo cubre aquella regla (caso 1), no esta.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — la dirección del proveedor que escribe la extracción es la que esta copia nunca toca.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — el guardado de la revisión es la operación que trae los selectores; la derivación de importes es independiente de esta copia.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-039**. Razón breve: la copia del maestro se conserva, pero ahora la disparan la identificación de `RECEIVED` y de cada `PROCESSING`, no las cuatro entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-007 — Los pasos programáticos se repiten en cada entrada manual a `EXTRACTED`, en la asignación manual desde `BLOCKED_WITHOUT_SUPPLIER` y cuando el maestro trae el proveedor

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142) |
| Trigger en | business-partner-portal/purchase-invoice-header (fin de extracción, transición manual, actualización por id); business-partner-portal/business-partner (eventos `created` y `updated`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId` y campos de identificación vía BR-BPP-PURCHASE-INVOICE-HEADER-004 y -014) |

### Enunciado

La identificación (resolver, veredicto y control de duplicados de BR-BPP-PURCHASE-INVOICE-HEADER-009) se invoca de forma EXPLÍCITA desde cinco puntos y nunca desde un oyente del evento de transición: (1) al completar la extracción, solo con la factura limpia en `EXTRACTED`; (2) tras cada transición MANUAL hacia `EXTRACTED` (la transición manual genérica rechaza con conflicto una factura que está en `DUPLICATE`, ver BR-BPP-PURCHASE-INVOICE-HEADER-009: de ahí solo se sale con «forzar duplicada»); (3) tras una asignación manual de proveedor sobre una factura `BLOCKED_WITHOUT_SUPPLIER`, que la devuelve a `EXTRACTED` por la arista automática (sin la comprobación de rol de la transición manual, decisión del propietario) y la reidentifica; (4) cuando se crea o actualiza en el maestro un socio con `tin` y `type` que contiene `SUPPLIER`, que libera cada factura `BLOCKED_WITHOUT_SUPPLIER` cuyo `supplierTin` coincide. (5) tras «forzar duplicada», que devuelve la factura de `DUPLICATE` a `EXTRACTED` y la reidentifica (BR-BPP-PURCHASE-INVOICE-HEADER-009). Repetirlo no vuelve a llamar al OCR ni a ninguna IA ni recrea la factura; el origen de la copia es `IDENTIFICATION` en (1) y `RE_IDENTIFICATION` en (2), (3), (4) y (5). Un movimiento automático hacia `EXTRACTED` no ejecuta la identificación por sí mismo: la ejecuta quien lo hizo.

### Casos exhaustivos

| # | Entrada | Situación | Qué ocurre |
| - | ------- | --------- | ---------- |
| 1 | Fin de extracción | Documento `INVOICE` y ningún oyente del evento «factura extraída» falló | Factura en `EXTRACTED` y se ejecuta la identificación con origen `IDENTIFICATION` |
| 2 | Fin de extracción | Documento `DOUBTFUL` | La factura acaba en `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-015); no se identifica |
| 3 | Fin de extracción | Algún oyente falló | La factura acaba en `IN_REVIEW`; no se identifica |
| 4 | Transición manual | Destino `EXTRACTED` (p. ej. desde `IN_REVIEW`) | Tras confirmar el movimiento se identifica con origen `RE_IDENTIFICATION` y se devuelve la factura releída, en el estado que dejó el veredicto |
| 5 | Transición manual | Destino distinto de `EXTRACTED` | No se identifica |
| 6 | Transición manual | El puerto rechaza la transición | No se identifica; el error se propaga |
| 7 | Transición automática | Destino `EXTRACTED` | La transición no identifica; solo lo hace quien la invocó con su propia llamada |
| 8 | Actualización por id | Se asigna un proveedor (id no nulo y cambiado) a una factura en `BLOCKED_WITHOUT_SUPPLIER` | Tras confirmar la actualización: movimiento automático a `EXTRACTED` y identificación `RE_IDENTIFICATION`; se devuelve la factura releída después del veredicto |
| 9 | Actualización por id | Se asigna un proveedor en otro estado (`IN_REVIEW`, `EXTRACTED`, `DUPLICATE`) | Se copian los datos, la factura no se mueve ni se identifica; un revisor usa la transición manual, salvo desde `DUPLICATE`, que solo sale con la operación «forzar duplicada» (BR-BPP-PURCHASE-INVOICE-HEADER-009) |
| 10 | Actualización por id | En `BLOCKED_WITHOUT_SUPPLIER` solo se asigna sociedad, o se borra el proveedor | No se mueve |
| 11 | Actualización por id | Falla la transacción de la actualización | No se mueve ni se identifica |
| 12 | Maestro | Se crea o actualiza un socio con `tin` y `type` con `SUPPLIER` y hay facturas `BLOCKED_WITHOUT_SUPPLIER` con `supplierTin` coincidente | Cada una pasa a `EXTRACTED` por la arista automática y se identifica con `RE_IDENTIFICATION` (asigna y copia) |
| 13 | Maestro | El socio no tiene `tin` o su `type` no incluye `SUPPLIER` | No se lee ninguna factura |
| 14 | Maestro | Factura bloqueada con CIF distinto, o factura que ya no está bloqueada | No se mueve (filtro por estado y por CIF) |
| 15 | Maestro | `tin` del socio `B/70000013` y factura bloqueada con CIF leído `ES-B70000013` | Coinciden con la normalización ampliada de BR-BPP-PURCHASE-INVOICE-HEADER-003: se libera |
| 16 | Maestro | Falla una factura | Se registra en el log y continúa con la siguiente; el evento no espera, así que nunca falla la operación del maestro |
| 17 | Maestro | El estado `BLOCKED_WITHOUT_SUPPLIER` no está configurado | El oyente falla visiblemente con un error que nombra el estado |
| 18 | Actualización por id | Cualquier otro guardado de una factura editable, incluido el que cambia `businessPartnerId` o `legalEntityId` fuera de `BLOCKED_WITHOUT_SUPPLIER` (caso 9, que copia los datos del maestro) | Tras confirmar el guardado, y su copia si la hubo, se ejecutan SOLO las dos evaluaciones del motor de reglas, identificación y luego negocio (BR-BPP-PURCHASE-INVOICE-HEADER-032), con la cuenta del usuario; no se ejecuta la identificación |
| 19 | Actualización por id | Caso 8 (liberación de una factura bloqueada) | La identificación completa ya incluye la evaluación del motor: se ejecuta una sola vez, sin segunda evaluación |

### Diagrama de cascada

```
(1) fin de extracción ──────────────┐
(2) transición manual a EXTRACTED ──┤
(3) asignación manual de proveedor  │
    sobre BLOCKED_WITHOUT_SUPPLIER ─┼─► [mover a EXTRACTED, automático, en 3 y 4]
(4) maestro crea/actualiza SUPPLIER ┘            │
                                                 ▼
                      resolver (-004) ─► veredicto (-014) ─► BLOCKED / IN_REVIEW / EXTRACTED
                                                                  │
                                              avisos a contactos de la sociedad
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:113` — entrada 1: `DOUBTFUL` o fallo de oyente van a `IN_REVIEW` y no identifican; solo una factura limpia llega a la llamada de la línea 119
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:104` — entrada 2: solo identifica si la transición no es automática y el destino es `EXTRACTED`, con la cuenta del usuario
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:254` — entrada 3: asignación de proveedor sobre `BLOCKED_WITHOUT_SUPPLIER`, tras confirmar la actualización (la actualización por id llama a `afterCommit()` en `update/…-by-id.handler.ts:76`); cualquier otro guardado ejecuta solo las dos evaluaciones del motor (`:261` y `:262`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.ts:44` — entrada 4: oyente de `created` y `updated` del socio
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.ts:62` — liberación factura a factura, con su propio `try/catch`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:68` — cuerpo de la transición extraído del manejador para que el flujo no dependa de él (evita un ciclo de DI/ESM)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:69` — pipeline común a las cuatro entradas (incluye la evaluación del motor de reglas)

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'identification' > 'runs with the IDENTIFICATION origin right after the invoice reaches EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'identification' > 'does not run when the document was doubtful'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'identification' > 'does not run when a listener failed'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'identification on a manual entry into EXTRACTED' > 're-runs the programmatic steps after the move and returns the invoice the verdict left'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'identification on a manual entry into EXTRACTED' > 'does not run for an automatic transition into EXTRACTED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'identification on a manual entry into EXTRACTED' > 'does not run for a manual transition into another state'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'identification on a manual entry into EXTRACTED' > 'does not run when the port rejects the transition'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'release of a BLOCKED_WITHOUT_SUPPLIER invoice' > 'moves it to EXTRACTED and identifies it again, both after the update has committed'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'release of a BLOCKED_WITHOUT_SUPPLIER invoice' > 'returns the invoice as the verdict left it (the final read comes after identification)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'release of a BLOCKED_WITHOUT_SUPPLIER invoice' > 'does not move it when only a legal entity is assigned'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'release of a BLOCKED_WITHOUT_SUPPLIER invoice' > 'does not move it when the supplier is cleared'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'release of a BLOCKED_WITHOUT_SUPPLIER invoice' > 'does not move it, nor identify it, when the transaction fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'does not move an invoice in %s when a supplier is assigned'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'listens to both the created and the updated event of a business partner'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'releases only the blocked invoices whose CIF matches, each moved and then identified'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'matches with the widened normalization: a partner tin B/70000013 releases an invoice read as ES-B70000013'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'logs a failing invoice and still releases the next one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'logs an invoice whose identification fails and goes on with the next'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'leaves an invoice that is no longer blocked untouched, even with the same CIF (the state filter is what protects it)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'releases nothing for a partner without tin, without reading any invoice'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'releases nothing for a partner whose type lacks SUPPLIER: the invoices are never read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'fails visibly when the blocked state is not configured'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'depends only on resolve, the rules evaluation, verdict, the duplicate check and the tax validation: no OCR provider, so re-running never repeats the OCR'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'re-evaluation of the rules after a manual correction' > 'runs ONLY the rules evaluation after the save commits, with the invoice and the handler meta (account included)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'re-evaluation of the rules after a manual correction' > 'does not evaluate twice when the save releases a BLOCKED_WITHOUT_SUPPLIER invoice: the identification already includes the evaluation'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — extiende: esa regla decide cuándo una factura recién extraída llega limpia a `EXTRACTED` (entrada 1); sus casos 2 a 4 no identifican.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** y **-014** — los dos pasos que ejecutan las cuatro entradas.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia de la asignación manual (entrada 3) y su congelado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — comparación de CIF con la que la entrada 4 elige las facturas.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — las dos evaluaciones del motor de reglas que la identificación incluye y que cada guardado manual vuelve a ejecutar (casos 18 y 19).
- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — extiende esta regla: la primera pasada (origen `IDENTIFICATION`) puede pausarse en `EXTENSION_IN_PROGRESS` y se reanuda desde el resultado guardado; las demás entradas nunca llaman al modelo.
- **BR-AUTOMATION-STATE-MACHINE-003** — la entrada 3 y la 4 usan la arista automática sembrada `BLOCKED_WITHOUT_SUPPLIER → EXTRACTED`; la transición manual sigue comprobando rol.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo movimiento pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-040**. Razón breve: la identificación ya no se repite en cada entrada manual a `EXTRACTED` ni existe `BLOCKED_WITHOUT_SUPPLIER`: corre en `RECEIVED` y en cada `PROCESSING`, y el alta de un proveedor libera las facturas de `IN_REVIEW` por la rutina compartida.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-008 — Un CIF leído distinto del proveedor del canal PORTAL emite el aviso `SUPPLIER_TIN_MISMATCH` y deja traza

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142) |
| Trigger en | business-partner-portal/purchase-invoice-header (asignación del proveedor del canal PORTAL por el paso «resolver») |
| Efecto en  | business-partner-portal/purchase-invoice-trace (fila `SUPPLIER_TIN_MISMATCH`); business-partner-portal/legal-entity-contact (aviso `SUPPLIER_TIN_MISMATCH` a los contactos suscritos de la sociedad) |

### Enunciado

Cuando el proveedor del canal PORTAL se asigna (caso 1 del paso «resolver») y el CIF leído en la factura existe y no coincide con el `tin` de ese proveedor en el maestro (BR-BPP-PURCHASE-INVOICE-HEADER-003), el veredicto escribe una traza `SUPPLIER_TIN_MISMATCH` con `readTin` y `supplierTin` y envía el aviso `SUPPLIER_TIN_MISMATCH` a los contactos suscritos de la sociedad de la factura. La divergencia nunca cambia el estado por sí sola. Un proveedor sin `tin` en el maestro, o un CIF leído ausente, no la producen: nada contradice. `SUPPLIER_TIN_MISMATCH` es miembro del catálogo cerrado de avisos de los contactos de sociedad, aceptado al crear y actualizar un contacto, con asunto y cuerpo en inglés y español.

### Casos exhaustivos

| # | Proveedor asignado | CIF leído frente al `tin` del maestro | Traza `SUPPLIER_TIN_MISMATCH` | Aviso | Estado |
| - | ------------------ | ------------------------------------- | ----------------------------- | ----- | ------ |
| 1 | Canal PORTAL (`ASSIGNED_BY_CHANNEL`) | Presente y sin ninguna clave en común | Sí, con `readTin` y `supplierTin` | Sí, a los contactos suscritos de la sociedad | Sin cambio por esta causa |
| 2 | Canal PORTAL | Coincide por cualquier clave | No | No | — |
| 3 | Canal PORTAL | No se leyó CIF de proveedor | No | No | — |
| 4 | Canal PORTAL | El maestro no tiene `tin` | No | No | — |
| 5 | Canal PORTAL, con divergencia, pero la factura no tiene sociedad | Presente y distinto | Sí | No: sin sociedad no se avisa | Sin cambio |
| 6 | Asignado por CIF (`ASSIGNED_BY_TIN`) o mantenido (`KEPT`) | — | No: por construcción coinciden | No | — |
| 7 | Canal PORTAL, reevaluado después de la primera identificación | La copia dejó en la factura el `tin` del maestro | No: el proveedor se mantiene (`KEPT`) | No se repite | — |
| 8 | Contacto de sociedad | Se crea o actualiza con `SUPPLIER_TIN_MISMATCH` en `notificationTypes` | — | Se acepta; un valor fuera del catálogo se rechaza | — |
| 9 | Canal PORTAL con divergencia, pero una acción `ASSOCIATE_TO_SUPPLIER` asigna el proveedor antes del veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-032) | La regla explica la divergencia: el `outcome` pasa a `ASSIGNED_BY_RULE` sin discrepancia | No | No | Sin cambio por esta causa |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:144` — caso 1 del resolver: calcula `tinMismatch` (CIF leído y `tin` del maestro presentes y sin claves en común)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:74` — traza `SUPPLIER_TIN_MISMATCH` con `readTin` y `supplierTin`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:123` — aviso `SUPPLIER_TIN_MISMATCH`, tras el movimiento y solo con sociedad (sea cual sea el estado de la factura)
- `backend/src/@app/business-partner-portal/legal-entity-contact/shared/functions/business-partner-portal-assert-legal-entity-contact-notification-types-are-valid.function.ts:17` — el tipo forma parte del catálogo cerrado
- `backend/src/i18n/en/businessPartnerPortal.json:16` — asunto y cuerpo del aviso en inglés (`:25` el cuerpo; en `backend/src/i18n/es/businessPartnerPortal.json:16` y `:25`, español)
- `backend/src/@app/business-partner-portal/purchase-invoice-trace/domain/business-partner-portal-purchase-invoice-trace.field-schema.ts:41` — `SUPPLIER_TIN_MISMATCH` entre los `eventType` de la traza

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'assigns the channel supplier even when the CIF read belongs to another one, and reports the mismatch'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'reports no mismatch when the channel supplier has no tin in the master: nothing contradicts the CIF read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'reports no mismatch when the read CIF is missing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'reports no mismatch when the read CIF matches through its prefix-less key'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'keeps an assigned supplier whose master tin is NULL: a PORTAL re-evaluation never reports NOT_FOUND'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'traces and notifies a PORTAL CIF divergence without moving the invoice'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sends no notice of any kind when the invoice has no legal entity, but still moves and traces'`
- `backend/src/@app/business-partner-portal/legal-entity-contact/shared/functions/business-partner-portal-assert-legal-entity-contact-notification-types-are-valid.function.spec.ts:'accepts every value of the closed catalog'`
- `backend/src/@app/business-partner-portal/legal-entity-contact/shared/functions/business-partner-portal-assert-legal-entity-contact-notification-types-are-valid.function.spec.ts:'rejects a value outside the catalog'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — define cuándo dos CIF «no coinciden».
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — el resolver detecta la divergencia (caso 1, canal PORTAL).
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto la traza y la avisa; no la convierte en movimiento de estado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia sobrescribe `supplierTin` con el del maestro, por eso la reevaluación no repite el aviso.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — una asociación por regla anula la divergencia (caso 9).

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-041**. Razón breve: el proveedor del canal ya no se asigna con un CIF leído que lo contradice: el CIF leído se busca entre los proveedores.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-009 — Una factura en `EXTRACTED` con el mismo CIF de proveedor y número de factura del proveedor que otra pasa a `DUPLICATE` y avisa; forzarla la devuelve al flujo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | PRD del portal F7 y sección 3 (Backlog T-143) |
| Trigger en | business-partner-portal/purchase-invoice-header (tercer paso de la identificación, tras el veredicto, en cualquiera de las cuatro entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007; y la operación «forzar duplicada») |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `isDuplicateForced`); business-partner-portal/legal-entity-contact (aviso `DUPLICATE_INVOICE`) |

### Enunciado

Tras el veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014), la identificación comprueba si la factura es un duplicado. La comprobación solo corre sobre una factura que sigue en `EXTRACTED` (con proveedor resuelto), y se omite cuando `isDuplicateForced` es `true` o cuando, tras normalizar, falta el CIF (`supplierTin`) o el número del proveedor (`supplierInvoiceNumber`). La decisión es un `COUNT` en base de datos, nunca la lectura de una página de filas: cuenta las facturas recibidas ANTES que esta (`rowId` menor que el de la propia factura: la columna de identidad crece en orden de inserción, de modo que la original nunca pasa a `DUPLICATE` por una copia posterior) cuyo `supplierTin` comparte una clave con el de esta (BR-BPP-PURCHASE-INVOICE-HEADER-003, calculado en SQL sobre el valor guardado porque la factura no tiene columna de claves) y cuyo `supplierInvoiceNumber` es igual tras normalizarlo. El número se normaliza pasándolo a mayúsculas y eliminando todo espacio en blanco (espacios, tabuladores, saltos de línea y espacio duro, también los internos); el resto de caracteres se conserva, de modo que `A-1` y `A1` son números distintos. No hay más filtros: ni por estado de la otra factura ni por sociedad. Cuando dos copias salen juntas de `BLOCKED_WITHOUT_SUPPLIER`, la primera recibida sigue su flujo y solo la segunda pasa a `DUPLICATE`. Con un recuento mayor que cero la factura pasa automáticamente a `DUPLICATE` y, una vez confirmado el movimiento, se envía el aviso `DUPLICATE_INVOICE` a los contactos suscritos de su sociedad (entrar en `DUPLICATE` no avisa por sí mismo); sin sociedad el movimiento se hace y no se avisa.

La operación «forzar duplicada» (`additionalApis` `force-duplicate`, mutación) exige el permiso propio `businessPartnerPortal.purchaseInvoiceHeader.forceDuplicate` en el controlador y en el resolver, y rechaza con conflicto (409) una factura que no esté en `DUPLICATE`. Mueve la factura a `EXTRACTED` con una transición MANUAL y la cuenta actual (la transición `DUPLICATE -> EXTRACTED` comprueba además los roles del estado; el modo nunca viene del cuerpo), escribe `isDuplicateForced = true` en la misma transacción que el estado, y vuelve a ejecutar la identificación con origen `RE_IDENTIFICATION` para que la factura continúe en el flujo. La marca es `readOnly`: solo esta operación la escribe, y evita que la comprobación devuelva la factura a `DUPLICATE` en bucle. Por la misma razón la transición manual genérica rechaza con conflicto (409, `translation` `business-partner-portal.error.purchaseInvoiceDuplicateNeedsForce`) todo movimiento de una factura cuyo estado actual es `DUPLICATE`, y remite a «forzar duplicada»; la transición automática en proceso no se ve afectada (no existe arista automática desde `DUPLICATE`). Sin la marca, la reidentificación la devolvería a `DUPLICATE` y repetiría el aviso.

### Casos exhaustivos

| # | Factura en `EXTRACTED` tras el veredicto | Otra factura recibida antes con mismo CIF y mismo número normalizado | `isDuplicateForced` | Resultado | Aviso |
| - | ---------------------------------------- | ----------------------------------------------------- | ------------------- | --------- | ----- |
| 1 | Sí, con CIF y número | Existe al menos una | `false` | Pasa a `DUPLICATE` | `DUPLICATE_INVOICE`, tras el movimiento y solo con sociedad |
| 2 | Sí, con CIF y número | No existe | `false` | Sin cambio | No |
| 3 | Sí, con CIF y número | Existe | `true` | Se omite la comprobación; sigue en `EXTRACTED` | No |
| 4 | Sí, pero sin CIF o con un CIF sin letras ni dígitos | — | cualquiera | Se omite la comprobación | No |
| 5 | Sí, pero sin número de proveedor o solo con espacios en blanco | — | cualquiera | Se omite la comprobación | No |
| 6 | No: el veredicto la dejó en `BLOCKED_WITHOUT_SUPPLIER` o `IN_REVIEW` | — | cualquiera | Se omite la comprobación | No |
| 7 | El número difiere solo en mayúsculas/minúsculas o espacios en blanco | Existe | `false` | Se considera el mismo número: caso 1 | Como el caso 1 |
| 8 | El CIF difiere solo en prefijo de país o puntuación | Existe | `false` | Se considera el mismo CIF (BR-BPP-PURCHASE-INVOICE-HEADER-003): caso 1 | Como el caso 1 |
| 9 | Forzar una factura en `DUPLICATE` con el permiso y un rol autorizado | — | pasa a `true` | Vuelve a `EXTRACTED`, se reidentifica y continúa | Los de la identificación |
| 10 | Forzar una factura que no está en `DUPLICATE` (por ejemplo `IN_REVIEW`) | — | sin cambio | Se rechaza con conflicto; nada se mueve ni se marca | No |
| 11 | Forzar sin el permiso `forceDuplicate`, o con una cuenta sin rol en la transición | — | sin cambio | Se rechaza (autorización o transición) | No |
| 12 | Sí, con CIF y número | Existe solo una recibida DESPUÉS (la original reidentificada con su copia ya creada) | `false` | Sin cambio: la original sigue en `EXTRACTED` | No |
| 13 | Transición manual genérica de una factura en `DUPLICATE` hacia cualquier estado | — | sin cambio | Se rechaza con conflicto (409) que remite a «forzar duplicada»; nada se mueve ni se reidentifica | No |
| 14 | Transición manual genérica de una factura en cualquier otro estado | — | sin cambio | Sin cambio respecto a lo que ya hacía | Los de la transición |

### Asunciones a verificar

- Solo cuenta lo recibido antes: si la original se reidentifica con su copia ya creada, no es duplicada (caso 12); la copia sí lo es. El orden es el de inserción (`rowId`), no el de `invoiceDate`: una factura cargada después pero con fecha anterior sigue contando como posterior.
- La normalización de mayúsculas en SQL (`upper`) y en TypeScript (`toUpperCase`) coincide para ASCII; un número con caracteres no ASCII cuya mayúscula difiera entre ambos no se detectaría como duplicado.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.ts:33` — filtro del recuento (solo facturas con `rowId` menor, número normalizado, CIF por claves)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.ts:67` — comprobación: omisiones, `COUNT`, movimiento a `DUPLICATE` y aviso `DUPLICATE_INVOICE`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-invoice-number-key.function.ts:15` — normalización del número del proveedor
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:28` — la comprobación corre tras el veredicto
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:54` — la transición manual genérica rechaza con conflicto (409) una factura en `DUPLICATE`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:53` — operación «forzar duplicada»: rechazo fuera de `DUPLICATE`, transición manual, marca y reidentificación
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:92` — la marca se escribe con el estado en la misma transacción
- `backend/src/@api/business-partner-portal/purchase-invoice-header/controllers/business-partner-portal-force-duplicate-purchase-invoice-header.controller.ts:25` — `@Auth` con el permiso propio (en el resolver, `resolvers/business-partner-portal-force-duplicate-purchase-invoice-header.resolver.ts:23`)
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:279` — permiso `businessPartnerPortal.purchaseInvoiceHeader.forceDuplicate`
- `cliter/business-partner-portal/purchase-invoice-header.module.yaml` — campo `isDuplicateForced` y `additionalApis` `force-duplicate`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-invoice-number-key.function.spec.ts:'businessPartnerPortalSupplierInvoiceNumberKey' > 'compares regardless of case'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-invoice-number-key.function.spec.ts:'businessPartnerPortalSupplierInvoiceNumberKey' > 'removes leading, trailing and internal whitespace, tabs and non-breaking spaces included'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceDuplicateService' > 'moves the invoice to DUPLICATE and notifies DUPLICATE_INVOICE after the move when another invoice shares tin and number'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceDuplicateService' > 'decides with a COUNT over the invoice table, never with a paginable read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceDuplicateService' > 'does nothing when no other invoice shares tin and number'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceDuplicateService' > 'counts with the normalized number and the tin keys, only among invoices received before this one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceDuplicateService' > 'skips the check once a user forced the invoice'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceDuplicateService' > 'skips the check when the verdict already moved the invoice out of EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'does not check duplicates when the verdict fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'an invoice in DUPLICATE' > 'rejects a manual move with a 409 that points to force-duplicate: nothing is moved, no identification runs'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'an invoice in DUPLICATE' > 'leaves an automatic move to the state machine, which has no edge out of DUPLICATE for it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler' > 'moves the invoice back to EXTRACTED in MANUAL mode with the current account and sets the flag in that same move'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler' > 'runs the identification with the RE_IDENTIFICATION origin after the move, and returns the re-read invoice'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler' > 'rejects an invoice that is in IN_REVIEW, not DUPLICATE: nothing is moved, flagged nor identified'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService' > 'writes the extra changes of the caller in the same update as the state, inside the transaction'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — define cuándo dos CIF coinciden; el recuento usa la misma definición escrita en SQL.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto precede a esta comprobación, que solo aplica a una factura que sigue en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — la comprobación corre en las cuatro entradas de la identificación, y forzar reutiliza la reidentificación con origen `RE_IDENTIFICATION`.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-042**. Razón breve: `DUPLICATE` ya no es un estado: el control pone o quita el issue `DUPLICATED` en `PROCESSING`, y la transición genérica ya no lo rechaza.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-010 — Cada impuesto leído se casa con el catálogo fiscal por porcentaje, territorio y posición fiscal; sin casar o ambiguo manda la factura a revisión

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | PRD del portal F4 (Backlog T-148) |
| Trigger en | business-partner-portal/purchase-invoice-header (cuarto paso de la identificación, tras la comprobación de duplicados, en cualquiera de las cuatro entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007) |
| Efecto en  | business-partner-portal/purchase-invoice-position-tax y purchase-invoice-tax-breakdown (`taxId`); business-partner-portal/purchase-invoice-trace (`TAX_UNMATCHED`, `TAX_AMBIGUOUS`); business-partner-portal/purchase-invoice-header (`stateId`) |

### Enunciado

Tras la comprobación de duplicados (BR-BPP-PURCHASE-INVOICE-HEADER-009) la identificación valida los impuestos de la factura. El paso solo corre sobre una factura que sigue en `EXTRACTED`: si un paso anterior la movió (bloqueada, en revisión, duplicada) no hace nada. Una factura en `EXTRACTED` siempre tiene sociedad, porque sin ella el veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014) la manda a revisión. El paso lee datos ya guardados, no llama al OCR ni a ninguna IA, y por eso también lo ejecuta la entrada manual a `EXTRACTED` (BR-BPP-PURCHASE-INVOICE-HEADER-007).

Para cada fila de impuesto leída, tanto de las líneas (`purchase-invoice-position-tax`) como del desglose (`purchase-invoice-tax-breakdown`), se buscan los candidatos entre los impuestos del catálogo `fiscal/tax` con `scope = PURCHASES`, `isActive = true`, país igual al de la sociedad receptora (no el del proveedor: el impuesto soportado se declara en el país de quien recibe la factura) y porcentaje igual al leído redondeado a 2 decimales. De esos, los impuestos que no son retenciones salen del territorio de la sociedad (`administrativeAreaLevel1Id` de la sociedad) si existe alguno con ese porcentaje, y si no, del país sin territorio. A ese conjunto se suman siempre, sin duplicar, las retenciones (categoría `WITHHOLDING` o `RENTAL_WITHHOLDING`) del país sin territorio con ese porcentaje: un impuesto territorial al mismo tipo no las oculta (en Canarias, un IGIC al 7 % no oculta un IRPF al 7 %). Si la cabecera tiene posición fiscal (`fiscalPositionId`), se conservan, del conjunto combinado, solo los impuestos enlazados a ella en `fiscal_tax_position`; sin posición fiscal no se filtra.

Con un único candidato la fila toma su `taxId`. Con ninguno la fila queda sin casar (`taxId` vacío, conservando su texto, porcentaje e importe leídos): con `legalEntity.sendWithUnmatchedTaxes = false` la factura va a revisión con motivo `TAX_UNMATCHED`; con `true` el flujo sigue y la traza `TAX_UNMATCHED` registra la fila con `sent: true`. Con dos o más la factura va siempre a revisión con motivo `TAX_AMBIGUOUS` y los códigos de los candidatos, sea cual sea el flag: un ambiguo nunca se envía. Una fila sin porcentaje no tiene nada que buscar y se trata como sin casar. Si una fila sin `taxId` guardado tiene un importe leído negativo (tras redondear a 2 decimales), solo cuentan como candidatos las retenciones (`WITHHOLDING` o `RENTAL_WITHHOLDING`), también en el caso de las filas de línea; con importe positivo, cero o sin importe cuentan todos los candidatos y no se descartan retenciones.

Las reglas BR-BPP-PURCHASE-INVOICE-HEADER-010, -011 y -012 se ejecutan todas, sin pararse en el primer fallo. El `taxId` de cada fila que cambia y todas las filas de traza se escriben en una misma transacción; después, si algún motivo exige revisión, la factura pasa a `IN_REVIEW` (entrar en `IN_REVIEW` envía el aviso de revisión). El movimiento es la transacción propia del servicio de estados, igual que en el veredicto. Una fila que ya guarda un `taxId` (asignado por un revisor o por una ejecución anterior) lo conserva: no se buscan candidatos para ella, no genera `TAX_UNMATCHED` ni `TAX_AMBIGUOUS` y no se reescribe; las reglas BR-BPP-PURCHASE-INVOICE-HEADER-011 y -012 siguen aplicándose a la fila. Reejecutar el paso solo casa las filas sin `taxId` y solo escribe lo que cambia, de modo que una factura que un revisor ya resolvió no vuelve a revisión por esas filas.

### Casos exhaustivos

| # | Fila leída | Catálogo (compra, activo, país de la sociedad) | `sendWithUnmatchedTaxes` | Resultado de la fila | Revisión |
| - | ---------- | ---------------------------------------------- | ------------------------ | -------------------- | -------- |
| 1 | 21 % | Un impuesto al 21 % | cualquiera | `taxId` del impuesto | No |
| 2 | 21,004 % | Un impuesto al 21 % | cualquiera | `taxId` del impuesto (se redondea a 2 decimales) | No |
| 3 | 7 % | Ninguno al 7 % | `false` | Sin casar; traza `TAX_UNMATCHED` con `sent: false` | Sí |
| 4 | 7 % | Ninguno al 7 % | `true` | Sin casar; traza `TAX_UNMATCHED` con `sent: true` | No |
| 5 | 0 % | Dos al 0 %, sin posición fiscal en la cabecera | cualquiera | Sin casar; traza `TAX_AMBIGUOUS` con los códigos | Sí |
| 6 | 0 % | Dos al 0 %, solo uno enlazado a la posición fiscal de la cabecera | cualquiera | `taxId` del enlazado | No |
| 7 | 7 % | Solo impuestos al 7 % que la posición fiscal de la cabecera no enlaza | `false` | Sin casar; `TAX_UNMATCHED` | Sí |
| 8 | 7 % | Uno nacional y uno del territorio de la sociedad, ninguno retención | cualquiera | `taxId` del territorial, sin ambigüedad | No |
| 9 | 7 % | Uno nacional y uno de OTRO territorio; la sociedad sin territorio | cualquiera | `taxId` del nacional | No |
| 10 | 7 % | Solo uno de otro territorio | `false` | Sin casar; `TAX_UNMATCHED` | Sí |
| 11 | Sin porcentaje | cualquiera | `false` | Sin casar; `TAX_UNMATCHED` con porcentaje `null` | Sí |
| 12 | Cualquiera, factura ya fuera de `EXTRACTED` | — | — | El paso no corre | No |
| 14 | 7 %, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % (retención), sin posición fiscal en la cabecera | cualquiera | Sin casar; traza `TAX_AMBIGUOUS` con ambos códigos | Sí |
| 15 | 15 %, sociedad en Canarias | Solo IRPF nacional al 15 %, ninguno territorial al 15 % | cualquiera | `taxId` del IRPF | No |
| 16 | 7 %, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 %; posición fiscal de la cabecera enlazada solo al IRPF | cualquiera | `taxId` del IRPF | No |
| 17 | 7 %, importe leído −7, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % | cualquiera | `taxId` del IRPF, sin traza | No |
| 18 | 7 %, importe leído +7, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % | cualquiera | Sin casar; `TAX_AMBIGUOUS` con ambos códigos | Sí |
| 19 | 7 %, importe leído −7 | Ninguna retención al 7 % | `false` | Sin casar; `TAX_UNMATCHED` | Sí |
| 20 | 15 %, importe leído −15, sociedad sin territorio | Solo IRPF al 15 % | cualquiera | `taxId` del IRPF | No |
| 13 | Cualquiera, fila con `taxId` guardado (ambigua, sin casar o con otro porcentaje) | cualquiera | `taxId` guardado, sin escritura ni traza de casado | No (por esa fila) |

### Asunciones a verificar

- El territorio se elige entre los impuestos que ya tienen el porcentaje leído, y la posición fiscal se aplica después sobre el conjunto combinado (territoriales o nacionales, más las retenciones nacionales). Si la sociedad tiene impuestos territoriales con ese porcentaje pero ninguno, ni ninguna retención nacional, enlazado a la posición fiscal de la cabecera, la fila queda sin casar y no recurre a los demás nacionales.
- Con sociedad en Canarias, el tipo cero y el exento del IGIC comparten porcentaje: solo la posición fiscal o un revisor los desempatan (el texto legal de la factura podría hacerlo en el futuro).
- Un `taxId` guardado se respeta aunque el porcentaje leído ya no coincida con el del impuesto: el casado solo corre sobre filas sin `taxId`. Si el impuesto guardado ya no está en el catálogo activo, la fila aporta su importe tal como se leyó a la suma de BR-BPP-PURCHASE-INVOICE-HEADER-012.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:87` — candidatos de un porcentaje: porcentaje redondeado, territorio primero, luego posición fiscal
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:188` — casar cada fila: un candidato casa, ninguno `TAX_UNMATCHED` según el flag, varios `TAX_AMBIGUOUS`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.ts:70` — el paso: solo en `EXTRACTED`, lectura de filas y catálogo por el país de la sociedad, escritura de `taxId` y trazas en una transacción, movimiento a `IN_REVIEW`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:32` — el paso corre tras la comprobación de duplicados
- `backend/src/@bridges/business-partner-portal/purchase-tax/adapters/fiscal-purchase-tax-reader.adapter.ts:29` — lectura del catálogo por el puerto `BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER`
- `cliter/business-partner-portal/purchase-invoice-trace.module.yaml` — tipos de evento `TAX_UNMATCHED` y `TAX_AMBIGUOUS` y su `detail`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'matches a national 21 % to its only candidate and raises nothing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'keeps the stored taxId of an ambiguous row and raises nothing for it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'keeps the stored taxId of an unmatched row and raises no TAX_UNMATCHED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rounds the read percentage to two decimals before comparing with the catalog'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'sends to review a 0 % with two candidates and lists their codes, whatever the flag says'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'breaks the tie with the fiscal position of the header'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'leaves a tax unmatched when the fiscal position excludes every candidate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'goes to review with TAX_UNMATCHED when the legal entity does not send unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'goes on, with a trace row saying it was sent, when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'treats a row without percentage as unmatched'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'prefers the taxes of the legal entity region over the national ones, without ambiguity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'never uses a regional tax for a legal entity without region'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'never uses the taxes of another region'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'national withholdings of a regional legal entity' > 'keeps a national withholding at the same rate as a regional tax: ambiguous with both codes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'national withholdings of a regional legal entity' > 'matches a national withholding when the region has no tax at that rate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'national withholdings of a regional legal entity' > 'lets the fiscal position pick the withholding out of the combined set'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'national withholdings of a regional legal entity' > 'does not add a national withholding for a legal entity without region'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'national withholdings of a regional legal entity' > 'keeps only the withholdings when the read amount is negative'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'national withholdings of a regional legal entity' > 'keeps every candidate when the read amount is positive: still ambiguous'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'national withholdings of a regional legal entity' > 'leaves a row unmatched when the amount is negative and no withholding has that rate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'national withholdings of a regional legal entity' > 'matches the only withholding of a national entity when the amount is negative'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'does nothing when the invoice is no longer EXTRACTED (the verdict or the duplicate check moved it)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'balances an invoice without breakdown rows with the header tax amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'keeps a stored taxId on a re-run: no write, no trace, and the invoice is not sent back to review'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'looks the catalog up by the country of the legal entity, not by anything of the supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'writes every trace row and the taxIds in one transaction, then moves the invoice to IN_REVIEW after the commit'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'records an unmatched tax in the trace without moving the invoice when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'does not validate the taxes when the duplicate check fails'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — la comprobación de duplicados precede a este paso, que solo aplica a una factura que sigue en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila, casada o no.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — comprueba las sumas del documento con el signo que decide la categoría del impuesto casado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — el paso corre en las cuatro entradas de la identificación.

---

### Derogación

Derogada el 2026-10-13 a partir del cambio archivado `openspec/changes/archive/2026-10-13-purchase-invoice-tax-sign-and-grouped-selector/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-019**. Razón breve: una cuota negativa ya no significa retención; el casado compara el signo de la cuota con el de su base. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-BPP-PURCHASE-INVOICE-HEADER-011 — La cuota de cada fila de impuesto debe ser base × porcentaje redondeada a céntimos, dentro de la tolerancia de la sociedad, case o no con el catálogo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | PRD del portal F4 (Backlog T-148) |
| Trigger en | business-partner-portal/purchase-invoice-header (paso de validación de impuestos de BR-BPP-PURCHASE-INVOICE-HEADER-010) |
| Efecto en  | business-partner-portal/purchase-invoice-trace (`TAX_AMOUNT_MISMATCH`); business-partner-portal/purchase-invoice-header (`stateId`) |

### Enunciado

Por cada fila de impuesto con porcentaje, base e importe leídos, la cuota esperada es `redondear(base × porcentaje / 100, 2 decimales)`, con el porcentaje redondeado antes a 2 decimales. Si la diferencia entre la cuota esperada y la leída supera `legalEntity.rowAmountTolerance` (por defecto 0,02) la factura va a revisión con motivo `TAX_AMOUNT_MISMATCH`. La comprobación no depende del catálogo ni de `sendWithUnmatchedTaxes`: se hace igual con la fila casada, sin casar o ambigua. Los importes se redondean a la escala del campo (2 decimales, a la mitad se redondea alejándose de cero) antes de comparar, y la diferencia también, de modo que una diferencia exactamente igual a la tolerancia es válida.

La base de una fila de línea es el importe neto de su línea (`positionTotal`, el total de la línea tal como consta impreso, ya con su descuento y sin impuestos); la base de una fila del desglose es su propia `base`. Se comparan magnitudes: la cuota esperada contra el valor absoluto de la leída, porque una retención se imprime negativa o positiva y su signo lo trata BR-BPP-PURCHASE-INVOICE-HEADER-012. Una fila sin porcentaje, sin base o sin importe no se evalúa (no hay nada que comparar). Hoy la extracción solo lee el porcentaje de las filas de línea, así que no se evalúan.

### Casos exhaustivos

| # | Fila | Cuota esperada | Importe leído | Resultado |
| - | ---- | -------------- | ------------- | --------- |
| 1 | Base 100, 21 % | 21,00 | 21,00 | Sin motivo |
| 2 | Base 100, 0 %, el impuesto casa | 0,00 | 21,00 | `TAX_AMOUNT_MISMATCH` |
| 3 | Base 100, 7 %, sin casar | 7,00 | 10,00 | `TAX_AMOUNT_MISMATCH` junto a `TAX_UNMATCHED` |
| 4 | Base 33,33, 21 % | 7,00 (6,9993 redondeado) | 7,00 | Sin motivo: casa por redondeo |
| 5 | Base 100, 21 %, tolerancia 0,02 | 21,00 | 21,02 | Sin motivo |
| 6 | Base 100, 21 %, tolerancia 0,02 | 21,00 | 21,03 | `TAX_AMOUNT_MISMATCH` |
| 7 | Fila de línea, base = importe neto de la línea 100, 21 % | 21,00 | 22,00 | `TAX_AMOUNT_MISMATCH` con `rowKind = POSITION_TAX` |
| 8 | Fila sin base o sin importe | — | — | No se evalúa |
| 9 | Retención del 15 % sobre base 100 | 15,00 | −15,00 | Sin motivo: se comparan magnitudes |

### Asunciones a verificar

- Comparar magnitudes oculta un signo equivocado en una fila de IVA (por ejemplo un IVA leído en negativo). Con el modelo de signo por la base, la suma de BR-BPP-PURCHASE-INVOICE-HEADER-020 tampoco lo atrapa en una fila casada con el catálogo (la firma por su base); solo el casado de BR-BPP-PURCHASE-INVOICE-HEADER-045 lo ve, y únicamente en filas sin `taxId` guardado (una cuota de signo contrario al de su base solo casa con retenciones). Una fila sin casar sí suma lo leído y falla visiblemente.
- La base de una línea es `positionTotal`, no `subtotal` (cantidad × precio unitario, antes de descuentos): una línea con descuento tiene su impuesto sobre el neto.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:223` — comprobación de la cuota de cada fila, con magnitudes y tolerancia de la sociedad
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-round-amount.function.ts:6` — redondeo a la escala del campo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — el mapeador usa el mismo redondeo al calcular el subtotal de línea
- `cliter/business-partner-portal/purchase-invoice-trace.module.yaml` — tipo de evento `TAX_AMOUNT_MISMATCH` y su `detail`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'raises TAX_AMOUNT_MISMATCH for base 100 at 0 % with amount 21, even though the tax matches'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'raises it for an unmatched tax too, next to TAX_UNMATCHED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'accepts base 33.33 at 21 % with amount 7.00 because 6.9993 rounds to 7.00'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'accepts a difference equal to the tolerance and rejects one cent beyond it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'uses the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'takes the net amount of the position as the base of a position tax'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'does not evaluate a row that has no amount or no base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'compares magnitudes, so a withholding printed as a negative amount does not mismatch'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-round-amount.function.spec.ts:'businessPartnerPortalRoundAmount' > 'rounds a half up although its binary representation sits just below it'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-010** — define el paso que ejecuta esta comprobación y el casado de cada fila con el catálogo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — usa el signo para las sumas; esta regla solo mira magnitudes.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-012 — La suma de las líneas debe igualar el subtotal y subtotal más cuotas, con las retenciones restando, debe igualar el total, dentro de la tolerancia de la sociedad

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | PRD del portal F4 y F6 (Backlog T-148) |
| Trigger en | business-partner-portal/purchase-invoice-header (paso de validación de impuestos de BR-BPP-PURCHASE-INVOICE-HEADER-010) |
| Efecto en  | business-partner-portal/purchase-invoice-trace (`TOTAL_AMOUNT_MISMATCH`); business-partner-portal/purchase-invoice-header (`stateId`) |

### Enunciado

Se comprueban dos sumas, ambas dentro de `legalEntity.totalAmountTolerance` (por defecto 0,10) tras redondear los importes a 2 decimales. Primera: la suma de los importes netos de las líneas (`positionTotal`) iguala el `subtotal` de la cabecera (`check = LINES_VS_SUBTOTAL`). Segunda: el `subtotal` más la aportación de cada fila del desglose iguala el `totalAmount` (`check = TOTAL`). Cualquier fallo manda la factura a revisión con motivo `TOTAL_AMOUNT_MISMATCH`, con el importe esperado, el leído y la tolerancia en el detalle de la traza; los dos fallos pueden darse a la vez, y con las demás reglas todos los motivos se registran juntos.

La aportación de una fila del desglose la decide su categoría cuando el impuesto casó con el catálogo (BR-BPP-PURCHASE-INVOICE-HEADER-010): `WITHHOLDING` y `RENTAL_WITHHOLDING` restan siempre su valor absoluto, se lea el importe con signo negativo o positivo; cualquier otra categoría, incluida `PASS_THROUGH`, suma el importe tal como se leyó. Una fila sin casar (o ambigua) suma su importe tal como se leyó, con su signo: un importe negativo resta. Un suplido (`PASS_THROUGH`) es solo una fila que suma: queda fuera del subtotal porque este no lo incluye. Una fila sin importe aporta cero. Una factura sin filas de desglose usa el `taxAmount` de la cabecera, tal como se leyó (con su signo), como término de impuestos: esperado = `subtotal` + `taxAmount`. Una factura sin impuestos (`taxAmount` 0) exige subtotal igual a total. Una fila con `taxId` guardado usa la categoría de ese impuesto en el catálogo; si el impuesto no está en el catálogo activo, aporta su importe tal como se leyó. Con al menos una fila de desglose el `taxAmount` de la cabecera no interviene.

El descuento de cabecera (`discountAmount`) no interviene: la extracción no lo rellena (queda a 0) y el subtotal leído de la factura impresa ya lo lleva descontado. Si la extracción empezara a rellenarlo habría que revisar esta regla.

### Casos exhaustivos

| # | Líneas | Subtotal | Desglose | Total leído | Resultado |
| - | ------ | -------- | -------- | ----------- | --------- |
| 1 | 100 | 100 | Sin impuestos | 100 | Sin motivo |
| 2 | 100 | 100 | Sin impuestos | 90 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 100, leído 90) |
| 3 | 60 + 30 | 100 | IVA 21 sobre 100 (21) | 121 | `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`, esperado 90, leído 100) |
| 4 | 99,90 | 100 | IVA 21 (21) | 121 | Sin motivo: la diferencia 0,10 iguala la tolerancia |
| 5 | 99,89 | 100 | IVA 21 (21) | 121 | `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) |
| 6 | 100 | 100 | IVA 21 (21) y retención 15 casada, leída −15 | 106 | Sin motivo |
| 7 | 100 | 100 | IVA 21 (21) y retención 15 casada, leída +15 | 106 | Sin motivo: la categoría decide, no el signo |
| 8 | 100 | 100 | IVA 21 (21) y retención de alquiler 19 casada | 102 | Sin motivo |
| 9 | 100 | 100 | IVA 21 (21) y suplido 20 casado como `PASS_THROUGH` | 141 | Sin motivo |
| 10 | 100 | 100 | Una fila sin casar leída −50 | 50 | Sin motivo (la fila sí genera su `TAX_UNMATCHED`) |
| 11 | 100 | 100 | IVA 21 (21) y retención 15 casada | 136 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 106, leído 136) |
| 12 | 100 | 100 | Sin desglose, `taxAmount` de cabecera 21 | 121 | Sin motivo |
| 13 | 100 | 100 | Sin desglose, `taxAmount` de cabecera 21 | 130 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 121, leído 130) |

### Asunciones a verificar

- Una retención sin casar con el catálogo suma su importe tal como se leyó: si el OCR la lee en positivo, la suma falla y la factura va a revisión. Es el fallo visible buscado; el revisor la casa con su impuesto y la categoría la resta.
- La suma de líneas usa `positionTotal` (neto de la línea como se imprime). Si en el futuro la extracción rellenara descuentos por línea, `positionTotal` seguiría siendo el neto y el `subtotal` de la cabecera su suma.
- Las filas de línea (`purchase-invoice-position-tax`) no aportan al total: el total se reconstruye solo con el desglose.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:115` — aportación de una fila: retenciones restan su valor absoluto, el resto suma lo leído
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:247` — las dos sumas y su traza `TOTAL_AMOUNT_MISMATCH`
- `cliter/business-partner-portal/purchase-invoice-trace.module.yaml` — tipo de evento `TOTAL_AMOUNT_MISMATCH` y su `detail`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'accepts an invoice without taxes whose base equals its total'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'uses the header tax amount as the tax term when the invoice has no breakdown rows'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'takes the sign of the sums from the category of the stored tax'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'adds the amount as read when the stored tax is not in the catalog'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rejects an invoice without taxes whose total differs from its base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rejects lines that do not add up to the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'accepts a difference inside the total tolerance and rejects one beyond it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'subtracts a withholding read as a negative amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'subtracts a withholding read as a positive amount as well: the category decides, not the sign'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'subtracts a rental withholding too'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'adds a pass-through expense outside the base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'adds an unmatched row as read, so a negative amount subtracts'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'reports expected and read totals with the withholding subtracted'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'collects every reason at once and never stops at the first'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-010** — el casado con el catálogo decide la categoría de cada fila, y con ella su signo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila; esta regla comprueba las sumas del documento.

---

### Derogación

Derogada el 2026-10-13 a partir del cambio archivado `openspec/changes/archive/2026-10-13-purchase-invoice-tax-sign-and-grouped-selector/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-020**. Razón breve: la aportación de una fila al total la fija el signo de su base, no solo la categoría del impuesto. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-BPP-PURCHASE-INVOICE-HEADER-013 — La factura se evalúa en el motor de reglas entre el resolver y el veredicto, y cada guardado manual la vuelve a evaluar

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | PRD del portal F8 (Backlog T-135); derogada por BR-BPP-PURCHASE-INVOICE-HEADER-016   |
| Trigger en | business-partner-portal/purchase-invoice-header (identificación entre «resolver» y «veredicto», en cualquiera de las entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007; y cada actualización por id) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `businessPartnerId`, campos copiados, borrado); business-partner-portal/purchase-invoice-trace (`RULE_ACTION`, `SUPPLIER_DATA_COPIED`); business-partner-portal/legal-entity-contact (aviso `INVOICE_IN_REVIEW` al entrar en revisión) |

### Enunciado

La identificación evalúa la factura en el motor de reglas del BC `automation` entre «resolver» (BR-BPP-PURCHASE-INVOICE-HEADER-004) y «veredicto» (BR-BPP-PURCHASE-INVOICE-HEADER-014). La evaluación y su traza (una fila `RULE_ACTION` por acción ejecutada) se confirman en UNA transacción; el efecto de entrar en el estado final (el aviso de revisión) sale después de confirmar, nunca dentro de la acción. Los campos comparables son columnas de la factura, columnas del socio asignado, `SUPPLIER_EXISTS` (vale `true` con proveedor y nulo sin él, para que «existe» y «no existe» signifiquen lo que dicen) y `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY`; todos se leen del estado GUARDADO, de modo que una regla posterior ve lo que una acción anterior escribió y el orden lo da solo la prioridad de las reglas (la asociación a proveedor va antes de las reglas que dependen del proveedor porque así se configura).

Acciones: `DELETE` (borra la factura), `APPROVE` (la mueve a `READY_TO_SEND` por la arista automática), `MOVE_TO_STATE` (la del motor) y `ASSOCIATE_TO_SUPPLIER`, con un parámetro obligatorio `supplierExternalId` que es el `externalId` de un socio `SUPPLIER`: asigna `businessPartnerId` y repite la copia de BR-BPP-PURCHASE-INVOICE-HEADER-006 con origen `RULES_ENGINE`; sin socio o con varios con ese `externalId` la acción falla y el motor la registra como fallida. Efecto en la identificación: tras una asociación el veredicto ve el proveedor como `ASSIGNED_BY_RULE` y sin discrepancia de CIF; un `DELETE` termina la identificación; los movimientos y el aviso de bloqueo del veredicto, el control de duplicados y la validación fiscal solo actúan sobre una factura en `EXTRACTED`, así que una acción de estado que la saca de ahí los deja sin efecto (las trazas del veredicto y su aviso `SUPPLIER_TIN_MISMATCH` no dependen del estado) (decisión de producto: quien configura las reglas responde de sus efectos).

Cada actualización por id ejecuta SOLO esta evaluación tras confirmar el guardado, con la cuenta del usuario en la traza; si el guardado libera una factura `BLOCKED_WITHOUT_SUPPLIER`, corre la identificación completa, que ya la incluye una vez. La transición manual a `EXTRACTED` y «forzar duplicada» también pasan la cuenta. Si una acción `DELETE` borra la factura, la operación devuelve la factura tal como quedó antes de la evaluación (actualización) o tras el movimiento (transición y forzar duplicada) en lugar de fallar con «no encontrada».

### Casos exhaustivos

| # | Situación | Qué ocurre |
| - | --------- | ---------- |
| 1 | Una regla con `ASSOCIATE_TO_SUPPLIER` casa antes del veredicto | `businessPartnerId` y datos fiscales copiados (origen `RULES_ENGINE`); el veredicto ve `ASSIGNED_BY_RULE`, sin bloqueo ni aviso de discrepancia |
| 2 | Una regla posterior lee `SUPPLIER_EXISTS` o un campo del proveedor | Ve el proveedor que la asociación acaba de guardar |
| 3 | `ASSOCIATE_TO_SUPPLIER` sin socio o con varios con ese `externalId` | La acción falla (traza `RULE_ACTION` con estado fallido); lo demás sigue |
| 4 | Una regla con `DELETE` casa | La factura se borra; la identificación termina sin veredicto, duplicados ni validación fiscal; la traza sobrevive |
| 5 | Una regla con `APPROVE` o `MOVE_TO_STATE` casa | La factura cambia de estado y, tras confirmar, entra en su efecto (aviso de revisión si es un estado de revisión). El veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014) escribe igualmente sus trazas (`CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SUPPLIER_TIN_MISMATCH`) y envía el aviso `SUPPLIER_TIN_MISMATCH`, que no dependen del estado, pero ni mueve la factura ni avisa del bloqueo; el control de duplicados y la validación fiscal no actúan sobre ella |
| 6 | Ninguna regla casa | No hay filas de traza; el pipeline sigue igual |
| 7 | Guardado manual de una factura editable que no estaba bloqueada | Se ejecuta solo la evaluación, con la cuenta del usuario, tras confirmar el guardado |
| 8 | Guardado que asigna proveedor a una factura `BLOCKED_WITHOUT_SUPPLIER` | Identificación completa con la cuenta del usuario; la evaluación corre una sola vez |
| 9 | Guardado sobre una factura enviada o archivada | Se rechaza antes de actualizar; no se evalúa |
| 10 | Una regla borra la factura durante un guardado, una transición o «forzar duplicada» | La operación devuelve la factura sin releerla |
| 11 | Falla la evaluación o la escritura de su traza | La transacción se revierte y no sale ningún aviso |

### Diagrama de cascada

```
resolver (-004) ──► evaluación del motor ── una transacción: acciones + filas RULE_ACTION
                          │
                          ├─ DELETE ejecutado ──► fin (sin veredicto)
                          ├─ ASSOCIATE_TO_SUPPLIER ──► outcome: ASSIGNED_BY_RULE, sin discrepancia
                          ▼ (tras confirmar) efecto del estado final (aviso de revisión)
                    veredicto (-014) ─► duplicados (-009) ─► validación fiscal (-010)
                    (movimientos, aviso de bloqueo, duplicados y validación fiscal: solo con la factura en EXTRACTED)

guardado manual ──► evaluación del motor (sola); si libera BLOCKED_WITHOUT_SUPPLIER, identificación completa
```

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:205` — registro de la factura en el motor: campos, acciones `DELETE`, `APPROVE`, `ASSOCIATE_TO_SUPPLIER` y `stateMachine` (`MOVE_TO_STATE`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:342` — `SUPPLIER_EXISTS`: `true` o nulo
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:52` — evaluación y traza en una transacción, y efecto del estado final tras confirmar
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:40` — la evaluación entre resolver y veredicto, `ASSIGNED_BY_RULE` y fin del pipeline con `DELETE`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:97` — el veredicto solo mueve y avisa del bloqueo con la factura en `EXTRACTED` (BR-BPP-PURCHASE-INVOICE-HEADER-014)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:203` — cada guardado ejecuta la evaluación; `:209` devuelve lo guardado si una regla borró la factura
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:94` — transición manual (`:101` devuelve la factura movida): cuenta del usuario y factura movida si una regla la borró
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:99` — «forzar duplicada» (`:106` devuelve la factura movida): igual que la transición

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'every supplier-dependent condition sees, through the SAME stale item, the supplier an earlier ASSOCIATE_TO_SUPPLIER wrote'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'SUPPLIER_EXISTS is null without a persisted supplier and true with one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'declares exactly DELETE, APPROVE and ASSOCIATE_TO_SUPPLIER and opts in to MOVE_TO_STATE through stateMachine, without declaring it (criterion 2)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when no supplier has that externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when several suppliers share the externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'evaluates and records the trace inside ONE transaction, with the same transaction options (criterion 7)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'after the commit, runs the state-entered effect for the state the invoice ended in when it changed (criterion 2 side effect, D5)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'runs no state-entered effect when recording the trace fails: the transaction rolled back'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'stops the pipeline when a DELETE succeeded: no verdict, no duplicate check, no tax validation'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'forwards the account of a user-triggered run to the evaluation and nothing else of the caller context'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'re-evaluation of the rules after a manual correction' > 'returns the saved invoice, read before the evaluation, when a rule deleted it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'re-evaluation of the rules after a manual correction' > 'does not evaluate an invoice whose edition the lock rejects'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'identification on a manual entry into EXTRACTED' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — el resolver produce el `outcome` que esta evaluación puede modificar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto consume el `outcome` y solo actúa con la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia que `ASSOCIATE_TO_SUPPLIER` repite.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las entradas de la identificación y el guardado manual.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la discrepancia de CIF que una asociación por regla anula.
- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — el control de duplicados solo actúa con la factura en `EXTRACTED`.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado de una acción pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-11 por **BR-BPP-PURCHASE-INVOICE-HEADER-016** (Backlog T-165).
Razón: el vocabulario de campos comparables incluye ahora un campo por cada definición activa de campo personalizado de la cabecera; el Enunciado original enumeraba un conjunto cerrado de campos.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-014 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-005: el veredicto bloquea, manda a revisión y avisa del bloqueo solo mientras la factura sigue en `EXTRACTED`, y trata como resuelto un proveedor asignado por una regla

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | PRD del portal F8 (Backlog T-135); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-005 |
| Trigger en | business-partner-portal/purchase-invoice-header (resultado del paso «resolver», BR-BPP-PURCHASE-INVOICE-HEADER-004, tras la evaluación del motor de reglas, BR-BPP-PURCHASE-INVOICE-HEADER-032) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`); business-partner-portal/purchase-invoice-trace (`CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SUPPLIER_TIN_MISMATCH`); avisos a los contactos de la sociedad (`BLOCKED_WITHOUT_SUPPLIER`, `SUPPLIER_TIN_MISMATCH`, `INVOICE_IN_REVIEW`) |

### Enunciado

El veredicto actúa solo sobre el `outcome` del paso «resolver» (que la evaluación del motor de reglas puede haber modificado), sin releer los campos copiados, con esta prioridad: sin proveedor (`NOT_FOUND`), la factura pasa a `BLOCKED_WITHOUT_SUPPLIER` y se avisa `BLOCKED_WITHOUT_SUPPLIER` a la sociedad de la factura, y este caso gana a cualquier otro; con varios proveedores (`SEVERAL`) o CIF de cliente sin sociedad (`WITHOUT_LEGAL_ENTITY`), pasa a `IN_REVIEW`; en otro caso se queda en `EXTRACTED`, y en «otro caso» entra un proveedor asignado por una regla (`ASSIGNED_BY_RULE`), que cuenta como resuelto y sin discrepancia de CIF.

Los movimientos y el aviso `BLOCKED_WITHOUT_SUPPLIER` solo ocurren mientras la factura sigue en `EXTRACTED`: si una acción de las reglas ya la movió, esa acción manda y el veredicto ni la mueve ni avisa de un bloqueo que no ha ocurrido. Las trazas y el aviso `SUPPLIER_TIN_MISMATCH` describen lo leído, no el estado, y salen sea cual sea el estado de la factura. Un CIF de cliente sin sociedad escribe SIEMPRE una traza `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` con el CIF leído, sea cual sea el estado final. Los movimientos son transiciones automáticas; las trazas se escriben primero (en una transacción) porque registran lo que vio la evaluación aunque el movimiento falle; los avisos salen solo después de confirmado el movimiento y solo si la factura tiene sociedad.

### Casos exhaustivos

| # | Proveedor | Sociedad | Estado final | Traza `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` | Aviso |
| - | --------- | -------- | ------------ | ----------------------------------------- | ----- |
| 1 | `NOT_FOUND` | Resuelta (`KEPT` o `ASSIGNED_BY_TIN`) | `BLOCKED_WITHOUT_SUPPLIER` | No | `BLOCKED_WITHOUT_SUPPLIER` a la sociedad |
| 2 | `NOT_FOUND` | `WITHOUT_LEGAL_ENTITY` | `BLOCKED_WITHOUT_SUPPLIER` (el proveedor gana) | Sí | `BLOCKED_WITHOUT_SUPPLIER` a la sociedad del canal |
| 3 | `SEVERAL` | Resuelta | `IN_REVIEW` | No | Solo el `INVOICE_IN_REVIEW` de la entrada al estado |
| 4 | Resuelto (`KEPT`, `ASSIGNED_BY_CHANNEL`, `ASSIGNED_BY_TIN`) | `WITHOUT_LEGAL_ENTITY` | `IN_REVIEW` | Sí | Solo el `INVOICE_IN_REVIEW` de la entrada al estado |
| 5 | `SEVERAL` | `WITHOUT_LEGAL_ENTITY` | `IN_REVIEW` | Sí | Solo el `INVOICE_IN_REVIEW` |
| 6 | Resuelto | Resuelta | Se queda en `EXTRACTED` | No | Ninguno, sin movimiento |
| 7 | `NOT_FOUND` | Sin sociedad en la factura | `BLOCKED_WITHOUT_SUPPLIER` | Según la sociedad (sí si `WITHOUT_LEGAL_ENTITY`) | Ninguno: sin sociedad no se avisa |
| 8 | `NOT_FOUND` y el movimiento falla (p. ej. estado sin configurar) | cualquiera | La factura no se mueve y el error se propaga | Se conserva lo ya escrito | Ninguno: se avisa después del movimiento |
| 9 | Proveedor del canal con divergencia de CIF | cualquiera | El que dicten las filas 1 a 6; la divergencia no mueve por sí misma | Según la sociedad | Ver BR-BPP-PURCHASE-INVOICE-HEADER-008 |
| 10 | Asignado por una regla (`ASSIGNED_BY_RULE`, BR-BPP-PURCHASE-INVOICE-HEADER-032), sin discrepancia de CIF | Resuelta | Se queda en `EXTRACTED`: ni bloqueo ni revisión por el proveedor | No | Ninguno |
| 11 | Cualquiera (p. ej. `NOT_FOUND`) | Cualquiera | La factura ya no está en `EXTRACTED` (una acción de las reglas la movió): no se mueve ni se avisa del bloqueo | Según la sociedad: se escribe igual | Ninguno de bloqueo; `SUPPLIER_TIN_MISMATCH` sí si hay divergencia y sociedad |

Las filas 1 a 9 suponen la factura en `EXTRACTED`, que es lo habitual; la fila 11 cubre la que una acción de las reglas ya movió.

### Diagrama de cascada

```
outcome del resolver (tras la evaluación del motor, BR-BPP-PURCHASE-INVOICE-HEADER-032)
  │
  ▼
trazas de revisión (una transacción)  ── CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY, SUPPLIER_TIN_MISMATCH
  │
  ▼
¿proveedor NOT_FOUND? ── sí ──► mover a BLOCKED_WITHOUT_SUPPLIER (automático)
  │ no                              │
  ▼                                 ▼ (tras confirmar el movimiento, con sociedad)
¿SEVERAL o WITHOUT_LEGAL_ENTITY? ─ sí ─► mover a IN_REVIEW (automático) ─► entrada de estado: aviso INVOICE_IN_REVIEW
  │ no                              aviso BLOCKED_WITHOUT_SUPPLIER
  ▼
queda en EXTRACTED (sin aviso)
```

Mover y avisar del bloqueo: solo si la factura sigue en `EXTRACTED`. Las trazas y el aviso `SUPPLIER_TIN_MISMATCH`: siempre.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:54` — `main()`: el veredicto completo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:68` — trazas de revisión (`CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SUPPLIER_TIN_MISMATCH`), construidas sin mirar el estado y escritas antes del movimiento en una transacción (`:84`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:97` — `isExtracted`: solo una factura que sigue en `EXTRACTED` se mueve o recibe el aviso de bloqueo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:103` — prioridad: `NOT_FOUND` bloquea; `SEVERAL` o `WITHOUT_LEGAL_ENTITY` mandan a `IN_REVIEW` (`:105`), ambos con `isExtracted`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:112` — sin sociedad no hay avisos
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:123` — aviso `SUPPLIER_TIN_MISMATCH`, sea cual sea el estado
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:130` — aviso `BLOCKED_WITHOUT_SUPPLIER` tras el movimiento, solo con `isExtracted`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:47` — el `outcome` pasa al veredicto con `ASSIGNED_BY_RULE` y sin discrepancia cuando una regla asoció el proveedor
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:105` — `moveTo()`: transición automática por código de estado; falla nombrando el estado si no está configurado
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:40` — entrada a un estado de revisión: envía `INVOICE_IN_REVIEW` salvo `BLOCKED_WITHOUT_SUPPLIER`/`DUPLICATE` y facturas sin sociedad

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'blocks an invoice without supplier and notifies its legal entity after the move resolves'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'lets a missing supplier win over a customer CIF without legal entity, and still traces the CIF read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sends several suppliers to review without a notice of its own (state entry sends it)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sends a customer CIF without legal entity to review and traces the CIF read, inside a transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'leaves a fully identified invoice alone: no move, no notice, no trace'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sends no notice of any kind when the invoice has no legal entity, but still moves and traces'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'keeps the trace lines and sends no notice when the move fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'has no OCR provider among its dependencies: re-running never repeats the OCR'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'notice on entering a review state' > 'does not emit INVOICE_IN_REVIEW for %s (its own notice is emitted elsewhere)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'does not block nor send to review a supplier assigned by a rule'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'an invoice a rules-engine action already moved out of EXTRACTED' > 'is not blocked and no BLOCKED_WITHOUT_SUPPLIER notice goes out, even without supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'an invoice a rules-engine action already moved out of EXTRACTED' > 'is not sent to review for several suppliers or a customer CIF without legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'an invoice a rules-engine action already moved out of EXTRACTED' > 'still records the customer CIF trace: it describes what was read, not the state'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — extiende: esa regla deja la factura en `EXTRACTED`; esta decide si sigue ahí, se bloquea o va a revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — paso «resolver», productor del `outcome` que consume esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — el CIF de cliente leído se sobrescribe con la copia; por eso el `outcome` lo lleva aparte.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — entradas que invocan el veredicto.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la divergencia de CIF se traza y avisa desde este mismo paso, sin mover.
- **BR-AUTOMATION-STATE-MACHINE-003** — los movimientos usan las aristas automáticas sembradas.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado pasa por el puerto de transición.
- **BR-BPP-PURCHASE-INVOICE-HEADER-005** — derogada por esta regla: el veredicto original, sin el límite de `EXTRACTED` ni `ASSIGNED_BY_RULE`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — la evaluación del motor de reglas precede a este paso y puede asociar el proveedor o mover la factura.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-043**. Razón breve: el veredicto ya no mueve la factura ni avisa: solo pone o quita los issues de la identificación.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-015 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-002: tras crear la factura se guardan los valores extraídos de las definiciones de cabecera, se emite y se espera el evento «factura extraída»; después pasa a `EXTRACTED`, y a `IN_REVIEW` si el documento era dudoso o un oyente o el guardado de valores falló

| Campo      | Valor                                                                 |
| ---------- | --------------------------------------------------------------------- |
| Estado     | `derogated`                                                              |
| Severidad  | `blocking`                                                            |
| Origen     | Backlog T-165 (campos personalizados en la cabecera y la línea de factura); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-002 |
| Trigger en | business-partner-portal/supplier-document (job de extracción, tras BR-BPP-SUPPLIER-DOCUMENT-013) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId` y valores de campos personalizados de la cabecera); business-partner-portal/purchase-invoice-trace (fila `EXTRACTION_HANDLER_ERROR`) |

### Enunciado

Cuando la transacción de BR-BPP-SUPPLIER-DOCUMENT-013 se ha confirmado, el flujo hace tres cosas por este orden. Primero guarda, por `key` y a través del puerto de valores de campos personalizados (que abre su propia transacción), los valores extraídos cuyo nombre es la `key` de una definición ACTIVA de la cabecera de factura: salta el valor en blanco (un texto vacío en una definición numérica se guardaría como 0), se queda con la primera aparición si el OCR repite un nombre y no escribe nada si ningún nombre coincide. Los valores de las definiciones de LÍNEA no los guarda el núcleo: los completa un oyente de cliente (PRD F5). Segundo, emite `businessPartnerPortal.purchaseInvoiceHeader.extracted` e invoca a todos sus oyentes esperándolos con `Promise.allSettled` (no con `emitAsync`, que rechaza en el primer oyente que falla mientras los demás siguen ejecutándose, ni con `@EmitEvent`, que usa `emit` y no espera). La carga lleva el id de la factura (`purchaseInvoiceHeaderId`), los campos adicionales que el OCR encontró (`extraFields`: nombre, valor, confianza) y los nombres pedidos al OCR que no encontró (`missingExtraFieldNames`). Tercero, solo cuando los oyentes han terminado, la factura pasa de `RECEIVED` a `EXTRACTED` con una transición automática: es el punto de entrega a la identificación y a las reglas, que por tanto ven los valores ya guardados (BR-BPP-PURCHASE-INVOICE-HEADER-032). Si el documento era `DOUBTFUL`, la factura pasa después de `EXTRACTED` a `IN_REVIEW`.

Si el guardado de valores o un oyente falla, la factura no se pierde: cada error se escribe en su traza (una fila `EXTRACTION_HANDLER_ERROR` por fallo, sin cuenta, con el nombre del evento y el error; la del guardado lleva además `detail.step = CUSTOM_FIELD_VALUES`), pasa por `EXTRACTED` y acaba en `IN_REVIEW` sin identificación, y el job NO falla. Un fallo del guardado no impide que los oyentes se ejecuten. Los nombres de los campos adicionales salen solo de las definiciones activas de campos personalizados de la cabecera y de la línea (BR-BPP-SUPPLIER-DOCUMENT-014): el núcleo no nombra ningún campo de cliente ni crea definiciones. Las extensiones DEBEN registrarse con el decorador `BusinessPartnerPortalOnPurchaseInvoiceExtracted` (`@OnEvent(nombre, { suppressErrors: false })`): con un `@OnEvent` simple Nest traga y registra el error del oyente y el flujo no lo vería.

### Casos exhaustivos

| # | Documento | Valores de cabecera y oyentes | Estado final de la factura | Traza |
| - | --------- | ----------------------------- | -------------------------- | ----- |
| 1 | `INVOICE` | Todo termina bien | `EXTRACTED`, después de guardar los valores y de que terminen los oyentes | Sin fila |
| 2 | `DOUBTFUL` | Todo termina bien | `IN_REVIEW` (pasando por `EXTRACTED`) | Sin fila |
| 3 | `INVOICE` | Algún oyente falla | `IN_REVIEW` (pasando por `EXTRACTED`) | Una fila `EXTRACTION_HANDLER_ERROR` por oyente fallido |
| 4 | `DOUBTFUL` | Algún oyente falla | `IN_REVIEW`, una sola vez | Una fila `EXTRACTION_HANDLER_ERROR` |
| 5 | cualquiera | Ningún oyente registrado | `EXTRACTED` (o `IN_REVIEW` si era dudoso) | Sin fila |
| 6 | cualquiera | — | Falta el estado `EXTRACTED` o `IN_REVIEW` en la máquina | El flujo falla con un error que nombra el estado; la factura queda en `RECEIVED` |
| 7 | cualquiera | El nombre de un campo extraído es la `key` de una definición activa de cabecera | El valor queda guardado antes de los oyentes y de la identificación | Sin fila |
| 8 | cualquiera | El nombre no es la `key` de ninguna definición de cabecera (es de línea o desconocido) | No se guarda | Sin fila |
| 9 | cualquiera | El valor extraído está en blanco | No se guarda | Sin fila |
| 10 | cualquiera | El almacén rechaza un valor (texto no numérico en una definición `NUMBER`, valor para una definición `SELECT`, `BOOLEAN` o `MULTISELECT`, o falta un valor obligatorio) o no se pueden leer las definiciones | `IN_REVIEW` (pasando por `EXTRACTED`), sin identificación; los oyentes se ejecutan igualmente | Una fila `EXTRACTION_HANDLER_ERROR` con `detail.step = CUSTOM_FIELD_VALUES` |
| 11 | cualquiera | El cliente no tiene definiciones de cabecera | No se guarda nada | Sin fila |

### Asunciones a verificar

- **[ASUNCIÓN]**: `emitAsync` rechaza en el PRIMER oyente que falla mientras los demás siguen ejecutándose, por eso el flujo usa `Promise.allSettled` sobre `listeners()`: espera a todos y traza todos los errores.
- **[ASUNCIÓN]**: si el job falla después de confirmar la factura (caso 6), el reintento no repite nada porque el documento ya está `PROCESSED`; la factura queda en `RECEIVED`, visible en el listado.
- **[ASUNCIÓN]**: el guardado es atómico por llamada, así que un valor rechazado descarta los demás de esa factura; el texto que lee el OCR solo encaja en definiciones `TEXT`, `NUMBER` (si el texto es numérico), `DATE` (si es una fecha) y `ENCRYPTED`; en `BOOLEAN`, `SELECT` y `MULTISELECT` el almacén lo rechaza y la factura va a revisión (caso 10).

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:73` — `main()`: guardado de valores, invocación de oyentes, espera, trazas y transiciones
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:132` — `persistHeaderValues()`: los valores cuya `key` es de una definición activa de cabecera, por `saveByKey`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extracted.event.ts` — nombre del evento y tipo de la carga, exportados desde el barrel `shared` del BC
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.ts` — el `entityType` de cabecera y de línea
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:197` — el job llama al flujo tras la transacción

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'moves to EXTRACTED only after a slow async handler has finished'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'carries the invoice id, the extra fields the OCR found and the configured names it did not find'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'goes EXTRACTED and then IN_REVIEW, after the handlers'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'writes the error to the invoice trace, with no account, before the invoice moves on'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'does not make the flow throw, so the extraction job does not fail'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'saves the extracted values whose name is the key of an active header definition, by key, on the header entity type'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'saves before the listeners run and before the identification (and its rules evaluation)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'skips a blank value: a NUMBER definition would otherwise store 0 for an empty text'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'does not make the flow throw, still runs the listeners and sends the invoice to review without identification'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'writes the rejection to the invoice trace as an extraction handler error naming the step'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-002** — derogada por esta regla.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — crea la factura y confirma la transacción que precede a este flujo.
- **BR-BPP-SUPPLIER-DOCUMENT-014** — de dónde salen los nombres de los campos adicionales que se piden al OCR.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura sobre la que corre este flujo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — extiende: tras sus casos 1 y 5 (factura limpia en `EXTRACTED`) la hace seguir la identificación; los casos 2 a 4 y 10 (`DOUBTFUL`, oyente fallido o guardado rechazado, `IN_REVIEW`) no la ejecutan.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — el motor de reglas compara los valores que este flujo ha guardado.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-044**. Razón breve: el final de la extracción ya no pasa siempre por `EXTRACTED`: va a `IN_REVIEW` con issues o a `EXTENDING`/`EXTRACTED` por la rutina compartida.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-016 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-013: la factura se evalúa en el motor de reglas entre el resolver y el veredicto, con un campo comparable por cada definición activa de campo personalizado de la cabecera, y cada guardado manual la vuelve a evaluar

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | Backlog T-165 (campos personalizados en la cabecera y la línea de factura); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-013 |
| Trigger en | business-partner-portal/purchase-invoice-header (identificación entre «resolver» y «veredicto», en cualquiera de las entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007; y cada actualización por id) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `businessPartnerId`, campos copiados, borrado); business-partner-portal/purchase-invoice-trace (`RULE_ACTION`, `SUPPLIER_DATA_COPIED`); business-partner-portal/legal-entity-contact (aviso `INVOICE_IN_REVIEW` al entrar en revisión) |

### Enunciado

La identificación evalúa la factura en el motor de reglas del BC `automation` entre «resolver» (BR-BPP-PURCHASE-INVOICE-HEADER-004) y «veredicto» (BR-BPP-PURCHASE-INVOICE-HEADER-014). La evaluación y su traza (una fila `RULE_ACTION` por acción ejecutada) se confirman en UNA transacción; el efecto de entrar en el estado final (el aviso de revisión) sale después de confirmar, nunca dentro de la acción. Los campos comparables son columnas de la factura, columnas del socio asignado, `SUPPLIER_EXISTS` (vale `true` con proveedor y nulo sin él, para que «existe» y «no existe» signifiquen lo que dicen) `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` y un campo por cada definición ACTIVA de campo personalizado de la cabecera de factura (ver más abajo); todos se leen del estado GUARDADO, de modo que una regla posterior ve lo que una acción anterior escribió y el orden lo da solo la prioridad de las reglas (la asociación a proveedor va antes de las reglas que dependen del proveedor porque así se configura).

Acciones: `DELETE` (borra la factura), `APPROVE` (la mueve a `READY_TO_SEND` por la arista automática), `MOVE_TO_STATE` (la del motor) y `ASSOCIATE_TO_SUPPLIER`, con un parámetro obligatorio `supplierExternalId` que es el `externalId` de un socio `SUPPLIER`: asigna `businessPartnerId` y repite la copia de BR-BPP-PURCHASE-INVOICE-HEADER-006 con origen `RULES_ENGINE`; sin socio o con varios con ese `externalId` la acción falla y el motor la registra como fallida. Efecto en la identificación: tras una asociación el veredicto ve el proveedor como `ASSIGNED_BY_RULE` y sin discrepancia de CIF; un `DELETE` termina la identificación; los movimientos y el aviso de bloqueo del veredicto, el control de duplicados y la validación fiscal solo actúan sobre una factura en `EXTRACTED`, así que una acción de estado que la saca de ahí los deja sin efecto (las trazas del veredicto y su aviso `SUPPLIER_TIN_MISMATCH` no dependen del estado) (decisión de producto: quien configura las reglas responde de sus efectos).

Cada actualización por id ejecuta SOLO esta evaluación tras confirmar el guardado, con la cuenta del usuario en la traza; si el guardado libera una factura `BLOCKED_WITHOUT_SUPPLIER`, corre la identificación completa, que ya la incluye una vez. La transición manual a `EXTRACTED` y «forzar duplicada» también pasan la cuenta. Si una acción `DELETE` borra la factura, la operación devuelve la factura tal como quedó antes de la evaluación (actualización) o tras el movimiento (transición y forzar duplicada) en lugar de fallar con «no encontrada».

Campos personalizados: el registro lista UNA vez, al arrancar, las definiciones activas del `entityType` de la cabecera y añade un campo comparable por cada una; el núcleo no nombra ningún campo de cliente ni crea definiciones. El código del campo es `CF_` más el id de la definición, que es único e inmutable (el prefijo evita cualquier choque con los códigos estáticos y dos `key` que solo difieren en mayúsculas o signos no producen el mismo código); la etiqueta es la de `labelI18n` en inglés, si no la primera disponible y si no la `key`. Tipos: `TEXT` es `TEXT`, `NUMBER` es `NUMBER`, `SELECT` es `OPTIONS` con las opciones activas de la definición (el valor guardado es el id de la opción y se compara por su `code`), y `DATE` y `BOOLEAN` se comparan como `TEXT`; `MULTISELECT` y `ENCRYPTED` no se registran, y las definiciones de LÍNEA tampoco. El valor se lee por el puerto de valores del estado guardado, con las opciones (la transacción) de la evaluación, y es nulo si la factura no lo tiene. Una definición creada tras el arranque aparece en las reglas solo tras reiniciar: el registrador es estático por proceso.

### Casos exhaustivos

| # | Situación | Qué ocurre |
| - | --------- | ---------- |
| 1 | Una regla con `ASSOCIATE_TO_SUPPLIER` casa antes del veredicto | `businessPartnerId` y datos fiscales copiados (origen `RULES_ENGINE`); el veredicto ve `ASSIGNED_BY_RULE`, sin bloqueo ni aviso de discrepancia |
| 2 | Una regla posterior lee `SUPPLIER_EXISTS` o un campo del proveedor | Ve el proveedor que la asociación acaba de guardar |
| 3 | `ASSOCIATE_TO_SUPPLIER` sin socio o con varios con ese `externalId` | La acción falla (traza `RULE_ACTION` con estado fallido); lo demás sigue |
| 4 | Una regla con `DELETE` casa | La factura se borra; la identificación termina sin veredicto, duplicados ni validación fiscal; las trazas de la factura se borran con ella (BR-BPP-PURCHASE-INVOICE-HEADER-022) y no se escribe ninguna fila `RULE_ACTION` para ella; el borrado solo queda en la auditoría de la cabecera si la llamada la lleva, y la identificación automática no la lleva, así que ahí no deja registro |
| 5 | Una regla con `APPROVE` o `MOVE_TO_STATE` casa | La factura cambia de estado y, tras confirmar, entra en su efecto (aviso de revisión si es un estado de revisión). El veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014) escribe igualmente sus trazas (`CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SUPPLIER_TIN_MISMATCH`) y envía el aviso `SUPPLIER_TIN_MISMATCH`, que no dependen del estado, pero ni mueve la factura ni avisa del bloqueo; el control de duplicados y la validación fiscal no actúan sobre ella |
| 6 | Ninguna regla casa | No hay filas de traza; el pipeline sigue igual |
| 7 | Guardado manual de una factura editable que no estaba bloqueada | Se ejecuta solo la evaluación, con la cuenta del usuario, tras confirmar el guardado |
| 8 | Guardado que asigna proveedor a una factura `BLOCKED_WITHOUT_SUPPLIER` | Identificación completa con la cuenta del usuario; la evaluación corre una sola vez |
| 9 | Guardado sobre una factura enviada o archivada | Se rechaza antes de actualizar; no se evalúa |
| 10 | Una regla borra la factura durante un guardado, una transición o «forzar duplicada» | La operación devuelve la factura sin releerla |
| 11 | Falla la evaluación o la escritura de su traza | La transacción se revierte y no sale ningún aviso |
| 12 | El cliente define un campo de cabecera `TEXT`, `NUMBER`, `DATE` o `BOOLEAN` | Hay un campo comparable `CF_<id de la definición>` con ese tipo (`DATE` y `BOOLEAN` como `TEXT`) |
| 13 | El cliente define un campo de cabecera `SELECT` | Hay un campo comparable `OPTIONS` cuyas opciones son las activas de la definición; el valor se compara por el `code` de la opción |
| 14 | El cliente define un campo `MULTISELECT` o `ENCRYPTED`, o de línea | No se registra ningún campo |
| 15 | Una regla compara un campo personalizado y la factura no tiene valor | El hecho es nulo: `EXISTS` y `NOT_EXISTS` significan lo que dicen |
| 16 | Se crea una definición con la aplicación ya arrancada | No aparece en las reglas hasta reiniciar |

### Diagrama de cascada

```
resolver (-004) ──► evaluación del motor ── una transacción: acciones + filas RULE_ACTION
                          │
                          ├─ DELETE ejecutado ──► fin (sin veredicto)
                          ├─ ASSOCIATE_TO_SUPPLIER ──► outcome: ASSIGNED_BY_RULE, sin discrepancia
                          ▼ (tras confirmar) efecto del estado final (aviso de revisión)
                    veredicto (-014) ─► duplicados (-009) ─► validación fiscal (-010)
                    (movimientos, aviso de bloqueo, duplicados y validación fiscal: solo con la factura en EXTRACTED)

guardado manual ──► evaluación del motor (sola); si libera BLOCKED_WITHOUT_SUPPLIER, identificación completa
```

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:235` — registro de la factura en el motor: lista las definiciones al arrancar; campos, acciones `DELETE`, `APPROVE`, `ASSOCIATE_TO_SUPPLIER` y `stateMachine` (`MOVE_TO_STATE`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:470` — `customField()`: el campo de cada definición, su tipo y su lectura por el puerto de valores; `:197` el código `CF_`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:438` — `SUPPLIER_EXISTS`: `true` o nulo
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:62` — evaluación y traza en una transacción, y efecto del estado final tras confirmar
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:40` — la evaluación entre resolver y veredicto, `ASSIGNED_BY_RULE` y fin del pipeline con `DELETE`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:97` — el veredicto solo mueve y avisa del bloqueo con la factura en `EXTRACTED` (BR-BPP-PURCHASE-INVOICE-HEADER-014)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:211` — cada guardado ejecuta la evaluación, tras guardar los valores de campos personalizados en la misma transacción (`:181`); `:217` devuelve lo guardado si una regla borró la factura
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:110` — transición manual (`:117` devuelve la factura movida): cuenta del usuario y factura movida si una regla la borró
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:99` — «forzar duplicada» (`:106` devuelve la factura movida): igual que la transición

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'every supplier-dependent condition sees, through the SAME stale item, the supplier an earlier ASSOCIATE_TO_SUPPLIER wrote'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'SUPPLIER_EXISTS is null without a persisted supplier and true with one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'declares exactly DELETE, APPROVE and ASSOCIATE_TO_SUPPLIER and opts in to MOVE_TO_STATE through stateMachine, without declaring it (criterion 2)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when no supplier has that externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when several suppliers share the externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'evaluates and records the trace inside ONE transaction, with the same transaction options (criterion 7)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'after the commit, runs the state-entered effect for the state the invoice ended in when it changed (criterion 2 side effect, D5)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'runs no state-entered effect when recording the trace fails: the transaction rolled back'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'stops the pipeline when a DELETE succeeded: no verdict, no duplicate check, no tax validation'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'forwards the account of a user-triggered run to the evaluation and nothing else of the caller context'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'re-evaluation of the rules after a manual correction' > 'returns the saved invoice, read before the evaluation, when a rule deleted it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'re-evaluation of the rules after a manual correction' > 'does not evaluate an invoice whose edition the lock rejects'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'identification on a manual entry into EXTRACTED' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'adds one comparable field per definition, after the static ones, coded CF_ + the definition id, labelled from labelI18n'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'codes each field CF_ + the definition id, so keys differing only by case or punctuation stay distinct'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'never collides with a static code, even for a key equal to one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'resolves the value by key through the value store, on the item id and the run options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'resolves the stored option id to its code, the value a rule compares'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'custom field values' > 'saves them in the same transaction as the row, after it, and before the rules re-evaluation'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-013** — derogada por esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — guarda los valores de cabecera que esta evaluación compara, antes de la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — el resolver produce el `outcome` que esta evaluación puede modificar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto consume el `outcome` y solo actúa con la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia que `ASSOCIATE_TO_SUPPLIER` repite.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las entradas de la identificación y el guardado manual.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la discrepancia de CIF que una asociación por regla anula.
- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — el control de duplicados solo actúa con la factura en `EXTRACTED`.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado de una acción pasa por el puerto de transición.

---

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-split-purchase-invoice-rules-identification/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-024**. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-BPP-PURCHASE-INVOICE-HEADER-017 — `extractedData` es la instantánea estructurada de lo que extrajo el pipeline y solo la escribe el pipeline

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-12-add-bpp-purchase-invoice-review-screen/proposal.md (Backlog T-154) |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura, BR-BPP-SUPPLIER-DOCUMENT-013) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData`) |

### Enunciado

`purchase-invoice-header.extractedData` guarda, con la forma `{ header, positions, taxBreakdowns }` y nombres de campo de Aurora (cada línea con sus impuestos), lo que el pipeline de extracción leyó del documento. Solo lo escribe el pipeline —la extracción, en la misma transacción que crea la factura, y cualquier paso intermedio futuro junto con el campo que corrige—; la revisión humana nunca lo modifica, ningún create o update genérico puede escribirlo y no duplica `supplier-document.ocrData`, que sigue siendo la copia cruda de escritura única (BR-BPP-SUPPLIER-DOCUMENT-005). Es una instantánea deliberada: no se sincroniza con las ediciones posteriores, de modo que conserva lo leído tras corregir la factura y la revisión puede compararlo con lo editado.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | La extracción crea la factura desde un documento | `extractedData` = `{ header, positions (con sus impuestos), taxBreakdowns }` de los mismos valores mapeados que se guardan en la factura; se escribe en la transacción de creación |
| 2 | El `header` de la instantánea | No contiene `extractedData` ni `hasManualTaxAmounts` (la bandera es de la factura, no de lo leído) |
| 3 | El revisor guarda la revisión (cabecera, líneas, impuestos, desglose) | `extractedData` queda idéntico: el guardado no lo escribe aunque corrija la factura |
| 4 | Un guardado de revisión trae `extractedData` en el payload | Se rechaza: el input GraphQL de guardado no tiene ese campo y el error nombra `extractedData`; la factura no cambia |
| 5 | Creación o actualización genérica con `extractedData` | `readOnly: true` en el `FieldSchema` (`@ApplySchema` en los handlers genéricos): se rechaza; solo la extracción lo escribe, llamando al servicio de creación sin pasar por el esquema de campos |
| 6 | El pipeline y `ocrData` | `ocrData` (BR-BPP-SUPPLIER-DOCUMENT-005) sigue siendo la respuesta cruda del OCR de escritura única; `extractedData` es otra columna, ya estructurada y mapeada |
| 7 | Factura extraída antes de existir la columna, o no creada por el pipeline | `extractedData` es `NULL` («sin instantánea»): no hay total leído ni CIF leído de la instantánea y las filas leídas del desglose son las guardadas (BR-BPP-PURCHASE-INVOICE-HEADER-018, casos 11 y 12) |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:139` — construye la instantánea con los mismos valores mapeados, sin la bandera ni la propia instantánea en su `header`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts:80` — la crea en la misma transacción que la factura (`{ ...mapped.header, id, stateId }` incluye `extractedData`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/domain/business-partner-portal-purchase-invoice-header.field-schema.ts:288` — `extractedData` con `readOnly: true`
- `cliter/business-partner-portal/purchase-invoice-header.module.yaml:364` — declaración del campo (`readOnly: true`) y su semántica
- `backend/src/@api/business-partner-portal/purchase-invoice-header/graphql/business-partner-portal-purchase-invoice-header.graphql:363` — el input de guardado no acepta `extractedData` (ni importes ni totales)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:128` — el delta de cabecera sale de `headerFields` y de los importes derivados: nunca incluye `extractedData`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts:133` — la revisión solo lee la instantánea (total leído; filas leídas del desglose en :145)

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'review flags and extraction snapshot' > 'stores the mapped header, positions with their taxes and tax breakdown as the snapshot'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'review flags and extraction snapshot' > 'does not nest the snapshot or the flag inside the snapshot header'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'business-partner-portal — purchase invoice review: preview and save (e2e)' > 'save' > 'never changes extractedData'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'business-partner-portal — purchase invoice review: preview and save (e2e)' > 'save' > 'does not accept extractedData in the save input'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'the invoice, its legal entity and the catalog' > 'an invoice without snapshot has no read total, although it stores one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'read breakdown rows' > 'are the stored breakdown rows when the invoice has no snapshot'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` es la extracción cruda de escritura única; `extractedData` es otra columna, estructurada.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — la extracción copia los mismos valores a la factura y escribe esta instantánea.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión lee de la instantánea el total leído y las filas leídas del desglose, y solo para avisar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — derogada por BR-BPP-PURCHASE-INVOICE-HEADER-068: la instantánea ya no guarda confianza.
- **BR-BPP-PURCHASE-INVOICE-HEADER-068** — la instantánea sin confianza, con `extraFields` como `{ name, value }`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — extiende esta regla: la instantánea guarda también `doubt` (los motivos de duda y la revisión del paso 2) y `readings` (una entrada por lectura de un modelo, con su modelo y la versión de su prompt).

---

## BR-BPP-PURCHASE-INVOICE-HEADER-018 — La revisión deriva en el servidor los importes de la factura (cuota de línea, desglose, subtotal y total) y compara el total leído solo para avisar

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-12-add-bpp-purchase-invoice-review-screen/proposal.md (Backlog T-154) |
| Trigger en | business-partner-portal/purchase-invoice-header (operaciones de previsualización y de guardado de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`subtotal`, `taxAmount`, `totalAmount`, `hasManualTaxAmounts`); business-partner-portal/purchase-invoice-position-tax (`amount`); business-partner-portal/purchase-invoice-tax-breakdown (`base`, `amount`) |

### Enunciado

La revisión no acepta ningún importe calculado del cliente: este envía qué impuestos lleva cada línea, el importe de cada línea y, en modo manual, la cuota tecleada por fila del desglose; el servidor deriva el resto con una función pura y la previsualización y el guardado usan la misma llamada, así que lo previsualizado se guarda tal cual. La cuota de cada impuesto de línea es el importe de la línea × el porcentaje; la base de cada fila del desglose es la suma de las líneas que llevan ese impuesto; la cuota de la fila es base × porcentaje (modo automático) o la tecleada (modo manual, `hasManualTaxAmounts`), con aviso fuera de `rowAmountTolerance` (BR-BPP-PURCHASE-INVOICE-HEADER-011). El subtotal suma las líneas salvo las que llevan un impuesto de categoría `PASS_THROUGH` (suplido), cuya fila del desglose tiene cuota = base y suma al total; el total se deriva (subtotal + cuotas del desglose, las retenciones restan, los suplidos suman) y se guarda en `totalAmount`. El total leído solo vive en `extractedData.header.totalAmount` (BR-BPP-PURCHASE-INVOICE-HEADER-017): su descuadre con el derivado fuera de `totalAmountTolerance` es un aviso `TOTAL_AMOUNT_MISMATCH` que no impide guardar (BR-BPP-PURCHASE-INVOICE-HEADER-020), y las filas del desglose leídas que ninguna fila derivada explica se devuelven aparte como orientación, fuera de todo total.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Impuesto de línea con `taxId` del catálogo | Porcentaje = el del catálogo (el cliente nunca lo envía); cuota = importe de la línea × porcentaje, redondeada a céntimos. Sin `taxId` conserva el porcentaje y la etiqueta guardados de su fila |
| 2 | Varias líneas llevan el mismo impuesto | Una fila del desglose por clave (`taxId`, o `UNMATCHED:<porcentaje>` sin impuesto del catálogo) con `base` = suma de esas líneas |
| 3 | `hasManualTaxAmounts` falso (modo automático) | Cuota de la fila = base × porcentaje; ignora las cuotas tecleadas y las guardadas |
| 4 | `hasManualTaxAmounts` verdadero (modo manual) | Cuota de la fila = la tecleada para su clave, si no la guardada de la misma clave, si no base × porcentaje; fuera de `rowAmountTolerance` de base × porcentaje, aviso `TAX_AMOUNT_MISMATCH` sobre esa fila (BR-BPP-PURCHASE-INVOICE-HEADER-011) |
| 5 | Factura recién extraída | La extracción deja `hasManualTaxAmounts = true`: el desglose guarda las cuotas que leyó el OCR (BR-BPP-SUPPLIER-DOCUMENT-013) |
| 6 | El revisor apaga el modo manual | Las cuotas tecleadas se ignoran y la cuota de cada fila y el total se recalculan con base × porcentaje |
| 7 | Línea con un impuesto `PASS_THROUGH` (suplido) | Queda fuera del subtotal; su fila del desglose tiene cuota = base en ambos modos (lo tecleado se ignora), no pasa por la regla de cuota × porcentaje y suma al total |
| 8 | Fila de retención | Su cuota resta del total (el signo lo da el impuesto del catálogo, BR-BPP-PURCHASE-INVOICE-HEADER-020) |
| 9 | Cualquier previsualización o guardado | `totalAmount` = subtotal + cuotas con signo del desglose; el guardado escribe `subtotal`, `taxAmount` y `totalAmount` derivados y nunca el leído; una factura sin impuestos espera `subtotal` como total |
| 10 | Total leído en `extractedData.header.totalAmount` distinto del derivado en más de `totalAmountTolerance` | Aviso `TOTAL_AMOUNT_MISMATCH` con el total esperado y el leído; no impide guardar. Una diferencia igual a la tolerancia no avisa |
| 11 | Factura sin instantánea (sin total leído) | Se deriva el total igualmente y no hay aviso de total; el total guardado nunca cuenta como leído |
| 12 | Fila del desglose leída (instantánea; sin instantánea, las filas guardadas) que ninguna fila derivada explica | Se devuelve aparte en `unassignedReadTaxBreakdowns` (etiqueta, porcentaje, base, importe), no suma en ningún total, y un aviso `UNASSIGNED_READ_TAX_BREAKDOWN` de factura (no de fila) con su número, que no impide guardar |
| 13 | Una fila leída queda explicada | Por una fila derivada con el mismo `taxId` del catálogo; si no, con el mismo porcentaje (redondeado como la derivación); si la fila leída no tiene porcentaje, por una cuota derivada igual dentro de `rowAmountTolerance`. Cada fila derivada explica a lo sumo una leída y un criterio más fuerte no lo roba uno más débil |
| 14 | Previsualización y guardado del mismo payload | Mismas líneas, cuotas, filas del desglose, subtotal, `taxAmount` y avisos: ambos construyen la entrada con la misma función y llaman a la misma derivación |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:254` — cuota de cada impuesto de línea (importe × porcentaje redondeado, :265) y marca de línea con `PASS_THROUGH`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:284` — agrupa las líneas por clave y suma la base de cada fila del desglose
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:305` — cuota de la fila: `PASS_THROUGH` = base, manual (tecleada, guardada o calculada) o automática
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:323` — subtotal sin las líneas `PASS_THROUGH`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:330` — avisos de la validación de impuestos sobre las filas derivadas (la fila `PASS_THROUGH` sin porcentaje; la línea `PASS_THROUGH` fuera de la validación)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:369` — `taxAmount` con el signo de cada impuesto (las retenciones restan) y `totalAmount` en :466
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:385` — sin total leído se descarta el aviso `TOTAL_AMOUNT_MISMATCH`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:172` — `findUnassignedReadBreakdowns` (criterios por orden) y su aviso de factura en :394
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:252` — compara total esperado y leído con `totalAmountTolerance`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-build-purchase-invoice-review-derive-input.function.ts:36` — única construcción de la entrada de la derivación: el cliente solo aporta impuestos por línea y cuotas manuales
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts:133` — total leído solo de `extractedData.header` (nunca del total guardado) y filas leídas del desglose en :145
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/preview/business-partner-portal-preview-purchase-invoice-header.handler.ts:45` — la previsualización devuelve la derivación y no escribe nada
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:106` — el guardado llama a la misma derivación y escribe `subtotal`, `taxAmount` y `totalAmount` derivados en el delta (:132)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-build-purchase-invoice-review-write-plan.function.ts:108` — convierte lo derivado en el plan de escritura de líneas, impuestos y desglose
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:138` — la extracción fija `hasManualTaxAmounts: true`

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'line taxes' > 'derives the amount as line amount x percentage rounded to cents'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'line taxes' > 'takes the percentage from the catalog, never from the stored row'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'breakdown' > 'groups the lines carrying the same tax into one row with the derived base'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'breakdown' > 'automatic mode ignores the manual amounts and the stored amount'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'breakdown' > 'manual mode takes the amount of the payload for the key'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'breakdown' > 'manual mode starts from the stored amount of the same key when the payload has none'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'with manual amounts off the typed amounts are ignored: calculated amounts and total'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'subtotal is the sum of the lines and the total is derived, whatever total the document read'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'leaves a pass-through line out of the subtotal and adds its amount (= base) to the total'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'a pass-through row keeps amount = base in manual mode whatever the payload says'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'subtracts a withholding from the signed tax amount'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'the total is derived even when the document read none, and then there is no total warning'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'warnings' > 'TAX_AMOUNT_MISMATCH on a manual amount beyond rowAmountTolerance, pointing at the row key'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'warnings' > 'TOTAL_AMOUNT_MISMATCH beyond totalAmountTolerance with expected and read totals'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'warnings' > 'accepts a total whose difference equals totalAmountTolerance'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'read breakdown rows without a derived row' > 'lists a read row no derived row explains, with a non-blocking invoice-level warning'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'read breakdown rows without a derived row' > 'does not list a row explained by a derived row with the same catalog taxId'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'read breakdown rows without a derived row' > 'does not list a row explained by a derived row with the same percentage, rounded as the derivation does'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'read breakdown rows without a derived row' > 'explains a row with no percentage by a derived amount equal to it within the tolerance'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'read breakdown rows without a derived row' > 'lets each derived row explain at most one read row'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'read breakdown rows without a derived row' > 'a taxId match is not stolen by a percentage match of an earlier read row'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'the invoice, its legal entity and the catalog' > 'the read total comes from extractedData.header, never from the stored total a save overwrites'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'read breakdown rows' > 'are the rows of the extraction snapshot, as read, when the invoice has one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler' > 'the header delta' > 'stores the derived total, not the read one: a stored total that differs from the derived is replaced'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler' > 'derived values equal the preview' > 'stores exactly the line-tax amounts, breakdown rows and subtotal the preview of the same edit returned'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'review flags and extraction snapshot' > 'marks the invoice with manual tax amounts: the breakdown stores the amounts read'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'business-partner-portal — purchase invoice review: preview and save (e2e)' > 'preview' > 'warns when the derived total differs from the total read in the extraction snapshot'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'business-partner-portal — purchase invoice review: preview and save (e2e)' > 'preview' > 'derives amounts, breakdown and warnings over GraphQL and writes nothing'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'business-partner-portal — purchase invoice review: preview and save (e2e)' > 'save' > 'stores header, lines, line taxes, breakdown and custom fields, then re-evaluates the rules'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — su regla de cuota × porcentaje produce el aviso `TAX_AMOUNT_MISMATCH` de una cuota manual; esta regla no repite su tabla de casos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-020** — su suma de líneas y de total produce el aviso `TOTAL_AMOUNT_MISMATCH` y fija el signo de las retenciones y el lugar del suplido; esta regla no repite su tabla de casos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-017** — la instantánea de la que sale el total leído y las filas leídas del desglose.
- **BR-BPP-PURCHASE-INVOICE-HEADER-045** — el guardado no vuelve a ejecutar la validación de impuestos contra el catálogo.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — la extracción deja `hasManualTaxAmounts = true` y las cuotas leídas en el desglose.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-019 — Cada impuesto leído se casa con el catálogo fiscal por porcentaje, territorio y posición fiscal; una cuota de signo contrario al de su base solo casa con retenciones; sin casar o ambiguo manda la factura a revisión

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-13-purchase-invoice-tax-sign-and-grouped-selector/specs/business-partner-portal-purchase-invoice-tax-validation/spec.md (Backlog T-267) |
| Trigger en | business-partner-portal/purchase-invoice-header (cuarto paso de la identificación, tras la comprobación de duplicados, en cualquiera de las cuatro entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007; y la previsualización de la revisión, que ejecuta las mismas reglas sobre las filas derivadas) |
| Efecto en  | business-partner-portal/purchase-invoice-position-tax y purchase-invoice-tax-breakdown (`taxId`); business-partner-portal/purchase-invoice-trace (`TAX_UNMATCHED`, `TAX_AMBIGUOUS`); business-partner-portal/purchase-invoice-header (`stateId`) |

### Enunciado

Tras la comprobación de duplicados (BR-BPP-PURCHASE-INVOICE-HEADER-009) la identificación valida los impuestos de la factura. El paso solo corre sobre una factura que sigue en `EXTRACTED`: si un paso anterior la movió (bloqueada, en revisión, duplicada) no hace nada. Una factura en `EXTRACTED` siempre tiene sociedad, porque sin ella el veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014) la manda a revisión. El paso lee datos ya guardados, no llama al OCR ni a ninguna IA, y por eso también lo ejecuta la entrada manual a `EXTRACTED` (BR-BPP-PURCHASE-INVOICE-HEADER-007).

Para cada fila de impuesto leída, tanto de las líneas (`purchase-invoice-position-tax`) como del desglose (`purchase-invoice-tax-breakdown`), se buscan los candidatos entre los impuestos del catálogo `fiscal/tax` con `scope = PURCHASES`, `isActive = true`, país igual al de la sociedad receptora (no el del proveedor: el impuesto soportado se declara en el país de quien recibe la factura) y porcentaje igual al leído redondeado a 2 decimales. De esos, los impuestos que no son retenciones salen del territorio de la sociedad (`administrativeAreaLevel1Id` de la sociedad) si existe alguno con ese porcentaje, y si no, del país sin territorio. A ese conjunto se suman siempre, sin duplicar, las retenciones (categoría `WITHHOLDING` o `RENTAL_WITHHOLDING`) del país sin territorio con ese porcentaje: un impuesto territorial al mismo tipo no las oculta (en Canarias, un IGIC al 7 % no oculta un IRPF al 7 %). Si la cabecera tiene posición fiscal (`fiscalPositionId`), se conservan, del conjunto combinado, solo los impuestos enlazados a ella en `fiscal_tax_position`; sin posición fiscal no se filtra.

Con un único candidato la fila toma su `taxId`. Con ninguno la fila queda sin casar (`taxId` vacío, conservando su texto, porcentaje e importe leídos): con `legalEntity.sendWithUnmatchedTaxes = false` la factura va a revisión con motivo `TAX_UNMATCHED`; con `true` el flujo sigue y la traza `TAX_UNMATCHED` registra la fila con `sent: true`. Con dos o más la factura va siempre a revisión con motivo `TAX_AMBIGUOUS` y los códigos de los candidatos, sea cual sea el flag: un ambiguo nunca se envía. Una fila sin porcentaje no tiene nada que buscar y se trata como sin casar.

El signo de la cuota se compara con el de la base de su fila, no con cero. La base de una fila de línea es el importe neto de su línea (`positionTotal`); la base de una fila del desglose es su propia `base`. Si una fila sin `taxId` guardado tiene una cuota leída (redondeada a 2 decimales) de signo CONTRARIO al de su base, solo cuentan como candidatos las retenciones (`WITHHOLDING` o `RENTAL_WITHHOLDING`), también en las filas de línea. Con el mismo signo, con cuota cero o sin cuota, o con base nula o cero (o que redondea a cero), cuentan todos los candidatos y no se descartan retenciones: una cuota negativa por sí sola no restringe nada, de modo que el IVA de una línea de abono (base −13,18, cuota −1,32) casa con el IVA. Ninguna otra señal (la etiqueta impresa del impuesto, la descripción de la línea) desempata: dos candidatos que queden tras el filtro de signo siguen siendo `TAX_AMBIGUOUS`.

Las reglas BR-BPP-PURCHASE-INVOICE-HEADER-019, -011 y -020 se ejecutan todas, sin pararse en el primer fallo. El `taxId` de cada fila que cambia y todas las filas de traza se escriben en una misma transacción; después, si algún motivo exige revisión, la factura pasa a `IN_REVIEW` (entrar en `IN_REVIEW` envía el aviso de revisión). El movimiento es la transacción propia del servicio de estados, igual que en el veredicto. Una fila que ya guarda un `taxId` (asignado por un revisor o por una ejecución anterior) lo conserva aunque el signo de su cuota sea contrario al de su base: no se buscan candidatos para ella, no genera `TAX_UNMATCHED` ni `TAX_AMBIGUOUS` y no se reescribe; las reglas BR-BPP-PURCHASE-INVOICE-HEADER-011 y -020 siguen aplicándose a la fila. Reejecutar el paso solo casa las filas sin `taxId` y solo escribe lo que cambia, de modo que una factura que un revisor ya resolvió no vuelve a revisión por esas filas.

### Casos exhaustivos

| # | Fila leída | Catálogo (compra, activo, país de la sociedad) | `sendWithUnmatchedTaxes` | Resultado de la fila | Revisión |
| - | ---------- | ---------------------------------------------- | ------------------------ | -------------------- | -------- |
| 1 | 21 % | Un impuesto al 21 % | cualquiera | `taxId` del impuesto | No |
| 2 | 21,004 % | Un impuesto al 21 % | cualquiera | `taxId` del impuesto (se redondea a 2 decimales) | No |
| 3 | 7 % | Ninguno al 7 % | `false` | Sin casar; traza `TAX_UNMATCHED` con `sent: false` | Sí |
| 4 | 7 % | Ninguno al 7 % | `true` | Sin casar; traza `TAX_UNMATCHED` con `sent: true` | No |
| 5 | 0 % | Dos al 0 %, sin posición fiscal en la cabecera | cualquiera | Sin casar; traza `TAX_AMBIGUOUS` con los códigos | Sí |
| 6 | 0 % | Dos al 0 %, solo uno enlazado a la posición fiscal de la cabecera | cualquiera | `taxId` del enlazado | No |
| 7 | 7 % | Solo impuestos al 7 % que la posición fiscal de la cabecera no enlaza | `false` | Sin casar; `TAX_UNMATCHED` | Sí |
| 8 | 7 % | Uno nacional y uno del territorio de la sociedad, ninguno retención | cualquiera | `taxId` del territorial, sin ambigüedad | No |
| 9 | 7 % | Uno nacional y uno de OTRO territorio; la sociedad sin territorio | cualquiera | `taxId` del nacional | No |
| 10 | 7 % | Solo uno de otro territorio | `false` | Sin casar; `TAX_UNMATCHED` | Sí |
| 11 | Sin porcentaje | cualquiera | `false` | Sin casar; `TAX_UNMATCHED` con porcentaje `null` | Sí |
| 12 | Cualquiera, factura ya fuera de `EXTRACTED` | — | — | El paso no corre | No |
| 13 | 7 %, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % (retención), sin posición fiscal en la cabecera | cualquiera | Sin casar; traza `TAX_AMBIGUOUS` con ambos códigos | Sí |
| 14 | 15 %, sociedad en Canarias | Solo IRPF nacional al 15 %, ninguno territorial al 15 % | cualquiera | `taxId` del IRPF | No |
| 15 | 7 %, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 %; posición fiscal de la cabecera enlazada solo al IRPF | cualquiera | `taxId` del IRPF | No |
| 16 | Línea de abono: base −13,18, 10 %, cuota −1,32 (mismo signo) | Un IVA al 10 % y ninguna retención al 10 % | cualquiera | `taxId` del IVA, sin traza | No |
| 17 | Base 100, 7 %, cuota −7 (signo contrario), sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % | cualquiera | `taxId` del IRPF, sin traza | No |
| 18 | Base −100, 15 %, cuota +15 (signo contrario) | IRPF nacional al 15 % y otro impuesto al 15 % que no es retención | cualquiera | `taxId` del IRPF | No |
| 19 | Base 100, 7 %, cuota +7 (mismo signo), sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % | cualquiera | Sin casar; `TAX_AMBIGUOUS` con ambos códigos | Sí |
| 20 | Base −100, 7 %, cuota −7 (mismo signo), sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % | cualquiera | Sin casar; `TAX_AMBIGUOUS` con ambos códigos, sin desempate por texto | Sí |
| 21 | Base 100, 7 %, cuota −7 (signo contrario) | Ninguna retención al 7 % | `false` | Sin casar; `TAX_UNMATCHED` | Sí |
| 22 | Base 100, 15 %, cuota −15 (signo contrario), sociedad sin territorio | Solo IRPF al 15 % | cualquiera | `taxId` del IRPF | No |
| 23 | Fila sin base, 7 %, cuota −7, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % | cualquiera | Sin casar; `TAX_AMBIGUOUS` con ambos códigos | Sí |
| 24 | Base 0, 7 %, cuota ±7, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % | cualquiera | Sin casar; `TAX_AMBIGUOUS` con ambos códigos | Sí |
| 25 | Base 100, 7 %, cuota 0 o sin cuota, sociedad en Canarias | IGIC territorial al 7 % e IRPF nacional al 7 % | cualquiera | Sin casar; `TAX_AMBIGUOUS` con ambos códigos | Sí |
| 26 | Cualquiera, fila con `taxId` guardado (ambigua, sin casar, con otro porcentaje o con la cuota de signo contrario a su base) | cualquiera | cualquiera | `taxId` guardado, sin escritura ni traza de casado | No (por esa fila) |

### Asunciones a verificar

- El territorio se elige entre los impuestos que ya tienen el porcentaje leído, y la posición fiscal se aplica después sobre el conjunto combinado (territoriales o nacionales, más las retenciones nacionales). Si la sociedad tiene impuestos territoriales con ese porcentaje pero ninguno, ni ninguna retención nacional, enlazado a la posición fiscal de la cabecera, la fila queda sin casar y no recurre a los demás nacionales.
- Con sociedad en Canarias, el tipo cero y el exento del IGIC comparten porcentaje: solo la posición fiscal o un revisor los desempatan (el texto legal de la factura podría hacerlo en el futuro).
- Un `taxId` guardado se respeta aunque el porcentaje leído ya no coincida con el del impuesto o el signo de la cuota sea contrario al de la base: el casado solo corre sobre filas sin `taxId`. Si el impuesto guardado ya no está en el catálogo activo, la fila aporta su importe tal como se leyó a la suma de BR-BPP-PURCHASE-INVOICE-HEADER-020.
- En la previsualización de la revisión las cuotas se derivan como base × porcentaje, así que una fila derivada nunca tiene el signo contrario al de su base: una fila derivada sin casar sobre una base negativa considera todos los candidatos (antes, una base negativa limitaba a retenciones).

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:109` — candidatos de un porcentaje: porcentaje redondeado, territorio primero, luego posición fiscal; el filtro de signo (cuota de signo contrario al de la base solo deja retenciones) en :122
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:86` — selección territorial: impuestos no retención del territorio o nacionales, más las retenciones nacionales
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:204` — la base de cada fila (`positionTotal` en las filas de línea, `base` en las del desglose)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:227` — casar cada fila: un candidato casa, ninguno `TAX_UNMATCHED` según el flag, varios `TAX_AMBIGUOUS`; la fila con `taxId` guardado lo conserva
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.ts:69` — el paso: solo en `EXTRACTED`, lectura de filas y catálogo por el país de la sociedad, escritura de `taxId` y trazas en una transacción, movimiento a `IN_REVIEW`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:53` — el paso corre tras la comprobación de duplicados
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:369` — la previsualización ejecuta las mismas reglas sobre las filas derivadas
- `backend/src/@bridges/business-partner-portal/purchase-tax/adapters/fiscal-purchase-tax-reader.adapter.ts:29` — lectura del catálogo por el puerto `BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER`
- `cliter/business-partner-portal/purchase-invoice-trace.module.yaml` — tipos de evento `TAX_UNMATCHED` y `TAX_AMBIGUOUS` y su `detail`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'matches a national 21 % to its only candidate and raises nothing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'rounds the read percentage to two decimals before comparing with the catalog'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sends to review a 0 % with two candidates and lists their codes, whatever the flag says'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'breaks the tie with the fiscal position of the header'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'leaves a tax unmatched when the fiscal position excludes every candidate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'unmatched tax (no candidate)' > 'goes to review with TAX_UNMATCHED when the legal entity does not send unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'unmatched tax (no candidate)' > 'goes on, with a trace row saying it was sent, when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'unmatched tax (no candidate)' > 'treats a row without percentage as unmatched'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'prefers the taxes of the legal entity region over the national ones, without ambiguity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'never uses a regional tax for a legal entity without region'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'never uses the taxes of another region'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'keeps a national withholding at the same rate as a regional tax: ambiguous with both codes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'matches a national withholding when the region has no tax at that rate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'lets the fiscal position pick the withholding out of the combined set'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'keeps only the withholdings when the read amount has the opposite sign of a positive base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'keeps every candidate when the read amount has the same sign as the base: still ambiguous'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'keeps every candidate when the read amount is null'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'leaves a row unmatched when the amount is opposite to the base and no withholding has that rate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'matches the only withholding of a national entity when the amount is opposite to a positive base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'does not add a national withholding for a legal entity without region'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'matches VAT on a credit line whose tax amount is negative: the base sets the sign'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'keeps only withholdings for a negative amount on a positive base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'keeps only withholdings for a positive amount on a negative base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'keeps every candidate for a negative amount on a negative base: ambiguous'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'keeps every candidate when the row has no base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'keeps every candidate when the base is zero, whatever the sign of the amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'keeps every candidate when the amount is zero'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'never re-matches a stored taxId whose amount has the opposite sign of its base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'keeps the stored taxId of an ambiguous row and raises nothing for it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'keeps the stored taxId of an unmatched row and raises no TAX_UNMATCHED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'considers every candidate for an unmatched row on a negative base: ambiguous'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'does nothing when the invoice is no longer EXTRACTED (the verdict or the duplicate check moved it)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'keeps a stored taxId on a re-run: no write, no trace, and the invoice is not sent back to review'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'looks the catalog up by the country of the legal entity, not by anything of the supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'writes every trace row and the taxIds in one transaction, then moves the invoice to IN_REVIEW after the commit'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceTaxValidationService' > 'records an unmatched tax in the trace without moving the invoice when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'does not validate the taxes when the duplicate check fails'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-010** — derogada por esta regla: su criterio de signo (una cuota negativa limita a retenciones) se sustituye por la comparación con el signo de la base.
- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — la comprobación de duplicados precede a este paso, que solo aplica a una factura que sigue en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila, casada o no.
- **BR-BPP-PURCHASE-INVOICE-HEADER-020** — comprueba las sumas del documento con el signo que fija la base de cada fila y la categoría del impuesto casado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — el paso corre en las cuatro entradas de la identificación.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-045**. Razón breve: la validación corre en `PROCESSING` y pone o quita `TAX_ERROR` en lugar de mover la factura a revisión; sus criterios de casado se conservan en la sucesora.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-020 — La suma de las líneas debe igualar el subtotal, y el subtotal más la aportación de cada fila del desglose (impuesto signo(base) × |cuota|, retención −signo(base) × |cuota|) debe igualar el total, dentro de la tolerancia de la sociedad

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                             |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-13-purchase-invoice-tax-sign-and-grouped-selector/specs/business-partner-portal-purchase-invoice-tax-validation/spec.md (Backlog T-267) |
| Trigger en | business-partner-portal/purchase-invoice-header (paso de validación de impuestos de BR-BPP-PURCHASE-INVOICE-HEADER-045; y la derivación de la revisión, que firma `taxAmount` y `totalAmount` con la misma aportación) |
| Efecto en  | business-partner-portal/purchase-invoice-trace (`TOTAL_AMOUNT_MISMATCH`); business-partner-portal/purchase-invoice-header (`stateId`, y `taxAmount` y `totalAmount` derivados) |

### Enunciado

Se comprueban dos sumas, ambas dentro de `legalEntity.totalAmountTolerance` (por defecto 0,10) tras redondear los importes a 2 decimales. Primera: la suma de los importes netos de las líneas (`positionTotal`) iguala el `subtotal` de la cabecera (`check = LINES_VS_SUBTOTAL`). Segunda: el `subtotal` más la aportación de cada fila del desglose iguala el `totalAmount` (`check = TOTAL`). Cualquier fallo manda la factura a revisión con motivo `TOTAL_AMOUNT_MISMATCH`, con el importe esperado, el leído y la tolerancia en el detalle de la traza; los dos fallos pueden darse a la vez, y con las demás reglas todos los motivos se registran juntos.

La base de la fila da el signo y la cuota leída solo da la magnitud. Cuando el impuesto de la fila casó con el catálogo (BR-BPP-PURCHASE-INVOICE-HEADER-045) o es el `taxId` guardado y está en el catálogo activo, la fila aporta `signo(base) × |cuota|` si el impuesto no es una retención (`PASS_THROUGH` incluido) y `−signo(base) × |cuota|` si lo es (categoría `WITHHOLDING` o `RENTAL_WITHHOLDING`), sea cual sea el signo con el que se imprimió la cuota: una retención resta en una factura (base positiva) y suma en un abono (base negativa), y un impuesto impreso con el signo equivocado toma el de su base. Una fila sin impuesto del catálogo (sin casar, ambigua, o con un `taxId` guardado que ya no está en el catálogo activo) aporta su importe tal como se leyó, con su signo, sin firmarlo por la base: un importe negativo resta. Una fila con base nula o que redondea a cero no da signo y aporta como antes de este modelo: la retención resta su valor absoluto y cualquier otro impuesto suma el importe tal como se leyó (un suplido sin base suma su importe). Una fila sin importe aporta cero. Un suplido (`PASS_THROUGH`) es solo una fila que suma: queda fuera del subtotal porque este no lo incluye. Una factura sin filas de desglose usa el `taxAmount` de la cabecera, tal como se leyó (con su signo), como término de impuestos: esperado = `subtotal` + `taxAmount`. Una factura sin impuestos (`taxAmount` 0) exige subtotal igual a total. Con al menos una fila de desglose el `taxAmount` de la cabecera no interviene.

La derivación de la revisión usa la misma función de aportación para calcular el `taxAmount` de la factura y, con él, el `totalAmount`, de modo que la previsualización, el guardado y la identificación no pueden discrepar en un signo.

El descuento de cabecera (`discountAmount`) no interviene: la extracción no lo rellena (queda a 0) y el subtotal leído de la factura impresa ya lo lleva descontado. Si la extracción empezara a rellenarlo habría que revisar esta regla.

### Casos exhaustivos

| # | Líneas | Subtotal | Desglose (base, cuota leída) | Total leído | Resultado |
| - | ------ | -------- | ---------------------------- | ----------- | --------- |
| 1 | 100 | 100 | Sin impuestos | 100 | Sin motivo |
| 2 | 100 | 100 | Sin impuestos | 90 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 100, leído 90) |
| 3 | 60 + 30 | 100 | IVA 21 sobre 100 (21) | 121 | `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`, esperado 90, leído 100) |
| 4 | 99,90 | 100 | IVA 21 (21) | 121 | Sin motivo: la diferencia 0,10 iguala la tolerancia |
| 5 | 99,89 | 100 | IVA 21 (21) | 121 | `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) |
| 6 | 100 | 100 | IVA 21 (base 100, 21) y retención 15 casada (base 100, leída −15) | 106 | Sin motivo: la retención resta 15 |
| 7 | 100 | 100 | IVA 21 (base 100, 21) y retención 15 casada (base 100, leída +15) | 106 | Sin motivo: el signo impreso no cuenta, la retención resta 15 |
| 8 | 100 | 100 | IVA 21 (base 100, 21) y retención de alquiler 19 casada (base 100, leída +19) | 102 | Sin motivo |
| 9 | 100 | 100 | IVA 21 (base 100, 21) y suplido 20 casado como `PASS_THROUGH`, sin base | 141 | Sin motivo: el suplido sin base suma lo leído |
| 10 | 100 | 100 | Una fila sin casar o ambigua (base 100, leída −50) | 50 | Sin motivo: suma lo leído, con su signo, sin firmarlo por la base (la fila sí genera su `TAX_UNMATCHED` o `TAX_AMBIGUOUS`) |
| 11 | 100 | 100 | IVA 21 (21) y retención 15 casada (base 100, leída −15) | 136 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 106, leído 136) |
| 12 | 100 | 100 | Sin desglose, `taxAmount` de cabecera 21 | 121 | Sin motivo |
| 13 | 100 | 100 | Sin desglose, `taxAmount` de cabecera 21 | 130 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 121, leído 130) |
| 14 | −100 | −100 | IVA 21 casado (base −100, leída −21) y retención 15 casada (base −100, leída −15) | −106 | Sin motivo: el IVA aporta −21 y la retención +15 |
| 15 | −100 | −100 | El mismo abono con la retención impresa +15 | −106 | Sin motivo: la magnitud es la misma y el signo lo da la base |
| 16 | −100 | −100 | El mismo abono, con total leído −136 | −136 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado −106, leído −136): la retención se suma de vuelta |
| 17 | 100 | 100 | IVA 21 con `taxId` guardado (base 100, leída −21) | 121 | Sin motivo: el impuesto impreso con el signo equivocado toma el de su base positiva |
| 18 | 100 | 100 | IVA 21 con `taxId` guardado, sin base o con base que redondea a 0 (leída −21) | 79 | Sin motivo: sin signo de base suma lo leído |
| 19 | 100 | 100 | Retención 15 con `taxId` guardado, sin base (leída 15) | 85 | Sin motivo: sin signo de base la retención resta su valor absoluto |
| 20 | 100 | 100 | IVA 21 (base 100, 21) y fila con `taxId` guardado de una retención (base 100, leída 15) | 106 | Sin motivo: la categoría del impuesto guardado fija que la fila resta |
| 21 | 100 | 100 | IVA 21 (base 100, 21) y fila con `taxId` guardado ausente del catálogo activo (base 100, leída 15) | 136 | Sin motivo: sin impuesto del catálogo suma lo leído |

### Asunciones a verificar

- Una retención sin casar con el catálogo suma su importe tal como se leyó: si el OCR la lee en positivo, la suma falla y la factura va a revisión. Es el fallo visible buscado; el revisor la casa con su impuesto y, desde ese momento, el signo lo fija la base.
- Un impuesto del catálogo impreso con el signo equivocado respecto de su base ya no hace fallar la suma: la magnitud manda y el signo lo pone la base. Quien detecta una cuota de signo contrario a su base es el casado (BR-BPP-PURCHASE-INVOICE-HEADER-045), y solo para las filas sin `taxId`; esta suma no lo hace.
- La suma de líneas usa `positionTotal` (neto de la línea como se imprime). Si en el futuro la extracción rellenara descuentos por línea, `positionTotal` seguiría siendo el neto y el `subtotal` de la cabecera su suma.
- Las filas de línea (`purchase-invoice-position-tax`) no aportan al total: el total se reconstruye solo con el desglose.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:143` — aportación de una fila: `signo(base) × |cuota|` (impuesto) o `−signo(base) × |cuota|` (retención); sin impuesto del catálogo suma lo leído; sin base la retención resta su valor absoluto y el resto suma lo leído
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:285` — las dos sumas y su traza `TOTAL_AMOUNT_MISMATCH`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:305` — la suma del total pasa la base de cada fila del desglose a la función de aportación
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:369` — la derivación calcula `taxAmount` (y de él `totalAmount`) con la misma función de aportación, pasando la base de cada fila
- `cliter/business-partner-portal/purchase-invoice-trace.module.yaml` — tipo de evento `TOTAL_AMOUNT_MISMATCH` y su `detail`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'accepts an invoice without taxes whose base equals its total'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'uses the header tax amount as the tax term when the invoice has no breakdown rows'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'ignores the header tax amount when the invoice has breakdown rows'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'rejects an invoice without taxes whose total differs from its base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'rejects lines that do not add up to the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'accepts a difference inside the total tolerance and rejects one beyond it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'subtracts a withholding read as a negative amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'subtracts a withholding read as a positive amount as well, on a positive base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'subtracts a rental withholding too'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'adds a pass-through expense outside the base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'adds an unmatched row as read, so a negative amount subtracts'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'adds an unmatched row with a base as read, not signed by its base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'adds a matched non-withholding tax as read when it has %s'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'reports expected and read totals with the withholding subtracted'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'accepts a credit note: VAT contributes -21 and the withholding +15'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'accepts the same credit note with the withholding printed positive'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'reports the expected credit-note total with the withholding added back'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'signs a matched tax printed with the wrong sign by its positive base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'still subtracts the absolute amount of a matched withholding without base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'still adds a pass-through row without base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'takes the sign of the sums from the category of the stored tax'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'adds the amount as read when the stored tax is not in the catalog'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'all rules run' > 'collects every reason at once and never stops at the first'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'subtracts a withholding from the signed tax amount'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'signs a credit line by its base: VAT adds -21, the withholding adds +15'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'nets a credit line against an invoice line carrying the same VAT'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — derogada por esta regla: la categoría del impuesto ya no decide sola el signo (la retención restaba siempre su valor absoluto); lo decide el signo de la base.
- **BR-BPP-PURCHASE-INVOICE-HEADER-045** — el casado con el catálogo decide la categoría de cada fila, y con ella el sentido de su signo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila con magnitudes; esta regla comprueba las sumas del documento.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión firma `taxAmount` y `totalAmount` con la misma aportación y delega aquí el signo de cada fila.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-PURCHASE-INVOICE-HEADER-074** (Backlog T-391).
Razón: se retira la frase sobre el descuento de cabecera (`discountAmount`), que ya no existe: un descuento o comisión global es una línea negativa. El resto del enunciado y los casos no cambian. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-021 — Borrar una factura borra también su documento de proveedor enlazado, en la misma transacción, y su fichero solo después de confirmar

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-268 (borrar la factura dejaba su documento `LINKED` apuntando a una factura inexistente, oculto de la bandeja por BR-BPP-SUPPLIER-DOCUMENT-017, imposible de borrar y con su fichero huérfano) |
| Trigger en | business-partner-portal/purchase-invoice-header (borrado por id y acción `DELETE` del motor de reglas) |
| Efecto en  | business-partner-portal/purchase-invoice-header y supplier-document (filas) y storage-account (fichero) |

### Enunciado

Desde el enlace, la factura es la dueña de su documento de proveedor (BR-BPP-SUPPLIER-DOCUMENT-017), así que borrar la factura borra también ese documento. Los dos caminos de borrado pasan por el mismo servicio de borrado de la factura, que borra, con las mismas opciones de repositorio (es decir, dentro de la misma transacción), la fila del documento enlazado (se busca por `purchaseInvoiceHeaderId`) y después la fila de la factura; el servicio no toca el almacenamiento y devuelve el descriptor del fichero del documento. El borrado por API abre UNA transacción con ambos borrados. La acción `DELETE` del motor de reglas los hace dentro de su savepoint y devuelve el descriptor en su salida; el servicio de evaluación lo lee de las acciones `DELETE` que tuvieron éxito. En ambos caminos el fichero se borra del lado PRIVADO (BR-BPP-SUPPLIER-DOCUMENT-022) SOLO cuando la transacción ya se ha confirmado: si se deshace, el documento y su fichero siguen existiendo. Si borrar el fichero falla, la factura y el documento siguen borrados y el fallo se registra en el log sin lanzarse (BR-BPP-SUPPLIER-DOCUMENT-019). Una factura sin documento enlazado se borra como siempre. El guard de BR-BPP-SUPPLIER-DOCUMENT-017 se mantiene para el borrado directo de un documento `LINKED`.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Borrado por API de una factura con documento enlazado y fichero | Fila de documento y de factura se borran en una transacción; tras confirmar se borra el fichero privado |
| 2 | Acción `DELETE` del motor de reglas sobre una factura con documento enlazado | Ambas filas se borran en el savepoint de la acción; la salida lleva el descriptor y el fichero se borra tras confirmar la evaluación |
| 3 | La transacción se deshace | Factura, documento y fichero siguen existiendo; no hay llamada al almacenamiento |
| 4 | Borrar el fichero falla | Factura y documento siguen borrados; el fallo se registra en el log y no se lanza |
| 5 | Factura sin documento enlazado, o documento sin fichero | Se borra como antes; no hay llamada al almacenamiento |
| 6 | Acción `DELETE` fallida | No se borra ningún fichero |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.ts` — `main()`: borra la fila del documento enlazado y la de la factura con las mismas opciones; devuelve el descriptor del fichero
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.handler.ts` — `main()`: una transacción para ambas filas y borrado del fichero tras confirmar
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts` — acción `DELETE`: borra ambas filas y devuelve el descriptor en su salida
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts` — `main()`: borra el fichero de las acciones `DELETE` con éxito tras confirmar la transacción

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.spec.ts:'deletes the linked document row with the same options as the invoice and returns its descriptor'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.spec.ts:'deletes an invoice without a linked document exactly as before'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.handler.spec.ts:'deletes the rows inside one transaction and the file only after the commit'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.handler.spec.ts:'never deletes the file when the transaction rolls back'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'reports the deleted document file in the output, so the evaluation deletes it after the commit'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'deletes the file only after the transaction committed'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'deletes nothing when the transaction rolls back after the DELETE succeeded'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-017** — la factura es dueña del documento enlazado; el borrado directo del documento `LINKED` sigue rechazado.
- **BR-BPP-SUPPLIER-DOCUMENT-019** — borrado del fichero con registro y sin lanzar el fallo.
- **BR-BPP-SUPPLIER-DOCUMENT-020** — lado del documento de este borrado en cascada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — la acción `DELETE` del motor de reglas y los efectos externos tras confirmar.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-022 — Borrar una factura borra también sus líneas, los impuestos de esas líneas, su desglose de impuestos y sus trazas, en la misma transacción

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-269 (las tablas hijas no tienen clave foránea hacia la factura, así que borrarla dejaba líneas, impuestos de línea, desglose y trazas huérfanos) |
| Trigger en | business-partner-portal/purchase-invoice-header (borrado por id y acción `DELETE` del motor de reglas) |
| Efecto en  | business-partner-portal/purchase-invoice-header, purchase-invoice-position, purchase-invoice-position-tax, purchase-invoice-tax-breakdown y purchase-invoice-trace (filas) |

### Enunciado

Las tablas hijas de la factura (líneas, impuestos de línea, desglose de impuestos y trazas) se declaran sin clave foránea, de modo que la base de datos no borra nada en cascada. Por eso el servicio de borrado de la factura, el mismo por el que pasan el borrado por API y la acción `DELETE` del motor de reglas, borra explícitamente, con las mismas opciones de repositorio (es decir, dentro de la misma transacción), primero la fila del documento enlazado (BR-BPP-PURCHASE-INVOICE-HEADER-021) y después las filas dependientes de ESA factura: los impuestos de línea (por los ids de las líneas de la factura, porque cuelgan de la línea y no de la cabecera), las líneas, el desglose y las trazas (los tres por `purchaseInvoiceHeaderId`), y por último la factura. El borrado de las trazas no lleva auditoría, porque el agregado de trazas no la declara. Cuando la acción `DELETE` del motor de reglas tiene éxito, el servicio de evaluación no escribe ninguna fila `RULE_ACTION` de esa factura (de ninguna de sus acciones): las trazas se acaban de borrar y insertarlas dejaría filas huérfanas. El borrado solo queda en la auditoría de la cabecera si la llamada la lleva (el borrado por API); la identificación automática no la lleva, así que un borrado por regla en ese camino no deja registro. Es una decisión consciente: una fila huérfana no se ve en ninguna pantalla, y si hiciera falta registrar estos borrados, el lugar es la auditoría, no la traza. Si cualquier borrado falla, la transacción se deshace y no se borra nada. Las filas de otras facturas no se tocan.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Borrado por API de una factura con líneas, impuestos de línea, desglose y trazas | Todas esas filas y la factura se borran en una transacción |
| 2 | Acción `DELETE` del motor de reglas sobre la misma factura | Las mismas tablas se borran dentro del savepoint de la acción; no se escribe ninguna fila `RULE_ACTION` de esa factura. Si la acción `DELETE` falla, sus filas `RULE_ACTION` se escriben como siempre |
| 3 | Factura sin líneas | No se borran impuestos de línea (no hay ids que filtrar); se borran desglose, trazas y factura |
| 4 | Falla el borrado de cualquier tabla hija | Se propaga el error, la factura no se borra y la transacción se deshace |
| 5 | Existen líneas, desglose o trazas de otras facturas | Quedan intactas: cada borrado filtra por el id de esta factura |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.ts` — `main()`: borra el documento enlazado, impuestos de línea, líneas, desglose y trazas (estas sin auditoría) con las mismas opciones, antes de borrar la factura
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts` — `main()`: no registra la traza cuando una acción `DELETE` tuvo éxito

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.spec.ts:'deletes the lines, the taxes of those lines, the tax breakdown and the traces of THIS invoice, in the caller transaction'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.spec.ts:'skips the line-tax delete when the invoice has no lines'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.spec.ts:'propagates a failing dependent delete without deleting the invoice'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'writes no trace for an invoice a DELETE removed, whatever else ran on it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'still records the trace when the DELETE failed'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-021** — borra además el documento de proveedor enlazado y su fichero; comparte el servicio y la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — la acción `DELETE` del motor de reglas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-023 — `extractedData` guarda junto a cada valor extraído la confianza del OCR por campo (de 0 a 1), copiada tal cual, y `null` cuando el OCR no la dio, no leyó el valor o el valor lo calcula el mapeo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                             |
| Severidad | `informational`                                                        |
| Origen    | openspec/changes/archive/2026-10-15-add-bpp-ocr-field-confidence/proposal.md (Backlog T-273) |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura, BR-BPP-SUPPLIER-DOCUMENT-013) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData`) |

### Enunciado

Cada fila de `extractedData` —la cabecera, cada línea, cada impuesto de línea y cada fila del desglose— lleva un objeto hermano `confidence` con una clave por cada valor de la fila: la confianza del OCR (de 0 a 1) copiada sin redondear, o `null` cuando el OCR no la dio, no leyó el valor o el valor lo calcula o lo deduce el mapeo. Las filas de la factura que se insertan no la llevan: solo la instantánea la guarda, para que el paso 2 de la extracción la lea.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | El OCR lee un campo con confianza | La clave de Aurora correspondiente lleva esa confianza, sin redondear |
| 2 | El OCR no da confianza, o no lee el valor | `null` |
| 3 | Columnas de dirección | Comparten la confianza única de la dirección; una columna `null`, o un país que no es un código alfa-2, lleva `null` |
| 4 | Divisa | La confianza de la fuente usada (`CurrencyCode`, o `InvoiceTotal` cuando se usa como respaldo) |
| 5 | Subtotal de línea calculado (cantidad × precio) | `null`; si el importe impreso lo sustituye, la confianza del importe |
| 6 | Total de línea | La confianza del importe en `AS_READ` y `UNMATCHED`; `null` si la lectura con impuestos incluidos lo convirtió (BR-BPP-SUPPLIER-DOCUMENT-018) |
| 7 | Porcentaje de un impuesto de línea | La confianza del tipo de la línea; `null` si se dedujo |
| 8 | Desglose deducido (BR-BPP-SUPPLIER-DOCUMENT-016) | Porcentaje y base `null`; la cuota conserva su confianza |
| 9 | Base imponible del desglose leída de Azure | Siempre `null`: Azure no envía la base |
| 10 | Constantes y claves ajenas (`discountAmount`, `paidAmount`, `legalEntityId`, `positionNumber`, descuentos) | `null` |
| 11 | Filas que se insertan en la factura (cabecera, líneas, impuestos, desglose) | No llevan la clave `confidence` |
| 12 | Factura con instantánea anterior a esta regla | `extractedData` no tiene `confidence`; quien lo lea debe contemplarlo |
| 13 | El OCR no leyó `VendorTaxId` y el proveedor se toma del texto del documento (BR-BPP-SUPPLIER-DOCUMENT-025) | `supplierTaxId` lleva el id hallado y su confianza es `null` |

### Implementa

- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts:13` — el tipo de confianza se deriva de las claves de cada entidad (cabecera, línea, impuesto)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:201` — confianza de la cabecera por clave de Aurora
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:265` — confianza de cada línea y de sus impuestos
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:298` — confianza del desglose, `null` en porcentaje y base deducidos
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:310` — la instantánea se construye con objetos nuevos; las filas de la factura no cambian

### Tests

- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'field confidence' > 'copies the confidence of each header field unrounded, with one for the whole address'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'field confidence' > 'takes the currency confidence from InvoiceTotal when the value falls back to it'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'field confidence' > 'gives a null confidence to a field with content but no confidence'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'field confidence' > 'copies the confidence of each tax field and keeps the taxable amount null'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'field confidence' > 'gives each line and each tax its own confidence'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'takes the only id that is not the customer one, with a null confidence'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'stores the header confidence per Aurora key, with the address columns taking the one of the address'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'positions' > 'gives the position total no confidence when the tax-inclusive reading converted it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'tax breakdowns' > 'gives the deduced percentage and base no confidence and keeps the one of the amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'gives each position and each breakdown the confidence of its own source'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'leaves the invoice rows without a confidence key: they are inserted as they are'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-017** — la instantánea que esta regla amplía con la confianza por campo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-030** — extiende esta regla: la instantánea guarda también los campos extra del OCR con su confianza, y un valor que sustituye el paso 2 lleva confianza `null`.
- **BR-BPP-SUPPLIER-DOCUMENT-016** — la deducción del desglose: porcentaje y base deducidos llevan confianza `null`.
- **BR-BPP-SUPPLIER-DOCUMENT-018** — la conciliación de importes de línea: un total convertido lleva confianza `null`.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-PURCHASE-INVOICE-HEADER-068** (Backlog T-391).
Razón: la instantánea `extractedData` ya no guarda ninguna confianza: el modelo no la devuelve. La regla se conserva para las citas históricas.

---

---

## BR-BPP-PURCHASE-INVOICE-HEADER-024 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-016: la factura se evalúa entre el resolver y el veredicto primero en la tabla de identificación de proveedor (solo `ASSOCIATE_TO_SUPPLIER`, sin máquina de estados) y después en la tabla de negocio, y cada guardado manual repite las dos evaluaciones en ese orden

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-18-split-purchase-invoice-rules-identification/proposal.md` (Backlog T-288); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-016 |
| Trigger en | business-partner-portal/purchase-invoice-header (identificación entre «resolver» y «veredicto», en cualquiera de las entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007; y cada actualización por id y cada guardado de revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `businessPartnerId`, campos copiados, borrado); business-partner-portal/purchase-invoice-trace (`RULE_ACTION`, `SUPPLIER_DATA_COPIED`); business-partner-portal/legal-entity-contact (aviso `INVOICE_IN_REVIEW` al entrar en revisión); automation/rules-engine (catálogo de la tabla de negocio: se retira `ASSOCIATE_TO_SUPPLIER`) |

### Enunciado

La identificación evalúa la factura en el motor de reglas del BC `automation` entre «resolver» (BR-BPP-PURCHASE-INVOICE-HEADER-004) y «veredicto» (BR-BPP-PURCHASE-INVOICE-HEADER-014), en dos tablas con un orden fijo que fija el portal y no la prioridad de las reglas (que es por entidad): primero la tabla de identificación de proveedor y después la tabla de negocio. La tabla de identificación es una entidad propia del motor, sin máquina de estados (no ofrece `MOVE_TO_STATE`), con una única acción, `ASSOCIATE_TO_SUPPLIER`, y solo ve campos de la factura, campos del maestro del proveedor y `SUPPLIER_EXISTS`; la tabla de negocio conserva `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y `MOVE_TO_STATE`, sus campos propios (`STATE`, `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` y un campo por cada definición activa de campo personalizado de la cabecera) y ya no ofrece `ASSOCIATE_TO_SUPPLIER`. Cada tabla se evalúa y registra su traza (una fila `RULE_ACTION` por acción ejecutada) en UNA transacción propia: la identificación se confirma antes de que empiece la de negocio, y el efecto de entrar en el estado final (el aviso de revisión) sale después de confirmar la de negocio, nunca dentro de la acción.

Una asociación hecha por la tabla de identificación llega al veredicto como `ASSIGNED_BY_RULE` y sin discrepancia de CIF; si ninguna regla asocia, el `outcome` del resolver pasa sin cambios. Un `DELETE` de la tabla de negocio termina la identificación sin veredicto, duplicados ni validación fiscal, y los movimientos y el aviso de bloqueo del veredicto, el control de duplicados y la validación fiscal solo actúan sobre una factura en `EXTRACTED` (decisión de producto: quien configura las reglas responde de sus efectos). Todos los campos comparables se leen del estado GUARDADO, de modo que la tabla de negocio ve lo que la identificación escribió; `SUPPLIER_EXISTS` vale `true` con proveedor y nulo sin él, para que «existe» y «no existe» signifiquen lo que dicen.

Cada actualización por id y cada guardado de revisión ejecutan SOLO las dos evaluaciones, identificación y luego negocio, tras confirmar el guardado y con la cuenta del usuario en la traza; si el guardado libera una factura `BLOCKED_WITHOUT_SUPPLIER`, corre la identificación completa, que ya incluye cada tabla una vez, y no se evalúa nada por separado. La transición manual a `EXTRACTED` y «forzar duplicada» también pasan la cuenta a las dos tablas. Si una acción `DELETE` borra la factura, la operación devuelve la factura tal como quedó antes de la evaluación (actualización y guardado) o tras el movimiento (transición y forzar duplicada) en lugar de fallar con «no encontrada».

Campos personalizados (solo en la tabla de negocio): el registro lista UNA vez, al arrancar, las definiciones activas del `entityType` de la cabecera y añade un campo comparable por cada una; el núcleo no nombra ningún campo de cliente ni crea definiciones. El código del campo es `CF_` más el id de la definición, que es único e inmutable; la etiqueta es la de `labelI18n` en inglés, si no la primera disponible y si no la `key`. Tipos: `TEXT` es `TEXT`, `NUMBER` es `NUMBER`, `SELECT` es `OPTIONS` con las opciones activas de la definición (el valor guardado es el id de la opción y se compara por su `code`), y `DATE` y `BOOLEAN` se comparan como `TEXT`; `MULTISELECT` y `ENCRYPTED` no se registran, y las definiciones de LÍNEA tampoco. El valor se lee por el puerto de valores del estado guardado, con las opciones (la transacción) de la evaluación, y es nulo si la factura no lo tiene. Una definición creada tras el arranque aparece en las reglas solo tras reiniciar: el registrador es estático por proceso.

La acción `ASSOCIATE_TO_SUPPLIER` conserva su comportamiento: parámetro obligatorio `supplierExternalId` (el `externalId` de un socio `SUPPLIER`); asigna `businessPartnerId` y repite la copia de BR-BPP-PURCHASE-INVOICE-HEADER-006 con origen `RULES_ENGINE`; sin socio o con varios con ese `externalId` falla y el motor la registra como fallida. Una migración de datos retira del catálogo de la tabla de negocio el tipo de acción `ASSOCIATE_TO_SUPPLIER` y todo lo que lo referencia (celdas y columnas de la tabla de decisión, acciones de regla), porque el registrador nunca borra filas del catálogo y, sin ella, el tipo seguiría seleccionable y cualquier regla que lo usara fallaría con `ACTION_TYPE_NOT_REGISTERED` (BR-AUTOMATION-RULES-ENGINE-005).

### Casos exhaustivos

| # | Situación | Qué ocurre |
| - | --------- | ---------- |
| 1 | Una regla de identificación con `ASSOCIATE_TO_SUPPLIER` casa antes del veredicto | `businessPartnerId` y datos fiscales copiados (origen `RULES_ENGINE`); el veredicto ve `ASSIGNED_BY_RULE`, sin bloqueo ni aviso de discrepancia de CIF |
| 2 | Ninguna regla de identificación asocia proveedor | El `outcome` del resolver llega al veredicto sin cambios; no hay filas de traza de la identificación |
| 3 | Una regla de negocio lee `SUPPLIER_EXISTS` o un campo del proveedor tras una asociación | Ve el proveedor que la identificación acaba de guardar (la identificación se confirma antes de evaluar el negocio) |
| 4 | `ASSOCIATE_TO_SUPPLIER` sin socio o con varios con ese `externalId` | La acción falla (traza `RULE_ACTION` con estado fallido); la evaluación de negocio y lo demás siguen |
| 5 | Una regla de negocio con `DELETE` casa | La factura se borra; la identificación termina antes del veredicto, duplicados y validación fiscal; las trazas se borran con ella (BR-BPP-PURCHASE-INVOICE-HEADER-022) y no se escribe ninguna fila `RULE_ACTION` para ella; el borrado solo queda en la auditoría de la cabecera si la llamada la lleva, y la identificación automática no la lleva |
| 6 | Una regla de negocio con `APPROVE` o `MOVE_TO_STATE` casa | La factura cambia de estado y, tras confirmar, entra en su efecto (aviso de revisión si es un estado de revisión). El veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014) escribe igualmente sus trazas y envía el aviso `SUPPLIER_TIN_MISMATCH`, pero ni mueve la factura ni avisa del bloqueo; el control de duplicados y la validación fiscal no actúan sobre ella |
| 7 | Una ejecución completa de la identificación (extracción, transición manual, forzar duplicada, maestro, liberación por guardado) | Cada tabla se evalúa exactamente una vez, identificación y luego negocio, cada una en su transacción; lo mismo en la rama de liberación por guardado |
| 8 | Guardado manual (actualización por id o guardado de revisión) de una factura editable que no estaba bloqueada | Se ejecutan solo las dos evaluaciones, identificación y luego negocio, con la cuenta del usuario, tras confirmar el guardado; no hay veredicto, ni movimiento, ni nueva identificación |
| 9 | Guardado que asigna proveedor a una factura `BLOCKED_WITHOUT_SUPPLIER` | Se mueve a `EXTRACTED` y corre la identificación completa con la cuenta del usuario; cada tabla se evalúa una sola vez y no hay evaluación aparte |
| 10 | Guardado sobre una factura enviada o archivada | Se rechaza antes de actualizar; no se evalúa ninguna tabla |
| 11 | Una regla de negocio borra la factura durante un guardado, una transición o «forzar duplicada» | La operación devuelve la factura sin releerla |
| 12 | Falla la evaluación de identificación o la escritura de su traza | Su transacción se revierte y no se evalúa la tabla de negocio ni se ejecuta el veredicto |
| 13 | Falla la evaluación de negocio o la escritura de su traza | Su transacción se revierte y no sale ningún aviso; la asociación ya confirmada por la identificación se conserva y la evaluación de negocio vuelve a correr en el siguiente guardado o reidentificación |
| 14 | Las acciones de la identificación se registran en la traza | Cada acción ejecutada deja una fila `RULE_ACTION` (con `ruleId`, `ruleName`, `priority` y `actionTypeCode`), igual que las de negocio, con la cuenta de la ejecución; el orden de lectura de la traza es el de inserción, que es el de ejecución entre las dos tablas, y dos filas pueden mostrar la misma prioridad porque esta es por entidad |
| 15 | Se configura una regla de negocio con `ASSOCIATE_TO_SUPPLIER` | No es posible: la tabla de negocio ya no declara la acción; solo se puede crear en la tabla de identificación (BR-AUTOMATION-RULES-ENGINE-017) |
| 16 | Arranca la aplicación con una base que aún tiene `ASSOCIATE_TO_SUPPLIER` en el catálogo de la tabla de negocio | La migración borra el tipo de acción, sus celdas y columnas de tabla de decisión y sus acciones de regla, limitada a esa entidad; sin filas no borra nada y la fila de la tabla de identificación no se toca |
| 17 | Una regla de identificación usa `MOVE_TO_STATE` o compara `STATE`, la condición de proveedor y sociedad o un campo personalizado | No es posible: la tabla de identificación no tiene máquina de estados y solo declara campos de la factura, del maestro del proveedor y `SUPPLIER_EXISTS` |
| 18 | El cliente define un campo de cabecera `TEXT`, `NUMBER`, `DATE` o `BOOLEAN` | Hay un campo comparable `CF_<id de la definición>` con ese tipo (`DATE` y `BOOLEAN` como `TEXT`) en la tabla de negocio |
| 19 | El cliente define un campo de cabecera `SELECT` | Hay un campo comparable `OPTIONS` cuyas opciones son las activas de la definición; el valor se compara por el `code` de la opción |
| 20 | El cliente define un campo `MULTISELECT` o `ENCRYPTED`, o de línea | No se registra ningún campo |
| 21 | Una regla compara un campo personalizado y la factura no tiene valor | El hecho es nulo: `EXISTS` y `NOT_EXISTS` significan lo que dicen |
| 22 | Se crea una definición con la aplicación ya arrancada | No aparece en las reglas hasta reiniciar |

### Diagrama de cascada

```
resolver (-004)
   │
   ▼
identificación ── una transacción: ASSOCIATE_TO_SUPPLIER + filas RULE_ACTION ── se confirma
   │ (isSupplierAssociated)
   ▼
negocio ───────── una transacción: acciones + filas RULE_ACTION
   │
   ├─ DELETE ejecutado ──► fin (sin veredicto)
   ▼ (tras confirmar) efecto del estado final (aviso de revisión)
veredicto (-014): con asociación, supplier = ASSIGNED_BY_RULE sin discrepancia
   ─► duplicados (-009) ─► validación fiscal (-010)
   (movimientos, aviso de bloqueo, duplicados y validación fiscal: solo con la factura en EXTRACTED)

guardado manual ──► identificación ─► negocio (sin veredicto); si libera BLOCKED_WITHOUT_SUPPLIER, pipeline completo
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:34` — `main()`: resolver, `identifySupplier()` (`:46`), `main()` de negocio (`:47`), fin con `DELETE` (`:49`) y `ASSIGNED_BY_RULE` hacia el veredicto (`:51`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:91` — `identifySupplier()`: evalúa la tabla de identificación, sin efectos tras confirmar, y devuelve `isSupplierAssociated`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:110` — `main()`: evalúa la tabla de negocio y ejecuta tras confirmar el borrado de ficheros, el aviso de estado, la liberación de `HOLD` y el reenvío de PDF
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:181` — `evaluateAndRecord()`: núcleo común, lectura de la factura y evaluación más traza en una transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.ts:67` — registro de la entidad de identificación, sin `stateMachine`, y su acción `ASSOCIATE_TO_SUPPLIER` (`:78`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:131` — registro de la tabla de negocio: acciones `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y `stateMachine` (`MOVE_TO_STATE`); `:247` sus campos propios (`STATE`, condición de proveedor y sociedad, campos personalizados)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:273` — `customField()`: el campo de cada definición, su tipo y su lectura por el puerto de valores; `:87` el código `CF_`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.ts:138` — campos compartidos por las dos tablas (campos de la factura, `SUPPLIER_EXISTS` en `:151`, campos del maestro) y lecturas del estado guardado (`persisted()` `:173`, `persistedSupplier()` `:182`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:235` — `afterCommit()`: liberación por pipeline completo, y en el resto de guardados identificación (`:261`) y luego negocio (`:262`); devuelve lo guardado si una regla borró la factura
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:76` — cada actualización por id ejecuta `afterCommit()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:167` — cada guardado de revisión ejecuta `afterCommit()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:110` — transición manual: pipeline con la cuenta del usuario y factura movida si una regla la borró
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:99` — «forzar duplicada»: igual que la transición
- `backend/src/database/migrations/drizzle/20261018171544_remove-associate-to-supplier-from-invoice-business-rules/migration.sql` — retira de la tabla de negocio el tipo de acción `ASSOCIATE_TO_SUPPLIER` y sus referencias, hijos primero

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'entity and vocabulary' > 'never shares the entity type of the invoice state machine'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'entity and vocabulary' > 'binds no state machine, so MOVE_TO_STATE is not offered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'entity and vocabulary' > 'declares exactly ASSOCIATE_TO_SUPPLIER'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'entity and vocabulary' > 'offers exactly the shared field declarations, and neither STATE, the T-136 condition nor custom fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when no supplier has that externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when several suppliers share the externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'ordering inside the table' > 'every supplier-dependent condition sees, through the SAME stale item, the supplier an earlier ASSOCIATE_TO_SUPPLIER wrote'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'entity and vocabulary' > 'declares exactly DELETE, APPROVE, FORWARD_PDF and HOLD and opts in to MOVE_TO_STATE through stateMachine, without declaring it (criterion 2)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'entity and vocabulary' > 'starts with the shared field declarations, followed by STATE and the T-136 condition'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts:'declares exactly the invoice fields, SUPPLIER_EXISTS and the supplier-master fields, with unique codes'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts:'SUPPLIER_EXISTS is null without a persisted supplier and true with one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'identifySupplier()' > 'evaluates the identification entity type and records the trace inside ONE transaction, with the same transaction options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'identifySupplier()' > 'reports isSupplierAssociated only for a succeeded ASSOCIATE_TO_SUPPLIER'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'identifySupplier()' > 'hands the result to the recorder with the account of the handler meta, null when the system acted'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'identifySupplier()' > 'runs no post-commit effect, whatever the result holds: no state notice, hold release, PDF forward, file deletion nor second read'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'identifySupplier()' > 'commits nothing when recording the trace fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'does not report the association: only the identification evaluation does'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'evaluates and records the trace inside ONE transaction, with the same transaction options (criterion 7)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'after the commit, runs the state-entered effect for the state the invoice ended in when it changed (criterion 2 side effect, D5)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'runs no state-entered effect when recording the trace fails: the transaction rolled back'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'runs resolve, then the identification rules, then the business rules, then hands the outcome to the verdict unchanged, then checks duplicates, then validates the taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'hands the resolve outcome to the verdict unchanged when no identification rule associated a supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'stops the pipeline when a business DELETE succeeded: no verdict, no duplicate check, no tax validation'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'forwards the account of a user-triggered run to BOTH evaluations and nothing else of the caller context'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'does not run the business rules nor the verdict when the identification evaluation fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'rules-engine evaluation between resolve and verdict' > 'does not run the verdict when the business evaluation fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'afterCommit' > 'releases a BLOCKED_WITHOUT_SUPPLIER invoice that got a supplier: moves it and identifies it, no direct evaluation of either table'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'afterCommit' > 'evaluates the identification table and then the business table, each with the invoice id and the handler meta, on any other save'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'afterCommit' > 'does not evaluate the business table when the identification evaluation fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'re-evaluation of the rules after a manual correction' > 'returns the saved invoice, read before the evaluation, when a rule deleted it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'re-evaluation of the rules after a manual correction' > 'does not evaluate an invoice whose edition the lock rejects'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'only evaluates the two rules tables, identification first: it neither moves the invoice nor identifies it again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'identification on a manual entry into EXTRACTED' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'adds one comparable field per definition, after the static ones, coded CF_ + the definition id, labelled from labelI18n'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'codes each field CF_ + the definition id, so keys differing only by case or punctuation stay distinct'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'never collides with a static code, even for a key equal to one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'resolves the value by key through the value store, on the item id and the run options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'custom field definitions of the header' > 'resolves the stored option id to its code, the value a rule compares'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'custom field values' > 'saves them in the same transaction as the row, after it, and before the rules re-evaluation'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-016** — derogada por esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — guarda los valores de cabecera que la tabla de negocio compara, antes de la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — el resolver produce el `outcome` que las dos evaluaciones siguen y que la identificación puede modificar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto consume el `outcome` y solo actúa con la factura en `EXTRACTED`; trata como resuelto el proveedor asignado por una regla de identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia que `ASSOCIATE_TO_SUPPLIER` repite.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las entradas de la identificación y el guardado manual; sus casos 18 y 19 se leen ahora como las dos evaluaciones, cada tabla una vez.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la discrepancia de CIF que una asociación por regla anula.
- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — el control de duplicados solo actúa con la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-021** — el `DELETE` de la tabla de negocio y el borrado del fichero tras confirmar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-022** — una factura borrada no escribe filas `RULE_ACTION`.
- **BR-AUTOMATION-RULES-ENGINE-001** — la evaluación acumulativa es la razón de separar las tablas: una segunda pasada repetiría acciones.
- **BR-AUTOMATION-RULES-ENGINE-005** — un tipo de acción huérfano falla con `ACTION_TYPE_NOT_REGISTERED`; la migración lo retira.
- **BR-AUTOMATION-RULES-ENGINE-014** — las prioridades son por entidad; el orden entre las dos tablas lo fija el portal.
- **BR-AUTOMATION-RULES-ENGINE-017** — una regla solo usa tipos de acción de su propia entidad: `ASSOCIATE_TO_SUPPLIER` solo se puede crear en la tabla de identificación.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado de una acción de negocio pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-025**. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-025 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-024: la identificación evalúa la tabla de identificación, después el paso 2 (solo en la primera pasada) y la comprobación de campos obligatorios, y después la tabla de negocio

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two/proposal.md (Backlog T-276); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-024 |
| Trigger en | business-partner-portal/purchase-invoice-header (identificación entre «resolver» y «veredicto», en cualquiera de las entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007; y cada actualización por id y cada guardado de revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `businessPartnerId`, campos copiados, borrado); business-partner-portal/purchase-invoice-trace (`RULE_ACTION`, `SUPPLIER_DATA_COPIED`); business-partner-portal/legal-entity-contact (aviso `INVOICE_IN_REVIEW` al entrar en revisión); automation/rules-engine (catálogo de la tabla de negocio: sin `ASSOCIATE_TO_SUPPLIER`) |

### Enunciado

La identificación evalúa la factura en el motor de reglas del BC `automation` con un orden fijo que fija el portal y no la prioridad de las reglas (que es por entidad): resolver (BR-BPP-PURCHASE-INVOICE-HEADER-004), tabla de identificación de proveedor, decisión del paso 2 solo en la primera pasada (BR-BPP-PURCHASE-INVOICE-HEADER-026), comprobación de campos obligatorios (BR-BPP-PURCHASE-INVOICE-HEADER-029), tabla de negocio y veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014) con el control de duplicados y la validación fiscal. La tabla de identificación es una entidad propia del motor, sin máquina de estados (no ofrece `MOVE_TO_STATE`), con una única acción `ASSOCIATE_TO_SUPPLIER`, y solo ve campos de la factura, campos del maestro del proveedor y `SUPPLIER_EXISTS`; la tabla de negocio conserva `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y `MOVE_TO_STATE`, sus campos propios (`STATE`, `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY` y un campo por cada definición activa de campo personalizado de la cabecera) y no ofrece `ASSOCIATE_TO_SUPPLIER`. Cada tabla se evalúa una sola vez por pasada y registra su traza (una fila `RULE_ACTION` por acción ejecutada) en UNA transacción propia: la identificación se confirma antes de que empiece lo siguiente, de modo que la comprobación de campos obligatorios, la tabla de negocio y el veredicto leen el proveedor asociado y los valores que escribió el paso 2, y el efecto de entrar en el estado final (el aviso de revisión) sale después de confirmar la de negocio, nunca dentro de la acción. Una asociación hecha por la tabla de identificación llega al veredicto como `ASSIGNED_BY_RULE` y sin discrepancia de CIF; un `DELETE` de la tabla de negocio, o una comprobación de campos obligatorios que manda la factura a `IN_REVIEW`, termina la pasada sin veredicto, duplicados ni validación fiscal, y los movimientos y el aviso de bloqueo del veredicto, el control de duplicados y la validación fiscal solo actúan sobre una factura en `EXTRACTED` (decisión de producto: quien configura las reglas responde de sus efectos). Cada actualización por id y cada guardado de revisión ejecutan SOLO las dos evaluaciones, identificación y luego negocio, tras confirmar el guardado y con la cuenta del usuario en la traza, sin paso 2 ni comprobación de campos obligatorios; si el guardado libera una factura `BLOCKED_WITHOUT_SUPPLIER`, corre la identificación completa, que ya incluye cada tabla una vez.

### Casos exhaustivos

| # | Situación | Qué ocurre |
| - | --------- | ---------- |
| 1 | Una regla de identificación con `ASSOCIATE_TO_SUPPLIER` casa antes del veredicto | `businessPartnerId` y datos fiscales copiados (origen `RULES_ENGINE`, BR-BPP-PURCHASE-INVOICE-HEADER-006); el veredicto ve `ASSIGNED_BY_RULE`, sin bloqueo ni aviso de discrepancia de CIF |
| 2 | Ninguna regla de identificación asocia proveedor | El `outcome` del resolver llega al veredicto sin cambios; no hay filas de traza de la identificación |
| 3 | Pasada que no se pausa (cualquier origen) | Orden: resolver, tabla de identificación, (solo con origen `IDENTIFICATION`) decisión del paso 2 sin necesidad, comprobación de campos obligatorios, tabla de negocio, veredicto, control de duplicados y validación fiscal |
| 4 | Primera pasada en la que el paso 2 hace falta | Tras la tabla de identificación se decide y la factura se pausa en `EXTENSION_IN_PROGRESS` (BR-BPP-PURCHASE-INVOICE-HEADER-031): no corren ni la comprobación de campos obligatorios, ni la tabla de negocio, ni el veredicto; al reanudarse, la tabla de identificación no se vuelve a evaluar |
| 5 | Pasada con origen distinto de `IDENTIFICATION` (transición manual, forzar duplicada, maestro, liberación por guardado) | No hay decisión del paso 2 ni llamada al modelo; la comprobación de campos obligatorios y las dos tablas corren igual |
| 6 | Una regla de negocio lee `SUPPLIER_EXISTS` o un campo del proveedor tras una asociación | Ve el proveedor que la identificación acaba de guardar (la identificación se confirma antes de evaluar el negocio) |
| 7 | Una regla de negocio compara un campo personalizado que el paso 2 acaba de escribir | Ve el valor que escribió el paso 2: la reanudación evalúa el negocio con la factura ya guardada |
| 8 | La comprobación de campos obligatorios manda la factura a `IN_REVIEW` | No se evalúa la tabla de negocio ni se ejecuta el veredicto; la asociación ya confirmada por la identificación se conserva |
| 9 | `ASSOCIATE_TO_SUPPLIER` sin socio o con varios con ese `externalId` | La acción falla (traza `RULE_ACTION` con estado fallido); la evaluación de negocio y lo demás siguen |
| 10 | Una regla de negocio con `DELETE` casa | La factura se borra; la pasada termina antes del veredicto, duplicados y validación fiscal; las trazas se borran con ella (BR-BPP-PURCHASE-INVOICE-HEADER-022) y no se escribe ninguna fila `RULE_ACTION` para ella; el borrado solo queda en la auditoría de la cabecera si la llamada la lleva, y la identificación automática no la lleva |
| 11 | Una regla de negocio con `APPROVE` o `MOVE_TO_STATE` casa | La factura cambia de estado y, tras confirmar, entra en su efecto (aviso de revisión si es un estado de revisión). El veredicto escribe igualmente sus trazas y envía el aviso `SUPPLIER_TIN_MISMATCH`, pero ni mueve la factura ni avisa del bloqueo; el control de duplicados y la validación fiscal no actúan sobre ella |
| 12 | Una ejecución completa de la identificación (extracción, transición manual, forzar duplicada, maestro, liberación por guardado), incluida la primera pasada pausada y reanudada | Cada tabla se evalúa exactamente una vez, identificación y luego negocio, cada una en su transacción; lo mismo en la rama de liberación por guardado |
| 13 | Guardado manual (actualización por id o guardado de revisión) de una factura editable que no estaba bloqueada | Se ejecutan solo las dos evaluaciones, identificación y luego negocio, con la cuenta del usuario, tras confirmar el guardado; no hay paso 2, ni comprobación de campos obligatorios, ni veredicto, ni movimiento, ni nueva identificación |
| 14 | Guardado que asigna proveedor a una factura `BLOCKED_WITHOUT_SUPPLIER` | Se mueve a `EXTRACTED` y corre la identificación completa con la cuenta del usuario y origen `RE_IDENTIFICATION`; cada tabla se evalúa una sola vez y no hay evaluación aparte |
| 15 | Guardado sobre una factura enviada o archivada | Se rechaza antes de actualizar; no se evalúa ninguna tabla |
| 16 | Una regla de negocio borra la factura durante un guardado, una transición o «forzar duplicada» | La operación devuelve la factura sin releerla |
| 17 | Falla la evaluación de identificación o la escritura de su traza | Su transacción se revierte y no se decide el paso 2, ni se comprueban los campos obligatorios, ni se evalúa la tabla de negocio, ni se ejecuta el veredicto |
| 18 | Falla la evaluación de negocio o la escritura de su traza | Su transacción se revierte y no sale ningún aviso; la asociación ya confirmada por la identificación se conserva y la evaluación de negocio vuelve a correr en el siguiente guardado o reidentificación |
| 19 | Las acciones de la identificación se registran en la traza | Cada acción ejecutada deja una fila `RULE_ACTION` (con `ruleId`, `ruleName`, `priority` y `actionTypeCode`), igual que las de negocio, con la cuenta de la ejecución; el orden de lectura de la traza es el de inserción, que es el de ejecución entre las dos tablas, y dos filas pueden mostrar la misma prioridad porque esta es por entidad |
| 20 | Se configura una regla de negocio con `ASSOCIATE_TO_SUPPLIER` | No es posible: la tabla de negocio no declara la acción; solo se puede crear en la tabla de identificación (BR-AUTOMATION-RULES-ENGINE-017) |
| 21 | Arranca la aplicación con una base que aún tiene `ASSOCIATE_TO_SUPPLIER` en el catálogo de la tabla de negocio | La migración borra el tipo de acción, sus celdas y columnas de tabla de decisión y sus acciones de regla, limitada a esa entidad; sin filas no borra nada y la fila de la tabla de identificación no se toca; sin ella, el tipo seguiría seleccionable y una regla que lo usara fallaría con `ACTION_TYPE_NOT_REGISTERED` (BR-AUTOMATION-RULES-ENGINE-005) |
| 22 | Una regla de identificación usa `MOVE_TO_STATE` o compara `STATE`, la condición de proveedor y sociedad o un campo personalizado | No es posible: la tabla de identificación no tiene máquina de estados y solo declara campos de la factura, del maestro del proveedor y `SUPPLIER_EXISTS` |
| 23 | El cliente define un campo de cabecera `TEXT`, `NUMBER`, `DATE` o `BOOLEAN` | Hay un campo comparable `CF_<id de la definición>` con ese tipo (`DATE` y `BOOLEAN` como `TEXT`) en la tabla de negocio; la etiqueta es la de `labelI18n` en inglés, si no la primera disponible y si no la `key` |
| 24 | El cliente define un campo de cabecera `SELECT` | Hay un campo comparable `OPTIONS` cuyas opciones son las activas de la definición; el valor guardado es el id de la opción y se compara por su `code` |
| 25 | El cliente define un campo `MULTISELECT` o `ENCRYPTED`, o de línea | No se registra ningún campo |
| 26 | Una regla compara un campo personalizado y la factura no tiene valor | El hecho es nulo: `EXISTS` y `NOT_EXISTS` significan lo que dicen; `SUPPLIER_EXISTS` vale `true` con proveedor y nulo sin él por la misma razón |
| 27 | Se crea una definición con la aplicación ya arrancada | No aparece en las reglas hasta reiniciar: el registrador lista las definiciones UNA vez, al arrancar, y es estático por proceso |

### Diagrama de cascada

```
resolver (-004)
   │
   ▼
identificación ── una transacción: ASSOCIATE_TO_SUPPLIER + filas RULE_ACTION ── se confirma
   │ (isSupplierAssociated)
   ▼
decisión del paso 2 (-026, solo origen IDENTIFICATION)
   ├─ hace falta ──► pausa en EXTENSION_IN_PROGRESS (-031) ──► job ──► reanuda aquí ┐
   ▼ no hace falta                                                                  │
comprobación de campos obligatorios (-029) ◄────────────────────────────────────────┘
   ├─ falta alguno ──► IN_REVIEW ──► fin (sin negocio ni veredicto)
   ▼
negocio ───────── una transacción: acciones + filas RULE_ACTION
   │
   ├─ DELETE ejecutado ──► fin (sin veredicto)
   ▼ (tras confirmar) efecto del estado final (aviso de revisión)
veredicto (-014): con asociación, supplier = ASSIGNED_BY_RULE sin discrepancia
   ─► duplicados (-009) ─► validación fiscal (-010)
   (movimientos, aviso de bloqueo, duplicados y validación fiscal: solo con la factura en EXTRACTED)

guardado manual ──► identificación ─► negocio (sin paso 2, sin comprobación, sin veredicto); si libera BLOCKED_WITHOUT_SUPPLIER, pipeline completo
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:69` — `main()`: resolver (`:75`), `identifySupplier()` (`:76`), decisión del paso 2 solo con origen `IDENTIFICATION` (`:80`) y segunda mitad (`:94`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:133` — `runSecondHalf()`: comprobación de campos obligatorios (`:138`), `main()` de negocio (`:144`), fin con `DELETE` (`:148`) y veredicto con `ASSIGNED_BY_RULE` (`:150`), duplicados y validación fiscal
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:91` — `identifySupplier()`: evalúa la tabla de identificación, sin efectos tras confirmar, y devuelve `isSupplierAssociated`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:110` — `main()`: evalúa la tabla de negocio y ejecuta tras confirmar el borrado de ficheros, el aviso de estado, la liberación de `HOLD` y el reenvío de PDF
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:181` — `evaluateAndRecord()`: núcleo común, lectura de la factura y evaluación más traza en una transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.ts:67` — registro de la entidad de identificación, sin `stateMachine` (`:73`), y su acción `ASSOCIATE_TO_SUPPLIER` (`:78`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:131` — registro de la tabla de negocio: acciones `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y `stateMachine` (`MOVE_TO_STATE`); `:247` sus campos propios (`STATE`, condición de proveedor y sociedad, campos personalizados)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:273` — `customField()`: el campo de cada definición, su tipo y su lectura por el puerto de valores; `:87` el código `CF_`; `:119` la lista única de definiciones al arrancar
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.ts:138` — campos compartidos por las dos tablas (campos de la factura, `SUPPLIER_EXISTS` en `:151`, campos del maestro) y lecturas del estado guardado (`persisted()` `:173`, `persistedSupplier()` `:182`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:235` — `afterCommit()`: liberación por pipeline completo (`:254`), y en el resto de guardados identificación (`:261`) y luego negocio (`:262`), sin paso 2 ni comprobación de campos obligatorios; devuelve lo guardado si una regla borró la factura
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:76` — cada actualización por id ejecuta `afterCommit()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:167` — cada guardado de revisión ejecuta `afterCommit()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:110` — transición manual: pipeline con la cuenta del usuario y factura movida si una regla la borró
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:99` — «forzar duplicada»: igual que la transición
- `backend/src/database/migrations/drizzle/20261018171544_remove-associate-to-supplier-from-invoice-business-rules/migration.sql` — retira de la tabla de negocio el tipo de acción `ASSOCIATE_TO_SUPPLIER` y sus referencias, hijos primero

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'runs resolve, the identification rules, the required check, the business rules, the verdict with the outcome unchanged, the duplicate check and the tax validation, in that order'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'on the first pass with step 2 not needed decides, then runs the same steps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'decides after the identification rules, so the model knows the supplier a rule assigned'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'never decides step 2 for the origin %s, and always runs the required check'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'the first pass pauses when step 2 is needed' > 'moves the invoice to EXTENSION_IN_PROGRESS and runs nothing after the decision'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a required field is missing' > 'stops the pipeline before the business rules'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'calls neither resolve nor the identification rules, and does not decide again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'hands the resolve outcome to the verdict unchanged when no identification rule associated a supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'stops the pipeline when a business DELETE succeeded: no verdict, no duplicate check, no tax validation'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'forwards the account of a user-triggered run to BOTH evaluations and nothing else of the caller context'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'does not run the business rules nor the verdict when the identification evaluation fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'does not run the verdict when the business evaluation fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'never shares the entity type of the invoice state machine'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'binds no state machine, so MOVE_TO_STATE is not offered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'declares exactly ASSOCIATE_TO_SUPPLIER'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'offers exactly the shared field declarations, and neither STATE, the T-136 condition nor custom fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when no supplier has that externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when several suppliers share the externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ordering inside the table' > 'every supplier-dependent condition sees, through the SAME stale item, the supplier an earlier ASSOCIATE_TO_SUPPLIER wrote'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'entity and vocabulary' > 'declares exactly DELETE, APPROVE, FORWARD_PDF and HOLD and opts in to MOVE_TO_STATE through stateMachine, without declaring it (criterion 2)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'entity and vocabulary' > 'starts with the shared field declarations, followed by STATE and the T-136 condition'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService' > 'declares exactly the invoice fields, SUPPLIER_EXISTS and the supplier-master fields, with unique codes'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService' > 'SUPPLIER_EXISTS is null without a persisted supplier and true with one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'evaluates the identification entity type and records the trace inside ONE transaction, with the same transaction options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'reports isSupplierAssociated only for a succeeded ASSOCIATE_TO_SUPPLIER'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'hands the result to the recorder with the account of the handler meta, null when the system acted'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'runs no post-commit effect, whatever the result holds: no state notice, hold release, PDF forward, file deletion nor second read'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'commits nothing when recording the trace fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'does not report the association: only the identification evaluation does'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'evaluates and records the trace inside ONE transaction, with the same transaction options (criterion 7)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'after the commit, runs the state-entered effect for the state the invoice ended in when it changed (criterion 2 side effect, D5)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'runs no state-entered effect when recording the trace fails: the transaction rolled back'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'releases a BLOCKED_WITHOUT_SUPPLIER invoice that got a supplier: moves it and identifies it, no direct evaluation of either table'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'evaluates the identification table and then the business table, each with the invoice id and the handler meta, on any other save'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'does not evaluate the business table when the identification evaluation fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 're-evaluation of the rules after a manual correction' > 'returns the saved invoice, read before the evaluation, when a rule deleted it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 're-evaluation of the rules after a manual correction' > 'does not evaluate an invoice whose edition the lock rejects'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler' > 'after the commit' > 'only evaluates the two rules tables, identification first: it neither moves the invoice nor identifies it again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler' > 'identification on a manual entry into EXTRACTED' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'custom field definitions of the header' > 'adds one comparable field per definition, after the static ones, coded CF_ + the definition id, labelled from labelI18n'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'custom field definitions of the header' > 'codes each field CF_ + the definition id, so keys differing only by case or punctuation stay distinct'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'custom field definitions of the header' > 'never collides with a static code, even for a key equal to one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'custom field definitions of the header' > 'resolves the value by key through the value store, on the item id and the run options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'custom field definitions of the header' > 'SELECT' > 'resolves the stored option id to its code, the value a rule compares'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 'custom field values' > 'saves them in the same transaction as the row, after it, and before the rules re-evaluation'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — derogada por esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-026** — decide si el paso 2 hace falta, solo en la primera pasada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-029** — la comprobación de campos obligatorios que precede a la tabla de negocio en cada pasada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — la pausa de la primera pasada y su reanudación sin repetir el resolver ni la tabla de identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — guarda los valores de cabecera que la tabla de negocio compara, antes de la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — el resolver produce el `outcome` que las dos evaluaciones siguen y que la identificación puede modificar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto consume el `outcome` y solo actúa con la factura en `EXTRACTED`; trata como resuelto el proveedor asignado por una regla de identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia que `ASSOCIATE_TO_SUPPLIER` repite.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las entradas de la identificación y el guardado manual; sus casos 18 y 19 se leen ahora como las dos evaluaciones, cada tabla una vez.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la discrepancia de CIF que una asociación por regla anula.
- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — el control de duplicados solo actúa con la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-021** — el `DELETE` de la tabla de negocio y el borrado del fichero tras confirmar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-022** — una factura borrada no escribe filas `RULE_ACTION`.
- **BR-AUTOMATION-RULES-ENGINE-001** — la evaluación acumulativa es la razón de separar las tablas: una segunda pasada repetiría acciones.
- **BR-AUTOMATION-RULES-ENGINE-005** — un tipo de acción huérfano falla con `ACTION_TYPE_NOT_REGISTERED`; la migración lo retira.
- **BR-AUTOMATION-RULES-ENGINE-014** — las prioridades son por entidad; el orden entre las dos tablas lo fija el portal.
- **BR-AUTOMATION-RULES-ENGINE-017** — una regla solo usa tipos de acción de su propia entidad: `ASSOCIATE_TO_SUPPLIER` solo se puede crear en la tabla de identificación.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado de una acción de negocio pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-20 a partir del cambio archivado `openspec/changes/archive/2026-10-20-publish-invoice-discrepancies-and-line-fields-to-rules-engine/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-032**. Razón breve: el campo personalizado de cabecera pasa a llamarse `CF_<clave>` (caso 23), los campos personalizados de línea se publican como `LINE_CF_<clave>` (caso 25) y la tabla de negocio publica un campo de discrepancia por cada campo del diccionario. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-026 — El paso 2 corre solo en la primera pasada y al reprocesar, cuando el perfil efectivo tiene algún campo o un campo del diccionario con dato tiene una confianza bajo el umbral

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two/proposal.md (Backlog T-276) |
| Trigger en | business-partner-portal/purchase-invoice-header (primera pasada de la identificación, origen `IDENTIFICATION`, y reprocesado manual desde `EXTENSION_FAILED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (qué campos lee el paso 2 y si la factura se pausa); business-partner-portal/purchase-invoice-trace (`reasons` de `EXTRACTION_STEP_TWO_REQUESTED`) |

### Enunciado

El paso 2 de la extracción (una segunda lectura del documento por un modelo, BR-BPP-PURCHASE-INVOICE-HEADER-031) es opcional y se decide con datos persistidos: solo en una pasada con origen `IDENTIFICATION`, que es la primera, justo después de la tabla de identificación (BR-BPP-PURCHASE-INVOICE-HEADER-032). Hace falta cuando el perfil efectivo de extracción de la factura (BR-BPP-PARTNER-EXTRACTION-FIELD-001) tiene al menos un campo, sea obligatorio o no, o cuando un campo del diccionario que tiene valor tiene en el paso 1 una confianza inferior al umbral del key-value `businessPartnerPortal.extractionStepTwo.confidenceThreshold`; los campos que se piden son los del perfil más los de baja confianza, y uno de baja confianza que no está en el perfil se pide solo con el contexto del diccionario. Un umbral nulo apaga el disparador de baja confianza y deja funcionando el del perfil, y sin proveedor el perfil se calcula con los niveles global y de sociedad. El reprocesado manual desde `EXTENSION_FAILED` (BR-BPP-PURCHASE-INVOICE-HEADER-028) no vuelve a decidir: el trabajo recalcula en cada intento los campos a leer con la misma función y los datos de ese momento, sin mirar el origen.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Primera pasada, el perfil efectivo tiene un campo, obligatorio o no | El paso 2 hace falta: la factura se pausa (BR-BPP-PURCHASE-INVOICE-HEADER-031); el campo se pide con el contexto del diccionario, el del perfil y los valores admitidos |
| 2 | Primera pasada, perfil vacío, umbral 0,8 y un campo del diccionario con valor y confianza 0,6 | El paso 2 hace falta y el campo se pide con su contexto del diccionario únicamente: sin contexto de perfil, `isRequired` falso y sin valores admitidos |
| 3 | Primera pasada, perfil vacío y todo campo con valor tiene confianza igual o superior al umbral | El paso 2 no hace falta y la pasada sigue sin pausarse |
| 4 | Umbral nulo (valor por defecto sembrado) | El disparador de baja confianza queda apagado; con perfil con campos el paso 2 hace falta, con perfil vacío no |
| 5 | Umbral que no es un número, o un número fuera de 0..1 | La decisión falla de forma visible con un error que nombra la clave `businessPartnerPortal.extractionStepTwo.confidenceThreshold`; no se interpreta como nulo |
| 6 | Un campo con baja confianza pero sin valor, o con confianza nula (valor calculado, no leído) | No dispara el paso 2 |
| 7 | Baja confianza en un campo que no está en el diccionario (por ejemplo, el importe de una fila del desglose de impuestos) | No dispara el paso 2: solo cuentan los campos fijos de cabecera y de línea y los campos personalizados de cabecera que leyó el OCR |
| 8 | Un campo personalizado de cabecera leído por el OCR (`extractedData.extraFields`) con baja confianza y presente en el diccionario | Cuenta como campo del diccionario con su propia confianza; uno que el diccionario no tiene, o sin valor, se ignora |
| 9 | Instantánea anterior a `extraFields`, o factura sin instantánea | Se lee como sin campos extra o sin confianzas: solo el perfil puede disparar el paso 2 |
| 10 | El mismo campo está en el perfil y además tiene baja confianza | Se pide una sola vez con la fila del perfil, y se informan las dos razones |
| 11 | Un campo de línea (`LINE`) con baja confianza en varias posiciones | Se pide un único código; la razón guarda la confianza más baja, y el trabajo lo lee en todas las posiciones guardadas |
| 12 | Un campo fijo y uno personalizado con el mismo ámbito y código | Se piden como dos campos distintos |
| 13 | Identificación con origen distinto de `IDENTIFICATION` (transición manual, forzar duplicada, maestro, liberación por guardado) | No se decide ni se llama al modelo, aunque el perfil tenga campos |
| 14 | Factura sin proveedor (`NOT_FOUND`) en la primera pasada | El perfil se calcula con los niveles global y de la sociedad de la factura, y con ellos el paso 2 puede hacer falta |
| 15 | Reprocesado desde `EXTENSION_FAILED` | El trabajo calcula de nuevo los campos a leer con el perfil y los datos actuales de la factura; si ya no queda ninguno, no llama al modelo y reanuda la identificación |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:80` — solo con origen `IDENTIFICATION` decide el paso 2 tras la tabla de identificación; si hace falta, pausa la factura (`:83`)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.ts:40` — `main()`: lee el perfil efectivo, el diccionario entero, la instantánea y el umbral del key-value (`:52`) y aplica la función de decisión
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts:39` — función pura de decisión: campos del perfil, campos de baja confianza (`:69`), un solo campo por clave de ámbito, origen y código
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts:103` — `parseThreshold()`: nulo apaga el disparador, valor no numérico o fuera de 0..1 lanza error
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts:115` — `findLowConfidenceFields()`: solo campos del diccionario con valor y confianza numérica bajo el umbral (cabecera `:152`, extras OCR `:158`, líneas `:169`)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.ts:88` — el trabajo del paso 2 reutiliza la decisión en cada intento para reconstruir los campos a leer
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:213` — con la lista de campos vacía no se llama al modelo
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:823` — el umbral se siembra nulo

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'profile trigger' > 'is needed when the profile has one field, required or not'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'profile trigger' > 'requests a profile field with the dictionary context, the profile context and the admitted values'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'profile trigger' > 'runs on the profile alone when the threshold is null'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'is needed with an empty profile when a dictionary field with a value is under the threshold'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'requests a low-confidence field outside the profile with its dictionary context only'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'is not needed when every confidence is at or above the threshold'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'is not needed with a null threshold, whatever the confidences are'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'ignores a field without a value, even with a low confidence'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'ignores a field with no confidence: a computed value was not read'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'ignores a low-confidence field that is not in the dictionary, such as a tax amount'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'treats a header custom field read by the OCR as a dictionary field with its own confidence'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'ignores an OCR extra field the dictionary does not hold, and one without a value'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'reads a snapshot written before extraFields existed as having none'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'works without any snapshot'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'requests a LINE code once, whichever positions are low, and keeps the lowest confidence'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'combination and reasons' > 'lets the profile row win over the low-confidence one for the same field, and reports both reasons'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'combination and reasons' > 'requests a FIXED and a CUSTOM field of the same scope and code as two fields'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'threshold validation' > 'reads a missing value as null: the trigger is off'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoDecisionService' > 'feeds the effective profile, the dictionary, the stored snapshot and the key-value threshold to the decision'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoDecisionService' > 'is not needed when the profile is empty and the threshold is null'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoDecisionService' > 'is needed by the profile alone, with a null threshold'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoDecisionService' > 'treats an invoice with no snapshot as having none'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoDecisionService' > 'fails visibly on an invalid threshold'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'on the first pass with step 2 not needed decides, then runs the same steps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'decides after the identification rules, so the model knows the supplier a rule assigned'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'never decides step 2 for the origin %s, and always runs the required check'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoContextService' > 'reads nothing from storage nor the definitions when there is nothing to request'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a direct answer' > 'does not call the model when there is nothing to read, and still resumes the pipeline'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'BusinessPartnerPortalExtractionProfileService' > 'does not read the supplier level when the invoice has no supplier'`
- `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.service.spec.ts:'BusinessPartnerPortalExtractionProfileService' > 'does not read the legal-entity level when the invoice has no legal entity'`

### Reglas relacionadas

- **BR-BPP-PARTNER-EXTRACTION-FIELD-001** — el perfil efectivo que activa el disparador del perfil y aporta el contexto, `isRequired` y los valores admitidos de cada campo.
- **BR-BPP-EXTRACTION-FIELD-001** — el diccionario decide qué campos se pueden pedir y cuáles cuentan para la baja confianza.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — el orden de la identificación: la decisión va tras la tabla de identificación y antes de la comprobación de campos obligatorios.
- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — la pausa y la reanudación cuando el paso 2 hace falta.
- **BR-BPP-PURCHASE-INVOICE-HEADER-028** — el reprocesado desde `EXTENSION_FAILED`, que repite solo el paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-030** — `extractedData.extraFields`, de donde sale la confianza de los campos personalizados de cabecera.
- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — las confianzas por campo de la instantánea que se comparan con el umbral.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las entradas de la identificación: solo la primera (origen `IDENTIFICATION`) puede llamar al modelo.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-046**. Razón breve: el paso 2 se decide en cada vuelta al flujo y no solo en la primera pasada.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-027 — El paso 2 solo sustituye un valor que sigue igual al extraído, marca como discrepante el campo cuyos dos valores difieren, y una respuesta sin el dato no es un fallo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two/proposal.md (Backlog T-276) |
| Trigger en | business-partner-portal/purchase-invoice-header (el trabajo del paso 2 con la respuesta del modelo, BR-BPP-PURCHASE-INVOICE-HEADER-031) |
| Efecto en  | business-partner-portal/purchase-invoice-header (columnas de cabecera y líneas, `extractedData`); business-partner-portal/purchase-invoice-position (columnas de línea); tools/custom-field (valores personalizados de cabecera y de línea); business-partner-portal/purchase-invoice-trace (`EXTRACTION_STEP_TWO_FIELDS_READ`, `EXTRACTION_HANDLER_ERROR`) |

### Enunciado

Por cada campo que lee, y por cada posición guardada si es de línea, el paso 2 compara tres valores: el actual, el que extrajo el pipeline (la instantánea `extractedData`, o su `extraFields` para un campo personalizado de cabecera) y la respuesta del modelo. Escribe el valor del modelo solo mientras el actual siga igual al extraído (`REPLACED`): uno distinto lo escribió una persona y se conserva (`KEPT_HUMAN_CORRECTION`); una respuesta igual al valor actual es `EQUAL`; y una respuesta sin el dato, o que no se puede leer con el tipo del campo, deja el valor como está (`NOT_FOUND`) y no es un fallo. Un campo es discrepante (`isDiscrepant`) solo cuando existen el valor extraído y el del modelo y difieren, de modo que un hueco que rellena el paso 2 no lo es. Nunca crea ni borra posiciones, no escribe un campo `ENCRYPTED` ni deja su texto en claro en la traza, y los campos de elección se leen por el `code` de las opciones activas. Las escrituras de columnas, de valores personalizados, de la instantánea (BR-BPP-PURCHASE-INVOICE-HEADER-030) y de la traza `EXTRACTION_STEP_TWO_FIELDS_READ` se confirman con el movimiento a `EXTRACTED` en una sola transacción, y un rechazo de validación del almacén de valores personalizados manda la factura a `IN_REVIEW` en lugar de reintentar.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | El valor actual sigue igual al extraído y el modelo responde otro | `REPLACED`: se escribe el valor del modelo; es discrepante si había valor extraído |
| 2 | El valor actual difiere del extraído (lo cambió una persona) y el modelo responde otro | `KEPT_HUMAN_CORRECTION`: se conserva el valor de la persona; la discrepancia se calcula igual entre el extraído y el del modelo |
| 3 | La respuesta ya es igual al valor actual | `EQUAL`: no se escribe nada; sigue marcada como discrepante si el extraído existe y difiere de ella |
| 4 | El campo no tenía valor extraído (cabecera sin valor, campo personalizado de línea, campo personalizado de una instantánea sin `extraFields`) y el modelo rellena el hueco | `REPLACED` y no discrepante: sin valor extraído no hay discrepancia |
| 5 | Respuesta ausente, nula o en blanco | `NOT_FOUND`: el campo conserva su valor, uno vacío sigue vacío y no hay fallo |
| 6 | Respuesta que no se puede leer con el tipo del campo (una fecha inexistente o con otro formato, un número o un booleano mal escritos, un valor que el tipo de la definición rechaza) | `NOT_FOUND` con el texto original en `stepTwoValue` de la traza; nunca se escribe |
| 7 | Comparación de valores | Los números se comparan numéricamente, las fechas como `YYYY-MM-DD` y los textos recortados pero distinguiendo mayúsculas (la misma exactitud que `EQUALS` del motor de reglas) |
| 8 | Texto fijo con límite de columna: país, divisa o cualquier otro | El país se lee como el paso 1 (código alfa-2 en mayúsculas, o nada) y la divisa como tres letras en mayúsculas; un texto más largo que su columna o un país que no es alfa-2 no se escribe: `NOT_FOUND` con el texto original en la traza |
| 9 | Campo personalizado `SELECT` y respuesta igual al `code` de una opción activa | Se escribe el id de esa opción, que es lo que guarda el almacén de valores; la comparación se hace por `code` |
| 10 | Campo personalizado `SELECT` y respuesta que no es el código de ninguna opción activa, o una lista | `NOT_FOUND` con el texto original en la traza |
| 11 | Campo personalizado `MULTISELECT` | Se conservan los códigos que coinciden con una opción activa (una vez cada uno, en el orden respondido) y se descartan los demás, que se anotan en `discardedValues`; sin ningún código válido es `NOT_FOUND`; se compara como conjunto, sin importar el orden |
| 12 | Campo personalizado `ENCRYPTED` | Nunca se escribe: `NOT_FOUND`, con `stepOneValue` y `stepTwoValue` nulos en la traza (la confianza se conserva) y sin texto en claro tampoco en las respuestas descartadas |
| 13 | Campo personalizado sin definición activa conocida, o código fijo sin tipo declarado | `UNSUPPORTED`: nunca se escribe y la traza guarda el texto original |
| 14 | Campo de línea | Se responde por `positionNumber` y se escribe por id de posición; el paso 2 nunca crea ni borra posiciones; una respuesta para una posición que la factura no tiene se descarta y se lista en `droppedLines` de la traza |
| 15 | Respuesta sin ningún valor | No se escribe nada y la traza `EXTRACTION_STEP_TWO_FIELDS_READ` lista igualmente cada campo pedido, con `NOT_FOUND` |
| 16 | Escritura de un paso 2 con valores sustituidos | Una única transacción, la del movimiento a `EXTRACTED`: columnas por los servicios de actualización generados, valores personalizados por `saveByKey` con esa transacción, instantánea (BR-BPP-PURCHASE-INVOICE-HEADER-030) y, la última, la traza con una entrada por campo y posición (ámbito, origen, código, `positionId`, valor y confianza del paso 1, valor del paso 2, resultado y `isDiscrepant`) |
| 17 | El almacén de valores personalizados rechaza la escritura con un 4xx (un valor requerido vacío en otra definición, un tipo incorrecto, una clave desconocida) | No se reintenta ni se pasa a `EXTENSION_FAILED`: se revierten las columnas y el movimiento, no se escribe `EXTRACTION_STEP_TWO_FIELDS_READ`, se traza `EXTRACTION_HANDLER_ERROR` con el paso `EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES` y el motivo, y la factura pasa a `IN_REVIEW` por `EXTRACTED` (sin identificación) y la pasada se detiene |
| 18 | En el caso 17 falla el primer movimiento (a `EXTRACTED`, que lleva la traza) | El error sale y se reintenta, porque la factura sigue en `EXTENSION_IN_PROGRESS` y sin traza |
| 19 | En el caso 17 falla el segundo movimiento (a `IN_REVIEW`) | Solo se registra en el log: la factura está en `EXTRACTED`, que ningún reintento atiende |
| 20 | Error de base de datos, de red o un 5xx durante la escritura | No se conserva nada; el error sube y el trabajo se reintenta con la misma lectura (BR-BPP-PURCHASE-INVOICE-HEADER-028) |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts:81` — función pura de conciliación: compara el valor actual, el extraído y la respuesta de cada campo y posición, y devuelve las escrituras, la instantánea nueva, las entradas de traza y las respuestas descartadas
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts:198` — `decide()`: `NOT_FOUND` sin respuesta o ilegible, campos de elección por código (`:211`), conversión por tipo; `classify()` en `:262` fija `REPLACED`, `EQUAL`, `KEPT_HUMAN_CORRECTION` e `isDiscrepant`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts:106` — un campo `ENCRYPTED` nunca se escribe ni se traza en claro; `:429` `droppedLinesOf()` lista las respuestas de posiciones inexistentes
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-field-values.function.ts:14` — tipo de valor de cada campo fijo; `:53` límites de columna y normalización de los textos fijos; `:131` conversión de la respuesta por tipo; `:98` forma comparable; `:166` comparación de elecciones en espacio de códigos; `:203` lectura de la respuesta como opciones activas
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts:49` — `main()`: columnas de cabecera y de línea por los servicios generados, valores personalizados por clave y la traza al final, todo con la transacción del llamador
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts:114` — `saveCustomValues()`: un 4xx del almacén se convierte en el error de rechazo (`:136` `isValidationRejection()`); cualquier otro fallo sube sin tocar
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-custom-values-rejected.error.ts:7` — error dedicado del rechazo de valores personalizados
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:118` — concilia y mueve la factura a `EXTRACTED` con el escritor dentro de la transacción del movimiento (`:130`); el rechazo va a `sendToReview()` (`:240`)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.ts:164` — `readCustomFields()`: definiciones activas de cabecera y de línea con sus opciones activas (`:193` `choicesOf()`); el tipo de cada definición, `ENCRYPTED` incluido, sale de la tabla de `:40`

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'REPLACES an unchanged value and marks the field discrepant'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'KEEPS a human correction: the current value differs from what step 1 extracted'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'is EQUAL when the answer already matches the current value, with no write'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'is EQUAL, and still discrepant, when a reviewer already typed what step 2 reads'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'is NOT_FOUND for %s, and keeps the current value'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'is NOT_FOUND with the raw text kept when the value cannot be converted to the field type'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'does not accept %s as a date'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'compares numbers numerically, so a decimal text of the same amount is EQUAL'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'compares texts trimmed but case-sensitive'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'treats a field with no extracted value as extracted empty: a gap step 2 filled is not a discrepancy'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'reads a fixed code it does not know as unsupported: never written'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header custom fields' > 'compares against the snapshot extraFields, not against the fixed columns'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header custom fields' > 'keeps a reviewer value for a custom field too'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header custom fields' > 'treats the field as extracted empty when the snapshot has no extraFields'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header custom fields' > 'does not write a value the definition type rejects, and keeps its raw text'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'SELECT custom fields' > 'writes an answer equal to an active option code as that option id'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'SELECT custom fields' > 'compares in code space: the stored option id equals the answered code, so it is EQUAL'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'SELECT custom fields' > 'is NOT_FOUND with the raw text in the trace for %j, and writes nothing'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'SELECT custom fields' > 'is NOT_FOUND when the answer is a list for a single-choice field'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'MULTISELECT custom fields' > 'keeps the codes that match an active option, writes their ids and discards the rest'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'MULTISELECT custom fields' > 'is NOT_FOUND, writing nothing, when no code is valid, and records every discarded one'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'MULTISELECT custom fields' > 'compares as a set: the order does not matter'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'NOT_FOUND never writes, whatever the type' > 'keeps the current value of %s when the model finds nothing'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'line fields' > 'matches the answer per positionNumber and writes per position id'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'line fields' > 'protects the lines that were fine: a reviewer edit on one position survives'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'line fields' > 'treats a line custom field as extracted empty: a gap step 2 filled is not discrepant'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'line fields' > 'drops an answer for a position the invoice does not have and lists it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'line fields' > 'never creates a position: an invoice with none produces no line entry'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'writes nothing and traces every requested field when the answer is empty'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'carries every field of the trace on each entry'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'fixed text fields with a column limit' > 'normalizes an alpha-2 country like step 1 and writes it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'fixed text fields with a column limit' > 'does not write a country name step 1 would not map, and traces the raw text'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'fixed text fields with a column limit' > 'writes a three-letter currency in upper case'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'fixed text fields with a column limit' > 'does not write a text longer than its column, and traces the raw text'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'ENCRYPTED custom fields' > 'never writes the answer'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'ENCRYPTED custom fields' > 'records no plaintext in the trace: neither the step 1 value nor the raw answer'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'ENCRYPTED custom fields' > 'drops the answer for an unknown position without its plaintext'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'writes columns, custom values, then the trace, all on the transaction of the caller'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'writes the replaced columns of a position by its id'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'writes the custom values by key through the value store, header and per position, on the transaction'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'writes one FIELDS_READ trace with every entry and the dropped line answers, on the transaction'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'nothing replaced' > 'still records the trace: the run happened and every field was read'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'a custom value the value store rejects' > 'is reported as rejected, with the reason, for %s'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'a custom value the value store rejects' > 'hands the rejection to the transaction of the caller, with no FIELDS_READ trace written, so nothing claims what was not written'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'a custom value the value store rejects' > 'lets %s through untouched: it stays retriable'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a direct answer' > 'writes inside the transaction of the move to EXTRACTED, so the writes and the move commit or roll back together'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the value store rejected the custom values' > 'does not retry: the job completes, with no error for BullMQ to retry'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the value store rejected the custom values' > 'records an EXTRACTION_HANDLER_ERROR naming the stage and the reason'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the value store rejected the custom values' > 'sends the invoice to review, through EXTRACTED because EXTENSION_IN_PROGRESS has no edge to IN_REVIEW'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the value store rejected the custom values' > 'writes the trace inside the transaction of the first move, so a failed move leaves no trace behind'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the value store rejected the custom values' > 'lets the error surface when the first move fails: the invoice is still in EXTENSION_IN_PROGRESS, so the retry handles it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the value store rejected the custom values' > 'does not throw when only the second move fails: EXTRACTED is not a state a retry handles, so the error is logged'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the value store rejected the custom values' > 'stops the pipeline: no resume, so no required check, no business rules and no verdict'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the value store rejected the custom values' > 'does not send the invoice to EXTENSION_FAILED'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoContextService' > 'gives a SELECT field the codes of its active options, as a single choice'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoContextService' > 'reads an ENCRYPTED custom field as ENCRYPTED, so its plaintext is never traced'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-017** — la instantánea solo la escribe el pipeline; el paso 2 es el paso intermedio que la actualiza junto con el campo que corrige.
- **BR-BPP-PURCHASE-INVOICE-HEADER-030** — la instantánea y `extraFields`: de dónde sale el valor extraído de un campo personalizado y cómo recoge el valor sustituido.
- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — el trabajo que aplica esta conciliación y reanuda la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-028** — los errores de infraestructura se reintentan y, agotados, llevan a `EXTENSION_FAILED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-026** — qué campos se piden.
- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — la confianza del paso 1 que la traza copia en `stepOneConfidence`.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo de escritura única: el paso 2 no lo toca.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — el mismo tratamiento que el paso 1 da a un rechazo del almacén de valores personalizados: traza y `IN_REVIEW`.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-046**. Razón breve: la conciliación se conserva, pero el paso 2 termina en `EXTRACTED` guardando en la factura la lista de campos discrepantes.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-028 — Agotar los intentos del paso 2, un error sin remedio o un encolado fallido lleva la factura a «Extensión fallida», con dos salidas manuales excluyentes (reprocesar solo el paso 2, o corregir y volver a `EXTRACTED`), y una reanudación fallida la deja en `IN_REVIEW`

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two/proposal.md (Backlog T-276) |
| Trigger en | business-partner-portal/purchase-invoice-header (fallo del trabajo del paso 2, del encolado o de la reanudación de la identificación) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`: `EXTENSION_FAILED` o `IN_REVIEW`); business-partner-portal/purchase-invoice-trace (`EXTRACTION_HANDLER_ERROR`); business-partner-portal/legal-entity-contact (aviso `INVOICE_IN_REVIEW` al entrar en `EXTENSION_FAILED`); automation/state-machine (dos estados y cinco transiciones) |

### Enunciado

Un fallo de la llamada al modelo se reintenta con espera exponencial, con el número de intentos y el retardo configurados por variables de entorno. Cuando los intentos se agotan, o el error es de los que reintentar no arregla (una negativa o una respuesta cortada del modelo, una clave de configuración del modelo ausente o inválida, un documento que no se puede leer), se traza `EXTRACTION_HANDLER_ERROR` con el paso `EXTRACTION_STEP_TWO` y la factura pasa a `EXTENSION_FAILED`, un estado de la categoría `REVIEW` que envía el aviso `INVOICE_IN_REVIEW`; lo mismo ocurre si falla el encolado del trabajo tras entrar en `EXTENSION_IN_PROGRESS`, con el paso `EXTRACTION_STEP_TWO_ENQUEUE`. De `EXTENSION_FAILED` salen dos transiciones manuales que exigen rol (BR-AUTOMATION-STATE-MACHINE-003) y son excluyentes: reprocesar (`EXTENSION_FAILED` → `EXTENSION_IN_PROGRESS`), que encola un trabajo nuevo y repite solo el paso 2 sin llamar al OCR, o corregir a mano y volver a `EXTRACTED`, que reidentifica como la vuelta desde `IN_REVIEW`. Si falla la reanudación de la identificación cuando los datos del paso 2 y el movimiento a `EXTRACTED` ya se confirmaron, no se reintenta (el trabajo ya no vería la factura en `EXTENSION_IN_PROGRESS`): se traza el fallo con el paso `EXTRACTION_STEP_TWO_RESUME` y la factura pasa a `IN_REVIEW` en la misma transacción.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | La llamada al modelo falla y quedan intentos | El error sube y BullMQ reintenta con espera exponencial; la factura sigue en `EXTENSION_IN_PROGRESS` y no se escribe traza ni se mueve |
| 2 | La llamada falla y un reintento posterior tiene éxito | La factura reanuda la identificación y no queda ninguna traza de fallo |
| 3 | Se agotan los intentos (`BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS`, 5 por defecto, con espera inicial `BPP_EXTRACTION_STEP_TWO_BACKOFF_MS`, 2000 ms por defecto) | Se traza `EXTRACTION_HANDLER_ERROR` con el paso `EXTRACTION_STEP_TWO` y el error, y la factura pasa a `EXTENSION_FAILED`, con el aviso de revisión |
| 4 | Error sin remedio: parada del modelo por `refusal` o `max_tokens`, clave del modelo o del modo por lotes ausente o inválida, tipo de documento que no es PDF, PNG, JPEG ni WebP, o factura sin documento guardado | El trabajo falla de inmediato, cuente los intentos que cuente, y sigue el mismo camino que el caso 3 |
| 5 | Un lote que termina `errored`, `expired` o `canceled`, o una respuesta que el mapeador rechaza o que no es JSON | Es un error reintentable: se descarta la referencia del lote y el siguiente intento envía una petición nueva |
| 6 | Se agotan los intentos pero la factura ya no está en `EXTENSION_IN_PROGRESS` (una persona la movió) | No se registra el fallo ni se mueve la factura |
| 7 | Falla la escritura de la traza o el movimiento a `EXTENSION_FAILED` | Se registra en el log y no se lanza: el fallo ocurre dentro de un oyente del trabajador |
| 8 | Falla el encolado tras confirmar la entrada en `EXTENSION_IN_PROGRESS` | Se traza `EXTRACTION_HANDLER_ERROR` con el paso `EXTRACTION_STEP_TWO_ENQUEUE` y después se mueve a `EXTENSION_FAILED`, donde se ofrece el reprocesado; nunca lanza, porque quien la llama ya confirmó |
| 9 | Un usuario autorizado mueve una factura de `EXTENSION_FAILED` a `EXTENSION_IN_PROGRESS` | El estado encola un trabajo nuevo, con otro `jobId`, que repite solo el paso 2 (ni OCR ni resolver) y, si tiene éxito, reanuda la identificación desde la última traza `EXTRACTION_STEP_TWO_REQUESTED` (BR-BPP-PURCHASE-INVOICE-HEADER-031) |
| 10 | Un usuario autorizado mueve una factura de `EXTENSION_FAILED` a `EXTRACTED` | Se reidentifica con origen `RE_IDENTIFICATION` y el paso 2 no corre (BR-BPP-PURCHASE-INVOICE-HEADER-026) |
| 11 | Salidas de `EXTENSION_FAILED` en la configuración inicial | Solo esas dos aristas, ambas manuales y sin roles sembrados: fail-closed hasta que un administrador asigne roles |
| 12 | La reanudación de la identificación lanza un error tras confirmarse los datos y el movimiento a `EXTRACTED` | El trabajo no relanza el error: traza `EXTRACTION_HANDLER_ERROR` con el paso `EXTRACTION_STEP_TWO_RESUME` y el motivo, mueve la factura a `IN_REVIEW` en la misma transacción y termina; un reprocesado manual desde `IN_REVIEW` reidentifica sin llamar al modelo |
| 13 | En el caso 12 falla también esa compensación | Solo se registra en el log: ningún reintento puede ayudar |
| 14 | Base de datos con la máquina de estados de facturas ya creada | Una migración de datos añade `EXTENSION_IN_PROGRESS` (categoría `ENTRY`) y `EXTENSION_FAILED` (categoría `REVIEW`) y sus cinco aristas, sin roles y sin tocar estados ni transiciones del cliente; sin máquina no inserta nada y el registro lo siembra todo al arrancar (BR-AUTOMATION-STATE-MACHINE-005) |
| 15 | Rechazo de valores personalizados por el almacén durante la escritura del paso 2 | No es este camino: va a `IN_REVIEW` sin reintentos ni `EXTENSION_FAILED` (BR-BPP-PURCHASE-INVOICE-HEADER-027) |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:155` — `onWorkerFailed()`: solo con intentos agotados o `UnrecoverableError` (`:166`) traza `EXTRACTION_STEP_TWO` (`:181`) y mueve a `EXTENSION_FAILED` (`:186`); omite una factura que ya no espera el paso 2; registra en el log, nunca lanza
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:196` — `collect()`: descarta la referencia del lote antes de relanzar el error, para que el siguiente intento envíe de nuevo
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:269` — `sendResumeFailureToReview()`: traza `EXTRACTION_STEP_TWO_RESUME` y mueve a `IN_REVIEW` en la misma transacción; el trabajo no relanza (`:143`)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.ts:46` — `enqueue()` con `jobId` `${invoiceId}-${Date.now()}`; `:63` `failVisibly()`: traza `EXTRACTION_STEP_TWO_ENQUEUE` y mueve a `EXTENSION_FAILED`, sin lanzar
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-unrecoverable.error.ts:8` — error que extiende `UnrecoverableError` de BullMQ
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.ts:86` — `toResult()`: `refusal` y `max_tokens` son irrecuperables; `:105` `readKey()`: clave del modelo o del modo por lotes ausente o inválida es irrecuperable; `:73` un lote que no termina bien lanza un error reintentable
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts:66` — un tipo de documento no soportado es irrecuperable
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.ts:147` — una factura sin documento guardado es irrecuperable
- `backend/src/@config/bullmq/business-partner-portal-queue.module.ts:80` — cola `business-partner-portal-extraction-step-two`: intentos y espera exponencial de `BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS` y `BPP_EXTRACTION_STEP_TWO_BACKOFF_MS`; nombre y retención en `backend/src/@config/bullmq/business-partner-portal-queue.constants.ts:37`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:155` — los dos estados (`EXTENSION_IN_PROGRESS` y `EXTENSION_FAILED`) y, en `:191`, las cinco aristas, sin roles
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:47` — entrar en `EXTENSION_FAILED` (categoría `REVIEW`) envía el aviso; entrar en `EXTENSION_IN_PROGRESS` encola (`:54`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:110` — la salida manual a `EXTRACTED` reidentifica con `RE_IDENTIFICATION`; la salida a `EXTENSION_IN_PROGRESS` no reidentifica: el estado al que entra encola el trabajo
- `backend/src/database/migrations/drizzle/20261018195608_add-purchase-invoice-extension-states/migration.sql` — migración de datos idempotente de los dos estados y las cinco transiciones

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a model failure' > 'propagates, writing nothing, so BullMQ retries it with backoff'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a model failure' > 'lets an unrecoverable error through, so BullMQ never retries it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a model failure' > 'lets a failure of the write through: the move never committed, so the retry finds the invoice in EXTENSION_IN_PROGRESS'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a model failure' > 'lets a failed move through even though the write ran: both share the transaction, so the retry starts from the untouched data'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a batch' > 'drops the ref from the job data when collect throws, so the next attempt submits again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'onWorkerFailed' > 'writes nothing while attempts remain'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'onWorkerFailed' > 'traces the failure and moves the invoice to EXTENSION_FAILED when the attempts are exhausted'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'onWorkerFailed' > 'fails at once on an unrecoverable error, whatever the attempts made'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'onWorkerFailed' > 'leaves an invoice a person moved meanwhile where it is'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'onWorkerFailed' > 'logs instead of throwing when the failure itself cannot be recorded'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the pipeline resume fails after the step 2 data was committed' > 'does not rethrow: a retry would skip an invoice that is no longer in EXTENSION_IN_PROGRESS'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the pipeline resume fails after the step 2 data was committed' > 'records an EXTRACTION_HANDLER_ERROR of the resume step with the reason'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the pipeline resume fails after the step 2 data was committed' > 'moves the invoice to IN_REVIEW, with the trace on the same transaction, after the resume'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'the pipeline resume fails after the step 2 data was committed' > 'logs instead of throwing when the review move itself fails'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoProducerService' > 'a failed enqueue' > 'is traced as an EXTRACTION_HANDLER_ERROR of the enqueue step, with the error'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoProducerService' > 'a failed enqueue' > 'moves the invoice to EXTENSION_FAILED, so the stuck invoice is visible and can be reprocessed'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoProducerService' > 'a failed enqueue' > 'traces before it moves'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoProducerService' > 'a failed enqueue' > 'does not throw, even when the compensation fails too: the caller already committed'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoProducerService' > 'gives a reprocess of the same invoice a different job id, so a retained completed job cannot swallow it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-cycle.spec.ts:'mover, state-entered and step 2 producer (DI cycle)' > 'resolves, and a failed enqueue moves the invoice to EXTENSION_FAILED through the real mover'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService' > 'extraction step 2 states' > 'enqueues the step 2 job with the invoice id when EXTENSION_IN_PROGRESS is entered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService' > 'extraction step 2 states' > 'emits INVOICE_IN_REVIEW, and enqueues nothing, when EXTENSION_FAILED is entered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration' > 'declares the step 2 states as non-minimum: the client may edit them, the code never depends on deleting them'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration' > 'declares the five step 2 edges, each in its own mode'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration' > 'declares no role on any transition: a manual one is fail-closed until an admin assigns roles'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler' > 'identification on a manual entry into EXTRACTED' > 're-runs the programmatic steps after the move and returns the invoice the verdict left'`
- `backend/src/@config/bullmq/business-partner-portal-queue.module.spec.ts:'businessPartnerPortalExtractionStepTwoQueueOptions' > 'reads attempts and the exponential backoff delay from its own variables'`
- `backend/src/@config/bullmq/business-partner-portal-queue.module.spec.ts:'businessPartnerPortalExtractionStepTwoQueueOptions' > 'falls back to 5 attempts and a 2000 ms delay when the variables are absent'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.spec.ts:'BusinessPartnerPortalAnthropicExtractionStepTwoService' > 'answers a retry cannot fix' > 'raises the unrecoverable error when the stop reason is %s'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.spec.ts:'BusinessPartnerPortalAnthropicExtractionStepTwoService' > 'answers a retry cannot fix' > 'raises a plain, retriable error when the answer is not valid JSON'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.spec.ts:'BusinessPartnerPortalAnthropicExtractionStepTwoService' > 'collect' > 'keeps a failed batch retriable: a later attempt may still collect it'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.spec.ts:'BusinessPartnerPortalAnthropicExtractionStepTwoService' > 'configuration' > 'is unrecoverable, naming %s, when its value is %j'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'businessPartnerPortalAnthropicBuildStepTwoRequest' > 'rejects the media type %j as unrecoverable, naming it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoContextService' > 'is unrecoverable with %s'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — la pausa en `EXTENSION_IN_PROGRESS`, el trabajo y la reanudación desde la traza guardada, que es lo que repite el reprocesado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-026** — el reprocesado y la vuelta a `EXTRACTED` no vuelven a decidir el paso 2 (solo la primera pasada lo decide).
- **BR-BPP-PURCHASE-INVOICE-HEADER-027** — el rechazo de valores personalizados es el único fallo que va a `IN_REVIEW` en vez de reintentarse.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — la vuelta manual a `EXTRACTED` desde `EXTENSION_FAILED` es una entrada de la identificación con origen `RE_IDENTIFICATION`.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — el paralelo del paso 1: reintento con espera exponencial y estado de error solo al agotar los intentos; el paso 2 tiene su propia cola.
- **BR-AUTOMATION-STATE-MACHINE-003** — las dos transiciones manuales de salida exigen un rol autorizado (fail-closed).
- **BR-AUTOMATION-STATE-MACHINE-005** — la configuración inicial solo se siembra al crear la máquina: de ahí la migración de datos.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo movimiento de estado, incluido el compensatorio, pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-046**. Razón breve: el estado `EXTENSION_FAILED` pasa a ser el issue `EXTENDING_FAILED` en `IN_REVIEW`, y la repetición del paso 2 es la transición manual `IN_REVIEW` → `EXTENDING`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-029 — En cada pasada de la identificación, un campo obligatorio del perfil efectivo sin valor manda la factura a `IN_REVIEW` antes de las reglas de negocio

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two/proposal.md (Backlog T-276) |
| Trigger en | business-partner-portal/purchase-invoice-header (cada pasada de la identificación, tras la tabla de identificación y, si corrió, el paso 2; no el guardado manual) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`: `IN_REVIEW`); business-partner-portal/purchase-invoice-trace (`REQUIRED_EXTRACTION_FIELDS_MISSING`); business-partner-portal/legal-entity-contact (aviso `INVOICE_IN_REVIEW`) |

### Enunciado

En cada pasada de la identificación (BR-BPP-PURCHASE-INVOICE-HEADER-032), después de la tabla de identificación y del paso 2 si corrió, y antes de la tabla de negocio, se leen los campos `isRequired` del perfil efectivo de extracción de la factura (BR-BPP-PARTNER-EXTRACTION-FIELD-001) y se comparan con los valores que la factura tiene ahora. Un valor falta cuando es nulo, un texto en blanco o una lista vacía; un campo de línea falta cuando alguna posición guardada no lo tiene, y una factura sin posiciones no puede carecer de un valor de línea. Si falta alguno, en una sola transacción se escribe una traza `REQUIRED_EXTRACTION_FIELDS_MISSING` con los campos que faltan (ámbito, origen, código y, para uno de línea, las posiciones que no lo tienen) y la factura pasa de `EXTRACTED` a `IN_REVIEW`; la pasada se detiene ahí, sin reglas de negocio, veredicto, control de duplicados ni validación fiscal. El guardado manual simple, que solo reevalúa las dos tablas de reglas, no ejecuta la comprobación: guardar nunca mueve la factura, y salir de revisión por la transición a `EXTRACTED` la comprueba de nuevo.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Todo campo obligatorio tiene valor | La pasada sigue hacia la tabla de negocio; no se escribe traza ni se mueve la factura |
| 2 | Falta un campo obligatorio de cabecera fijo (su columna está vacía) | La factura pasa a `IN_REVIEW` con una traza que lo nombra (`positionNumbers` nulo); no corren las reglas de negocio |
| 3 | Falta un campo obligatorio de cabecera personalizado | Igual que el caso 2; el valor se lee del almacén de valores personalizados de la cabecera, no de la columna de mismo código |
| 4 | Un campo obligatorio de línea falta en una o varias posiciones | La factura pasa a `IN_REVIEW`; la traza nombra el campo con las posiciones que lo carecen, en orden ascendente |
| 5 | Un campo obligatorio de línea y una factura sin posiciones | No falta: no hay posición que lo carezca |
| 6 | Un campo opcional vacío | Se ignora, por vacío que esté |
| 7 | Primera pasada sin paso 2 | Se comprueba antes de las reglas de negocio |
| 8 | Primera pasada con paso 2 | Tras escribir el paso 2 y reanudar (BR-BPP-PURCHASE-INVOICE-HEADER-031) se comprueba con los valores que dejó; si el modelo no encontró el campo, la factura va a revisión |
| 9 | Pasada con otro origen (transición manual a `EXTRACTED`, forzar duplicada, liberación por el maestro o por un guardado) | Se comprueba igual: un revisor que devuelve la factura a `EXTRACTED` sin rellenar el campo la vuelve a ver en `IN_REVIEW` |
| 10 | Guardado manual (actualización por id o guardado de revisión) con un campo obligatorio vacío | No se ejecuta la comprobación: solo se reevalúan las dos tablas de reglas y la factura se queda donde está, sin traza |
| 11 | El perfil efectivo cambia entre dos pasadas | La comprobación lee el perfil tal como se calcula al leer (BR-BPP-PARTNER-EXTRACTION-FIELD-001): no hay copia que quede vieja |
| 12 | Falla el movimiento a `IN_REVIEW` | El error llega a quien llamó: la pasada no sigue con las reglas de negocio; la traza se escribe dentro de la transacción del movimiento, por lo que no queda sin él |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:138` — primer paso de `runSecondHalf()`: si la comprobación manda la factura a revisión, la pasada termina (`:140`) antes de la tabla de negocio
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.ts:32` — lee el perfil efectivo y los valores actuales; con campos que faltan, mueve a `IN_REVIEW` con la traza dentro de la transacción del movimiento (`:41`)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.ts:31` — función pura: campos `isRequired` sin valor y, para los de línea, las posiciones que faltan (`:54`); `:72` lee las columnas para un campo fijo y los valores personalizados para uno personalizado
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-field-values.function.ts:84` — qué cuenta como vacío: nulo, texto en blanco o lista vacía
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-current-values.service.ts:32` — valores actuales de cabecera y de cada posición, columnas y valores personalizados
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:261` — el guardado manual llama solo a las dos evaluaciones, no a la comprobación

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'header fixed field' > 'is missing when the column is absent from the current values'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'header custom field' > 'is missing when the custom value is not stored'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'header custom field' > 'is read from the custom values, not from the fixed columns of the same code'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'header custom field' > 'is present when stored'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'line field' > 'is missing when any position lacks it, and lists the positions that do'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'line field' > 'lists every position that lacks it, in ascending order'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'line field' > 'reads a fixed line field from the columns of each position'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'line field' > 'is not missing on an invoice with no position: there is none to lack it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'is empty when every required field has a value'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'ignores the optional fields, however empty they are'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'reports every missing required field, in the profile order'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'BusinessPartnerPortalRequiredExtractionFieldsService' > 'every required field has a value' > 'lets the pipeline go on: nothing is written and nothing moves'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'BusinessPartnerPortalRequiredExtractionFieldsService' > 'every required field has a value' > 'ignores an optional field that is empty'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'BusinessPartnerPortalRequiredExtractionFieldsService' > 'a required field is missing' > 'sends the invoice to IN_REVIEW and says so'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'BusinessPartnerPortalRequiredExtractionFieldsService' > 'a required field is missing' > 'writes the trace inside the transaction of the move, with the missing fields'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'BusinessPartnerPortalRequiredExtractionFieldsService' > 'a required field is missing' > 'names the positions that lack a required line field'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'BusinessPartnerPortalRequiredExtractionFieldsService' > 'a required field is missing' > 'lets a failed move reach the caller: the pipeline must not go on'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a required field is missing' > 'stops the pipeline before the business rules'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'never decides step 2 for the origin %s, and always runs the required check'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'stops at a missing required field, like every pass'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'evaluates the identification table and then the business table, each with the invoice id and the handler meta, on any other save'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 're-evaluation of the rules after a manual correction' > 'runs ONLY the two rules evaluations after the save commits, identification first, with the invoice and the handler meta (account included)'`

### Reglas relacionadas

- **BR-BPP-PARTNER-EXTRACTION-FIELD-001** — el perfil efectivo cuyos campos `isRequired` se comprueban, calculado al leer.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — el orden de la identificación: esta comprobación va tras la tabla de identificación y el paso 2, y antes de la tabla de negocio.
- **BR-BPP-PURCHASE-INVOICE-HEADER-026** — el paso 2, que puede rellenar lo que falta antes de que se compruebe.
- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — la reanudación tras el paso 2 empieza por esta comprobación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las entradas de la identificación; el guardado manual, que no la comprueba, está fuera de ellas.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto, que no llega a ejecutarse cuando esta comprobación manda la factura a revisión.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-047**. Razón breve: la comprobación corre en `PROCESSING` y pone o quita `REQUIRED_FIELDS_MISSING` en lugar de mover la factura.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-030 — La instantánea `extractedData` guarda los campos extra del OCR con su confianza (extiende BR-BPP-PURCHASE-INVOICE-HEADER-023)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                             |
| Severidad | `informational`                                                        |
| Origen    | openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two/proposal.md (Backlog T-276) |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura, BR-BPP-SUPPLIER-DOCUMENT-013); business-partner-portal/purchase-invoice-header (el paso 2 sustituye un valor, BR-BPP-PURCHASE-INVOICE-HEADER-046) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData.extraFields`) |

### Enunciado

`extractedData` incluye `extraFields`, la lista de los campos extra que devolvió el OCR, cada uno con `name` (la `key` del campo personalizado), `value` tal como se leyó y `confidence` tal como la dio el proveedor de OCR, sin redondear. Se escribe una sola vez, en la misma transacción que crea la factura, y la revisión humana nunca lo modifica (BR-BPP-PURCHASE-INVOICE-HEADER-017); los campos extra de una definición `ENCRYPTED` de la cabecera no se copian, porque la instantánea es texto en claro y el almacén de valores los cifra al guardarlos por clave. El único escritor posterior es el paso 2: cuando sustituye el valor de un campo personalizado de cabecera, la entrada correspondiente pasa a llevar el valor nuevo con confianza nula, y se añade una entrada si el paso 1 no tenía ninguna; una instantánea anterior a esta regla no tiene `extraFields` y se lee como sin valor del paso 1 para ningún campo personalizado. Un valor fijo que el paso 2 sustituye también lleva confianza nula en la instantánea, porque la respuesta de un modelo no es una confianza de OCR.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | El OCR devuelve el campo extra `agencyCode` con valor `MAD01` y confianza 0,42 | `extraFields` contiene `{ name: 'agencyCode', value: 'MAD01', confidence: 0.42 }`, sin redondear |
| 2 | El OCR no devuelve ningún campo extra | `extraFields` es una lista vacía |
| 3 | Un campo extra pertenece a una definición `ENCRYPTED` de la cabecera | No entra en `extraFields`; el almacén de valores sí lo recibe por clave y lo cifra |
| 4 | La extracción no devolvió ningún campo extra | No se leen las definiciones de cabecera: no hay nada que filtrar |
| 5 | Un guardado de revisión corrige un campo personalizado | `extraFields` no cambia: la revisión nunca escribe la instantánea |
| 6 | El paso 2 sustituye un campo personalizado de cabecera que el paso 1 había leído | La entrada lleva el valor nuevo y confianza `null` |
| 7 | El paso 2 sustituye un campo personalizado de cabecera que el paso 1 no leyó | Se añade una entrada con el valor y confianza `null`; si la instantánea no tenía `extraFields`, se crea la lista solo en este caso |
| 8 | Instantánea anterior a esta regla (sin `extraFields`) | Cada campo personalizado cuenta como sin valor del paso 1: para el paso 2 el valor extraído está vacío y no genera discrepancia, y para la decisión del paso 2 no hay confianza que comparar |
| 9 | El paso 2 sustituye un valor fijo de cabecera o de línea | La instantánea toma el valor con confianza `null`; el resto de filas no cambia |
| 10 | El paso 2 rellena un campo personalizado de línea | La instantánea no cambia: el paso 1 nunca leyó campos personalizados de línea |
| 11 | Lectores existentes de `extractedData` (revisión, validación de importes) | Siguen leyendo los mismos valores: `extraFields` es una clave nueva |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:329` — `extraFields` de la instantánea desde el resultado del OCR, sin las claves cifradas; `:105` el tipo y la lectura de una instantánea antigua; `:188` `encryptedFieldKeys`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts:136` — lee las definiciones activas de cabecera solo cuando hay campos extra y pasa al mapeo las claves `ENCRYPTED`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:132` — `persistHeaderValues()`: los valores se guardan por clave en el almacén, `ENCRYPTED` incluidos, que los cifra
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts:319` — `headerStepOne()`: el valor extraído de un campo personalizado sale de `extraFields`; `:363` `applyToSnapshot()`: valor nuevo con confianza nula, entrada nueva o `extraFields` creado si no existía
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts:60` — la instantánea se escribe con la cabecera solo cuando algo se sustituyó y existe instantánea
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts:158` — la baja confianza de un campo personalizado de cabecera sale de `extraFields`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'review flags and extraction snapshot' > 'stores every OCR extra field with its name, value and confidence'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'review flags and extraction snapshot' > 'leaves out the extra fields of an ENCRYPTED definition: the snapshot is plaintext'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'review flags and extraction snapshot' > 'stores an empty extraFields list when the OCR returned none'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService' > 'the extra fields kept in the snapshot' > 'leave out the ones of an ENCRYPTED header definition, so no plaintext of them is stored'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService' > 'the extra fields kept in the snapshot' > 'are all kept when no header definition is ENCRYPTED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService' > 'the extra fields kept in the snapshot' > 'cost no definition read when the OCR found no extra field'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'snapshot' > 'takes a replaced fixed value with a null confidence and leaves the others alone'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'snapshot' > 'does not mutate the snapshot it receives'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'snapshot' > 'updates the entry of a header custom field with a null confidence'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'snapshot' > 'adds an entry for a header custom field step 1 did not read'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'snapshot' > 'creates extraFields on a snapshot written before it existed, only when it adds an entry'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'snapshot' > 'does not touch the snapshot for a line custom value: it never held one'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header custom fields' > 'treats the field as extracted empty when the snapshot has no extraFields'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoWriterService' > 'writes the snapshot only when a value was replaced, and never without a snapshot'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'treats a header custom field read by the OCR as a dictionary field with its own confidence'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'reads a snapshot written before extraFields existed as having none'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — extiende esta regla: la confianza por campo de las filas de la instantánea; la confianza de un campo extra viene del proveedor de OCR y la de un valor que sustituye el paso 2 es nula, como la de los valores que el OCR no leyó.
- **BR-BPP-PURCHASE-INVOICE-HEADER-017** — la instantánea solo la escribe el pipeline; la revisión nunca; el paso 2 es el paso intermedio que la actualiza junto con el campo que corrige.
- **BR-BPP-PURCHASE-INVOICE-HEADER-046** — la conciliación que decide qué valor sustituye y cuál se conserva; la baja confianza de los campos extra puede disparar el paso 2.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — la transacción que crea la factura y escribe la instantánea.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo la respuesta cruda de escritura única; `extraFields` es la copia estructurada de los campos extra.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-PURCHASE-INVOICE-HEADER-068** (Backlog T-391).
Razón: `extraFields` ya no lleva confianza: es una lista de `{ name, value }`. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-031 — La primera pasada se pausa en «Extensión en curso» y se reanuda desde el resultado guardado sin repetir el resolver ni la tabla de identificación (extiende BR-BPP-PURCHASE-INVOICE-HEADER-007)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-19-add-portal-invoice-extraction-step-two/proposal.md (Backlog T-276) |
| Trigger en | business-partner-portal/purchase-invoice-header (primera pasada de la identificación, origen `IDENTIFICATION`; entrada en `EXTENSION_IN_PROGRESS` desde cualquier movimiento) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`: `EXTENSION_IN_PROGRESS` y de vuelta a `EXTRACTED`); business-partner-portal/purchase-invoice-trace (`EXTRACTION_STEP_TWO_REQUESTED`, `EXTRACTION_STEP_TWO_FIELDS_READ`); tools/key-value (modelo y modo por lotes) |

### Enunciado

Cuando el paso 2 hace falta (BR-BPP-PURCHASE-INVOICE-HEADER-026), la primera pasada de la identificación se pausa: en una sola transacción se escribe una traza `EXTRACTION_STEP_TWO_REQUESTED`, que guarda el resultado del resolver, si una regla de identificación asoció el proveedor y los motivos, y la factura pasa de `EXTRACTED` a `EXTENSION_IN_PROGRESS` (categoría `ENTRY`); la pasada se detiene ahí. Tras confirmarse, entrar en `EXTENSION_IN_PROGRESS` encola un único trabajo cuyo contenido es solo el id de la factura, y en cada intento el trabajo reconstruye el documento, la instantánea, la cabecera y las líneas actuales y el perfil efectivo desde datos guardados, nunca desde la memoria de quien lo encoló, y solo actúa mientras la factura siga en `EXTENSION_IN_PROGRESS`. Con el modo por lotes activo, el trabajo espera el resultado difiriéndose a sí mismo sin registrar fallo. Si el paso 2 termina bien, concilia y escribe (BR-BPP-PURCHASE-INVOICE-HEADER-027), mueve la factura de vuelta a `EXTRACTED` con un movimiento automático y reanuda la pasada leyendo la última traza `EXTRACTION_STEP_TWO_REQUESTED`: comprobación de campos obligatorios, tabla de negocio, veredicto, control de duplicados y validación fiscal, sin segundo resolver ni segunda evaluación de la tabla de identificación. Solo la primera pasada puede pausarse; el reprocesado repite únicamente el paso 2 y las demás entradas de la identificación nunca llaman al modelo.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Primera pasada con el paso 2 necesario | Una transacción escribe la traza `EXTRACTION_STEP_TWO_REQUESTED` (con `outcome`, `isSupplierAssociated` y `reasons`) y mueve a `EXTENSION_IN_PROGRESS`; no corren la comprobación de campos obligatorios, las reglas de negocio ni el veredicto (que solo actúa con la factura en `EXTRACTED`) |
| 2 | La transacción de la pausa falla | No queda traza ni movimiento y el error sube a quien llamó |
| 3 | Se confirma la entrada en `EXTENSION_IN_PROGRESS`, por la pausa o por el reprocesado manual | El servicio de estado encola un trabajo con solo el id de la factura y `jobId` `${id}-${instante}`, tras confirmar; un fallo de encolado va a BR-BPP-PURCHASE-INVOICE-HEADER-028 |
| 4 | Un intento del trabajo encuentra la factura fuera de `EXTENSION_IN_PROGRESS` (`EXTRACTED`, `IN_REVIEW` o `EXTENSION_FAILED`) | No hace nada: una persona pudo moverla entretanto |
| 5 | Cada intento | Reconstruye la petición del modelo desde el documento original guardado, `extractedData`, la cabecera y las posiciones actuales, el perfil efectivo y las definiciones de campos personalizados; por cada campo pedido lleva ámbito y código, contexto del diccionario, contexto del perfil, valores admitidos y, para `SELECT` y `MULTISELECT`, los códigos de las opciones activas; las posiciones guardadas van como localizadores y la respuesta se restringe con un esquema JSON |
| 6 | Reprocesado tras editar una línea | La petición lista la línea tal como está guardada ahora |
| 7 | No queda ningún campo que leer al construir el contexto (el perfil cambió mientras tanto) | No se llama al modelo ni se lee el documento: se concilia una respuesta vacía, se escribe la traza de lectura, sin entradas, y se reanuda |
| 8 | Modo por lotes: el lote sigue procesándose | Se guarda la referencia con `job.updateData` y el trabajo se difiere cinco minutos con `moveToDelayed` y `DelayedError`, sin registrar fallo; la factura sigue en `EXTENSION_IN_PROGRESS` |
| 9 | Pasada con una referencia de lote guardada | Primero se consulta el lote, y el contexto (documento, perfil, definiciones, valores actuales) solo se construye cuando hay un resultado completo |
| 10 | El lote termina `errored`, `expired` o `canceled`, o con una respuesta que el mapeador rechaza | Se descarta la referencia antes de relanzar el error, así que el intento siguiente envía una petición nueva (BR-BPP-PURCHASE-INVOICE-HEADER-028) |
| 11 | El modelo y el modo por lotes | Se leen del key-value `businessPartnerPortal.extractionStepTwo.model` y `businessPartnerPortal.extractionStepTwo.batchMode` en cada envío, de modo que un cambio se aplica a la factura siguiente sin reiniciar |
| 12 | El proyecto no tiene paso 2 (adaptador vacío) | Mismos estados y trazas: cada campo pedido se traza `NOT_FOUND` y nada se sustituye |
| 13 | El paso 2 termina bien | Conciliación, escrituras, traza `EXTRACTION_STEP_TWO_FIELDS_READ` y movimiento automático a `EXTRACTED` se confirman en una sola transacción; el movimiento no dispara la identificación, que reanuda el trabajo de forma explícita |
| 14 | Reanudación | Lee la última traza `EXTRACTION_STEP_TWO_REQUESTED` de la factura, reconstruye el `outcome` del resolver y `isSupplierAssociated`, y ejecuta la comprobación de campos obligatorios, la tabla de negocio, el veredicto, los duplicados y la validación fiscal; el veredicto conserva `SUPPLIER_TIN_MISMATCH` aunque la copia ya haya sobrescrito el CIF leído, y recibe `ASSIGNED_BY_RULE` si una regla de identificación asoció el proveedor |
| 15 | La factura no tiene traza `EXTRACTION_STEP_TWO_REQUESTED`, o su detalle no tiene la forma esperada | La reanudación falla de forma visible en lugar de volver a resolver, lo que perdería la discrepancia de CIF (BR-BPP-PURCHASE-INVOICE-HEADER-028 recoge qué pasa con ese fallo) |
| 16 | Identificación con origen distinto de `IDENTIFICATION` (transición manual, forzar duplicada, maestro, liberación por guardado) o guardado manual | Nunca se pausa ni llama al modelo |

### Diagrama de cascada

```
primera pasada (IDENTIFICATION)
resolver ─► tabla de identificación ─► decisión del paso 2 (-026)
                                          │ hace falta
                                          ▼
              UNA transacción: traza EXTRACTION_STEP_TWO_REQUESTED + EXTRACTED ─► EXTENSION_IN_PROGRESS
                                          │ tras confirmar (estado de entrada)
                                          ▼
                                   encola el trabajo { invoiceId }
                                          │
                         ┌────────────────┴───────────────┐
                         ▼ lote pendiente                 ▼ respuesta completa
                  se difiere 5 min (sin fallo)     concilia (-027) + escribe + EXTRACTED
                         │                                │ (una transacción)
                         └──► nuevo intento               ▼
                                                  reanuda desde la traza:
                                                  campos obligatorios (-029) ─► negocio ─► veredicto ─► duplicados ─► fiscal
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:109` — `pauseForStepTwo()`: el movimiento a `EXTENSION_IN_PROGRESS` y la traza `EXTRACTION_STEP_TWO_REQUESTED` en la misma transacción; `:83` la pasada termina tras pausarse
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:102` — `resume()`: segunda mitad desde el resultado guardado; `:169` `readRecordedRequest()` lee la última traza y falla si falta o tiene otra forma (`:185`, `:191`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:110` — `inTransaction`: lo que escribe quien mueve la factura se confirma con el movimiento y, si falla, el movimiento se revierte; `:123` `moveTo()` automático
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:47` — entrar en `EXTENSION_IN_PROGRESS` encola el trabajo (`:54`), tras confirmar la transacción del movimiento
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.ts:46` — `enqueue()`: solo `{ invoiceId }`, `jobId` con el instante (`:53`)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:82` — `process()`: omite la factura que no espera el paso 2 (`:88`), consulta el lote antes de construir el contexto (`:98`), concilia (`:118`), mueve a `EXTRACTED` con el escritor dentro de la transacción (`:130`) y reanuda (`:143`)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:224` — `deferUntilNextPoll()`: guarda la referencia y difiere con `moveToDelayed` y `DelayedError`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.ts:84` — `main()`: documento, instantánea, valores actuales, perfil y definiciones desde datos guardados
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-job.types.ts:6` — el contenido del trabajo: `invoiceId` y, con un lote pendiente, `ref`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.ts:37` — `submit()`: modelo y modo por lotes leídos del key-value en cada envío; `:65` `collect()`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts:25` — petición con el documento, los campos con su contexto y las posiciones, y el esquema JSON de la respuesta
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-empty.service.ts:14` — adaptador vacío: responde completado y sin valores
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:823` — claves de key-value del paso 2 sembradas (umbral nulo y, debajo, modelo y modo por lotes)

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'the first pass pauses when step 2 is needed' > 'moves the invoice to EXTENSION_IN_PROGRESS and runs nothing after the decision'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'the first pass pauses when step 2 is needed' > 'records the resolve outcome, the association and the reasons in the transaction of the move'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'reads the latest REQUESTED trace of the invoice'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'calls neither resolve nor the identification rules, and does not decide again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'runs the required check, the business rules, the verdict, the duplicate check and the tax validation, in that order'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'hands the verdict the recorded mismatch, which a second resolve would have lost'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'hands the verdict the supplier as assigned by a rule when the recorded run associated one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'fails visibly when the invoice has no REQUESTED trace, instead of resolving again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'fails visibly when the recorded detail does not have the expected shape'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'depends on no OCR provider and no model: re-running never repeats the OCR, and only the step 2 job calls the model'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'never decides step 2 for the origin %s, and always runs the required check'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService' > 'in-transaction callback' > 'runs with the transaction of the move, after the port and the state write and before the commit'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService' > 'in-transaction callback' > 'rolls the move back when the callback fails: no commit, no StateEntered, the error reaches the caller'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService' > 'extraction step 2 states' > 'enqueues the step 2 job with the invoice id when EXTENSION_IN_PROGRESS is entered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService' > 'extraction step 2 states' > 'sends no notice while step 2 runs: the invoice is not in review'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoProducerService' > 'enqueues one job carrying only the invoice id, with the instant in the job id'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoProducerService' > 'never puts a colon in the job id: BullMQ forbids it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoProducerService' > 'writes nothing and moves nothing when the enqueue succeeds'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'while the invoice is not waiting for step 2' > 'does nothing when the invoice is in %s: a person may have moved it meanwhile'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a direct answer' > 'builds the request from the persisted context of the invoice and submits it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a direct answer' > 'reconciles the answer, writes it, moves the invoice back to EXTRACTED and resumes the pipeline, in that order'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a direct answer' > 'writes inside the transaction of the move to EXTRACTED, so the writes and the move commit or roll back together'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a direct answer' > 'with the empty adapter traces every field NOT_FOUND, writes no value and resumes'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a direct answer' > 'does not call the model when there is nothing to read, and still resumes the pipeline'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a batch' > 'defers itself when the batch is pending: it keeps the ref and records no failure'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a batch' > 'does not rebuild the context while the batch is pending: it collects first'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a batch' > 'builds the context only once the batch result is completed'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a batch' > 'drops the ref from the job data when collect throws, so the next attempt submits again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a batch' > 'collects with the stored ref on a later pass, without submitting again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a batch' > 'defers again while the batch is still processing'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoContextService' > 'reads the original document from storage with its media type'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoContextService' > 'lists the stored positions as locators, with their amounts as numbers'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoContextService' > 'requests the fields the decision chose, with their contexts'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoContextService' > 'returns the current values and the snapshot the reconciliation compares against'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-empty.service.spec.ts:'BusinessPartnerPortalExtractionStepTwoEmptyService' > 'answers completed with no header value and no line value, whatever it is asked'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.spec.ts:'BusinessPartnerPortalAnthropicExtractionStepTwoService' > 'batch mode' > 'creates one batch and returns pending with the batch id as the opaque ref'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.spec.ts:'BusinessPartnerPortalAnthropicExtractionStepTwoService' > 'collect' > 'returns pending with the same ref while the batch is processing'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.spec.ts:'BusinessPartnerPortalAnthropicExtractionStepTwoService' > 'configuration' > 'reads the model on every submit, so a change applies without a restart'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.spec.ts:'BusinessPartnerPortalAnthropicExtractionStepTwoService' > 'configuration' > 'reads the batch mode on every submit, so a change applies without a restart'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'businessPartnerPortalAnthropicBuildStepTwoRequest' > 'carries the dictionary context, the profile context and the admitted values of a field'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'businessPartnerPortalAnthropicBuildStepTwoRequest' > 'lists the active option codes of a SELECT field and asks for exactly one of them'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'businessPartnerPortalAnthropicBuildStepTwoRequest' > 'lists the active option codes of a MULTISELECT field and asks for a list'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'businessPartnerPortalAnthropicBuildStepTwoRequest' > 'lists the stored positions as locators for the LINE fields'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'businessPartnerPortalAnthropicBuildStepTwoRequest' > 'constrains the answer with the JSON schema through output_config.format'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-cycle.spec.ts:'mover, state-entered and step 2 producer (DI cycle)' > 'resolves, and a failed enqueue moves the invoice to EXTENSION_FAILED through the real mover'`
- `backend/src/@app/business-partner-portal/business-partner-portal-anthropic-sdk-isolation.spec.ts:'business-partner-portal core barrels stay Anthropic-SDK-free' > 'does not pull the SDK when importing the step 2 port barrel with its empty adapter'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — extiende esa regla: la primera pasada (origen `IDENTIFICATION`) puede pausarse y se reanuda desde el resultado guardado; las demás entradas nunca llaman al modelo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — el orden de la identificación en el que se inserta la pausa, y por qué la tabla de identificación se evalúa una sola vez.
- **BR-BPP-PURCHASE-INVOICE-HEADER-033** — extiende esta regla: la reanudación lleva las lecturas del paso 2 de esa ejecución a la evaluación de negocio, la única que ve sus discrepancias.
- **BR-BPP-PURCHASE-INVOICE-HEADER-026** — decide si el paso 2 hace falta y qué campos se piden.
- **BR-BPP-PURCHASE-INVOICE-HEADER-027** — lo que el trabajo concilia y escribe al terminar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-028** — fallos, reintentos, `EXTENSION_FAILED`, reprocesado y reanudación fallida.
- **BR-BPP-PURCHASE-INVOICE-HEADER-029** — la comprobación de campos obligatorios con la que empieza la reanudación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — el resolver, cuyo resultado se guarda en la traza porque no se puede repetir sin perder datos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto, que recibe el resultado guardado y solo actúa con la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — la finalización de la extracción no cambia: entrega una factura limpia en `EXTRACTED` a la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-022** — borrar una factura borra sus trazas, las del paso 2 incluidas; la reanudación depende de que la traza exista.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — la extracción del documento tiene sus propios reintentos; el paso 2 tiene su propia cola.
- **BR-AUTOMATION-STATE-MACHINE-007** — el movimiento a `EXTENSION_IN_PROGRESS` y de vuelta pasan por el puerto de transición.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-046**. Razón breve: ya no hay pausa ni reanudación de la identificación: el paso 2 corre en `EXTENDING` y termina en `EXTRACTED`, desde donde el proceso empieza de cero.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-032 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-025: la identificación evalúa la tabla de identificación, después el paso 2 (solo en la primera pasada) y la comprobación de campos obligatorios, y después la tabla de negocio, que publica un campo por cada campo personalizado de cabecera (`CF_<clave>`) y de línea (`LINE_CF_<clave>`, «alguna línea…») y un campo de discrepancia Sí/No por cada campo del diccionario (una lista con un valor por línea para los campos de línea)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-20-publish-invoice-discrepancies-and-line-fields-to-rules-engine/proposal.md (Backlog T-277); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-025 |
| Trigger en | business-partner-portal/purchase-invoice-header (identificación entre «resolver» y «veredicto», en cualquiera de las entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007; y cada actualización por id y cada guardado de revisión); arranque de la aplicación (registro del vocabulario de la tabla de negocio) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `businessPartnerId`, campos copiados, borrado); business-partner-portal/purchase-invoice-trace (`RULE_ACTION`, `SUPPLIER_DATA_COPIED`); business-partner-portal/legal-entity-contact (aviso `INVOICE_IN_REVIEW` al entrar en revisión); automation/rules-engine (catálogo de la tabla de negocio: sin `ASSOCIATE_TO_SUPPLIER`; campos `CF_<clave>`, `LINE_CF_<clave>` y `DISCREPANCY_*`) |

### Enunciado

La identificación evalúa la factura en el motor de reglas del BC `automation` con un orden fijo que fija el portal y no la prioridad de las reglas (que es por entidad): resolver (BR-BPP-PURCHASE-INVOICE-HEADER-004), tabla de identificación de proveedor, decisión del paso 2 solo en la primera pasada (BR-BPP-PURCHASE-INVOICE-HEADER-026), comprobación de campos obligatorios (BR-BPP-PURCHASE-INVOICE-HEADER-029), tabla de negocio y veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014) con el control de duplicados y la validación fiscal. La tabla de identificación es una entidad propia del motor, sin máquina de estados (no ofrece `MOVE_TO_STATE`), con una única acción `ASSOCIATE_TO_SUPPLIER`, y solo ve campos de la factura, campos del maestro del proveedor y `SUPPLIER_EXISTS`, porque se evalúa antes del paso 2. La tabla de negocio conserva `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y `MOVE_TO_STATE`, no ofrece `ASSOCIATE_TO_SUPPLIER` y, además de los campos compartidos, publica `STATE`, `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY`, un campo `CF_<clave>` por cada definición activa de campo personalizado de la cabecera, un campo de línea `LINE_CF_<clave>` por cada definición activa de la línea (una lista con un valor por posición; la condición se cumple si alguna línea la cumple, BR-AUTOMATION-RULES-ENGINE-018) y un campo de discrepancia `OPTIONS` Sí (`true`) / No (`false`) por cada campo del diccionario de extracción (BR-BPP-EXTRACTION-FIELD-001): un booleano para un campo de cabecera y una lista con un booleano por línea para un campo de línea; cuándo vale `true` lo fija BR-BPP-PURCHASE-INVOICE-HEADER-033. La clave del campo personalizado entra tal cual en el código, sin cambiar mayúsculas, y el vocabulario se construye UNA vez al arrancar desde las mismas fuentes que el diccionario. Cada tabla se evalúa una sola vez por pasada y registra su traza (una fila `RULE_ACTION` por acción ejecutada) en UNA transacción propia: la identificación se confirma antes de que empiece lo siguiente, y el efecto de entrar en el estado final (el aviso de revisión) sale después de confirmar la de negocio, nunca dentro de la acción. Una asociación hecha por la tabla de identificación llega al veredicto como `ASSIGNED_BY_RULE` y sin discrepancia de CIF; un `DELETE` de la tabla de negocio, o una comprobación de campos obligatorios que manda la factura a `IN_REVIEW`, termina la pasada sin veredicto, duplicados ni validación fiscal, y los movimientos y el aviso de bloqueo del veredicto, el control de duplicados y la validación fiscal solo actúan sobre una factura en `EXTRACTED` (decisión de producto: quien configura las reglas responde de sus efectos). Cada actualización por id y cada guardado de revisión ejecutan SOLO las dos evaluaciones, identificación y luego negocio, tras confirmar el guardado y con la cuenta del usuario en la traza, sin paso 2 ni comprobación de campos obligatorios; si el guardado libera una factura `BLOCKED_WITHOUT_SUPPLIER`, corre la identificación completa, que ya incluye cada tabla una vez.

### Casos exhaustivos

| # | Situación | Qué ocurre |
| - | --------- | ---------- |
| 1 | Una regla de identificación con `ASSOCIATE_TO_SUPPLIER` casa antes del veredicto | `businessPartnerId` y datos fiscales copiados (origen `RULES_ENGINE`, BR-BPP-PURCHASE-INVOICE-HEADER-006); el veredicto ve `ASSIGNED_BY_RULE`, sin bloqueo ni aviso de discrepancia de CIF |
| 2 | Ninguna regla de identificación asocia proveedor | El `outcome` del resolver llega al veredicto sin cambios; no hay filas de traza de la identificación |
| 3 | Pasada que no se pausa (cualquier origen) | Orden: resolver, tabla de identificación, (solo con origen `IDENTIFICATION`) decisión del paso 2 sin necesidad, comprobación de campos obligatorios, tabla de negocio, veredicto, control de duplicados y validación fiscal |
| 4 | Primera pasada en la que el paso 2 hace falta | Tras la tabla de identificación se decide y la factura se pausa en `EXTENSION_IN_PROGRESS` (BR-BPP-PURCHASE-INVOICE-HEADER-031): no corren ni la comprobación de campos obligatorios, ni la tabla de negocio, ni el veredicto; al reanudarse, la tabla de identificación no se vuelve a evaluar |
| 5 | Pasada con origen distinto de `IDENTIFICATION` (transición manual, forzar duplicada, maestro, liberación por guardado) | No hay decisión del paso 2 ni llamada al modelo; la comprobación de campos obligatorios y las dos tablas corren igual |
| 6 | Una regla de negocio lee `SUPPLIER_EXISTS` o un campo del proveedor tras una asociación | Ve el proveedor que la identificación acaba de guardar (la identificación se confirma antes de evaluar el negocio) |
| 7 | Una regla de negocio compara un campo personalizado que el paso 2 acaba de escribir | Ve el valor que escribió el paso 2: la reanudación evalúa el negocio con la factura ya guardada |
| 8 | La comprobación de campos obligatorios manda la factura a `IN_REVIEW` | No se evalúa la tabla de negocio ni se ejecuta el veredicto; la asociación ya confirmada por la identificación se conserva |
| 9 | `ASSOCIATE_TO_SUPPLIER` sin socio o con varios con ese `externalId` | La acción falla (traza `RULE_ACTION` con estado fallido); la evaluación de negocio y lo demás siguen |
| 10 | Una regla de negocio con `DELETE` casa | La factura se borra; la pasada termina antes del veredicto, duplicados y validación fiscal; las trazas se borran con ella (BR-BPP-PURCHASE-INVOICE-HEADER-022) y no se escribe ninguna fila `RULE_ACTION` para ella; el borrado solo queda en la auditoría de la cabecera si la llamada la lleva, y la identificación automática no la lleva |
| 11 | Una regla de negocio con `APPROVE` o `MOVE_TO_STATE` casa | La factura cambia de estado y, tras confirmar, entra en su efecto (aviso de revisión si es un estado de revisión). El veredicto escribe igualmente sus trazas y envía el aviso `SUPPLIER_TIN_MISMATCH`, pero ni mueve la factura ni avisa del bloqueo; el control de duplicados y la validación fiscal no actúan sobre ella |
| 12 | Una ejecución completa de la identificación (extracción, transición manual, forzar duplicada, maestro, liberación por guardado), incluida la primera pasada pausada y reanudada | Cada tabla se evalúa exactamente una vez, identificación y luego negocio, cada una en su transacción; lo mismo en la rama de liberación por guardado |
| 13 | Guardado manual (actualización por id o guardado de revisión) de una factura editable que no estaba bloqueada | Se ejecutan solo las dos evaluaciones, identificación y luego negocio, con la cuenta del usuario, tras confirmar el guardado; no hay paso 2, ni comprobación de campos obligatorios, ni veredicto, ni movimiento, ni nueva identificación |
| 14 | Guardado que asigna proveedor a una factura `BLOCKED_WITHOUT_SUPPLIER` | Se mueve a `EXTRACTED` y corre la identificación completa con la cuenta del usuario y origen `RE_IDENTIFICATION`; cada tabla se evalúa una sola vez y no hay evaluación aparte |
| 15 | Guardado sobre una factura enviada o archivada | Se rechaza antes de actualizar; no se evalúa ninguna tabla |
| 16 | Una regla de negocio borra la factura durante un guardado, una transición o «forzar duplicada» | La operación devuelve la factura sin releerla |
| 17 | Falla la evaluación de identificación o la escritura de su traza | Su transacción se revierte y no se decide el paso 2, ni se comprueban los campos obligatorios, ni se evalúa la tabla de negocio, ni se ejecuta el veredicto |
| 18 | Falla la evaluación de negocio o la escritura de su traza | Su transacción se revierte y no sale ningún aviso; la asociación ya confirmada por la identificación se conserva y la evaluación de negocio vuelve a correr en el siguiente guardado o reidentificación |
| 19 | Las acciones de la identificación se registran en la traza | Cada acción ejecutada deja una fila `RULE_ACTION` (con `ruleId`, `ruleName`, `priority` y `actionTypeCode`), igual que las de negocio, con la cuenta de la ejecución; el orden de lectura de la traza es el de inserción, que es el de ejecución entre las dos tablas, y dos filas pueden mostrar la misma prioridad porque esta es por entidad |
| 20 | Se configura una regla de negocio con `ASSOCIATE_TO_SUPPLIER` | No es posible: la tabla de negocio no declara la acción; solo se puede crear en la tabla de identificación (BR-AUTOMATION-RULES-ENGINE-017) |
| 21 | Arranca la aplicación con una base que aún tiene `ASSOCIATE_TO_SUPPLIER` en el catálogo de la tabla de negocio | La migración borra el tipo de acción, sus celdas y columnas de tabla de decisión y sus acciones de regla, limitada a esa entidad; sin filas no borra nada y la fila de la tabla de identificación no se toca; sin ella, el tipo seguiría seleccionable y una regla que lo usara fallaría con `ACTION_TYPE_NOT_REGISTERED` (BR-AUTOMATION-RULES-ENGINE-005) |
| 22 | Una regla de identificación usa `MOVE_TO_STATE` o compara `STATE`, la condición de proveedor y sociedad, un campo personalizado (de cabecera o de línea) o un campo de discrepancia | No es posible: la tabla de identificación no tiene máquina de estados y solo declara campos de la factura, del maestro del proveedor y `SUPPLIER_EXISTS` |
| 23 | El cliente define un campo de cabecera `TEXT`, `NUMBER`, `DATE` o `BOOLEAN` de clave `agencyCode` | Hay un campo comparable `CF_agencyCode` con ese tipo (`DATE` y `BOOLEAN` como `TEXT`; `NUMBER` como número) en la tabla de negocio; ningún campo lleva el id de la definición en su código; la etiqueta es la de `labelI18n` en inglés, si no la primera disponible y si no la `key` |
| 24 | El cliente define un campo de cabecera `SELECT` | Hay un campo comparable `OPTIONS` cuyas opciones son las activas de la definición; el valor guardado es el id de la opción y se compara por su `code` |
| 25 | El cliente define un campo de línea `TEXT`, `NUMBER`, `DATE`, `BOOLEAN` o `SELECT` de clave `locator` | Hay un campo de línea `LINE_CF_locator`, con el mismo mapeo de tipos que la cabecera y la etiqueta con ` (line)` al final; su hecho es una lista con un valor por posición guardada, en orden de `positionNumber`, nulo para una posición sin valor (`SELECT`: el `code` de la opción activa); `LINE_CF_locator EQUALS B2` se cumple si alguna línea vale `B2` |
| 26 | El cliente define un campo `MULTISELECT` o `ENCRYPTED`, de cabecera o de línea | No se registra campo de valor (`CF_` ni `LINE_CF_`); sí se registra su campo de discrepancia, porque está en el diccionario |
| 27 | Dos definiciones activas con claves que solo difieren en mayúsculas (`Locator` y `locator`) | Son dos campos distintos (`LINE_CF_Locator` y `LINE_CF_locator`): la clave nunca se normaliza y el catálogo compara el código distinguiendo mayúsculas (BR-AUTOMATION-RULES-ENGINE-020) |
| 28 | Arranque con los 20 campos FIXED sembrados, una definición activa de cabecera `agencyCode` y una de línea `locator` | Se declaran 22 campos de discrepancia `OPTIONS` Sí (`true`) / No (`false`), entre ellos `DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY` (de línea), `DISCREPANCY_CF_agencyCode` y `DISCREPANCY_LINE_CF_locator` (de línea); etiqueta `Discrepancy: <campo>` o `Discrepancy (line): <campo>`, donde la de un campo FIXED es su código del diccionario |
| 29 | Un campo personalizado tiene una clave igual a un código FIXED | Los prefijos los separan: `DISCREPANCY_CF_<clave>` junto a `DISCREPANCY_<CÓDIGO FIXED>`, y `CF_<clave>` no choca con ningún campo estático |
| 30 | Una regla compara un campo personalizado de cabecera y la factura no tiene valor | El hecho es nulo: `EXISTS` y `NOT_EXISTS` significan lo que dicen; `SUPPLIER_EXISTS` vale `true` con proveedor y nulo sin él por la misma razón |
| 31 | Un campo de discrepancia | Nunca es nulo: `true` o `false` en cabecera; una lista de booleanos, uno por línea, en un campo de línea (lista vacía sin posiciones); cuándo vale `true` lo fija BR-BPP-PURCHASE-INVOICE-HEADER-033 |
| 32 | Ninguna regla usa el campo de discrepancia de un campo que el paso 2 marcó discrepante | No cambia nada: el estado se decide como sin la discrepancia, que solo queda en la traza `EXTRACTION_STEP_TWO_FIELDS_READ` |
| 33 | Se crea una definición (o se añade un campo FIXED a la semilla) con la aplicación ya arrancada | No aparece en las reglas hasta reiniciar: el registrador lista las definiciones UNA vez, al arrancar, y es estático por proceso; tras reiniciar aparecen su campo de valor y su discrepancia sin cambiar código |
| 34 | Arranca la aplicación con reglas guardadas sobre códigos antiguos `CF_<id de la definición>` | Las filas antiguas del catálogo siguen ahí (el registrador nunca borra, BR-AUTOMATION-RULES-ENGINE-020) y una regla que las use informa `FIELD_NOT_REGISTERED` (BR-AUTOMATION-RULES-ENGINE-005); hay que reescribirla sobre `CF_<clave>` |

### Diagrama de cascada

```
arranque ──► definiciones activas de cabecera y de línea + semilla FIXED (una vez por proceso)
   └─► tabla de negocio: compartidos + STATE + condición + CF_<clave> + LINE_CF_<clave> + DISCREPANCY_*

resolver (-004)
   │
   ▼
identificación ── una transacción: ASSOCIATE_TO_SUPPLIER + filas RULE_ACTION ── se confirma
   │ (isSupplierAssociated)
   ▼
decisión del paso 2 (-026, solo origen IDENTIFICATION)
   ├─ hace falta ──► pausa en EXTENSION_IN_PROGRESS (-031) ──► job ──► reanuda aquí con sus lecturas (-033) ┐
   ▼ no hace falta                                                                                          │
comprobación de campos obligatorios (-029) ◄────────────────────────────────────────────────────────────────┘
   ├─ falta alguno ──► IN_REVIEW ──► fin (sin negocio ni veredicto)
   ▼
negocio ───────── una transacción: acciones + filas RULE_ACTION
   │
   ├─ DELETE ejecutado ──► fin (sin veredicto)
   ▼ (tras confirmar) efecto del estado final (aviso de revisión)
veredicto (-014): con asociación, supplier = ASSIGNED_BY_RULE sin discrepancia
   ─► duplicados (-009) ─► validación fiscal (-010)
   (movimientos, aviso de bloqueo, duplicados y validación fiscal: solo con la factura en EXTRACTED)

guardado manual ──► identificación ─► negocio (sin paso 2, sin comprobación, sin veredicto); si libera BLOCKED_WITHOUT_SUPPLIER, pipeline completo
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:78` — `main()`: resolver (`:84`), `identifySupplier()` (`:85`), decisión del paso 2 solo con origen `IDENTIFICATION` (`:90`) y segunda mitad (`:103`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:159` — `runSecondHalf()`: comprobación de campos obligatorios (`:165`), `main()` de negocio (`:171`), fin con `DELETE` (`:176`) y veredicto con `ASSIGNED_BY_RULE` (`:178`), duplicados y validación fiscal
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:91` — `identifySupplier()`: evalúa la tabla de identificación, sin efectos tras confirmar, y devuelve `isSupplierAssociated`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:116` — `main()`: evalúa la tabla de negocio con la factura más `stepTwoFieldReads` (`:129`) y ejecuta tras confirmar el borrado de ficheros, el aviso de estado, la liberación de `HOLD` y el reenvío de PDF
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:191` — `evaluateAndRecord()`: núcleo común, lectura de la factura y evaluación más traza en una transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.ts:65` — registro de la entidad de identificación, sin `stateMachine`, y su acción `ASSOCIATE_TO_SUPPLIER` (`:76`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:100` — `onApplicationBootstrap()`: lee una vez las definiciones activas de cabecera (`:103`) y de línea (`:106`) y registra la entidad una sola vez (`:111`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:117` — `declaration()`: acciones `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y `stateMachine` (`MOVE_TO_STATE`); `:239` `STATE` y la condición de proveedor y sociedad; `:247` los campos derivados del diccionario
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:100` — `fields()`: `CF_<clave>` (`headerValueField()` `:116`), `LINE_CF_<clave>` (`lineValueField()` `:136`, posiciones en orden de `positionNumber` en `readOrderedPositions()` `:166`, mapeo de tipos en `valueField()` `:177`) y una discrepancia Sí/No por campo del diccionario (`discrepancyFields()` `:262`, desde la semilla FIXED y las definiciones)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.ts:18` — `CF_<clave>` y `LINE_CF_<clave>` con la clave tal cual; `:31` código de discrepancia (`DISCREPANCY_<UPPER_SNAKE>`, `DISCREPANCY_LINE_<UPPER_SNAKE>`, `DISCREPANCY_CF_<clave>`, `DISCREPANCY_LINE_CF_<clave>`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.ts:138` — campos compartidos por las dos tablas (campos de la factura, `SUPPLIER_EXISTS` en `:151`, campos del maestro) y lectura del proveedor guardado (`persistedSupplier()` `:182`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:231` — `afterCommit()`: liberación por pipeline completo (`:250`), y en el resto de guardados identificación (`:257`) y luego negocio sin lecturas del paso 2 (`:258`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:74` — cada actualización por id ejecuta `afterCommit()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:165` — cada guardado de revisión ejecuta `afterCommit()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:110` — transición manual: pipeline con la cuenta del usuario y factura movida si una regla la borró
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:99` — «forzar duplicada»: igual que la transición
- `backend/src/database/migrations/drizzle/20261018171544_remove-associate-to-supplier-from-invoice-business-rules/migration.sql` — retira de la tabla de negocio el tipo de acción `ASSOCIATE_TO_SUPPLIER` y sus referencias, hijos primero
- `cliter/automation/rules-engine-field.module.yaml` — `code` admite 128 caracteres, para que quepa `DISCREPANCY_LINE_CF_` más una clave de 64

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'runs resolve, the identification rules, the required check, the business rules, the verdict with the outcome unchanged, the duplicate check and the tax validation, in that order'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'on the first pass with step 2 not needed decides, then runs the same steps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'decides after the identification rules, so the model knows the supplier a rule assigned'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'never decides step 2 for the origin %s, and always runs the required check'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'the first pass pauses when step 2 is needed' > 'moves the invoice to EXTENSION_IN_PROGRESS and runs nothing after the decision'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a required field is missing' > 'stops the pipeline before the business rules'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'calls neither resolve nor the identification rules, and does not decide again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'hands the resolve outcome to the verdict unchanged when no identification rule associated a supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'stops the pipeline when a business DELETE succeeded: no verdict, no duplicate check, no tax validation'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'forwards the account of a user-triggered run to BOTH evaluations and nothing else of the caller context'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'does not run the business rules nor the verdict when the identification evaluation fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'does not run the verdict when the business evaluation fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'never shares the entity type of the invoice state machine'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'binds no state machine, so MOVE_TO_STATE is not offered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'declares exactly ASSOCIATE_TO_SUPPLIER'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'offers exactly the shared field declarations, and neither STATE, the T-136 condition nor custom fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when no supplier has that externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when several suppliers share the externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ordering inside the table' > 'every supplier-dependent condition sees, through the SAME stale item, the supplier an earlier ASSOCIATE_TO_SUPPLIER wrote'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'entity and vocabulary' > 'declares exactly DELETE, APPROVE, FORWARD_PDF and HOLD and opts in to MOVE_TO_STATE through stateMachine, without declaring it (criterion 2)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'reads the active definitions of the HEADER and of the POSITION entity types once each at bootstrap'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'registers the shared fields, STATE, the supplier/legal-entity condition and then the dictionary fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'names no field after a definition id'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'resolves a header custom field from the value store on the item id and the run options, and the line one per position'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'declares CF_<key>, LINE_CF_<key> and 22 discrepancy fields for 20 FIXED rows, one header and one line definition'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'declares a LINE discrepancy field as a line field and a HEADER one as a scalar'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'offers exactly Yes (true) and No (false) as the options of every discrepancy field'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'declares the 20 FIXED discrepancies and nothing else without definitions'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'never names a field after a definition id'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'keeps keys that differ only in case as distinct fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'labels' > 'labels a custom value by its English text, else the first available, else the key'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'labels' > 'labels a discrepancy "Discrepancy: <label>" for the header and "Discrepancy (line): <label>" for a line field'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'header custom value resolvers' > 'resolves the value by key through the value store, on the item id and the run options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'header custom value resolvers' > 'SELECT' > 'resolves the stored option id to its code'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'line custom value resolvers' > 'reads the positions of the invoice ordered by positionNumber with the run options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'line custom value resolvers' > 'resolves one value per position in order, null for a position without value'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'line custom value resolvers' > 'resolves a SELECT per position to the active option code, reading the options once'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts:'businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode' > 'builds the four families'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts:'businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode' > 'keeps a CUSTOM key equal to a FIXED code apart from it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts:'businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode' > 'turns every code of the FIXED seed into a distinct UPPER_SNAKE code'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts:'businessPartnerPortalPurchaseInvoiceCustomValueFieldCode' > 'keeps the key verbatim, so keys that differ only in case are two codes'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with a rule on ANOTHER field' > '(a) does not move the invoice when only a line read is discrepant'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'evaluates the identification entity type and records the trace inside ONE transaction, with the same transaction options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'reports isSupplierAssociated only for a succeeded ASSOCIATE_TO_SUPPLIER'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'hands the result to the recorder with the account of the handler meta, null when the system acted'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'runs no post-commit effect, whatever the result holds: no state notice, hold release, PDF forward, file deletion nor second read'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'commits nothing when recording the trace fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'does not report the association: only the identification evaluation does'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'evaluates and records the trace inside ONE transaction, with the same transaction options (criterion 7)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'after the commit, runs the state-entered effect for the state the invoice ended in when it changed (criterion 2 side effect, D5)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'runs no state-entered effect when recording the trace fails: the transaction rolled back'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService' > 'declares exactly the invoice fields, SUPPLIER_EXISTS and the supplier-master fields, with unique codes'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService' > 'SUPPLIER_EXISTS is null without a persisted supplier and true with one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'releases a BLOCKED_WITHOUT_SUPPLIER invoice that got a supplier: moves it and identifies it, no direct evaluation of either table'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'evaluates the identification table and then the business table, each with the invoice id and the handler meta, on any other save'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'does not evaluate the business table when the identification evaluation fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 're-evaluation of the rules after a manual correction' > 'returns the saved invoice, read before the evaluation, when a rule deleted it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 're-evaluation of the rules after a manual correction' > 'does not evaluate an invoice whose edition the lock rejects'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler' > 'after the commit' > 'only evaluates the two rules tables, identification first: it neither moves the invoice nor identifies it again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler' > 'identification on a manual entry into EXTRACTED' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 'custom field values' > 'saves them in the same transaction as the row, after it, and before the rules re-evaluation'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-025** — derogada por esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-033** — cuándo vale `true` un campo de discrepancia: solo en la primera evaluación de negocio tras un paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-027** — `isDiscrepant` de cada lectura del paso 2, el dato del que sale el hecho de discrepancia.
- **BR-BPP-EXTRACTION-FIELD-001** — el diccionario es la semilla FIXED más las definiciones activas de cabecera y de línea; el vocabulario de discrepancias sale de esas mismas fuentes.
- **BR-BPP-EXTRACTION-FIELD-003** — las filas FIXED se siembran una vez; el registro lee la constante de la semilla, no la tabla.
- **BR-TOOLS-CUSTOM-FIELD-001** — la clave es inmutable, así que un código construido con ella es estable.
- **BR-AUTOMATION-RULES-ENGINE-018** — una condición de línea se cumple si alguna posición la cumple; una lista vacía nunca.
- **BR-AUTOMATION-RULES-ENGINE-020** — el registrador nunca borra: los códigos antiguos `CF_<id>` siguen en el catálogo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-026** — decide si el paso 2 hace falta, solo en la primera pasada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-029** — la comprobación de campos obligatorios que precede a la tabla de negocio en cada pasada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — la pausa de la primera pasada y su reanudación sin repetir el resolver ni la tabla de identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — guarda los valores de cabecera que la tabla de negocio compara, antes de la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — el resolver produce el `outcome` que las dos evaluaciones siguen y que la identificación puede modificar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto consume el `outcome` y solo actúa con la factura en `EXTRACTED`; trata como resuelto el proveedor asignado por una regla de identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia que `ASSOCIATE_TO_SUPPLIER` repite.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las entradas de la identificación y el guardado manual; sus casos 18 y 19 se leen como las dos evaluaciones, cada tabla una vez.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la discrepancia de CIF que una asociación por regla anula.
- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — el control de duplicados solo actúa con la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-021** — el `DELETE` de la tabla de negocio y el borrado del fichero tras confirmar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-022** — una factura borrada no escribe filas `RULE_ACTION`.
- **BR-AUTOMATION-RULES-ENGINE-001** — la evaluación acumulativa es la razón de separar las tablas: una segunda pasada repetiría acciones.
- **BR-AUTOMATION-RULES-ENGINE-005** — un tipo de acción o un campo huérfano falla con `ACTION_TYPE_NOT_REGISTERED` o `FIELD_NOT_REGISTERED`.
- **BR-AUTOMATION-RULES-ENGINE-014** — las prioridades son por entidad; el orden entre las dos tablas lo fija el portal.
- **BR-AUTOMATION-RULES-ENGINE-017** — una regla solo usa tipos de acción de su propia entidad: `ASSOCIATE_TO_SUPPLIER` solo se puede crear en la tabla de identificación.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado de una acción de negocio pasa por el puerto de transición.

---

### Derogación

Derogada el 2026-10-20 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-boolean-type/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-034**. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-BPP-PURCHASE-INVOICE-HEADER-033 — La discrepancia de un campo solo cuenta en la primera evaluación de negocio tras un paso 2; las re-evaluaciones posteriores (guardado manual, transición manual a `EXTRACTED`) no la ven y un paso 2 nuevo la vuelve a levantar (extiende BR-BPP-PURCHASE-INVOICE-HEADER-031)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-20-publish-invoice-discrepancies-and-line-fields-to-rules-engine/proposal.md (Backlog T-277) |
| Trigger en | business-partner-portal/purchase-invoice-header (reanudación de la pasada tras un paso 2, BR-BPP-PURCHASE-INVOICE-HEADER-031; y cualquier otra evaluación de la tabla de negocio) |
| Efecto en  | automation/rules-engine (hechos `DISCREPANCY_*` de la tabla de negocio); business-partner-portal/purchase-invoice-header (`stateId` a través de las reglas que los usan) |

### Enunciado

Un campo de discrepancia de la tabla de negocio (BR-BPP-PURCHASE-INVOICE-HEADER-032) solo ve las lecturas del paso 2 en la evaluación de negocio que corre la reanudación tras ESE paso 2: el trabajo del paso 2 entrega a la reanudación las lecturas de su propia ejecución y ella se las pasa explícitamente a la evaluación de negocio; ninguna otra evaluación las recibe ni las deduce del histórico. En esa evaluación, un campo de cabecera vale `true` si su lectura (mismo ámbito, origen y código) está marcada discrepante (BR-BPP-PURCHASE-INVOICE-HEADER-027) y `false` si no; un campo de línea es una lista con un booleano por posición de la factura, en orden de `positionNumber`, `true` en la posición cuya lectura (casada por posición) es discrepante. En cualquier otra evaluación de negocio (guardado manual, transición manual `IN_REVIEW` → `EXTRACTED` «Aprobar y reprocesar» y cualquier otra entrada con origen `RE_IDENTIFICATION`, o una primera pasada que no necesitó paso 2) toda discrepancia de cabecera vale `false` y toda discrepancia de línea es una lista de `false`, una por posición, de modo que `EQUALS true` nunca se cumple: la transición manual cuenta como revisión de todas las discrepancias aunque el revisor no cambie nada. Un paso 2 nuevo (reprocesado desde `EXTENSION_FAILED`) vuelve a levantar las discrepancias de sus propias lecturas en la evaluación de su reanudación; si la comprobación de campos obligatorios manda la factura reanudada a `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-029), no corre ninguna evaluación de negocio y las discrepancias de esa ejecución no se evalúan.

### Diagrama de cascada

```
trabajo del paso 2 ──► concilia (-027): lecturas con isDiscrepant ──► mueve a EXTRACTED
   │
   ▼ resume(invoiceId, lecturas)                     (-031)
comprobación de campos obligatorios (-029)
   ├─ falta alguno ──► IN_REVIEW ──► fin: las lecturas no se evalúan
   ▼
evaluación de negocio con stepTwoFieldReads = lecturas ──► DISCREPANCY_* = true donde hay discrepancia
   │
   ▼ más tarde
guardado manual / «Aprobar y reprocesar» (IN_REVIEW ─► EXTRACTED) / otra entrada
   └─► evaluación de negocio con stepTwoFieldReads = null ──► todo DISCREPANCY_* = false

reprocesado desde EXTENSION_FAILED ──► paso 2 nuevo ──► su reanudación vuelve a levantar sus discrepancias
```

### Casos exhaustivos

| # | Evaluación de negocio | Lecturas del paso 2 | Resultado |
| - | --------------------- | ------------------- | --------- |
| 1 | La de la reanudación tras un paso 2 | `supplierInvoiceNumber` discrepante | `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` = `true`; una regla `EQUALS true` → `MOVE_TO_STATE IN_REVIEW` mueve la factura a `IN_REVIEW` |
| 2 | La de la reanudación tras un paso 2 | `locator` leído en las posiciones 1 y 2, discrepante solo en la 2 | `DISCREPANCY_LINE_CF_locator` = `[false, true]`; `EQUALS true` se cumple |
| 3 | La de la reanudación tras un paso 2 | `locator` leído en las posiciones 1 y 2, discrepante en ninguna | `[false, false]`; `EQUALS true` no se cumple |
| 4 | La de la reanudación tras un paso 2 | Tres posiciones, discrepante solo la 2 | `DISCREPANCY_LINE_CF_locator EQUALS false` se cumple: las líneas 1 y 3 no son discrepantes (semántica por línea, no «ninguna línea es discrepante») |
| 5 | La de la reanudación tras un paso 2 | El paso 2 no leyó el campo, o la lectura no es discrepante | `false` (cabecera) o `false` en esa posición (línea) |
| 6 | La de la reanudación tras un paso 2 | Lectura discrepante de un campo CUSTOM con el mismo código que un FIXED | Solo vale `true` la discrepancia del campo CUSTOM: ámbito, origen y código deben coincidir |
| 7 | Guardado manual posterior | — (no se pasan) | Toda discrepancia de cabecera `false` y toda de línea una lista de `false`, una por posición |
| 8 | Transición manual `IN_REVIEW` → `EXTRACTED` («Aprobar y reprocesar»), origen `RE_IDENTIFICATION` | — (no se pasan) | Toda discrepancia `false`: la regla de discrepancia no devuelve la factura a `IN_REVIEW`; la transición cuenta como revisión aunque no se cambie ningún campo |
| 9 | Primera pasada en la que el paso 2 no hace falta, u otra entrada (forzar duplicada, maestro, liberación por guardado) | — (no hay paso 2 en esa pasada) | Toda discrepancia `false` |
| 10 | Reanudación tras reprocesar un paso 2 fallido | El paso 2 nuevo vuelve a marcar el campo discrepante | La discrepancia vuelve a valer `true` en la evaluación de esa reanudación |
| 11 | Reanudación en la que falta un campo obligatorio | Cualquiera | La factura va a `IN_REVIEW` antes de la tabla de negocio: no se evalúa ninguna discrepancia de esa ejecución, y la transición manual posterior evalúa sin ellas |
| 12 | Cualquiera, con una factura sin posiciones | Cualquiera | Una discrepancia de línea es `[]` y `EQUALS` no se cumple sobre ella (BR-AUTOMATION-RULES-ENGINE-018) |
| 13 | Cualquiera | — | Un campo de discrepancia nunca es nulo |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:147` — el trabajo del paso 2 reanuda con `reconciliation.entries`, las lecturas de su propia ejecución
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:116` — `resume()`: recibe las lecturas y se las pasa a `runSecondHalf()` (`:121`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:159` — `runSecondHalf()`: la comprobación de campos obligatorios (`:165`) puede terminar antes; la evaluación de negocio lleva las lecturas solo si las hay (`:171`); `main()` (`:103`) nunca pasa lecturas
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:116` — `main()`: el ítem del motor es la factura más `stepTwoFieldReads`, `null` cuando no se pasan (`:129`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:258` — el guardado manual evalúa el negocio sin lecturas
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.ts:32` — hecho de cabecera: `true` con lectura discrepante del mismo ámbito, origen y código; `false` en otro caso y sin lecturas
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.ts:48` — hecho de línea: un booleano por posición, casado por `positionId`; todo `false` sin lecturas
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:262` — `discrepancyFields()`: los resolvers leen `item.stepTwoFieldReads` y, en los de línea, las posiciones de la factura en orden de `positionNumber`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.ts:349` — «Aprobar y reprocesar»: ejecuta la transición manual `IN_REVIEW` → `EXTRACTED` con el id de `EXTRACTED` tomado del historial de la factura

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'BusinessPartnerPortalExtractionStepTwoWorker' > 'a direct answer' > 'reconciles the answer, writes it, moves the invoice back to EXTRACTED and resumes the pipeline, in that order'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'hands the business evaluation the step 2 reads of that run, and only them'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'forwards the account together with the reads'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'a %s pass hands the business evaluation no step 2 reads'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'a first pass that decides step 2 is not needed hands the business evaluation no reads'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a required field is missing' > 'stops the pipeline before the business rules'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'step 2 field reads' > 'main hands the evaluator the invoice plus the step 2 reads it was given'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'step 2 field reads' > 'main without reads hands the evaluator stepTwoFieldReads: null'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'step 2 field reads' > 'identifySupplier hands the evaluator the invoice unchanged, with no reads'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'evaluates the identification table and then the business table, each with the invoice id and the handler meta, on any other save'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts:'businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact' > 'is true when the read of the same scope, origin and code is discrepant'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts:'businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact' > 'is false without reads'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts:'businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact' > 'answers a CUSTOM field only from its CUSTOM read'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts:'businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact' > 'gives one boolean per position, in the order of the positions'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts:'businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact' > 'is all false without reads, still one entry per position'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts:'businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact' > 'is an empty list for an invoice without positions'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'discrepancy resolvers' > 'resolves false for a scalar and one false per position for a line when the item carries no reads'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'discrepancy resolvers' > 'resolves a line discrepancy to one boolean per position, matched by position'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'resolves a discrepancy from the step 2 reads on the item and false without them'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with DISCREPANCY_LINE_CF_locator EQUALS true -> MOVE_TO_STATE IN_REVIEW' > '(b) moves the invoice to IN_REVIEW when line 2 of 3 is discrepant'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with DISCREPANCY_LINE_CF_locator EQUALS true -> MOVE_TO_STATE IN_REVIEW' > '(c) does not move it when no line is discrepant'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with DISCREPANCY_LINE_CF_locator EQUALS true -> MOVE_TO_STATE IN_REVIEW' > '(d) does not move it in a later evaluation without step 2 reads'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true (FIXED header field)' > '(e) moves the invoice to IN_REVIEW when the header read is discrepant'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with DISCREPANCY_SUPPLIER_INVOICE_NUMBER EQUALS true (FIXED header field)' > '(f) does not move it without step 2 reads, the fact being false'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with DISCREPANCY_LINE_CF_locator EQUALS false' > '(g) holds with line 2 of 3 discrepant, because lines 1 and 3 are not (per-line semantics)'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.spec.ts:'PurchaseInvoiceHeaderDetailComponent' > 'Aprobar y reprocesar' > 'is offered for an invoice in IN_REVIEW in read-only mode, and not while editing'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.spec.ts:'PurchaseInvoiceHeaderDetailComponent' > 'Aprobar y reprocesar' > 'transitions to the EXTRACTED id of the history, disables the button while it runs, then shows the re-read invoice and toasts'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.spec.ts:'PurchaseInvoiceHeaderDetailComponent' > 'Aprobar y reprocesar' > 'keeps the invoice, re-enables the button and does not toast when the transition fails'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — extiende esa regla: la reanudación tras el paso 2 lleva además las lecturas de esa ejecución a la evaluación de negocio.
- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — publica los campos de discrepancia cuyo valor fija esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-027** — `isDiscrepant` de la traza es el dato, con su significado intacto (los dos valores existen y difieren).
- **BR-BPP-PURCHASE-INVOICE-HEADER-029** — un campo obligatorio que falta termina la pasada en `IN_REVIEW` antes de la tabla de negocio, así que esa pasada no evalúa discrepancias.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — la entrada manual en `EXTRACTED` repite los pasos con origen `RE_IDENTIFICATION`; «Aprobar y reprocesar» es esa transición.
- **BR-BPP-PURCHASE-INVOICE-HEADER-028** — reprocesar un paso 2 fallido ejecuta un paso 2 nuevo, cuya reanudación vuelve a levantar las discrepancias.
- **BR-AUTOMATION-RULES-ENGINE-018** — una condición de línea se cumple si alguna posición la cumple; una lista vacía nunca.
- **BR-AUTOMATION-RULES-ENGINE-009** — `MOVE_TO_STATE` al estado en el que ya está la factura no escribe nada.
- **BR-AUTOMATION-STATE-MACHINE-003** — la arista manual `IN_REVIEW` → `EXTRACTED` solo la ejecuta una cuenta con uno de sus roles.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-048**. Razón breve: las discrepancias ya no viajan de la reanudación a la evaluación: se leen de la columna `stepTwoDiscrepancies` de la factura.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-034 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-032: la identificación evalúa la tabla de identificación, después el paso 2 (solo en la primera pasada) y la comprobación de campos obligatorios, y después la tabla de negocio, que publica un campo por cada campo personalizado de cabecera (`CF_<clave>`) y de línea (`LINE_CF_<clave>`, «alguna línea…») y un campo de discrepancia `BOOLEAN` por cada campo del diccionario (una lista con un valor por línea para los campos de línea)

| Campo | Valor |
| --- | --- |
| Estado | `derogated` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-10-20-add-rules-engine-boolean-type/proposal.md (Backlog T-298); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-032 |
| Trigger en | business-partner-portal/purchase-invoice-header (identificación entre «resolver» y «veredicto», en cualquiera de las entradas de BR-BPP-PURCHASE-INVOICE-HEADER-007; y cada actualización por id y cada guardado de revisión); arranque de la aplicación (registro del vocabulario de la tabla de negocio) |
| Efecto en | business-partner-portal/purchase-invoice-header (`stateId`, `businessPartnerId`, campos copiados, borrado); business-partner-portal/purchase-invoice-trace (`RULE_ACTION`, `SUPPLIER_DATA_COPIED`); business-partner-portal/legal-entity-contact (aviso `INVOICE_IN_REVIEW` al entrar en revisión); automation/rules-engine (catálogo de la tabla de negocio: sin `ASSOCIATE_TO_SUPPLIER`; campos `CF_<clave>`, `LINE_CF_<clave>` y `DISCREPANCY_*`) |

### Enunciado

La identificación evalúa la factura en el motor de reglas del BC `automation` con un orden fijo que fija el portal y no la prioridad de las reglas (que es por entidad): resolver (BR-BPP-PURCHASE-INVOICE-HEADER-004), tabla de identificación de proveedor, decisión del paso 2 solo en la primera pasada (BR-BPP-PURCHASE-INVOICE-HEADER-026), comprobación de campos obligatorios (BR-BPP-PURCHASE-INVOICE-HEADER-029), tabla de negocio y veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-014) con el control de duplicados y la validación fiscal. La tabla de identificación es una entidad propia del motor, sin máquina de estados (no ofrece `MOVE_TO_STATE`), con una única acción `ASSOCIATE_TO_SUPPLIER`, y solo ve campos de la factura, campos del maestro del proveedor y `SUPPLIER_EXISTS`, porque se evalúa antes del paso 2. La tabla de negocio conserva `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y `MOVE_TO_STATE`, no ofrece `ASSOCIATE_TO_SUPPLIER` y, además de los campos compartidos, publica `STATE`, `SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY`, un campo `CF_<clave>` por cada definición activa de campo personalizado de la cabecera, un campo de línea `LINE_CF_<clave>` por cada definición activa de la línea (una lista con un valor por posición; la condición se cumple si alguna línea la cumple, BR-AUTOMATION-RULES-ENGINE-018), ambos con el tipo de la definición (`TEXT`, `NUMBER`, `BOOLEAN` como `BOOLEAN` sin opciones, `SELECT` como `OPTIONS`; `DATE` como `TEXT`) y un campo de discrepancia `BOOLEAN`, sin opciones, por cada campo del diccionario de extracción (BR-BPP-EXTRACTION-FIELD-001): un booleano para un campo de cabecera y una lista con un booleano por línea para un campo de línea; cuándo vale `true` lo fija BR-BPP-PURCHASE-INVOICE-HEADER-033. Una regla guardada antes con `true` o `false` sobre esos campos da el mismo resultado, porque el evaluador compara la forma textual del hecho. La clave del campo personalizado entra tal cual en el código, sin cambiar mayúsculas, y el vocabulario se construye UNA vez al arrancar desde las mismas fuentes que el diccionario. Cada tabla se evalúa una sola vez por pasada y registra su traza (una fila `RULE_ACTION` por acción ejecutada) en UNA transacción propia: la identificación se confirma antes de que empiece lo siguiente, y el efecto de entrar en el estado final (el aviso de revisión) sale después de confirmar la de negocio, nunca dentro de la acción. Una asociación hecha por la tabla de identificación llega al veredicto como `ASSIGNED_BY_RULE` y sin discrepancia de CIF; un `DELETE` de la tabla de negocio, o una comprobación de campos obligatorios que manda la factura a `IN_REVIEW`, termina la pasada sin veredicto, duplicados ni validación fiscal, y los movimientos y el aviso de bloqueo del veredicto, el control de duplicados y la validación fiscal solo actúan sobre una factura en `EXTRACTED` (decisión de producto: quien configura las reglas responde de sus efectos). Cada actualización por id y cada guardado de revisión ejecutan SOLO las dos evaluaciones, identificación y luego negocio, tras confirmar el guardado y con la cuenta del usuario en la traza, sin paso 2 ni comprobación de campos obligatorios; si el guardado libera una factura `BLOCKED_WITHOUT_SUPPLIER`, corre la identificación completa, que ya incluye cada tabla una vez.

### Casos exhaustivos

| # | Situación | Qué ocurre |
| --- | --- | --- |
| 1 | Una regla de identificación con `ASSOCIATE_TO_SUPPLIER` casa antes del veredicto | `businessPartnerId` y datos fiscales copiados (origen `RULES_ENGINE`, BR-BPP-PURCHASE-INVOICE-HEADER-006); el veredicto ve `ASSIGNED_BY_RULE`, sin bloqueo ni aviso de discrepancia de CIF |
| 2 | Ninguna regla de identificación asocia proveedor | El `outcome` del resolver llega al veredicto sin cambios; no hay filas de traza de la identificación |
| 3 | Pasada que no se pausa (cualquier origen) | Orden: resolver, tabla de identificación, (solo con origen `IDENTIFICATION`) decisión del paso 2 sin necesidad, comprobación de campos obligatorios, tabla de negocio, veredicto, control de duplicados y validación fiscal |
| 4 | Primera pasada en la que el paso 2 hace falta | Tras la tabla de identificación se decide y la factura se pausa en `EXTENSION_IN_PROGRESS` (BR-BPP-PURCHASE-INVOICE-HEADER-031): no corren ni la comprobación de campos obligatorios, ni la tabla de negocio, ni el veredicto; al reanudarse, la tabla de identificación no se vuelve a evaluar |
| 5 | Pasada con origen distinto de `IDENTIFICATION` (transición manual, forzar duplicada, maestro, liberación por guardado) | No hay decisión del paso 2 ni llamada al modelo; la comprobación de campos obligatorios y las dos tablas corren igual |
| 6 | Una regla de negocio lee `SUPPLIER_EXISTS` o un campo del proveedor tras una asociación | Ve el proveedor que la identificación acaba de guardar (la identificación se confirma antes de evaluar el negocio) |
| 7 | Una regla de negocio compara un campo personalizado que el paso 2 acaba de escribir | Ve el valor que escribió el paso 2: la reanudación evalúa el negocio con la factura ya guardada |
| 8 | La comprobación de campos obligatorios manda la factura a `IN_REVIEW` | No se evalúa la tabla de negocio ni se ejecuta el veredicto; la asociación ya confirmada por la identificación se conserva |
| 9 | `ASSOCIATE_TO_SUPPLIER` sin socio o con varios con ese `externalId` | La acción falla (traza `RULE_ACTION` con estado fallido); la evaluación de negocio y lo demás siguen |
| 10 | Una regla de negocio con `DELETE` casa | La factura se borra; la pasada termina antes del veredicto, duplicados y validación fiscal; las trazas se borran con ella (BR-BPP-PURCHASE-INVOICE-HEADER-022) y no se escribe ninguna fila `RULE_ACTION` para ella; el borrado solo queda en la auditoría de la cabecera si la llamada la lleva, y la identificación automática no la lleva |
| 11 | Una regla de negocio con `APPROVE` o `MOVE_TO_STATE` casa | La factura cambia de estado y, tras confirmar, entra en su efecto (aviso de revisión si es un estado de revisión). El veredicto escribe igualmente sus trazas y envía el aviso `SUPPLIER_TIN_MISMATCH`, pero ni mueve la factura ni avisa del bloqueo; el control de duplicados y la validación fiscal no actúan sobre ella |
| 12 | Una ejecución completa de la identificación (extracción, transición manual, forzar duplicada, maestro, liberación por guardado), incluida la primera pasada pausada y reanudada | Cada tabla se evalúa exactamente una vez, identificación y luego negocio, cada una en su transacción; lo mismo en la rama de liberación por guardado |
| 13 | Guardado manual (actualización por id o guardado de revisión) de una factura editable que no estaba bloqueada | Se ejecutan solo las dos evaluaciones, identificación y luego negocio, con la cuenta del usuario, tras confirmar el guardado; no hay paso 2, ni comprobación de campos obligatorios, ni veredicto, ni movimiento, ni nueva identificación |
| 14 | Guardado que asigna proveedor a una factura `BLOCKED_WITHOUT_SUPPLIER` | Se mueve a `EXTRACTED` y corre la identificación completa con la cuenta del usuario y origen `RE_IDENTIFICATION`; cada tabla se evalúa una sola vez y no hay evaluación aparte |
| 15 | Guardado sobre una factura enviada o archivada | Se rechaza antes de actualizar; no se evalúa ninguna tabla |
| 16 | Una regla de negocio borra la factura durante un guardado, una transición o «forzar duplicada» | La operación devuelve la factura sin releerla |
| 17 | Falla la evaluación de identificación o la escritura de su traza | Su transacción se revierte y no se decide el paso 2, ni se comprueban los campos obligatorios, ni se evalúa la tabla de negocio, ni se ejecuta el veredicto |
| 18 | Falla la evaluación de negocio o la escritura de su traza | Su transacción se revierte y no sale ningún aviso; la asociación ya confirmada por la identificación se conserva y la evaluación de negocio vuelve a correr en el siguiente guardado o reidentificación |
| 19 | Las acciones de la identificación se registran en la traza | Cada acción ejecutada deja una fila `RULE_ACTION` (con `ruleId`, `ruleName`, `priority` y `actionTypeCode`), igual que las de negocio, con la cuenta de la ejecución; el orden de lectura de la traza es el de inserción, que es el de ejecución entre las dos tablas, y dos filas pueden mostrar la misma prioridad porque esta es por entidad |
| 20 | Se configura una regla de negocio con `ASSOCIATE_TO_SUPPLIER` | No es posible: la tabla de negocio no declara la acción; solo se puede crear en la tabla de identificación (BR-AUTOMATION-RULES-ENGINE-017) |
| 21 | Arranca la aplicación con una base que aún tiene `ASSOCIATE_TO_SUPPLIER` en el catálogo de la tabla de negocio | La migración borra el tipo de acción, sus celdas y columnas de tabla de decisión y sus acciones de regla, limitada a esa entidad; sin filas no borra nada y la fila de la tabla de identificación no se toca; sin ella, el tipo seguiría seleccionable y una regla que lo usara fallaría con `ACTION_TYPE_NOT_REGISTERED` (BR-AUTOMATION-RULES-ENGINE-005) |
| 22 | Una regla de identificación usa `MOVE_TO_STATE` o compara `STATE`, la condición de proveedor y sociedad, un campo personalizado (de cabecera o de línea) o un campo de discrepancia | No es posible: la tabla de identificación no tiene máquina de estados y solo declara campos de la factura, del maestro del proveedor y `SUPPLIER_EXISTS` |
| 23 | El cliente define un campo de cabecera `TEXT`, `NUMBER`, `DATE` o `BOOLEAN` de clave `agencyCode` | Hay un campo comparable `CF_agencyCode` con ese tipo en la tabla de negocio (`TEXT` y `NUMBER` con el suyo; `BOOLEAN` como campo `BOOLEAN`, sin opciones; `DATE` como `TEXT`); ningún campo lleva el id de la definición en su código; la etiqueta es la de `labelI18n` en inglés, si no la primera disponible y si no la `key` |
| 24 | El cliente define un campo de cabecera `SELECT` | Hay un campo comparable `OPTIONS` cuyas opciones son las activas de la definición; el valor guardado es el id de la opción y se compara por su `code` |
| 25 | El cliente define un campo de línea `TEXT`, `NUMBER`, `DATE`, `BOOLEAN` o `SELECT` de clave `locator` | Hay un campo de línea `LINE_CF_locator`, con el mismo mapeo de tipos que la cabecera (`BOOLEAN` como `BOOLEAN`, `DATE` como `TEXT`) y la etiqueta con ` (line)` al final; su hecho es una lista con un valor por posición guardada, en orden de `positionNumber`, nulo para una posición sin valor (`SELECT`: el `code` de la opción activa); `LINE_CF_locator EQUALS B2` se cumple si alguna línea vale `B2` |
| 26 | El cliente define un campo `MULTISELECT` o `ENCRYPTED`, de cabecera o de línea | No se registra campo de valor (`CF_` ni `LINE_CF_`); sí se registra su campo de discrepancia, porque está en el diccionario |
| 27 | Dos definiciones activas con claves que solo difieren en mayúsculas (`Locator` y `locator`) | Son dos campos distintos (`LINE_CF_Locator` y `LINE_CF_locator`): la clave nunca se normaliza y el catálogo compara el código distinguiendo mayúsculas (BR-AUTOMATION-RULES-ENGINE-024) |
| 28 | Arranque con los 21 campos FIXED sembrados, una definición activa de cabecera `agencyCode` y una de línea `locator` | Se declaran 23 campos de discrepancia `BOOLEAN` sin opciones, entre ellos `DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY` (de línea), `DISCREPANCY_CF_agencyCode` y `DISCREPANCY_LINE_CF_locator` (de línea); etiqueta `Discrepancy: <campo>` o `Discrepancy (line): <campo>`, donde la de un campo FIXED es su código del diccionario |
| 29 | Un campo personalizado tiene una clave igual a un código FIXED | Los prefijos los separan: `DISCREPANCY_CF_<clave>` junto a `DISCREPANCY_<CÓDIGO FIXED>`, y `CF_<clave>` no choca con ningún campo estático |
| 30 | Una regla compara un campo personalizado de cabecera y la factura no tiene valor | El hecho es nulo: `EXISTS` y `NOT_EXISTS` significan lo que dicen; `SUPPLIER_EXISTS` vale `true` con proveedor y nulo sin él por la misma razón |
| 31 | Un campo de discrepancia | Nunca es nulo: `true` o `false` en cabecera; una lista de booleanos, uno por línea, en un campo de línea (lista vacía sin posiciones); cuándo vale `true` lo fija BR-BPP-PURCHASE-INVOICE-HEADER-033 |
| 32 | Una regla guardada antes de este cambio compara un campo personalizado `BOOLEAN` (`CF_<clave> EQUALS true` o `false`) o un campo de discrepancia (`DISCREPANCY_<campo> EQUALS true` o `false`) | Da el mismo resultado que con el tipo anterior: el evaluador compara la forma textual del hecho, `true` es igual a `'true'`; un campo personalizado sin valor sigue siendo nulo y no es igual a ninguno de los dos |
| 33 | Una regla compara un campo `BOOLEAN` (personalizado o de discrepancia) con un operador que no lo admite (`IN`, `EXISTS`...) | No se puede guardar: solo `EQUALS` y `NOT_EQUALS` declaran `BOOLEAN` (BR-AUTOMATION-RULES-ENGINE-026) |
| 34 | Ninguna regla usa el campo de discrepancia de un campo que el paso 2 marcó discrepante | No cambia nada: el estado se decide como sin la discrepancia, que solo queda en la traza `EXTRACTION_STEP_TWO_FIELDS_READ` |
| 35 | Se crea una definición (o se añade un campo FIXED a la semilla) con la aplicación ya arrancada | No aparece en las reglas hasta reiniciar: el registrador lista las definiciones UNA vez, al arrancar, y es estático por proceso; tras reiniciar aparecen su campo de valor y su discrepancia sin cambiar código |
| 36 | Arranca la aplicación con reglas guardadas sobre códigos antiguos `CF_<id de la definición>` | Las filas antiguas del catálogo siguen ahí (el registrador nunca borra, BR-AUTOMATION-RULES-ENGINE-024) y una regla que las use informa `FIELD_NOT_REGISTERED` (BR-AUTOMATION-RULES-ENGINE-005); hay que reescribirla sobre `CF_<clave>` |

### Diagrama de cascada

```
arranque ──► definiciones activas de cabecera y de línea + semilla FIXED (una vez por proceso)
   └─► tabla de negocio: compartidos + STATE + condición + CF_<clave> + LINE_CF_<clave> + DISCREPANCY_*

resolver (-004)
   │
   ▼
identificación ── una transacción: ASSOCIATE_TO_SUPPLIER + filas RULE_ACTION ── se confirma
   │ (isSupplierAssociated)
   ▼
decisión del paso 2 (-026, solo origen IDENTIFICATION)
   ├─ hace falta ──► pausa en EXTENSION_IN_PROGRESS (-031) ──► job ──► reanuda aquí con sus lecturas (-033) ┐
   ▼ no hace falta                                                                                          │
comprobación de campos obligatorios (-029) ◄────────────────────────────────────────────────────────────────┘
   ├─ falta alguno ──► IN_REVIEW ──► fin (sin negocio ni veredicto)
   ▼
negocio ───────── una transacción: acciones + filas RULE_ACTION
   │
   ├─ DELETE ejecutado ──► fin (sin veredicto)
   ▼ (tras confirmar) efecto del estado final (aviso de revisión)
veredicto (-014): con asociación, supplier = ASSIGNED_BY_RULE sin discrepancia
   ─► duplicados (-009) ─► validación fiscal (-010)
   (movimientos, aviso de bloqueo, duplicados y validación fiscal: solo con la factura en EXTRACTED)

guardado manual ──► identificación ─► negocio (sin paso 2, sin comprobación, sin veredicto); si libera BLOCKED_WITHOUT_SUPPLIER, pipeline completo
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:78` — `main()`: resolver (`:84`), `identifySupplier()` (`:85`), decisión del paso 2 solo con origen `IDENTIFICATION` (`:90`) y segunda mitad (`:103`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:159` — `runSecondHalf()`: comprobación de campos obligatorios (`:165`), `main()` de negocio (`:171`), fin con `DELETE` (`:176`) y veredicto con `ASSIGNED_BY_RULE` (`:178`), duplicados y validación fiscal
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:91` — `identifySupplier()`: evalúa la tabla de identificación, sin efectos tras confirmar, y devuelve `isSupplierAssociated`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:116` — `main()`: evalúa la tabla de negocio con la factura más `stepTwoFieldReads` (`:129`) y ejecuta tras confirmar el borrado de ficheros, el aviso de estado, la liberación de `HOLD` y el reenvío de PDF
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:191` — `evaluateAndRecord()`: núcleo común, lectura de la factura y evaluación más traza en una transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.ts:65` — registro de la entidad de identificación, sin `stateMachine`, y su acción `ASSOCIATE_TO_SUPPLIER` (`:76`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:100` — `onApplicationBootstrap()`: lee una vez las definiciones activas de cabecera (`:103`) y de línea (`:106`) y registra la entidad una sola vez (`:111`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:117` — `declaration()`: acciones `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` y `stateMachine` (`MOVE_TO_STATE`); `:239` `STATE` y la condición de proveedor y sociedad; `:247` los campos derivados del diccionario
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:84` — `fields()`: `CF_<clave>` (`headerValueField()` `:103`), `LINE_CF_<clave>` (`lineValueField()` `:123`, posiciones en orden de `positionNumber` en `readOrderedPositions()` `:153`, mapeo de tipos en `valueField()` `:164`: `TEXT` y `DATE` como `TEXT` `:174-176`, `BOOLEAN` como `BOOLEAN` sin opciones `:177-178`, `NUMBER`, `SELECT` como `OPTIONS`) y un campo de discrepancia `BOOLEAN` sin opciones por campo del diccionario (`discrepancyFields()` `:250`, `valueType: 'BOOLEAN'` en `:274`, desde la semilla FIXED y las definiciones)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.ts:18` — `CF_<clave>` y `LINE_CF_<clave>` con la clave tal cual; `:31` código de discrepancia (`DISCREPANCY_<UPPER_SNAKE>`, `DISCREPANCY_LINE_<UPPER_SNAKE>`, `DISCREPANCY_CF_<clave>`, `DISCREPANCY_LINE_CF_<clave>`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.ts:144` — campos compartidos por las dos tablas (campos de la factura, `SUPPLIER_EXISTS` en `:157`, campos del maestro) y lectura del proveedor guardado (`persistedSupplier()` `:188`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:231` — `afterCommit()`: liberación por pipeline completo (`:250`), y en el resto de guardados identificación (`:257`) y luego negocio sin lecturas del paso 2 (`:258`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:74` — cada actualización por id ejecuta `afterCommit()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:165` — cada guardado de revisión ejecuta `afterCommit()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:110` — transición manual: pipeline con la cuenta del usuario y factura movida si una regla la borró
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:99` — «forzar duplicada»: igual que la transición
- `backend/src/database/migrations/drizzle/20261018171544_remove-associate-to-supplier-from-invoice-business-rules/migration.sql` — retira de la tabla de negocio el tipo de acción `ASSOCIATE_TO_SUPPLIER` y sus referencias, hijos primero
- `cliter/automation/rules-engine-field.module.yaml` — `code` admite 128 caracteres, para que quepa `DISCREPANCY_LINE_CF_` más una clave de 64

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'runs resolve, the identification rules, the required check, the business rules, the verdict with the outcome unchanged, the duplicate check and the tax validation, in that order'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'on the first pass with step 2 not needed decides, then runs the same steps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'decides after the identification rules, so the model knows the supplier a rule assigned'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a pass that does not pause' > 'never decides step 2 for the origin %s, and always runs the required check'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'the first pass pauses when step 2 is needed' > 'moves the invoice to EXTENSION_IN_PROGRESS and runs nothing after the decision'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'a required field is missing' > 'stops the pipeline before the business rules'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'resume' > 'calls neither resolve nor the identification rules, and does not decide again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'hands the resolve outcome to the verdict unchanged when no identification rule associated a supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'stops the pipeline when a business DELETE succeeded: no verdict, no duplicate check, no tax validation'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'forwards the account of a user-triggered run to BOTH evaluations and nothing else of the caller context'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'does not run the business rules nor the verdict when the identification evaluation fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceIdentificationService' > 'rules-engine evaluation between resolve and verdict' > 'does not run the verdict when the business evaluation fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'never shares the entity type of the invoice state machine'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'binds no state machine, so MOVE_TO_STATE is not offered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'declares exactly ASSOCIATE_TO_SUPPLIER'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'entity and vocabulary' > 'offers exactly the shared field declarations, and neither STATE, the T-136 condition nor custom fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when no supplier has that externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ASSOCIATE_TO_SUPPLIER' > 'fails with a clear error when several suppliers share the externalId, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration' > 'ordering inside the table' > 'every supplier-dependent condition sees, through the SAME stale item, the supplier an earlier ASSOCIATE_TO_SUPPLIER wrote'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'entity and vocabulary' > 'declares exactly DELETE, APPROVE, FORWARD_PDF and HOLD and opts in to MOVE_TO_STATE through stateMachine, without declaring it (criterion 2)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'reads the active definitions of the HEADER and of the POSITION entity types once each at bootstrap'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'registers the shared fields, STATE, the supplier/legal-entity condition and then the dictionary fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'names no field after a definition id'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration' > 'dictionary-derived fields' > 'resolves a header custom field from the value store on the item id and the run options, and the line one per position'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'declares CF_<key>, LINE_CF_<key> and 23 discrepancy fields for 21 FIXED rows, one header and one line definition'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'declares a LINE discrepancy field as a line field and a HEADER one as a scalar'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'declares every discrepancy field, header and line, as BOOLEAN without options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'declares a BOOLEAN custom field, header and line, without options and keeps DATE as TEXT'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'maps a %s definition to a %s value field, header and line'` (`it.each`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'declares the 21 FIXED discrepancies and nothing else without definitions'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'never names a field after a definition id'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'the declared vocabulary' > 'keeps keys that differ only in case as distinct fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'labels' > 'labels a custom value by its English text, else the first available, else the key'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'labels' > 'labels a discrepancy "Discrepancy: <label>" for the header and "Discrepancy (line): <label>" for a line field'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'header custom value resolvers' > 'resolves the value by key through the value store, on the item id and the run options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'header custom value resolvers' > 'SELECT' > 'resolves the stored option id to its code'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'line custom value resolvers' > 'reads the positions of the invoice ordered by positionNumber with the run options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'line custom value resolvers' > 'resolves one value per position in order, null for a position without value'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'line custom value resolvers' > 'resolves a SELECT per position to the active option code, reading the options once'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts:'businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode' > 'builds the four families'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts:'businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode' > 'keeps a CUSTOM key equal to a FIXED code apart from it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts:'businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode' > 'turns every code of the FIXED seed into a distinct UPPER_SNAKE code'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts:'businessPartnerPortalPurchaseInvoiceCustomValueFieldCode' > 'keeps the key verbatim, so keys that differ only in case are two codes'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with a rule on ANOTHER field' > '(a) does not move the invoice when only a line read is discrepant'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'evaluates the identification entity type and records the trace inside ONE transaction, with the same transaction options'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'reports isSupplierAssociated only for a succeeded ASSOCIATE_TO_SUPPLIER'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'hands the result to the recorder with the account of the handler meta, null when the system acted'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'runs no post-commit effect, whatever the result holds: no state notice, hold release, PDF forward, file deletion nor second read'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'identifySupplier()' > 'commits nothing when recording the trace fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'does not report the association: only the identification evaluation does'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'evaluates and records the trace inside ONE transaction, with the same transaction options (criterion 7)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'after the commit, runs the state-entered effect for the state the invoice ended in when it changed (criterion 2 side effect, D5)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService' > 'runs no state-entered effect when recording the trace fails: the transaction rolled back'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService' > 'declares exactly the invoice fields, SUPPLIER_EXISTS and the supplier-master fields, with unique codes'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService' > 'SUPPLIER_EXISTS is null without a persisted supplier and true with one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'releases a BLOCKED_WITHOUT_SUPPLIER invoice that got a supplier: moves it and identifies it, no direct evaluation of either table'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'evaluates the identification table and then the business table, each with the invoice id and the handler meta, on any other save'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderEditionService' > 'afterCommit' > 'does not evaluate the business table when the identification evaluation fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 're-evaluation of the rules after a manual correction' > 'returns the saved invoice, read before the evaluation, when a rule deleted it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 're-evaluation of the rules after a manual correction' > 'does not evaluate an invoice whose edition the lock rejects'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler' > 'after the commit' > 'only evaluates the two rules tables, identification first: it neither moves the invoice nor identifies it again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler' > 'identification on a manual entry into EXTRACTED' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler' > 'returns the invoice as moved, without re-reading it, when a rule deleted it during the identification'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler — outgoing payment method' > 'custom field values' > 'saves them in the same transaction as the row, after it, and before the rules re-evaluation'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService' > 'rules stored on the former TEXT and OPTIONS fields keep their result'` — dos tests: `CF_<key> EQUALS true` / `false` para un booleano guardado y para ningún valor, y `DISCREPANCY_<field> EQUALS true` / `false` para una discrepancia de cabecera

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-032** — derogada por esta regla: publicaba los campos personalizados `BOOLEAN` como `TEXT` y los de discrepancia como `OPTIONS` Sí/No.
- **BR-BPP-PURCHASE-INVOICE-HEADER-033** — cuándo vale `true` un campo de discrepancia: solo en la primera evaluación de negocio tras un paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-027** — `isDiscrepant` de cada lectura del paso 2, el dato del que sale el hecho de discrepancia.
- **BR-BPP-EXTRACTION-FIELD-001** — el diccionario es la semilla FIXED más las definiciones activas de cabecera y de línea; el vocabulario de discrepancias sale de esas mismas fuentes.
- **BR-BPP-EXTRACTION-FIELD-003** — las filas FIXED se siembran una vez; el registro lee la constante de la semilla, no la tabla.
- **BR-TOOLS-CUSTOM-FIELD-001** — la clave es inmutable, así que un código construido con ella es estable.
- **BR-AUTOMATION-RULES-ENGINE-018** — una condición de línea se cumple si alguna posición la cumple; una lista vacía nunca.
- **BR-AUTOMATION-RULES-ENGINE-024** — el registrador nunca borra: los códigos antiguos `CF_<id>` siguen en el catálogo, y reescribe el `valueType` de un campo cuyo tipo cambia (`TEXT` u `OPTIONS` a `BOOLEAN`).
- **BR-BPP-PURCHASE-INVOICE-HEADER-026** — decide si el paso 2 hace falta, solo en la primera pasada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-029** — la comprobación de campos obligatorios que precede a la tabla de negocio en cada pasada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — la pausa de la primera pasada y su reanudación sin repetir el resolver ni la tabla de identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — guarda los valores de cabecera que la tabla de negocio compara, antes de la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — el resolver produce el `outcome` que las dos evaluaciones siguen y que la identificación puede modificar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — el veredicto consume el `outcome` y solo actúa con la factura en `EXTRACTED`; trata como resuelto el proveedor asignado por una regla de identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia que `ASSOCIATE_TO_SUPPLIER` repite.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las entradas de la identificación y el guardado manual; sus casos 18 y 19 se leen como las dos evaluaciones, cada tabla una vez.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la discrepancia de CIF que una asociación por regla anula.
- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — el control de duplicados solo actúa con la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-021** — el `DELETE` de la tabla de negocio y el borrado del fichero tras confirmar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-022** — una factura borrada no escribe filas `RULE_ACTION`.
- **BR-AUTOMATION-RULES-ENGINE-001** — la evaluación acumulativa es la razón de separar las tablas: una segunda pasada repetiría acciones.
- **BR-AUTOMATION-RULES-ENGINE-005** — un tipo de acción o un campo huérfano falla con `ACTION_TYPE_NOT_REGISTERED` o `FIELD_NOT_REGISTERED`.
- **BR-AUTOMATION-RULES-ENGINE-014** — las prioridades son por entidad; el orden entre las dos tablas lo fija el portal.
- **BR-AUTOMATION-RULES-ENGINE-017** — una regla solo usa tipos de acción de su propia entidad: `ASSOCIATE_TO_SUPPLIER` solo se puede crear en la tabla de identificación.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado de una acción de negocio pasa por el puerto de transición.
- **BR-AUTOMATION-RULES-ENGINE-025** — un valor de condición sobre un campo `BOOLEAN` solo puede ser `true` o `false`.
- **BR-AUTOMATION-RULES-ENGINE-026** — un campo `BOOLEAN` solo admite los operadores que lo declaran (`EQUALS`, `NOT_EQUALS`).

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-049** y **BR-BPP-PURCHASE-INVOICE-HEADER-040**. Razón breve: la tabla de negocio solo corre en `PROCESSING` sin issues y no ofrece `MOVE_TO_STATE` ni `STATE`; la tabla de identificación corre dentro de la identificación.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-035 — Una factura que entra en un estado de categoría `READY_TO_SEND` se encola para su envío, una factura por llamada, y el envío solo se hace mientras la factura sigue en esa categoría, de modo que repetir el job no la envía dos veces

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `derogated`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | openspec/changes/archive/2026-10-21-send-purchase-invoices-to-acme-btp/proposal.md (Backlog T-159) |
| Trigger en | business-partner-portal/purchase-invoice-header (entrada en cualquier estado de categoría `READY_TO_SEND`, desde cualquier movimiento: pipeline, liberación de retención, motor de reglas, transición manual) |
| Efecto en  | business-partner-portal/purchase-invoice-header (cola `business-partner-portal-purchase-invoice-send`; la factura solo cambia de estado si el envío se confirma, BR-BPP-PURCHASE-INVOICE-HEADER-036) |

### Enunciado

Tras confirmarse la transacción que mueve la factura a un estado cuya categoría es `READY_TO_SEND` (la categoría, no un código de estado, porque un cliente puede configurar varios), el servicio de estado encola un único trabajo de envío cuyo contenido es solo el id de la factura. Cada trabajo envía una factura en una llamada al adaptador, y en cada intento comprueba que el estado guardado siga siendo de categoría `READY_TO_SEND` y reconstruye la instantánea desde datos guardados; si la factura ya no está en esa categoría, termina sin llamar al adaptador y sin escribir nada. El `jobId` es `send-<invoiceId>`: encolar de nuevo mientras el trabajo está vivo se absorbe, y un trabajo terminado (`completed` o `failed`) de una entrada anterior se elimina antes de añadir, para que el reintento manual desde `SEND_ERROR` no lo ignore.

### Diagrama de cascada

```
entrada en estado de categoría READY_TO_SEND (tras confirmar la transacción del movimiento)
  │
  ▼
servicio de estado: ¿categoría READY_TO_SEND?  ── no ──► no encola
  │ sí
  ▼
productor: jobId `send-<id>`; si existe uno terminado, se elimina; si está vivo, se absorbe
  │
  ▼
trabajo (cada intento): ¿estado guardado de categoría READY_TO_SEND?  ── no ──► termina sin llamar ni escribir
  │ sí
  ▼
instantánea reconstruida ─► un único `send()` al puerto ─► BR-BPP-PURCHASE-INVOICE-HEADER-036 (éxito) / -037 (fallo)
```

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | La factura entra en `READY_TO_SEND` (estado sembrado) | Tras confirmar la transacción, se encola un trabajo `{ invoiceId }` con `jobId` `send-<id>` |
| 2 | La factura entra en un estado configurado por el cliente cuya categoría es `READY_TO_SEND` | Se encola igual: el disparador es la categoría |
| 3 | La factura entra en `EXTRACTED`, `IN_REVIEW`, `HELD`, `SENT_TO_SAP`, `SEND_ERROR` o `EXTENSION_IN_PROGRESS` | No se encola ningún envío |
| 4 | La factura entra en `READY_TO_SEND` sin sociedad (`legalEntityId` nulo) | Se encola igual; el envío falla de forma visible (BR-BPP-PURCHASE-INVOICE-HEADER-037) |
| 5 | Se encola dos veces mientras el trabajo está `waiting`, `active`, `delayed`, `waiting-children` o `prioritized` | El segundo encolado se absorbe: el adaptador se llama una vez |
| 6 | Existe un trabajo con ese `jobId` ya `completed` o `failed` (entrada anterior terminada) | Se elimina antes de añadir; el nuevo trabajo se ejecuta aunque el anterior siga retenido |
| 7 | El trabajo corre y el estado guardado ya no es de categoría `READY_TO_SEND` (`REVIEW`, `SENT`, `ERROR`, `ARCHIVED`, `WAITING`) | No llama al adaptador, no escribe, no mueve y no emite el evento |
| 8 | Un trabajo se repite tras un envío confirmado (la factura está en `SENT_TO_SAP`) | No llama al adaptador; `externalId` y la traza no cambian |
| 9 | Cada intento | Reconstruye la instantánea desde datos guardados: un reintento tras un reinicio envía lo que hay guardado ahora |
| 10 | El encolado falla (cola no disponible) | El productor no lanza: traza `SEND_FAILED` de tipo `ENQUEUE` y la factura pasa a `SEND_ERROR` (BR-BPP-PURCHASE-INVOICE-HEADER-037) |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:66` — entrar en un estado de categoría `READY_TO_SEND` encola el envío (`:69`), tras confirmar la transacción del movimiento y antes de comprobar la sociedad
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:119` — `main()` llama al servicio de estado después de la transacción
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.ts:53` — `enqueue()`: `jobId` `send-<id>` (`:54`), elimina un trabajo terminado (`:57-61`), contenido solo `{ invoiceId }` (`:63-67`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:75` — `process()`: omite la factura que ya no es de categoría `READY_TO_SEND` (`:79`), un único `send` por intento (`:84`); `:204` `isReady()` lee la categoría del estado guardado
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:167` — `sendOnce()`: reconstruye la instantánea y llama al puerto
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-job.types.ts:5` — el contenido del trabajo: solo `invoiceId`
- `backend/src/@config/bullmq/business-partner-portal-queue.constants.ts` — cola `business-partner-portal-purchase-invoice-send` con su retención

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'enqueues the send with the invoice id when %s (category %s) is entered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'enqueues no send when %s (category %s) is entered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'enqueues even when the invoice has no legal entity: the send job rejects it visibly'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'enqueues one job carrying only the invoice id, under a job id derived from the invoice alone'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'uses the same job id on every call, so BullMQ absorbs a second enqueue while one job is live'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'gives different invoices different job ids and never puts a colon in one: BullMQ forbids it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'is removed before adding when it is %s: it belongs to an entry that already ended'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'is left alone when it is %s: it is the live job of this invoice'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'in %s it calls no port, writes nothing, moves nothing and emits nothing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'reads the category of the stored state, not a state code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'sends the snapshot of the invoice once'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.idempotency.spec.ts:'two enqueues of the same invoice before the job runs call the port exactly once'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.idempotency.spec.ts:'a job that runs again after the invoice reached SENT_TO_SAP calls nothing and leaves externalId and the trace unchanged'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.idempotency.spec.ts:'a new entry after an ended one is not swallowed by the retained job: it sends again'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-036** — qué ocurre cuando el envío se confirma.
- **BR-BPP-PURCHASE-INVOICE-HEADER-037** — qué ocurre cuando el envío falla, incluido el fallo de encolado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-031** — comparte el servicio de estado: entrar en `EXTENSION_IN_PROGRESS` encola el paso 2 con el mismo patrón de encolado tras confirmar.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo movimiento pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-050**. Razón breve: el envío se encola al entrar en `APPROVED` y la salida de un fallo ya no es `READY_TO_SEND` sino Reprocesar desde `ERROR`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-036 — Un envío confirmado guarda el id del acuse en `externalId` y en la traza, pasa la factura a `SENT_TO_SAP` en una sola transacción y, tras confirmarla, emite el evento de envío confirmado

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `derogated`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | openspec/changes/archive/2026-10-21-send-purchase-invoices-to-acme-btp/proposal.md (Backlog T-159) |
| Trigger en | business-partner-portal/purchase-invoice-header (el puerto de envío devuelve un acuse) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`externalId`, `stateId`: `READY_TO_SEND` → `SENT_TO_SAP`); business-partner-portal/purchase-invoice-trace (`SENT_TO_ERP`); evento `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` |

### Enunciado

Un envío está confirmado cuando el puerto devuelve un acuse con el id externo (para el adaptador de ACME: un HTTP 200 sin mensaje `E` y con un id no vacío en `content[0]`). Entonces, en una sola transacción, se escribe ese id en `externalId` de la factura, se escribe una traza `SENT_TO_ERP` cuyo detalle guarda el id (y los mensajes no `E`, si los hay) y la factura pasa a `SENT_TO_SAP` por la arista automática; si cualquiera de las escrituras falla, el movimiento se revierte y la factura sigue lista. Tras confirmarse la transacción, el trabajo emite el evento `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` con el id de la factura, el de su sociedad y el id del acuse; el evento no se emite si el envío falla, si el trabajo se omite o si la transacción se revierte. Un reintento tras un acuse confirmado cuya escritura falló es seguro porque el sistema destino responde a una repetición con el mismo id.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | El puerto devuelve un acuse sin mensajes | `externalId` = id del acuse, traza `SENT_TO_ERP` con `{ externalId }` y factura en `SENT_TO_SAP`, todo en una transacción; después se emite el evento |
| 2 | El acuse trae mensajes no `E` (`S`, `I`, `W`) | El envío se confirma y la traza `SENT_TO_ERP` conserva `messages` |
| 3 | El acuse no trae mensajes (lista ausente o vacía) | La traza no lleva la clave `messages` |
| 4 | Orden de las operaciones | El movimiento a `SENT_TO_SAP` se pide después de la llamada al puerto, nunca antes |
| 5 | Falla la escritura de `externalId`, la de la traza o el movimiento | La transacción se revierte y la factura sigue lista; el error sube como inesperado y BullMQ reintenta (BR-BPP-PURCHASE-INVOICE-HEADER-037) |
| 6 | Reintento tras una llamada ya confirmada | El puerto vuelve a llamarse y devuelve el mismo id; es seguro porque el sistema destino clasifica la factura por referencia, proveedor y año |
| 7 | Factura liberada con «forzar duplicada» y el sistema destino devuelve el id de la que ya tenía | El envío se confirma con ese id, de modo que dos facturas del portal pueden compartir `externalId` |
| 8 | Adaptador vacío (instalación sin ERP) | Envío simulado sin llamada de red con un id único; recorre el mismo flujo completo: `externalId`, traza, `SENT_TO_SAP` y evento |
| 9 | Fallo del envío, trabajo omitido o transacción revertida | No se emite el evento |
| 10 | La factura ya está en `SENT_TO_SAP` | La categoría `SENT` bloquea su edición |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:84-107` — `process()`: llama al puerto y, tras la llamada, mueve a `SENT_TO_SAP` escribiendo `externalId` (`:89`) y la traza `SENT_TO_ERP` (`:94`) dentro de la transacción del movimiento
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:109` — emite el evento después de que `moveTo` confirme
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:91-115` — la transacción del movimiento: arista, `stateId` y lo que escribe `inTransaction` se confirman o se revierten juntos
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:125` — `moveTo()` automático por código de estado
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:188` — arista automática `READY_TO_SEND` → `SENT_TO_SAP`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-sent.event.ts:6` — nombre y forma del evento
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-sender-empty.service.ts:15` — adaptador vacío: acuse con `uuid()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-assert-purchase-invoice-header-is-editable.function.ts:5` — las categorías `SENT` y `ARCHIVED` bloquean la edición
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.ts:92` — `readAnswer()`: confirma con id no vacío y sin mensaje `E`
- `backend/src/@bridges/acme/purchase-invoice-sending/adapters/acme-purchase-invoice-sender.adapter.ts:46` — `send()`: devuelve `externalId` y los mensajes no `E`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'moves the invoice to SENT_TO_SAP after the call, never before'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'writes the acknowledgement in externalId through an id-scoped update inside the transaction of the move'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'writes the SENT_TO_ERP trace with the id inside the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'keeps the non-error messages of the acknowledgement in the trace'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'emits the sent event with invoice, legal entity and acknowledgement, only after the move committed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'rethrows an unexpected error as it is: the retry calls the port again and gets the same acknowledgement'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-sender-empty.service.spec.ts:'acknowledges with a uuid external id'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-sender-empty.service.spec.ts:'returns a different acknowledgement on every call, even for the same invoice'`
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.spec.ts:'returns the BTP id when lstMessage is %s'`
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.spec.ts:'returns the non-error messages, S, I and W, with the id'`
- `backend/src/@bridges/acme/purchase-invoice-sending/adapters/acme-purchase-invoice-sender.adapter.spec.ts:'returns the BTP id as the acknowledgement'`
- `backend/src/@bridges/acme/purchase-invoice-sending/adapters/acme-purchase-invoice-sender.adapter.spec.ts:'keeps the non-error messages of BTP in the acknowledgement'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.idempotency.spec.ts:'a job that runs again after the invoice reached SENT_TO_SAP calls nothing and leaves externalId and the trace unchanged'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-035** — qué dispara el trabajo y por qué no se repite el envío.
- **BR-BPP-PURCHASE-INVOICE-HEADER-037** — el camino de fallo del mismo trabajo.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-050**. Razón breve: el envío confirmado pasa la factura a `SENT`; `SENT_TO_SAP` ya no existe.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-037 — Un fallo de transporte se reintenta en el job con espera exponencial; un rechazo (mensaje `E`, respuesta sin id o 4xx) o los intentos agotados llevan la factura a `SEND_ERROR` con el detalle en la traza y el aviso `SAP_SEND_ERROR`, y solo el reintento manual la devuelve a `READY_TO_SEND`

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `derogated`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | openspec/changes/archive/2026-10-21-send-purchase-invoices-to-acme-btp/proposal.md (Backlog T-159) |
| Trigger en | business-partner-portal/purchase-invoice-header (un intento del trabajo de envío falla, o el encolado falla) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`: `READY_TO_SEND` → `SEND_ERROR`, y de vuelta a `READY_TO_SEND` solo por la transición manual); business-partner-portal/purchase-invoice-trace (`SEND_FAILED`); business-partner-portal/legal-entity-contact (aviso `SAP_SEND_ERROR` a los contactos suscritos de la sociedad) |

### Enunciado

El puerto de envío clasifica cada fallo: `TRANSPORT` (red, tiempo de espera, fallo del token, un HTTP 401 del endpoint de facturas o un 5xx) es reintentable, y `REJECTED` (un mensaje `E`, una respuesta 200 sin id, cualquier otro 4xx, o una factura sin los datos clave del envío) no lo es. Un fallo reintentable, o un error inesperado (por ejemplo, de base de datos), se relanza y BullMQ lo reintenta con espera exponencial, con el número de intentos y la espera base leídos de `BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS` y `BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS` (por defecto 5 y 2000 ms); un fallo no reintentable se relanza como `UnrecoverableError` y falla de inmediato. Solo un rechazo o los intentos agotados llevan la factura a `SEND_ERROR`, y solo si sigue en una categoría `READY_TO_SEND`: una única transacción escribe la traza `SEND_FAILED` (con el tipo de fallo, el estado HTTP si lo hay y los mensajes) y mueve la factura. Tras confirmarse, entrar en `SEND_ERROR` envía el aviso `SAP_SEND_ERROR` a los contactos suscritos de la sociedad (ninguno si la factura no tiene sociedad). Si el encolado falla, el productor hace lo mismo con un detalle de tipo `ENQUEUE`. La factura sale de `SEND_ERROR` solo por la transición manual a `READY_TO_SEND`, cuya reentrada encola un trabajo nuevo; el portal no ejecuta ningún barrido periódico.

### Diagrama de cascada

```
intento del trabajo
  │
  ▼
¿falla?
  ├─ no ──► BR-BPP-PURCHASE-INVOICE-HEADER-036
  │
  ▼ sí
¿fallo no reintentable (REJECTED / datos clave ausentes)?
  ├─ sí ──► UnrecoverableError ─────────────────────────┐
  └─ no (TRANSPORT o error inesperado) ─► BullMQ reintenta con espera exponencial
                                          │ ¿intentos agotados?
                                          └─ sí ────────┤
                                                        ▼
                                  ¿la factura sigue en categoría READY_TO_SEND?  ── no ──► se registra en el log, sin escribir
                                                        │ sí
                                                        ▼
                         UNA transacción: traza SEND_FAILED + READY_TO_SEND ─► SEND_ERROR
                                                        │ tras confirmar (estado de entrada)
                                                        ▼
                         aviso SAP_SEND_ERROR a los contactos suscritos de la sociedad
                                                        │
                                                        ▼
                  transición manual SEND_ERROR ─► READY_TO_SEND ─► BR-BPP-PURCHASE-INVOICE-HEADER-035
```

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Red caída, tiempo de espera agotado o fallo de red al pedir el token | `TRANSPORT`, reintentable: se relanza y BullMQ reintenta con espera exponencial |
| 2 | El endpoint del token responde un estado no 2xx, o un 200 sin `access_token` | `TRANSPORT`, y el endpoint de facturas no se llama |
| 3 | El endpoint de facturas responde 401 o 5xx | `TRANSPORT` con el estado: se reintenta |
| 4 | El endpoint de facturas responde otro estado no 2xx (400, 403, 404, 422…) | `REJECTED` con el estado: no se reintenta |
| 5 | Respuesta 200 con algún mensaje de tipo `E` (aunque traiga un id), con el cuerpo ilegible o sin id en `content` | `REJECTED`: no se reintenta; la traza guarda los mensajes |
| 6 | Factura sin número de factura del proveedor (en blanco cuenta como ausente), sin fecha o sin sociedad | `REJECTED` antes de llamar a nadie: `UnrecoverableError` |
| 7 | Error inesperado (por ejemplo, base de datos tras una llamada ya confirmada) | Se relanza tal cual: se reintenta, y al agotarse se traza como `TRANSPORT` |
| 8 | Falla un intento y quedan intentos (fallo reintentable) | No se mueve la factura ni se escribe nada |
| 9 | Se agotan los intentos | Una transacción: traza `SEND_FAILED` (tipo `TRANSPORT`, estado HTTP si lo hay) y paso a `SEND_ERROR` |
| 10 | Fallo no reintentable (`UnrecoverableError`) | Paso inmediato a `SEND_ERROR` con tipo, estado HTTP y mensajes del sistema destino en el detalle |
| 11 | El trabajo falla pero la factura ya no está en categoría `READY_TO_SEND` | No se escribe la traza ni se mueve |
| 12 | Falla la escritura de la traza o del movimiento a `SEND_ERROR` | Solo se registra en el log (el oyente del worker no lanza); la factura sigue lista |
| 13 | Entra en `SEND_ERROR` una factura con sociedad | Tras confirmar, se envía `SAP_SEND_ERROR` a los contactos suscritos de la sociedad |
| 14 | Entra en `SEND_ERROR` una factura sin sociedad | No se envía ningún aviso |
| 15 | El encolado falla (incluida la consulta del trabajo previo) | El productor no lanza: traza `SEND_FAILED` con `{ kind: 'ENQUEUE', error }` y paso a `SEND_ERROR` en la misma transacción; si esa compensación falla, solo se registra en el log |
| 16 | Un usuario autorizado mueve la factura de `SEND_ERROR` a `READY_TO_SEND` | La reentrada encola un trabajo nuevo (BR-BPP-PURCHASE-INVOICE-HEADER-035) y la factura se envía de nuevo |
| 17 | La factura está en `SEND_ERROR` y nadie la mueve | Se queda ahí: la arista automática `SEND_ERROR` → `READY_TO_SEND` sigue declarada pero ningún código la usa |

### Asunciones a verificar

- **[ASUNCIÓN]**: la transición manual `SEND_ERROR` → `READY_TO_SEND` no declara roles, así que está cerrada hasta que un administrador los asigne (`state-machine.registration.spec.ts`, «declares no role on any transition: a manual one is fail-closed until an admin assigns roles»). La regla describe el comportamiento con roles ya asignados.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:167` — `sendOnce()`: un fallo no reintentable del puerto se convierte en `UnrecoverableError`; el resto se relanza tal cual
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-unrecoverable.error.ts:9` — `UnrecoverableError` que conserva el fallo original para la traza
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:122` — `onWorkerFailed()`: solo actúa si el error es irrecuperable o se agotaron los intentos (`:133`), comprueba que la factura siga lista (`:141`) y escribe `SEND_FAILED` y el paso a `SEND_ERROR` en una transacción (`:148`); un fallo de escritura se registra en el log (`:160`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:181` — `failureDetail()`: tipo, estado HTTP, mensajes y error; un error ajeno al envío cuenta como `TRANSPORT`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.ts:75` — datos clave ausentes (`:75`, `:76`) y sociedad ausente (`:79`): `REJECTED` antes de llamar; `:170` `cannotFormKey()`
- `backend/src/@bridges/business-partner-portal/purchase-invoice-sending/ports/business-partner-portal-purchase-invoice-send.error.ts:38` — `isRetryable` es verdadero solo para `TRANSPORT`
- `backend/src/@bridges/acme/purchase-invoice-sending/adapters/acme-purchase-invoice-sender.adapter.ts:54` — traduce el fallo del cliente BTP al fallo del puerto conservando tipo, estado y mensajes
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.ts:54` — clasificación: 401 y 5xx son `TRANSPORT` (`:54`), otro no 2xx es `REJECTED` (`:57`); `:77` fallo del token; `:100` mensaje `E`; `:105` respuesta sin id; `:125` red y tiempo de espera
- `backend/src/@config/bullmq/business-partner-portal-queue.module.ts:99` — intentos y espera exponencial de la cola de envío
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.ts:68` — fallo de encolado: registro y compensación visible; `:76` `failVisibly()`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:77` — entrar en `SEND_ERROR` envía `SAP_SEND_ERROR` si la factura tiene sociedad
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:189-191` — aristas `READY_TO_SEND` → `SEND_ERROR` (automática), `SEND_ERROR` → `READY_TO_SEND` (manual, y la automática declarada sin uso)

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'rethrows a non-retryable failure of the port as an UnrecoverableError that keeps the failure'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'rethrows a non-retryable failure of the snapshot build (missing key data) as an UnrecoverableError, without calling the port'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'rethrows a retryable failure as it is, so BullMQ retries it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'rethrows an unexpected error as it is: the retry calls the port again and gets the same acknowledgement'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'moves nothing and writes nothing itself: the invoice stays ready until onWorkerFailed decides'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'does nothing while attempts remain for a retryable failure'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'moves the invoice to SEND_ERROR with the SEND_FAILED trace in the same transaction when the attempts are exhausted'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'moves to SEND_ERROR at once on an unrecoverable failure, with kind, status and the messages of the target system'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'records an unexpected error of the last attempt as a TRANSPORT failure'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'does not throw when the write fails: it runs inside a worker event listener'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'does nothing for a job without invoice id'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'treats a blank supplier invoice number as missing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'throws a non-retryable REJECTED failure when the invoice has no legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'moves the invoice to SEND_ERROR and writes a SEND_FAILED trace of kind ENQUEUE in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'also fails visibly when the lookup of the existing job fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'does not throw, even when the compensation fails too: the caller already committed'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-cycle.spec.ts:'a failed send enqueue moves the invoice to SEND_ERROR and writes the SEND_FAILED trace in the move, through the real mover'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'sends SAP_SEND_ERROR to the legal entity, with the invoice, when SEND_ERROR is entered'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'sends no SAP_SEND_ERROR notice when the invoice has no legal entity'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'declares the PRD retry, release, force and supplier-sync edges in the modes the PRD describes'`
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.spec.ts:'is TRANSPORT for a network error'`
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.spec.ts:'is TRANSPORT for a timeout'`
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.spec.ts:'is TRANSPORT, with the status, when the token endpoint answers HTTP %i, and the invoice is never called'`
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.spec.ts:'is TRANSPORT, with the status, when the invoice endpoint answers HTTP %i'`
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.spec.ts:'is REJECTED, with the status, when the invoice endpoint answers HTTP %i'`
- `backend/src/@app/acme/btp/infrastructure/acme-btp.client.spec.ts:'is REJECTED when a 200 body cannot be parsed'`
- `backend/src/@bridges/acme/purchase-invoice-sending/adapters/acme-purchase-invoice-sender.adapter.spec.ts:'translates a transport failure keeping kind, status and messages, and it stays retryable'`
- `backend/src/@bridges/acme/purchase-invoice-sending/adapters/acme-purchase-invoice-sender.adapter.spec.ts:'translates a rejection keeping the messages, and it is not retryable'`
- `backend/src/@config/bullmq/business-partner-portal-queue.module.spec.ts:'reads attempts and the exponential backoff delay from its own variables'`
- `backend/src/@config/bullmq/business-partner-portal-queue.module.spec.ts:'falls back to 5 attempts and a 2000 ms delay when the variables are absent'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-035** — la reentrada en `READY_TO_SEND` encola un trabajo nuevo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-036** — la rama de éxito del mismo trabajo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-028** — patrón análogo para el paso 2 (agotar intentos, error sin remedio o encolado fallido llevan a un estado de fallo visible).
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado pasa por el puerto de transición.

### Derogación

Derogada el 2026-10-24 a partir del cambio archivado `openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/`. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-050**. Razón breve: un fallo de envío pasa a `ERROR` con el issue `SEND_ERP_ERROR` en lugar de al estado `SEND_ERROR`, y la factura sale de `ERROR` con Reprocesar.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-038 — Sustituye a -004: el resolver no asigna el proveedor del canal si el CIF leído no coincide y nunca sobrescribe un CIF leído de proveedor o de cliente que discrepa del maestro; repetido sobre los mismos datos da el mismo resultado y no escribe nada

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-identification/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (identificación en `RECEIVED` con origen `IDENTIFICATION` y en cada `PROCESSING` con origen `RE_IDENTIFICATION`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`businessPartnerId`, `legalEntityId` y los datos fiscales copiados); business-partner-portal/purchase-invoice-trace (líneas de copia) |

### Enunciado

El primer paso de la identificación (el «resolver») asigna `businessPartnerId` y `legalEntityId` a partir de los CIF que lleva la factura y decide solo con los datos actuales, sin marcas de pasadas anteriores. Un CIF leído que contradice al maestro nunca se sobrescribe ni se da por bueno: el proveedor del canal PORTAL no se asigna si su CIF no coincide con el leído (BR-BPP-PURCHASE-INVOICE-HEADER-041), y una sociedad solo se asigna por coincidencia única del CIF de cliente. El resolver no mueve la factura ni pone issues: devuelve un resultado en memoria para el veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-043). La actualización de la cabecera y las líneas de traza de la copia se confirman o se revierten juntas, y una segunda pasada sobre los mismos datos da el mismo resultado y no escribe nada.

### Casos exhaustivos

| # | Lado | Situación | Resultado |
| - | ---- | --------- | --------- |
| 1 | Proveedor | Canal PORTAL, factura sin proveedor, el CIF leído coincide con el del proveedor del canal, o falta alguno de los dos CIF | Asigna el proveedor del canal (`ASSIGNED_BY_CHANNEL`) y copia su maestro (BR-BPP-PURCHASE-INVOICE-HEADER-039), aunque no sea de tipo `SUPPLIER` |
| 2 | Proveedor | Canal PORTAL, el CIF leído contradice al del proveedor del canal | No asigna el del canal; busca el CIF leído entre los proveedores (BR-BPP-PURCHASE-INVOICE-HEADER-041) |
| 3 | Proveedor | Factura con proveedor asignado cuyo CIF coincide con el leído, o cuyo maestro no tiene CIF | Lo conserva (`KEPT`) sin copiar nada |
| 4 | Proveedor | Factura sin canal PORTAL, o con un proveedor asignado cuyo CIF ya no coincide: un único proveedor de tipo `SUPPLIER` comparte una clave del CIF leído | Asigna ese proveedor (`ASSIGNED_BY_TIN`) y copia su maestro |
| 5 | Proveedor | Como el caso 4, con varios candidatos | No asigna ninguno (`SEVERAL`); un proveedor asignado antes queda vacío |
| 6 | Proveedor | Como el caso 4, sin candidatos o sin CIF leído | No asigna ninguno (`NOT_FOUND`); un proveedor asignado antes queda vacío |
| 7 | Sociedad | El CIF de cliente leído coincide con la sociedad asignada | La conserva (`KEPT`) sin copiar nada |
| 8 | Sociedad | Una única sociedad coincide con el CIF de cliente leído | La asigna (`ASSIGNED_BY_TIN`), aunque sustituya a la del canal, y copia su maestro |
| 9 | Sociedad | Ninguna o varias coinciden, o falta el CIF de cliente | Conserva la sociedad asignada (o ninguna), no copia nada y no toca el CIF leído (`WITHOUT_LEGAL_ENTITY`, con el CIF leído para la traza) |
| 10 | Ambos | Segunda pasada sobre los mismos datos | Mismo resultado; no escribe cabecera ni traza |
| 11 | Ambos | Falla la escritura de una línea de traza | No persiste nada: la cabecera se revierte con la traza |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:65` — servicio del resolver; `main` (l.79) decide proveedor y sociedad con la factura tal como se leyó y escribe cabecera y trazas en una transacción (l.113-129), o nada si no cambió nada
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:139` — `resolveSupplier`: canal PORTAL (l.152-186), conservación (l.189-199) y búsqueda por CIF (l.202-212)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:217` — `searchSuppliers`: solapamiento de `tinKeys` y tipo `SUPPLIER`, la misma consulta en las dos ramas
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:246` — `resolveLegalEntity`: conservación, coincidencia única con copia y conservación sin copia

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'assigns the channel supplier and reports no mismatch when it has no tin in the master: nothing contradicts the CIF read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'reports no mismatch when the read CIF is missing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'assigns the channel supplier even when it is not of type SUPPLIER'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'keeps the assigned supplier without a copy when the CIF matches its tin'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'keeps an assigned supplier whose master tin is NULL: a PORTAL re-evaluation never reports NOT_FOUND'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'searches by the stored keys of the invoice CIF among the SUPPLIER partners and assigns the only candidate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'assigns none and reports SEVERAL when two candidates share the CIF'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'clears a previously assigned supplier whose CIF no longer matches anything'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'reports NOT_FOUND without searching when the invoice carries no CIF'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'keeps the assigned legal entity without a copy when the customer CIF matches'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'lets a unique customer CIF match override the channel legal entity and copies it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'gives the same outcome and writes nothing when that invoice is identified again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'treats a missing customer CIF like one without a legal entity: keeps the assigned one and copies nothing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'persistence' > 'writes the header update and the copy trace lines in one transaction with the transaction in the repository options'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'persistence' > 'persists nothing when a trace write rejects'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — comparación de CIF por claves normalizadas que usa el resolver.
- **BR-BPP-PURCHASE-INVOICE-HEADER-039** — copia del maestro al asignar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-041** — rama del canal PORTAL cuando el CIF leído lo contradice.
- **BR-BPP-PURCHASE-INVOICE-HEADER-043** — el veredicto convierte el resultado en issues.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — puntos en los que corre la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — derogada; esta regla la sustituye.

### Derogación

Derogada el 2026-11-04 a partir de Backlog T-362. Reemplazada por **BR-BPP-PURCHASE-INVOICE-HEADER-059**. Razón breve: cuando el CIF leído coincide con varios proveedores, el nombre leído desempata entre ellos; el resultado `SEVERAL` deja de ser el único para esos casos, y una segunda pasada deja de escribir «nada» porque con varios candidatos repite la traza informativa del desempate.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-039 — Sustituye a -006: al asignar proveedor o sociedad se vuelcan los datos fiscales del maestro y un cambio posterior del maestro no toca la factura

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-identification/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (asignación por el resolver, por la tabla de identificación de proveedor o por un usuario en la actualización por id y en el guardado de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (nombre y CIF de proveedor y de cliente, posición fiscal); business-partner-portal/purchase-invoice-trace (línea de copia con valor anterior y nuevo) |

### Enunciado

Al asignar un proveedor o una sociedad a la factura se copian a la cabecera los datos fiscales vigentes del maestro, con una línea de traza que guarda el origen y el valor anterior y nuevo de cada campo escrito; un cambio posterior del maestro no toca la factura, porque un proveedor o una sociedad que se conservan no se vuelven a copiar. Del proveedor se copian el nombre de su tenant, su CIF si lo tiene y su posición fiscal solo si la factura no tiene ya una; de la sociedad, su razón social (o su nombre si no la tiene) y su CIF si lo tiene. La dirección nunca se copia.

### Casos exhaustivos

| # | Disparo | Situación | Resultado |
| - | ------- | --------- | --------- |
| 1 | Resolver | Asigna proveedor (canal o CIF único) | Copia nombre del tenant, CIF y posición fiscal (si la factura no tiene); traza con origen `IDENTIFICATION` o `RE_IDENTIFICATION` |
| 2 | Resolver | Conserva el proveedor o la sociedad (`KEPT`) | No copia: la factura no cambia aunque el maestro haya cambiado |
| 3 | Resolver | Asigna sociedad por CIF único | Copia razón social (o nombre) y CIF |
| 4 | Resolver | Sociedad sin coincidencia única | No copia nada |
| 5 | Tabla de identificación | `ASSOCIATE_TO_SUPPLIER` asocia un proveedor | Copia con origen `RULES_ENGINE` |
| 6 | Usuario (actualización por id o guardado de la revisión) | Cambia el proveedor o la sociedad a un id no nulo, o vuelve a seleccionar el mismo | Copia con origen `MANUAL_ASSIGNMENT` y la cuenta del usuario; lo copiado gana a lo que traiga el mismo payload |
| 7 | Usuario | Deja el selector sin tocar, o vacía el proveedor | No copia nada |
| 8 | Cualquiera | El maestro no tiene CIF | El CIF de la factura no se toca |
| 9 | Cualquiera | El maestro cambió desde la asignación anterior y se vuelve a asignar | Copia los valores ACTUALES del maestro |
| 10 | Cualquiera | El proveedor no tiene posición fiscal, o la factura ya tiene una | No escribe posición fiscal |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.ts:53` — servicio de copia; `supplier` (l.59) y `legalEntity` (l.114) devuelven los cambios y la línea de traza
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:176` — copia del proveedor del canal; la del CIF único en `assignedByTin` (l.229) y la de la sociedad en l.271-286
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:97` — `prepare`: copia en la asignación manual cuando cambia el id o hay una selección explícita

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'copies the tenant name, the master tin and the fiscal position, and leaves the address out'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'keeps the invoice CIF out of the result when the master tin is NULL'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'does not preselect the fiscal position when the invoice already has one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'builds a trace line with origin, id and previous/new value of every written field'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'copies the CURRENT master values when the supplier is assigned again after the master changed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'prefers the legal name over the name'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'leaves the invoice customer CIF out of the result when the master tin is NULL'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'freeze after the assignment' > 'does not rewrite the invoice when the master changes later: a kept supplier is never copied again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'prepare' > 'repeats the copy, with its MANUAL_ASSIGNMENT trace, when the same supplier is selected again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'prepare' > 'does not copy a selection that cleared the supplier (a null id is not an assignment)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'assignment of a supplier or a legal entity' > 'lets the copied values win over the supplier values of the same payload'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'save' > 'supplier master-data copy' > 'copies once on a change, not on an untouched selector, and again on a re-selection of the same supplier'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — el resolver decide cuándo asigna y, por tanto, cuándo copia.
- **BR-BPP-PURCHASE-INVOICE-HEADER-057** — el guardado de la revisión copia al asignar pero no reidentifica.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — derogada; esta regla la sustituye.

### Derogación

Derogada el 2026-11-07 por **BR-BPP-PURCHASE-INVOICE-HEADER-063** (Backlog T-374).
Razón: la dirección ya no se deja como se leyó: se copia la dirección de facturación activa del maestro; el Enunciado original («La dirección nunca se copia») ya no describe ese caso. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-040 — Sustituye a -007: la identificación corre en `RECEIVED` (solo para el perfil del paso 2) y en cada `PROCESSING`; el alta de un proveedor libera las facturas en `IN_REVIEW` con `WITHOUT_SUPPLIER` o `SUPPLIER_TIN_MISMATCH`: identifica, decide otra vez el paso 2 y pasa a `EXTENDING` o `EXTRACTED`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-identification/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (fin de la extracción y toma de `PROCESSING`); business-partner-portal/business-partner (eventos `created` y `updated`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`) |

### Enunciado

La identificación (resolver más tabla de identificación de proveedor) corre en dos puntos: en `RECEIVED`, con origen `IDENTIFICATION`, solo para que la decisión del paso 2 lea el perfil del proveedor identificado, y en cada `PROCESSING`, con origen `RE_IDENTIFICATION`, donde su resultado alimenta el veredicto. Ella misma no pone issues ni mueve la factura. Cuando se crea o se actualiza un socio de tipo `SUPPLIER` con CIF, cada factura en `IN_REVIEW` que tiene `WITHOUT_SUPPLIER` o `SUPPLIER_TIN_MISMATCH`, cuyo CIF de proveedor coincide con el del socio y que no tiene `SEVERAL_SUPPLIERS`, vuelve al flujo por la rutina compartida: identifica, decide otra vez el paso 2 y pasa a `EXTENDING` o `EXTRACTED`, quitando los dos issues en el mismo movimiento.

### Diagrama de cascada

```
socio SUPPLIER con CIF creado/actualizado
  │
  ▼
facturas IN_REVIEW con WITHOUT_SUPPLIER o SUPPLIER_TIN_MISMATCH
  │  CIF coincide y sin SEVERAL_SUPPLIERS
  ▼
rutina compartida (sin cuenta)
  ├─ identificación (RE_IDENTIFICATION)
  ├─ decisión del paso 2
  └─ IN_REVIEW ──► EXTENDING | EXTRACTED   (quita los dos issues)
                       │
                       ▼
            paso 2 | proceso en PROCESSING
```

### Casos exhaustivos

| # | Disparo | Factura | Resultado |
| - | ------- | ------- | --------- |
| 1 | Fin de la extracción | En `RECEIVED`, sin `DOUBTFUL_DOCUMENT` ni `EXTRACTION_FAILED` | Identifica con origen `IDENTIFICATION`, decide el paso 2 y pasa a `EXTENDING` o `EXTRACTED` (BR-BPP-PURCHASE-INVOICE-HEADER-044) |
| 2 | Toma de `PROCESSING` | Cualquiera | Identifica con origen `RE_IDENTIFICATION` y entrega el resultado en memoria al veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-053) |
| 3 | Alta o cambio de socio `SUPPLIER` con CIF | En `IN_REVIEW` con `WITHOUT_SUPPLIER` o `SUPPLIER_TIN_MISMATCH`, CIF coincidente, sin `SEVERAL_SUPPLIERS` | Rutina compartida desde `IN_REVIEW` con origen `RE_IDENTIFICATION`, sin cuenta (aristas automáticas); quita los dos issues al moverse |
| 4 | Igual que el caso 3 | Además tiene `SEVERAL_SUPPLIERS` | No se toca: guardar uno de los proveedores coincidentes no resuelve la ambigüedad |
| 5 | Igual que el caso 3 | En `IN_REVIEW` por otro motivo, aunque el CIF coincida | No se toca |
| 6 | Igual que el caso 3 | CIF distinto del del socio | No se toca |
| 7 | Alta o cambio de socio sin CIF o sin tipo `SUPPLIER` | — | No lee ninguna factura |
| 8 | Igual que el caso 3, varias facturas | Una falla | Se registra el fallo y se sigue con la siguiente |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:23` — identificación: resolver y tabla de identificación; un proveedor asociado por regla cuenta como resuelto (`ASSIGNED_BY_RULE`, l.41-43)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts:34` — rutina compartida: identifica (l.53), decide el paso 2 (l.54) y mueve a `EXTENDING` o `EXTRACTED` solo si sigue en el estado de partida (l.56-61)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.ts:50` — oyente de `created`/`updated`: exige CIF y tipo `SUPPLIER` (l.51), consulta `IN_REVIEW` con los dos issues (l.64-71), compara CIF (l.74), salta `SEVERAL_SUPPLIERS` (l.77) y llama a la rutina sin cuenta (l.80-85)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:51` — identificación con origen `RE_IDENTIFICATION` en cada `PROCESSING`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'identifies first, then decides step 2 on what the identification stored, then moves'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'listens to both the created and the updated event of a business partner'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'asks for the IN_REVIEW invoices holding WITHOUT_SUPPLIER or SUPPLIER_TIN_MISMATCH'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'routes each invoice whose CIF matches from IN_REVIEW, clearing both supplier issues in the move'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'runs as the system: no account, so the automatic edges are used and no role is checked'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'skips an invoice that also holds SEVERAL_SUPPLIERS: saving one of the matching suppliers never resolves that ambiguity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'leaves an invoice in review for another reason untouched, even with the same CIF (the query is what protects it)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'routes nothing for a partner without tin, without reading any invoice'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'routes nothing for a partner whose type lacks SUPPLIER: the invoices are never read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'logs a failing invoice and still routes the next one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'the checks' > 'identify again with the RE_IDENTIFICATION origin and hand the outcome, in memory, to the verdict'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-044** — el fin de la extracción usa la misma rutina desde `RECEIVED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar usa la misma rutina con la cuenta del usuario.
- **BR-BPP-PURCHASE-INVOICE-HEADER-046** — la decisión del paso 2 que repite la rutina.
- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — comparación de CIF del oyente.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — derogada; esta regla la sustituye.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-041 — Sustituye a -008: un CIF leído distinto del proveedor del canal PORTAL no asigna ese proveedor y busca el CIF leído entre los proveedores: uno solo lo asigna, ninguno pone `SUPPLIER_TIN_MISMATCH` y avisa, varios ponen también `SEVERAL_SUPPLIERS`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-identification/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (resolver sobre una factura subida por el canal PORTAL, sin proveedor asignado) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`businessPartnerId`, `issues`); business-partner-portal/purchase-invoice-trace (`SUPPLIER_TIN_MISMATCH`) |

### Enunciado

Si el CIF de proveedor leído en una factura del canal PORTAL contradice al del proveedor del canal (los dos tienen claves y no coinciden), ese proveedor no se asigna ni se copia, y el CIF leído se busca entre los proveedores con la misma consulta que fuera del canal. Si un único proveedor coincide, se asigna y se copia su maestro sin divergencia; si ninguno coincide, la factura no tiene proveedor y el veredicto pone `SUPPLIER_TIN_MISMATCH` (nunca `WITHOUT_SUPPLIER`), deja la traza con los dos CIF y la revisión envía el aviso de discrepancia; si coinciden varios, pone también `SEVERAL_SUPPLIERS`.

### Casos exhaustivos

| # | CIF leído frente al proveedor del canal | Proveedores con el CIF leído | Resultado |
| - | --------------------------------------- | ---------------------------- | --------- |
| 1 | Coincide, o falta el CIF leído, o el maestro del canal no tiene CIF | — (no busca) | Asigna el del canal sin divergencia |
| 2 | Coincide por la clave sin prefijo | — (no busca) | Asigna el del canal sin divergencia |
| 3 | Lo contradice | Uno | Asigna ese proveedor (`ASSIGNED_BY_TIN`) y copia su maestro; sin `SUPPLIER_TIN_MISMATCH` |
| 4 | Lo contradice | Ninguno | Sin proveedor; issues `SUPPLIER_TIN_MISMATCH` y traza `SUPPLIER_TIN_MISMATCH` con los dos CIF; no copia nada |
| 5 | Lo contradice | Varios | Sin proveedor; issues `SUPPLIER_TIN_MISMATCH` y `SEVERAL_SUPPLIERS`, con la traza |
| 6 | Igual que el caso 4 o 5, segunda pasada | Igual | Mismo resultado; el resolver no escribe nada |
| 7 | Caso 4 en `IN_REVIEW`, luego se da de alta un proveedor con ese CIF | — | Vuelve al flujo (BR-BPP-PURCHASE-INVOICE-HEADER-040); en el caso 5 no |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:152` — rama PORTAL: divergencia solo si los dos CIF tienen claves y no coinciden; búsqueda (l.160) y resultado `ASSIGNED_BY_TIN`, `SEVERAL` o `TIN_MISMATCH` (l.163-173)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:42` — traza `SUPPLIER_TIN_MISMATCH` (l.61-69) y `SUPPLIER_TIN_MISMATCH`/`SEVERAL_SUPPLIERS` en el conjunto encontrado (l.85-87)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:40` — aviso propio `SUPPLIER_TIN_MISMATCH` al entrar en revisión con ese issue

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'searches the suppliers by the CIF read when it contradicts the channel supplier, with the same query as the non-portal path'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'assigns the only supplier that matches the CIF read and copies its master data, instead of the channel one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'keeps the mismatch, assigns nothing and copies nothing when no supplier matches the CIF read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'keeps the mismatch and reports SEVERAL when several suppliers match the CIF read: none is assigned'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'gives the same mismatch and writes nothing when the same invoice is identified again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'does not search when nothing contradicts the channel supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'reports no mismatch when the read CIF matches through its prefix-less key'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sets SUPPLIER_TIN_MISMATCH, and not WITHOUT_SUPPLIER, when the CIF read does not match the PORTAL channel supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sets SUPPLIER_TIN_MISMATCH and SEVERAL_SUPPLIERS together when several suppliers match the CIF read of a PORTAL invoice, and never WITHOUT_SUPPLIER'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — regla general del resolver.
- **BR-BPP-PURCHASE-INVOICE-HEADER-043** — el veredicto pone los issues.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la liberación por alta de proveedor y su excepción con `SEVERAL_SUPPLIERS`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — derogada; esta regla la sustituye.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-042 — Sustituye a -009: el control de duplicados pone o quita `DUPLICATED`; con ese issue la persona elige entre reprocesar (el control se repite con los datos actuales) o aceptar la duplicada (`isDuplicateForced`, vuelve a `EXTRACTED`); la transición genérica ya no la rechaza

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (control de duplicados en `PROCESSING`; operación «aceptar duplicada») |
| Efecto en  | business-partner-portal/purchase-invoice-header (`issues`, `isDuplicateForced`, `stateId`) |

### Enunciado

En cada `PROCESSING` el control de duplicados pone `DUPLICATED` si otra factura recibida antes comparte el CIF de proveedor y el número de factura del proveedor normalizado, y lo quita si no; lo decide con un `COUNT` sobre la tabla de facturas, sin mirar el estado. Con ese issue la factura queda en `IN_REVIEW` y la persona elige entre Reprocesar, que vuelve a pasar el control con los datos actuales, o aceptar la duplicada, que exige `DUPLICATED`, pone `isDuplicateForced` y la mueve a mano a `EXTRACTED` con los cambios de toda entrada manual a `EXTRACTED`; con la marca, el siguiente control quita `DUPLICATED` sin contar. La transición genérica ya no rechaza una factura con `DUPLICATED`.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Otra factura recibida antes comparte CIF (por claves) y número normalizado | Pone `DUPLICATED`; la factura va a `IN_REVIEW` y se envía el aviso `DUPLICATE_INVOICE` |
| 2 | Ninguna otra lo comparte | Quita `DUPLICATED` |
| 3 | Falta el CIF o el número | Quita `DUPLICATED` sin contar |
| 4 | `isDuplicateForced = true` | Quita `DUPLICATED` sin contar |
| 5 | Aceptar duplicada con `DUPLICATED` | Movimiento manual a `EXTRACTED` con la cuenta del usuario, `isDuplicateForced = true`, sin la lista de discrepancias y sin `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`, `TIMEOUT` ni `SEND_ERP_ERROR`; no ejecuta ningún control |
| 6 | Aceptar duplicada sin `DUPLICATED` | 409 con la clave `purchaseInvoiceNotDuplicate`; no mueve nada |
| 7 | Reprocesar con `DUPLICATED` | Rutina compartida (BR-BPP-PURCHASE-INVOICE-HEADER-056); el control se repite en `PROCESSING` con los datos actuales |
| 8 | Transición manual genérica con `DUPLICATED` | Se acepta; el control se repite en `PROCESSING` |
| 9 | Pantalla de detalle, factura en `IN_REVIEW` con `DUPLICATED` | Ofrece Reprocesar y Aceptar duplicada; en `ERROR` solo Reprocesar |

### Asunciones a verificar

- **[ASUNCIÓN]**: el backend de «aceptar duplicada» solo exige `DUPLICATED`, no el estado `IN_REVIEW`; el movimiento manual lo decide la máquina de estados. Una factura en `ERROR` no lleva `DUPLICATED` en el flujo normal (llega a `ERROR` desde `APPROVED`, sin issues de revisión, o con exactamente `TIMEOUT`), y la pantalla no ofrece la acción allí.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.ts:60` — control: `isDuplicateForced` (l.63) o falta de clave (l.68) quitan el issue; si no, `COUNT` con `duplicateFilter` (l.23)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:51` — aceptar duplicada: exige `DUPLICATED` (l.66-74) y mueve a `EXTRACTED` con `isDuplicateForced` y los cambios de Reprocesar (l.86-95)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:52` — la transición genérica no tiene guarda de duplicado
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:527` — `flowActionsOf`: acciones de la pantalla según estado e issues

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'sets DUPLICATED when another invoice shares tin and number'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'decides with a COUNT over the invoice table, never with a paginable read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'clears DUPLICATED when no other invoice shares tin and number'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'counts with the normalized number and the tin keys, only among invoices received before this one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'checks an invoice whatever its state: the check no longer reads it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.spec.ts:'clears DUPLICATED once a user forced the invoice, without counting'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'moves the invoice to EXTRACTED in MANUAL mode with the current account and sets the flag in that same move, as every manual move into EXTRACTED does'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.spec.ts:'runs no check: it returns the invoice the move left, and PROCESSING clears DUPLICATED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'an invoice holding DUPLICATED' > 'accepts a generic manual move: there is no 409 and the duplicate check runs again in PROCESSING'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'flowActionsOf' > 'offers Reprocess and Accept duplicate to an invoice in review holding DUPLICATED'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'flowActionsOf' > 'offers Reprocess alone to an invoice in error, even if it holds DUPLICATED'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — cambios de toda entrada manual a `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el control corre en `PROCESSING`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-009** — derogada; esta regla la sustituye.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-043 — Sustituye a -014: el veredicto pone o quita los issues de la identificación y nunca mueve la factura

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-identification/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (segundo control de `PROCESSING`, con el resultado en memoria de la identificación) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`issues`); business-partner-portal/purchase-invoice-trace (`CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, `SUPPLIER_TIN_MISMATCH`) |

### Enunciado

El veredicto convierte el resultado de la identificación en los cuatro issues que posee (`WITHOUT_SUPPLIER`, `SEVERAL_SUPPLIERS`, `SUPPLIER_TIN_MISMATCH`, `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`): en cada pasada pone los que encuentra y quita los demás. Nunca mueve la factura ni envía avisos; la salida la decide `PROCESSING` con todos los controles. Antes escribe, en una transacción, las trazas con los CIF leídos.

### Casos exhaustivos

| # | Resultado de la identificación | Issues puestos | Issues quitados |
| - | ------------------------------ | -------------- | --------------- |
| 1 | Proveedor y sociedad identificados | Ninguno | Los cuatro |
| 2 | Proveedor `NOT_FOUND` | `WITHOUT_SUPPLIER` | Los otros tres, salvo los que también encuentre |
| 3 | Proveedor `SEVERAL` | `SEVERAL_SUPPLIERS` | Los no encontrados |
| 4 | Divergencia con el canal PORTAL, ningún proveedor con el CIF leído | `SUPPLIER_TIN_MISMATCH` | `WITHOUT_SUPPLIER` y los no encontrados |
| 5 | Divergencia con el canal PORTAL, varios proveedores | `SUPPLIER_TIN_MISMATCH` y `SEVERAL_SUPPLIERS` | `WITHOUT_SUPPLIER` y los no encontrados |
| 6 | Sociedad `WITHOUT_LEGAL_ENTITY` (sin coincidencia o sin CIF de cliente) | `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, con traza del CIF leído | Los no encontrados |
| 7 | Proveedor asociado por la tabla de identificación (`ASSIGNED_BY_RULE`) | Ninguno de proveedor | Los de proveedor |
| 8 | Sin proveedor y sin sociedad | `WITHOUT_SUPPLIER` y `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` | Los otros dos |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:36` — veredicto: `OWNED_ISSUES` (l.17); `main` (l.42) escribe las trazas (l.54-81) y devuelve `set`/`clear` (l.83-95)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:55` — el veredicto es uno de los controles de `PROCESSING`, que aplica sus cambios

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'owns the four identification issues: each one is either set or cleared on every run'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sets nothing for a fully identified invoice and clears the four issues'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sets WITHOUT_SUPPLIER when no supplier matches'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sets SEVERAL_SUPPLIERS when several suppliers match'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sets CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY when the customer CIF matches no legal entity or is missing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sets WITHOUT_SUPPLIER and CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY together'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'sets none for a supplier assigned by a rule'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.spec.ts:'keeps writing the two record traces with the CIFs read, in one transaction'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — el resolver produce el resultado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-041** — divergencia del canal PORTAL.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — cada control es dueño de sus issues.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el proceso que decide la salida.
- **BR-BPP-PURCHASE-INVOICE-HEADER-014** — derogada; esta regla la sustituye.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-044 — Sustituye a -015: el final de la extracción, en `RECEIVED`, pasa a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` o `EXTRACTION_FAILED`, o a `EXTENDING` o `EXTRACTED`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura); business-partner-portal/purchase-invoice-header (fin de la extracción en `RECEIVED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, valores personalizados de cabecera); business-partner-portal/purchase-invoice-trace (`EXTRACTION_HANDLER_ERROR`) |

### Enunciado

Al terminar la extracción, con la factura en `RECEIVED`, se guardan los valores extraídos de las definiciones activas de cabecera, se emite el evento «factura extraída» y se espera a todos sus oyentes. Si el documento era dudoso o falló un oyente o el guardado de valores, la factura pasa de `RECEIVED` a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED` o los dos, en un solo movimiento y sin identificar; si no, la rutina compartida identifica, decide el paso 2 y la pasa a `EXTENDING` o `EXTRACTED`. La decisión del paso 2 no se escribe en la traza.

### Casos exhaustivos

| # | Documento | Oyentes y guardado de valores | Resultado |
| - | --------- | ----------------------------- | --------- |
| 1 | No dudoso | Todos bien | Rutina compartida desde `RECEIVED` con origen `IDENTIFICATION`: `EXTENDING` si hace falta el paso 2, `EXTRACTED` si no; sin traza |
| 2 | Dudoso | Todos bien | `RECEIVED` → `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, tras los oyentes; sin identificar |
| 3 | No dudoso | Falla un oyente | Traza `EXTRACTION_HANDLER_ERROR` por oyente fallido, sin cuenta; `IN_REVIEW` con `EXTRACTION_FAILED` |
| 4 | Dudoso | Falla un oyente | Un solo movimiento a `IN_REVIEW` con los dos issues |
| 5 | Cualquiera | El almacén rechaza un valor, o no se pueden leer las definiciones | Traza con el paso; sigue con los oyentes y va a `IN_REVIEW` con `EXTRACTION_FAILED`, sin identificar |
| 6 | Cualquiera | Un oyente lento | Se espera a todos antes de mover |
| 7 | Cualquiera | El movimiento falla | Falla visiblemente: la factura no se queda en silencio en `RECEIVED` |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:73` — fin de la extracción: guarda valores (l.86), espera a los oyentes (l.88-94), traza fallos (l.96-108), va a `IN_REVIEW` con los issues (l.112-122) o llama a la rutina compartida (l.125-129)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts:34` — rutina compartida desde `RECEIVED`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'custom field values of the header' > 'saves before the listeners run and before the routing (identification, step 2 decision and move)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'custom field values of the header' > 'when the store rejects a value' > 'does not make the flow throw, still runs the listeners and sends the invoice to review without identification'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'order (the flow waits for every handler)' > 'routes a clean invoice from RECEIVED and writes no trace'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'order (the flow waits for every handler)' > 'never writes the EXTRACTION_STEP_TWO_REQUESTED trace: the decision travels nowhere'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'hands the invoice to the shared routine with the RECEIVED state and the IDENTIFICATION origin: it identifies, decides step 2 and moves there'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'does not route a doubtful document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'does not route when a listener failed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'doubtful document' > 'goes from RECEIVED to IN_REVIEW holding DOUBTFUL_DOCUMENT, after the handlers'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'a failing handler' > 'leaves the invoice in review holding EXTRACTION_FAILED instead of losing it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'a failing handler' > 'moves a doubtful invoice with a failing handler to review once, holding both issues'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'fails visibly when the mover cannot move the invoice, instead of leaving the invoice silently in RECEIVED'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-013** — crea la factura y confirma la transacción que precede a este flujo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida.
- **BR-BPP-PURCHASE-INVOICE-HEADER-046** — el paso 2 que puede seguir.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — quién quita `DOUBTFUL_DOCUMENT` y `EXTRACTION_FAILED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — derogada; esta regla la sustituye.

### Derogación

Derogada el 2026-11-04 por **BR-BPP-PURCHASE-INVOICE-HEADER-060** (Backlog T-364).
Razón: una factura dudosa ya no pasa a `IN_REVIEW` al terminar la extracción sin identificar: se enruta por su proveedor y solo va a revisión sin modelo si el proveedor no se concluye; el Enunciado original («si el documento era dudoso ... `IN_REVIEW` ... sin identificar») ya no describe ese caso. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-045 — Sustituye a -019: la validación fiscal corre en `PROCESSING` y pone o quita `TAX_ERROR`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (último control de `PROCESSING`; y la previsualización de la revisión, que ejecuta las mismas reglas sobre las filas derivadas) |
| Efecto en  | business-partner-portal/purchase-invoice-position-tax y purchase-invoice-tax-breakdown (`taxId`); business-partner-portal/purchase-invoice-trace (`TAX_UNMATCHED`, `TAX_AMBIGUOUS` y las de importes); business-partner-portal/purchase-invoice-header (`issues`) |

### Enunciado

La validación fiscal corre en cada `PROCESSING`, sobre datos ya guardados y sin llamar al OCR ni a ningún modelo, y pone `TAX_ERROR` cuando algún hallazgo exige revisión o lo quita si no; no mueve la factura. Sin sociedad no puede correr (no hay país ni tolerancias) y deja `TAX_ERROR` como estaba. Cada fila de impuesto sin `taxId` guardado, de línea o del desglose, se casa con el catálogo `fiscal/tax` de compras activo del país de la sociedad, por porcentaje redondeado a 2 decimales: los no retención del territorio de la sociedad si hay alguno a ese porcentaje y, si no, los nacionales sin territorio, más siempre las retenciones nacionales a ese porcentaje; con posición fiscal en la cabecera se conservan solo los enlazados a ella. Una cuota de signo contrario al de la base de su fila solo casa con retenciones. Un candidato da el `taxId`; ninguno deja la fila sin casar (`TAX_UNMATCHED`, que exige revisión salvo con `sendWithUnmatchedTaxes = true`); varios dejan la fila ambigua (`TAX_AMBIGUOUS`, siempre revisión). Los `taxId` que cambian y todas las trazas se escriben en una transacción; una fila con `taxId` guardado lo conserva.

### Casos exhaustivos

| # | Fila leída | Catálogo (compra, activo, país de la sociedad) | `sendWithUnmatchedTaxes` | Resultado de la fila | `TAX_ERROR` |
| - | ---------- | ---------------------------------------------- | ------------------------ | -------------------- | ----------- |
| 1 | 21 % | Un impuesto al 21 % | cualquiera | `taxId` del impuesto | Se quita |
| 2 | 21,004 % | Un impuesto al 21 % | cualquiera | `taxId` del impuesto (porcentaje redondeado) | Se quita |
| 3 | 7 % | Ninguno al 7 % | `false` | Sin casar; traza `TAX_UNMATCHED` con `sent: false` | Se pone |
| 4 | 7 % | Ninguno al 7 % | `true` | Sin casar; traza `TAX_UNMATCHED` con `sent: true` | Se quita |
| 5 | 0 % | Dos al 0 %, cabecera sin posición fiscal | cualquiera | Sin casar; traza `TAX_AMBIGUOUS` con los códigos | Se pone |
| 6 | 0 % | Dos al 0 %, solo uno enlazado a la posición fiscal de la cabecera | cualquiera | `taxId` del enlazado | Se quita |
| 7 | 7 % | Solo impuestos al 7 % que la posición fiscal no enlaza | `false` | Sin casar; `TAX_UNMATCHED` | Se pone |
| 8 | 7 % | Uno nacional y uno del territorio de la sociedad, ninguno retención | cualquiera | `taxId` del territorial | Se quita |
| 9 | 7 % | Uno nacional y uno de OTRO territorio; sociedad sin territorio | cualquiera | `taxId` del nacional | Se quita |
| 10 | 7 % | Solo uno de otro territorio | `false` | Sin casar; `TAX_UNMATCHED` | Se pone |
| 11 | Sin porcentaje | cualquiera | `false` | Sin casar; `TAX_UNMATCHED` con porcentaje `null` | Se pone |
| 12 | 7 %, sociedad en Canarias | IGIC territorial e IRPF nacional (retención) al 7 %, sin posición fiscal | cualquiera | Sin casar; `TAX_AMBIGUOUS` con ambos códigos | Se pone |
| 13 | 15 %, sociedad en Canarias | Solo IRPF nacional al 15 % | cualquiera | `taxId` del IRPF | Se quita |
| 14 | 7 %, sociedad en Canarias | IGIC e IRPF al 7 %; posición fiscal enlazada solo al IRPF | cualquiera | `taxId` del IRPF | Se quita |
| 15 | Línea de abono: base −13,18, 10 %, cuota −1,32 (mismo signo) | Un IVA al 10 %, ninguna retención al 10 % | cualquiera | `taxId` del IVA | Se quita |
| 16 | Base 100, 7 %, cuota −7 (signo contrario), Canarias | IGIC e IRPF al 7 % | cualquiera | `taxId` del IRPF | Se quita |
| 17 | Base −100, 15 %, cuota +15 (signo contrario) | IRPF al 15 % y otro no retención al 15 % | cualquiera | `taxId` del IRPF | Se quita |
| 18 | Base ±100, 7 %, cuota del mismo signo, Canarias | IGIC e IRPF al 7 % | cualquiera | Sin casar; `TAX_AMBIGUOUS`, sin desempate por texto | Se pone |
| 19 | Base 100, 7 %, cuota −7 (signo contrario) | Ninguna retención al 7 % | `false` | Sin casar; `TAX_UNMATCHED` | Se pone |
| 20 | Sin base, base 0, o cuota 0 o nula, Canarias | IGIC e IRPF al 7 % | cualquiera | Cuentan todos los candidatos: `TAX_AMBIGUOUS` | Se pone |
| 21 | Fila con `taxId` guardado (aunque sea ambigua, sin casar o de signo contrario) | cualquiera | cualquiera | Conserva el `taxId`; no escribe ni traza el casado | No lo pone por esa fila |
| 22 | Cualquiera, factura sin sociedad | — | — | El control no corre | Queda como estaba |
| 23 | Una fila con cuota o sumas fuera de tolerancia (BR-BPP-PURCHASE-INVOICE-HEADER-011, -020) | — | — | Traza del hallazgo | Se pone |

### Asunciones a verificar

- **[ASUNCIÓN]**: el territorio se elige entre los impuestos que ya tienen el porcentaje leído y la posición fiscal se aplica después sobre el conjunto combinado; si nada del conjunto está enlazado a la posición fiscal, la fila queda sin casar y no recurre a los demás nacionales.
- **[ASUNCIÓN]**: con sociedad en Canarias, el tipo cero y el exento del IGIC comparten porcentaje: solo la posición fiscal o un revisor los desempatan.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.ts:40` — control fiscal de `PROCESSING`: sin sociedad no cambia nada (l.58); escribe `taxId` y trazas en una transacción (l.133-152) y devuelve `TAX_ERROR` puesto o quitado (l.154-156)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:196` — `businessPartnerPortalValidatePurchaseInvoiceTaxes`: casado por porcentaje, territorio, retenciones, posición fiscal y signo; decide qué hallazgos exigen revisión
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:86` — `businessPartnerPortalSelectTerritorialTaxes`: territorio de la sociedad o, si no hay, nacionales, más las retenciones nacionales
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:60` — la validación fiscal es el último control de `PROCESSING`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'changes nothing without a legal entity: it cannot run, and TAX_ERROR stays as it is'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'validates an invoice whatever its state: the check no longer reads it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'looks the catalog up by the country of the legal entity, not by anything of the supplier'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'stores the taxId of a matched row inside a transaction and clears TAX_ERROR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'keeps a stored taxId on a re-run: no write, no trace, and TAX_ERROR is cleared'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'writes every trace row and the taxIds in one transaction and sets TAX_ERROR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'records an unmatched tax in the trace and sets no TAX_ERROR when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'rounds the read percentage to two decimals before comparing with the catalog'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sends to review a 0 % with two candidates and lists their codes, whatever the flag says'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'breaks the tie with the fiscal position of the header'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'unmatched tax (no candidate)' > 'goes on, with a trace row saying it was sent, when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'prefers the taxes of the legal entity region over the national ones, without ambiguity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'keeps a national withholding at the same rate as a regional tax: ambiguous with both codes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'matches VAT on a credit line whose tax amount is negative: the base sets the sign'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sign of the read amount against its base' > 'never re-matches a stored taxId whose amount has the opposite sign of its base'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila, casada o no.
- **BR-BPP-PURCHASE-INVOICE-HEADER-020** — comprueba las sumas del documento con el signo de la base.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el proceso en el que corre.
- **BR-BPP-PURCHASE-INVOICE-HEADER-019** — derogada; esta regla la sustituye y conserva sus criterios de casado.

### Derogación

Derogada el 2026-11-17 por **BR-BPP-PURCHASE-INVOICE-HEADER-077** (Backlog T-416).
Razón: la fila ambigua ya no manda siempre la factura a revisión: la sociedad puede enviarla con la opción `sendWithAmbiguousTaxes`, y la traza `TAX_AMBIGUOUS` registra `sent`. La regla se conserva para las citas históricas; sus criterios de casado pasan íntegros a la sucesora.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-046 — Sustituye a -026, -027, -028 y -031: el paso 2 se decide en `RECEIVED`, corre en `EXTENDING`, termina en `EXTRACTED` guardando en la factura la lista de campos discrepantes y, si falla, pasa a `IN_REVIEW` con `EXTENDING_FAILED`, desde donde la transición manual `IN_REVIEW` -> `EXTENDING`, permitida solo con ese issue, repite el paso 2; ningún paso lee la traza

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-extraction-step-two/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (decisión en la rutina compartida; entrada en `EXTENDING`; transición manual `IN_REVIEW` → `EXTENDING`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, `stepTwoDiscrepancies`, valores leídos, `extractedData`); business-partner-portal/purchase-invoice-trace (`EXTRACTION_STEP_TWO_FIELDS_READ`, `EXTRACTION_HANDLER_ERROR`) |

### Enunciado

El paso 2 (una segunda lectura del documento por un modelo) se decide con datos guardados cada vez que la rutina compartida devuelve la factura al flujo: hace falta si el perfil efectivo tiene algún campo o si un campo del diccionario con valor tiene una confianza del paso 1 bajo el umbral `businessPartnerPortal.extractionStepTwo.confidenceThreshold` (un umbral nulo apaga ese disparador). Entrar en `EXTENDING` encola el trabajo, que en cada intento recalcula los campos a leer; solo sustituye un valor que sigue igual al extraído, conserva una corrección humana, nunca crea posiciones ni escribe un campo `ENCRYPTED`, y en una transacción escribe lo leído, la traza y la lista `stepTwoDiscrepancies` (sustituyendo la anterior, sin valores) mientras mueve la factura a `EXTRACTED`; no pone issues. Si agota los intentos, el error no tiene remedio, el almacén rechaza los valores personalizados o falla el encolado, la factura pasa a `IN_REVIEW` con `EXTENDING_FAILED`, desde donde la transición manual `IN_REVIEW` → `EXTENDING`, permitida solo con ese issue, repite el paso 2. Ningún paso lee la traza.

### Diagrama de cascada

```
rutina compartida ──decisión──► EXTENDING ──trabajo──► EXTRACTED (stepTwoDiscrepancies)
                                   │
                                   └─ fallo agotado / sin remedio / rechazo / encolado fallido
                                        ▼
                                   IN_REVIEW + EXTENDING_FAILED
                                        │ transición manual (solo con el issue)
                                        ▼
                                   EXTENDING (quita EXTENDING_FAILED)
```

### Casos exhaustivos

| # | Momento | Situación | Resultado |
| - | ------- | --------- | --------- |
| 1 | Decisión | El perfil efectivo tiene al menos un campo, obligatorio o no | `EXTENDING`; se piden los campos del perfil |
| 2 | Decisión | Perfil vacío; un campo del diccionario con valor bajo el umbral | `EXTENDING`; se pide ese campo con el contexto del diccionario |
| 3 | Decisión | Perfil vacío; todas las confianzas en o sobre el umbral, o umbral nulo | `EXTRACTED` |
| 4 | Decisión | Campo sin valor, sin confianza o fuera del diccionario | No dispara el paso 2 |
| 5 | Trabajo | La factura ya no está en `EXTENDING` | No hace nada |
| 6 | Trabajo | Respuesta del modelo | Sustituye solo valores iguales al extraído (`REPLACED`), conserva los distintos (`KEPT_HUMAN_CORRECTION`); guarda en la misma transacción que el paso a `EXTRACTED` la lista de entradas discrepantes `{ scope, origin, code, positionId }`; sin issues |
| 7 | Trabajo | Nada que leer | No llama al modelo y pasa a `EXTRACTED` |
| 8 | Trabajo | Lote pendiente | Se aplaza sin registrar fallo y recoge después con la referencia guardada |
| 9 | Trabajo | Fallo del modelo con intentos | Se reintenta con espera exponencial sin escribir nada |
| 10 | Trabajo | Intentos agotados o error sin remedio | Traza `EXTRACTION_HANDLER_ERROR`; `EXTENDING` → `IN_REVIEW` con `EXTENDING_FAILED` |
| 11 | Trabajo | El almacén rechaza los valores personalizados | No reintenta; traza y `IN_REVIEW` con `EXTENDING_FAILED`, sin pasar por `EXTRACTED` |
| 12 | Encolado | Falla al entrar en `EXTENDING` | Traza del paso de encolado y `IN_REVIEW` con `EXTENDING_FAILED` |
| 13 | Transición manual `IN_REVIEW` → `EXTENDING` | Con `EXTENDING_FAILED` | Se acepta, quita solo ese issue y encola un trabajo nuevo (id distinto) |
| 14 | Transición manual a `EXTENDING` | Sin `EXTENDING_FAILED`, también desde `ERROR` | Se rechaza; a `EXTENDING` desde `ERROR` solo llega Reprocesar |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts:39` — decisión pura: disparadores de perfil y de baja confianza y campos a leer
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.ts:32` — reúne perfil, diccionario, instantánea y umbral; la usan la rutina compartida y el trabajo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts:54` — la rutina compartida decide el paso 2 tras identificar
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:80` — `process`: solo en `EXTENDING` (l.86); concilia y mueve a `EXTRACTED` con `stepTwoDiscrepancies` (l.128-140); rechazo de valores a revisión (l.142-149)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:161` — `onWorkerFailed`: intentos agotados o error sin remedio a `IN_REVIEW` con `EXTENDING_FAILED` (`sendToReview`, l.237)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts:82` — conciliación de lo leído con lo actual y lo extraído
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.ts:48` — encolado; un fallo lleva a `IN_REVIEW` con `EXTENDING_FAILED` (`failVisibly`, l.65)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:94` — guarda de la transición manual a `EXTENDING`: exige `EXTENDING_FAILED` (l.94-105) y quita solo ese issue (l.109-110)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:73` — entrar en `EXTENDING` encola el trabajo

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'profile trigger' > 'is needed when the profile has one field, required or not'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'is needed with an empty profile when a dictionary field with a value is under the threshold'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'is not needed with a null threshold, whatever the confidences are'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'moves to EXTENDING when step 2 is needed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'moves to EXTRACTED when step 2 is not needed'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a direct answer' > 'stores in the move, replacing the previous list, only the discrepant entries as { scope, origin, code, positionId } with no value, and sets no issue'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a direct answer' > 'writes inside the transaction of the move to EXTRACTED, so the writes and the move commit or roll back together'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a direct answer' > 'does not call the model when there is nothing to read, and still moves to EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the value store rejected the custom values' > 'moves the invoice from EXTENDING straight to IN_REVIEW adding EXTENDING_FAILED in one move, without passing through EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'onWorkerFailed' > 'traces the failure and moves the invoice to IN_REVIEW with EXTENDING_FAILED when the attempts are exhausted'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'a failed enqueue' > 'moves the invoice to IN_REVIEW adding EXTENDING_FAILED, so the stuck invoice is visible and can repeat step 2'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'gives a reprocess of the same invoice a different job id, so a retained completed job cannot swallow it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'KEEPS a human correction: the current value differs from what step 1 extracted'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'treats a field with no extracted value as extracted empty: a gap step 2 filled is not a discrepancy'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'the repeat of step 2: a manual move into EXTENDING' > 'is allowed while the invoice holds EXTENDING_FAILED and clears only that issue, in the transaction of the move'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'the repeat of step 2: a manual move into EXTENDING' > 'refuses it for an invoice in ERROR too: ERROR to EXTENDING is reachable only through the reprocess operation'`

### Reglas relacionadas

- **BR-BPP-PARTNER-EXTRACTION-FIELD-001** — perfil efectivo que lee la decisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-030** — la instantánea `extractedData` que actualiza el paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida que decide el paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — la tabla de negocio lee `stepTwoDiscrepancies`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar repite el paso 2 con `EXTENDING_FAILED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-026** — derogada; esta regla la sustituye (con -027, -028 y -031).

### Derogación

Derogada el 2026-11-04 por **BR-BPP-PURCHASE-INVOICE-HEADER-061** (Backlog T-364).
Razón: el paso 2 de una factura dudosa pide siempre los campos que causaron la duda y termina en `IN_REVIEW` con `DOUBTFUL_DOCUMENT` si el modelo no los confirma; el Enunciado original («no pone issues») ya no describe ese caso. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-047 — Sustituye a -029: la comprobación de campos obligatorios corre en `PROCESSING` y pone o quita `REQUIRED_FIELDS_MISSING`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-extraction-step-two/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (control de `PROCESSING`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`issues`); business-partner-portal/purchase-invoice-trace (`REQUIRED_FIELDS_MISSING`) |

### Enunciado

En cada `PROCESSING` se comprueba que todo campo obligatorio del perfil efectivo de la factura tenga valor: si falta alguno se pone `REQUIRED_FIELDS_MISSING` y se escribe una traza con los campos que faltan (y, para un campo de línea, las posiciones que no lo tienen); si no falta ninguno se quita el issue sin traza. El control no mueve la factura.

### Casos exhaustivos

| # | Campo obligatorio | Situación | Resultado |
| - | ----------------- | --------- | --------- |
| 1 | Todos | Con valor | Quita `REQUIRED_FIELDS_MISSING`; sin traza |
| 2 | De cabecera fijo | La columna no tiene valor | Pone el issue y la traza |
| 3 | De cabecera personalizado | El valor personalizado no está guardado | Pone el issue (se lee de los valores personalizados, no de la columna del mismo código) |
| 4 | De línea | Alguna posición no lo tiene | Pone el issue; la traza lista esas posiciones en orden ascendente |
| 5 | De línea | La factura no tiene posiciones | No falta |
| 6 | Opcional | Vacío | Se ignora |
| 7 | Cualquiera | Falla la escritura de la traza | El error llega al llamador: no hay resultado a medias |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.ts:30` — control: quita el issue (l.39) o escribe la traza y lo pone (l.42-51)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.ts:31` — función pura que lista los campos obligatorios que faltan
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:56` — el control corre en `PROCESSING`

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'every required field has a value' > 'clears REQUIRED_FIELDS_MISSING and writes no trace'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'every required field has a value' > 'ignores an optional field that is empty'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'a required field is missing' > 'sets REQUIRED_FIELDS_MISSING'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'a required field is missing' > 'names the positions that lack a required line field'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.spec.ts:'a required field is missing' > 'lets a failed trace write reach the caller: the check must not report a half result'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'header custom field' > 'is read from the custom values, not from the fixed columns of the same code'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-required-extraction-fields.function.spec.ts:'businessPartnerPortalCheckRequiredExtractionFields' > 'line field' > 'is not missing on an invoice with no position: there is none to lack it'`

### Reglas relacionadas

- **BR-BPP-PARTNER-EXTRACTION-FIELD-001** — perfil efectivo con los campos obligatorios.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el proceso en el que corre.
- **BR-BPP-PURCHASE-INVOICE-HEADER-029** — derogada; esta regla la sustituye.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-048 — Sustituye a -033: los campos `DISCREPANCY_*` de la tabla de negocio leen la lista de campos discrepantes guardada en la factura; sin regla la discrepancia se ignora, y la transición manual a `EXTRACTED` vacía la lista

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-extraction-step-two/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (evaluación de la tabla de negocio en `PROCESSING`) |
| Efecto en  | automation/rules-engine (campos `DISCREPANCY_*` de la entidad factura) |

### Enunciado

Cada campo `DISCREPANCY_<campo>` de la tabla de negocio lee la lista `stepTwoDiscrepancies` guardada en la factura, a través de las opciones de la ejecución, y nunca la traza ni el objeto en memoria: un campo de cabecera vale `true` si la lista tiene una entrada de su ámbito, origen y código, y `false` si no; uno de línea es una lista con un booleano por posición, en orden de `positionNumber`, `true` en las posiciones listadas. Una discrepancia sin regla que la lea no hace nada. La lista la sustituye cada paso 2 y la vacía toda entrada manual a `EXTRACTED` (también Reprocesar y aceptar duplicada), de modo que una revisión humana cuenta como revisión de todas las discrepancias.

### Casos exhaustivos

| # | Lista `stepTwoDiscrepancies` | Campo | Resultado |
| - | ---------------------------- | ----- | --------- |
| 1 | Tiene la entrada de cabecera del mismo ámbito, origen y código | `DISCREPANCY_<campo>` de cabecera | `true` |
| 2 | No la tiene, o está vacía | De cabecera | `false` |
| 3 | Tiene una entrada `CUSTOM` del mismo código | De cabecera fijo | `false`: solo responde su propia entrada |
| 4 | La posición 2 de 3 está listada | De línea | `[false, true, false]` |
| 5 | Vacía | De línea | Una `false` por posición |
| 6 | Entrada de una posición que ya no existe | De línea | Se ignora |
| 7 | Factura sin posiciones | De línea | Lista vacía |
| 8 | Hay discrepancias pero ninguna regla las lee | — | No mueven la factura |
| 9 | Tras una entrada manual a `EXTRACTED` | Cualquiera | Lista vacía: ninguna `EQUALS true` se cumple |
| 10 | Tras un paso 2 nuevo | Cualquiera | Lista nueva del paso 2, sustituyendo la anterior |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:239` — `discrepancyFields`: un campo `BOOLEAN` por campo del diccionario, de cabecera o de línea
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:291` — `storedDiscrepancies`: lee la columna persistida con las opciones de la ejecución
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.ts:24` — hecho escalar de discrepancia; el de línea en l.38
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.ts:15` — la entrada manual a `EXTRACTED` vacía la lista
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:128` — el paso 2 sustituye la lista al mover a `EXTRACTED`

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'discrepancy resolvers' > 'reads the persisted column through the options of the run, never the item nor a trace'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'discrepancy resolvers' > 'resolves false for a scalar and one false per position for a line when the column is empty'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'discrepancy resolvers' > 'resolves a line discrepancy to one boolean per position, matched by position id'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts:'businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact' > 'does not answer for a CUSTOM entry of the same code'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts:'businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact' > 'ignores a position that no longer exists: its entry matches no position'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with a rule on ANOTHER field' > '(a) does not move the invoice when only a line entry is stored'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-discrepancy-rule.spec.ts:'discrepancy rule end to end in the rules engine' > 'with DISCREPANCY_LINE_CF_locator EQUALS true -> MOVE_TO_STATE IN_REVIEW' > '(d) does not move it when the column was emptied by a reprocess'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'the item handed to the engine' > 'main hands the evaluator the invoice unchanged: the discrepancies are read from the column, not carried'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.spec.ts:'the changes of a manual move' > 'into EXTRACTED clears the issues only a person clears, TIMEOUT and SEND_ERP_ERROR, and empties the discrepancies'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-046** — el paso 2 escribe la lista.
- **BR-BPP-PURCHASE-INVOICE-HEADER-049** — la tabla de negocio que publica los campos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — la entrada manual a `EXTRACTED` vacía la lista.
- **BR-BPP-PURCHASE-INVOICE-HEADER-033** — derogada; esta regla la sustituye.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-049 — Sustituye a -034: la tabla de negocio solo se evalúa en `PROCESSING` sin issues, ofrece `REVIEW`, `HOLD`, `APPROVE`, `DELETE` y `FORWARD_PDF`, y no ofrece `MOVE_TO_STATE` ni `STATE`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (`PROCESSING` sin issues) |
| Efecto en  | automation/rules-engine (vocabulario de la entidad factura); business-partner-portal/purchase-invoice-header (`stateId`, `issues`) |

### Enunciado

La tabla de negocio se evalúa solo en `PROCESSING` y solo cuando la factura no tiene issues (sin contar `RULE_REVIEW`, que se quita antes de evaluar); es lo último del proceso. Ofrece las acciones `DELETE`, `APPROVE`, `HOLD`, `REVIEW` y `FORWARD_PDF`, sin enlace a la máquina de estados, así que no ofrece `MOVE_TO_STATE` ni el campo `STATE`; las reglas guardadas con ellos se purgaron con una migración. `APPROVE` solo mueve desde `PROCESSING`; `HOLD` y `REVIEW` mueven por aristas automáticas desde el estado persistido y escriben el issue en el mismo punto de guardado, y cada acción ve lo que escribió la anterior. Si ninguna regla la mueve, la factura se queda en `PROCESSING`.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | `PROCESSING` con algún issue distinto de `RULE_REVIEW` | No se evalúa la tabla; `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-053) |
| 2 | `PROCESSING` sin issues, o solo con `RULE_REVIEW` | Quita `RULE_REVIEW` y evalúa la tabla |
| 3 | `APPROVE` | `PROCESSING` → `APPROVED` (BR-BPP-PURCHASE-INVOICE-HEADER-054) |
| 4 | `HOLD` con `days` entero > 0 | `PROCESSING` → `BLOCKED` con `HELD` (BR-BPP-PURCHASE-INVOICE-HEADER-054) |
| 5 | `REVIEW` | `PROCESSING` → `IN_REVIEW` con `RULE_REVIEW`, conservando los demás issues |
| 6 | `DELETE` | Borra la factura (BR-BPP-PURCHASE-INVOICE-HEADER-021) |
| 7 | `FORWARD_PDF` | No escribe nada; el correo sale tras confirmar |
| 8 | `HOLD` o `REVIEW` tras otra acción que ya movió la factura | Falla por la arista que falta y no deshace nada |
| 9 | `APPROVE` tras `HOLD` o `REVIEW` | Falla: solo aprueba desde `PROCESSING` |
| 10 | Ninguna regla mueve la factura | Se queda en `PROCESSING`; nada más la mueve |
| 11 | Reglas guardadas con `MOVE_TO_STATE` o `STATE` | Purgadas por migración; el editor no los ofrece |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:65` — acciones `DELETE`, `APPROVE`, `HOLD`, `REVIEW` y `FORWARD_PDF`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:117` — declaración sin campo `STATE` ni enlace a la máquina de estados; `APPROVE` (l.144), `HOLD` (l.160), `REVIEW` (l.181)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:244` — `moveFromProcessing`: arista automática desde el estado persistido y escritura del issue en el punto de guardado de la acción
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:72` — quita `RULE_REVIEW` y evalúa la tabla de negocio, lo último del proceso (l.72-76)
- `backend/src/database/migrations/drizzle/20261023203110_remove-move-to-state-and-state-field-from-invoice-business-rules/migration.sql:1` — purga de las reglas guardadas con `MOVE_TO_STATE` o `STATE`

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'entity and vocabulary' > 'declares no STATE field: the business table runs only in PROCESSING'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'entity and vocabulary' > 'declares exactly DELETE, APPROVE, HOLD, REVIEW and FORWARD_PDF and no stateMachine binding, so the engine offers no MOVE_TO_STATE'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'REVIEW' > 'moves the invoice to IN_REVIEW as an automatic transition and writes the stateId and RULE_REVIEW together'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'actions of one evaluation share the persisted state' > 'REVIEW then APPROVE: the invoice ends IN_REVIEW holding RULE_REVIEW and the APPROVE fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'actions of one evaluation share the persisted state' > 'REVIEW then HOLD: the HOLD fails through the missing edge and undoes nothing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'an invoice with an issue' > 'moves to IN_REVIEW writing both issues in the move, without evaluating the business table'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'an invoice with no issue' > 'ignores RULE_REVIEW to decide, clears it before it evaluates, and leaves the others as they were'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'an invoice with no issue' > 'leaves the invoice in PROCESSING when no rule moves it: nothing else moves it'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — campos de discrepancia de la tabla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el proceso que la evalúa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-054** — `APPROVE` y `HOLD`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-021** — borrado de la factura por `DELETE`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-034** — derogada; esta regla la sustituye.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-050 — Sustituye a -035, -036 y -037: `APPROVED` encola el envío; el envío confirmado pasa a `SENT`; un fallo pasa a `ERROR` con `SEND_ERP_ERROR`; Reprocesar saca la factura de `ERROR`, quita `TIMEOUT` y `SEND_ERP_ERROR`, decide otra vez el paso 2 y la pasa a `EXTENDING` o `EXTRACTED`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-sending/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (entrada en un estado de categoría `READY_TO_SEND`, es decir `APPROVED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `externalId`, `issues`); business-partner-portal/purchase-invoice-trace (`SENT_TO_ERP`, `SEND_FAILED`) |

### Enunciado

Tras confirmarse la entrada en un estado de categoría `READY_TO_SEND` (`APPROVED`) se encola un único trabajo de envío con el id de la factura (`send-<id>`), que en cada intento comprueba que la factura siga en esa categoría. Un envío confirmado escribe el id del acuse en `externalId` y la traza `SENT_TO_ERP` en la transacción que mueve la factura a `SENT` y, tras confirmar, emite el evento de envío. Un rechazo, los intentos agotados o un encolado fallido llevan la factura a `ERROR` añadiendo `SEND_ERP_ERROR`, con la traza `SEND_FAILED` en la misma transacción, y entrar en `ERROR` con ese issue envía el aviso `SAP_SEND_ERROR`. La factura sale de `ERROR` solo con Reprocesar, que quita `TIMEOUT` y `SEND_ERP_ERROR`, decide otra vez el paso 2 y la pasa a `EXTENDING` o `EXTRACTED`.

### Diagrama de cascada

```
APPROVED (READY_TO_SEND) ──encola──► trabajo de envío
   │ acuse                     │ rechazo / agotado / encolado fallido
   ▼                           ▼
 SENT (externalId)          ERROR + SEND_ERP_ERROR ──► aviso SAP_SEND_ERROR
   │ evento de envío           │ Reprocesar
   ▼                           ▼
 archivado               EXTENDING | EXTRACTED
```

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Entra en `APPROVED` | Encola `send-<id>`; un trabajo vivo absorbe el segundo encolado y uno terminado se elimina antes de añadir |
| 2 | El trabajo encuentra la factura fuera de `READY_TO_SEND` | No llama al puerto ni escribe nada |
| 3 | Acuse confirmado | `externalId` y traza `SENT_TO_ERP` en la transacción del paso a `SENT`; evento de envío tras confirmar |
| 4 | Falla la escritura tras un acuse | Se revierte el movimiento y se reintenta; el destino responde con el mismo id |
| 5 | Fallo de transporte o inesperado con intentos | Reintento con espera exponencial; la factura sigue en `APPROVED` |
| 6 | Rechazo (no reintentable) o intentos agotados, factura aún lista | `APPROVED` → `ERROR` con `SEND_ERP_ERROR` y traza `SEND_FAILED` con tipo, estado HTTP y mensajes; aviso `SAP_SEND_ERROR` a la sociedad |
| 7 | Igual que el caso 6, la factura ya no está lista | No registra el fallo |
| 8 | Falla el encolado | `ERROR` con `SEND_ERP_ERROR` y traza `SEND_FAILED` de tipo `ENQUEUE` |
| 9 | Factura en `ERROR` con `SEND_ERP_ERROR` | Solo sale con Reprocesar (BR-BPP-PURCHASE-INVOICE-HEADER-056): quita `TIMEOUT`, `SEND_ERP_ERROR`, los issues que solo quita una persona y las discrepancias, y pasa a `EXTENDING` o `EXTRACTED` |
| 10 | Factura sin sociedad | Se encola igual; el trabajo la rechaza como fallo sin remedio y pasa a `ERROR` con `SEND_ERP_ERROR`, sin aviso (no hay contactos) |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:83` — entrar en un estado de categoría `READY_TO_SEND` encola el envío; `ERROR` con `SEND_ERP_ERROR` avisa (l.92)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.ts:53` — encolado con `jobId` fijo; un fallo pasa a `ERROR` con `SEND_ERP_ERROR` (`failVisibly`, l.76)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:74` — `process`: solo si sigue lista; mueve a `SENT` con `externalId` y traza (l.87-106) y emite el evento (l.108)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.ts:121` — `onWorkerFailed`: intentos agotados o error sin remedio a `ERROR` con `SEND_ERP_ERROR` y traza `SEND_FAILED` (l.147-163)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.ts:97` — Reprocesar desde `ERROR` por la rutina compartida con los cambios de Reprocesar

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'uses the same job id on every call, so BullMQ absorbs a second enqueue while one job is live'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.spec.ts:'a failed enqueue' > 'moves the invoice to ERROR adding SEND_ERP_ERROR and writes a SEND_FAILED trace of kind ENQUEUE in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'a confirmed send' > 'moves the invoice to SENT after the call, never before'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'a confirmed send' > 'writes the acknowledgement in externalId through an id-scoped update inside the transaction of the move'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'a confirmed send' > 'emits the sent event with invoice, legal entity and acknowledgement, only after the move committed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'onWorkerFailed' > 'moves the invoice to ERROR adding SEND_ERP_ERROR with the SEND_FAILED trace in the same transaction when the attempts are exhausted'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send.worker.spec.ts:'onWorkerFailed' > 'moves to ERROR with SEND_ERP_ERROR at once on an unrecoverable failure, with kind, status and the messages of the target system'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'entering ERROR' > 'sends SAP_SEND_ERROR with the invoice when the invoice holds SEND_ERP_ERROR'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.spec.ts:'an invoice in review without EXTENDING_FAILED, or in error' > 'keeps clearing what a manual reprocess clears: the person-owned issues, TIMEOUT, SEND_ERP_ERROR and the discrepancies'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-054** — `APPROVE` y la liberación del bloqueo llevan a `APPROVED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar, única salida de `ERROR`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-058** — el archivado que sigue a `SENT`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-035** — derogada; esta regla la sustituye (con -036 y -037).

---

## BR-BPP-PURCHASE-INVOICE-HEADER-051 — La factura separa estado e issues: 10 estados, 15 issues, cada issue pertenece a un estado y es siempre un motivo, nunca una fase

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`); automation/state-machine (máquina de la factura) |

### Enunciado

La factura separa la fase en la que está (estado) de los motivos por los que se para (issues). Hay 10 estados (`RECEIVED`, `EXTENDING`, `EXTRACTED`, `PROCESSING`, `IN_REVIEW`, `BLOCKED`, `APPROVED`, `SENT`, `ARCHIVED`, `ERROR`) en 7 categorías, con `RECEIVED` como único inicial, y 15 issues; cada issue pertenece a un único estado propio (`IN_REVIEW`, `BLOCKED`, `SENT` o `ERROR`), de modo que una factura nunca tiene a la vez issues de dos estados propios, y un issue es siempre un motivo, nunca una fase. La máquina declara exactamente las transiciones del ciclo: `ERROR` no tiene salida automática, tiene dos manuales (a `EXTRACTED` y a `EXTENDING`) y ninguna arista lleva a `APPROVED` desde `ERROR`, `EXTRACTED` o `RECEIVED`.

### Casos exhaustivos

| # | Issue | Estado propio |
| - | ----- | ------------- |
| 1 | `WITHOUT_SUPPLIER`, `SEVERAL_SUPPLIERS`, `SUPPLIER_TIN_MISMATCH`, `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` | `IN_REVIEW` |
| 2 | `REQUIRED_FIELDS_MISSING`, `TAX_ERROR`, `DUPLICATED`, `RULE_REVIEW` | `IN_REVIEW` |
| 3 | `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED` | `IN_REVIEW` |
| 4 | `HELD` | `BLOCKED` (el único) |
| 5 | `ARCHIVE_FAILED` | `SENT` |
| 6 | `TIMEOUT`, `SEND_ERP_ERROR` | `ERROR` |
| 7 | Un código nuevo en el YAML sin estado propio | No compila |
| 8 | Transición automática de `ERROR` | No existe |
| 9 | Transición manual `ERROR` → `EXTRACTED` o `ERROR` → `EXTENDING` | Existen; el destino lo elige Reprocesar |
| 10 | Cualquier arista a `APPROVED` desde `ERROR`, `EXTRACTED` o `RECEIVED` | No existe: no se salta el proceso |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.ts:8` — los 15 códigos que el portal escribe en `issues`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.ts:28` — estado propio de cada issue, tipado sobre el enum generado
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:34` — los 10 estados; categorías, estado inicial y transiciones del ciclo (l.106-177)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:181` — registro de la máquina al arrancar

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.spec.ts:'purchase invoice header issues' > 'declares the 15 codes of the generated enum'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.spec.ts:'purchase invoice header issues' > 'maps every code to exactly one home state, among IN_REVIEW, BLOCKED, SENT and ERROR'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.spec.ts:'purchase invoice header issues' > 'gives each code the home state of the lifecycle spec'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.spec.ts:'purchase invoice header issues' > 'makes HELD the only code whose home state is BLOCKED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'declares the ten states, each in a declared category with a color and a unique sort'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'declares exactly the automatic and manual transitions of the flow'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'gives ERROR no automatic exit and two manual exits, to EXTRACTED and to EXTENDING'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'does not let an invoice skip the pipeline: nothing reaches APPROVED from ERROR, EXTRACTED or RECEIVED'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts:'registration' > 'seeds the seven categories and the ten states of the lifecycle'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts:'registration' > 'declares exactly the transitions of the lifecycle, each in its own mode'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts:'registration' > 'gives ERROR no automatic exit, two manual exits and no edge to APPROVED'`

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-003** — una transición solo se ejecuta si existe su fila; la manual exige rol.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo cambio de estado pasa por el puerto de transición.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — quién pone y quién quita cada issue.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — solo `PROCESSING` decide con los resultados de los controles.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-052 — Cada control es dueño de sus issues; `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED` y `EXTENDING_FAILED` solo los quita una persona: con Reprocesar o con la transición manual a `EXTRACTED`, que también vacían la lista de campos discrepantes, o, solo con `EXTENDING_FAILED`, con la repetición del paso 2

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (cada control de `PROCESSING`; transición manual a `EXTRACTED` o a `EXTENDING`; aceptar duplicada; Reprocesar) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`issues`, `stepTwoDiscrepancies`) |

### Enunciado

Cada control de `PROCESSING` es dueño de sus issues y en cada pasada informa de cuáles encontró; los issues nuevos son los actuales, menos los que poseen los controles que corrieron, más los encontrados, así que un issue que nadie posee en esa pasada se conserva. `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED` y `EXTENDING_FAILED` no los posee ningún control y solo los quita una persona: toda entrada manual a `EXTRACTED` (la transición genérica, aceptar duplicada y Reprocesar por la rutina compartida, también hacia `EXTENDING`) los quita junto con `TIMEOUT` y `SEND_ERP_ERROR` y vacía `stepTwoDiscrepancies`; la repetición del paso 2 (`IN_REVIEW` → `EXTENDING` con `EXTENDING_FAILED`) quita solo `EXTENDING_FAILED`. Un movimiento automático no quita nada.

### Casos exhaustivos

| # | Escritura | Issues | Discrepancias |
| - | --------- | ------ | ------------- |
| 1 | Control que encuentra su issue | Lo añade, una sola vez | — |
| 2 | Control que no lo encuentra | Lo quita | — |
| 3 | Control que no corrió (cambio vacío) | No cambia nada | — |
| 4 | Issue que ningún control posee en la pasada (`DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`, `RULE_REVIEW`…) | Se conserva | — |
| 5 | `PROCESSING` con solo un issue de los que quita una persona | Va a `IN_REVIEW`: necesita a una persona | — |
| 6 | Transición manual a `EXTRACTED` (genérica, aceptar duplicada) | Quita `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`, `TIMEOUT` y `SEND_ERP_ERROR`; conserva los de los controles | Vacía |
| 7 | Reprocesar sin `EXTENDING_FAILED` (desde `IN_REVIEW` o `ERROR`), a `EXTENDING` o `EXTRACTED` | Igual que el caso 6 | Vacía |
| 8 | Repetición del paso 2 (`IN_REVIEW` → `EXTENDING`) | Quita solo `EXTENDING_FAILED` | No cambia |
| 9 | Movimiento automático a `EXTRACTED` | No quita nada | No cambia |
| 10 | Transición manual a otro estado | No quita nada | No cambia |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.ts:16` — issues nuevos = actuales − poseídos + encontrados
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:62` — el proceso compone los cambios de los cinco controles (l.62-63)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.ts:15` — `businessPartnerPortalReprocessChanges`: lo que quita una entrada manual a `EXTRACTED`; `businessPartnerPortalRepeatStepTwoChanges` (l.32): solo `EXTENDING_FAILED`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:107` — la transición manual aplica uno u otro según el destino (l.107-110)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/force-duplicate/business-partner-portal-force-duplicate-purchase-invoice-header.handler.ts:86` — aceptar duplicada aplica los cambios de Reprocesar
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.ts:97` — Reprocesar por la rutina compartida con los cambios de Reprocesar
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:113` — `run`: aplica los cambios de issues sobre la fila leída con bloqueo, en la misma actualización que el estado (l.173-177)

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.spec.ts:'businessPartnerPortalApplyPurchaseInvoiceIssueChanges' > 'drops what a check owns and did not find, and adds what it found'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.spec.ts:'businessPartnerPortalApplyPurchaseInvoiceIssueChanges' > 'keeps an issue no check owns in this pass: the person-owned ones survive a reprocess'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.spec.ts:'businessPartnerPortalApplyPurchaseInvoiceIssueChanges' > 'changes nothing for a check that did not run (empty change)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'an invoice with an issue' > 'computes the issues as current minus the owned codes plus the found ones: a fixed issue goes, a person-owned one stays'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'an invoice with an issue' > 'still goes to review when the only issue left is one a person owns: it needs a person'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.spec.ts:'the changes of a manual move' > 'into EXTRACTED clears the issues only a person clears, TIMEOUT and SEND_ERP_ERROR, and empties the discrepancies'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.spec.ts:'the changes of a manual move' > 'into EXTRACTED clears no issue the checks own: the next PROCESSING clears or keeps them'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-reprocess-changes.function.spec.ts:'the changes of a manual move' > 'into EXTENDING clears EXTENDING_FAILED and nothing else'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'a manual entry into EXTRACTED' > 'clears nothing in an AUTOMATIC move into EXTRACTED: the person-owned issues and the discrepancies stay'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'a manual entry into EXTRACTED' > 'clears nothing in a manual move into another state'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.spec.ts:'issue changes' > 'add and remove are applied to the issues of the row read under the lock, in the same update as the state'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-051** — los issues y su estado propio.
- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — la lista de discrepancias que se vacía.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-046** — la repetición del paso 2.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-053 — Entrar en `EXTRACTED` encola el proceso; la toma de `PROCESSING` es atómica con `SELECT … FOR UPDATE`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (entrada en `EXTRACTED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`) |

### Enunciado

Tras confirmarse la entrada en `EXTRACTED` se encola un trabajo de proceso (`process-<id>`). El trabajo toma la factura moviéndola de `EXTRACTED` a `PROCESSING` solo si la fila, leída con `SELECT … FOR UPDATE` dentro de la transacción del movimiento, sigue en `EXTRACTED`, de modo que dos tomas simultáneas mueven la factura una sola vez. Después corren todos los controles, aunque uno anterior encuentre su issue, en este orden: identificación, campos obligatorios, veredicto, duplicados e impuestos. Si queda algún issue distinto de `RULE_REVIEW`, la factura pasa a `IN_REVIEW` escribiendo los issues en el mismo movimiento; si no, se quita `RULE_REVIEW` y se evalúa la tabla de negocio. Solo `PROCESSING` decide la salida con los resultados de los controles.

### Diagrama de cascada

```
EXTRACTED ──encola──► trabajo de proceso
                         │ toma (FOR UPDATE, solo si sigue en EXTRACTED)
                         ▼
                     PROCESSING
                         │ identificación → obligatorios → veredicto → duplicados → impuestos
                         ├─ algún issue (≠ RULE_REVIEW) ──► IN_REVIEW (+ issues)
                         └─ sin issues ──► tabla de negocio ──► APPROVED | BLOCKED | IN_REVIEW | (se queda)
```

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Entra en `EXTRACTED` | Encola `process-<id>` tras confirmar; un trabajo terminado se elimina antes de añadir y uno vivo absorbe el encolado |
| 2 | Falla el encolado | Se registra y no se lanza: el barrido lo vuelve a encolar (BR-BPP-PURCHASE-INVOICE-HEADER-055) |
| 3 | La fila bloqueada sigue en `EXTRACTED` | `EXTRACTED` → `PROCESSING` |
| 4 | La fila bloqueada ya no está en `EXTRACTED` | No escribe nada ni ejecuta ningún control |
| 5 | Dos tomas a la vez | Solo una mueve la factura |
| 6 | Algún control encuentra issue | Corren todos igualmente; `PROCESSING` → `IN_REVIEW` con los issues en el mismo movimiento, sin evaluar la tabla de negocio |
| 7 | Solo queda un issue de los que quita una persona | `IN_REVIEW` |
| 8 | Sin issues (o solo `RULE_REVIEW`) | Quita `RULE_REVIEW` si estaba y evalúa la tabla de negocio (BR-BPP-PURCHASE-INVOICE-HEADER-049); no escribe si los issues no cambian |
| 9 | Falla el proceso | El fallo llega a BullMQ, que registra el trabajo como fallido |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:78` — entrar en `EXTRACTED` encola el proceso
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing-producer.service.ts:35` — encolado con `jobId` `process-<id>`; un fallo se registra sin lanzar
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.worker.ts:14` — trabajo de proceso
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:46` — `main`: toma con `moveToIfIn` (l.47), controles en orden (l.51-60), salida a `IN_REVIEW` (l.65-69) o tabla de negocio (l.72-76)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:232` — `moveToIfIn`: lectura con bloqueo y guarda del estado esperado (`run`, l.144-156)

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing-producer.service.spec.ts:'enqueues one job carrying only the invoice id, under the job id process-<invoiceId>'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing-producer.service.spec.ts:'logs and does not throw when the enqueue fails: the caller already committed and the sweep enqueues again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'jobs' > 'enqueues the processing job with the invoice id when EXTRACTED is entered, even without a legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'the claim' > 'moves EXTRACTED to PROCESSING only if the locked row is still in EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'the claim' > 'ends without running any check or touching the invoice when the claim finds another state'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'the checks' > 'run in order: identification, required fields, verdict, duplicates, taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'the checks' > 'all run even when an earlier one found its issue'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'an invoice with an issue' > 'moves to IN_REVIEW writing both issues in the move, without evaluating the business table'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'an invoice with no issue' > 'evaluates the business table last and moves nothing itself'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'an invoice with no issue' > 'writes nothing when the issues did not change'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.spec.ts:'locked read' > 'writes nothing, transitions nothing and enters no state when the locked row is no longer in the expected state'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.worker.spec.ts:'lets a failure reach BullMQ, which records the job as failed'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-processing-claim.e2e-spec.ts:'moves a contended EXTRACTED invoice to PROCESSING exactly once when two claims run at the same time'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-processing-claim.e2e-spec.ts:'writes nothing when the invoice is no longer in EXTRACTED when the claim reads the locked row'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — identificación de `PROCESSING`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-047** — campos obligatorios.
- **BR-BPP-PURCHASE-INVOICE-HEADER-043** — veredicto.
- **BR-BPP-PURCHASE-INVOICE-HEADER-042** — duplicados.
- **BR-BPP-PURCHASE-INVOICE-HEADER-045** — impuestos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-049** — tabla de negocio.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — cómo se componen los issues.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-054 — `HOLD` pone `HELD` y pasa a `BLOCKED`; la liberación quita `HELD` y pasa a `APPROVED`; `APPROVE` solo mueve desde `PROCESSING`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (acciones `HOLD` y `APPROVE` de la tabla de negocio; fin del bloqueo; liberación manual) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`); aviso `HOLD_RELEASED` |

### Enunciado

La acción `HOLD` de la tabla de negocio exige un número entero de días mayor que 0, pasa la factura de `PROCESSING` a `BLOCKED` poniendo `HELD` en el mismo punto de guardado y, tras confirmar la evaluación, programa la liberación para esos días. La liberación, automática al vencer o manual con la operación «liberar bloqueo», solo actúa sobre una factura que sigue en `BLOCKED`, la pasa a `APPROVED` quitando `HELD` en el mismo movimiento y después envía el aviso `HOLD_RELEASED`; una transición manual genérica sobre una factura en `BLOCKED` se rechaza con 409. `APPROVE` solo mueve desde `PROCESSING`.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | `HOLD` con `days` entero > 0 en `PROCESSING` | `BLOCKED` con `HELD`; tras confirmar, programa la liberación con esos días |
| 2 | `HOLD` con `days` 0, negativo, decimal, texto o vacío | La acción falla |
| 3 | `HOLD` cuando otra acción ya movió la factura | Falla por la arista que falta; no se programa nada |
| 4 | Vence el bloqueo con la factura en `BLOCKED` | `APPROVED` en modo automático sin cuenta, quitando `HELD`; aviso `HOLD_RELEASED` |
| 5 | Vence el bloqueo con la factura ya fuera de `BLOCKED` | No mueve ni avisa |
| 6 | Liberación manual en `BLOCKED` | `APPROVED` en modo manual con la cuenta del usuario, quitando `HELD`; aviso |
| 7 | Liberación manual fuera de `BLOCKED` | 409 con la clave de traducción; no mueve nada |
| 8 | Transición manual genérica en `BLOCKED` | 409 que remite a liberar bloqueo |
| 9 | `APPROVE` en `PROCESSING` | `APPROVED` por arista automática sin cuenta |
| 10 | `APPROVE` fuera de `PROCESSING` (tras `HOLD` o `REVIEW`) | Falla y no deshace nada |
| 11 | Falla el movimiento de la liberación, o la factura no tiene sociedad | No hay aviso |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:144` — `APPROVE` solo desde `PROCESSING` (l.144-158) y `HOLD` con validación de `days` y `HELD` (l.160-179)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:109` — `main`: programa la liberación tras confirmar (l.154-164)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-release-producer.service.ts:33` — `schedule`: trabajo retardado de liberación
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-release.worker.ts:35` — liberación automática al vencer
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.ts:53` — liberador: exige `BLOCKED` (l.71), mueve a `APPROVED` quitando `HELD` (l.92-99) y avisa (l.101-114)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/release-hold/business-partner-portal-release-hold-purchase-invoice-header.handler.ts:29` — operación de liberación manual
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:74` — guarda 409 de la transición manual sobre `BLOCKED` (l.74-85)

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'HOLD' > 'moves the PERSISTED state to BLOCKED as an automatic transition, writes the stateId and HELD together and reports the days'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'APPROVE' > 'moves the PERSISTED PROCESSING state to APPROVED as an automatic transition with no account, then writes the stateId'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'actions of one evaluation share the persisted state' > 'HOLD then APPROVE: the invoice ends BLOCKED holding HELD and the APPROVE fails'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'HOLD' > 'schedules the release AFTER the commit, with the days of the HOLD action'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:'HOLD' > 'schedules nothing when the HOLD action failed'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.spec.ts:'automatic release (the hold expired)' > 'moves a blocked invoice to APPROVED in AUTOMATIC mode with no account, clearing HELD in the same move, then emits HOLD_RELEASED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.spec.ts:'automatic release (the hold expired)' > 'does NOT release again an invoice that is no longer in BLOCKED (released by hand before the job fired): no move, no notice'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.spec.ts:'manual release' > 'moves a blocked invoice in MANUAL mode with the current account, clearing HELD in the same move, then emits HOLD_RELEASED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.spec.ts:'manual release' > 'rejects an invoice that is not blocked with a 409 carrying statusCode and the translation key, and moves nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'an invoice in BLOCKED' > 'rejects a manual move with a 409 that points to release-hold: nothing is moved, no notice goes out'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-049** — la tabla de negocio que ofrece las acciones.
- **BR-BPP-PURCHASE-INVOICE-HEADER-050** — `APPROVED` encola el envío.
- **BR-BPP-PURCHASE-INVOICE-HEADER-051** — `HELD` es el único issue de `BLOCKED`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-055 — Un cron horario con advisory lock pasa a `ERROR` con `TIMEOUT` las facturas atascadas en `RECEIVED`, `EXTENDING` o `PROCESSING` y vuelve a encolar las de `EXTRACTED`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (cron horario en UTC) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`); cola de proceso |

### Enunciado

Cada hora (UTC) un barrido, bajo un advisory lock de PostgreSQL para que corra en una sola instancia, busca las facturas cuya última escritura es más antigua que el tiempo límite de la clave `businessPartnerPortal.processing.timeoutMinutes` (60 minutos si no tiene valor), leída en cada pasada. Las que están en `RECEIVED`, `EXTENDING` o `PROCESSING` pasan a `ERROR` con `TIMEOUT` como único issue, solo si el movimiento las encuentra todavía en ese estado al releerlas con bloqueo; las que esperan en `EXTRACTED` vuelven a encolar su trabajo de proceso sin moverse. Ningún otro estado se vigila, y entrar en `ERROR` con `TIMEOUT` no envía aviso.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Otra instancia tiene el lock | No lee la clave ni facturas; no hace nada |
| 2 | Clave sin valor | Límite de 60 minutos |
| 3 | La clave cambia entre dos pasadas | La siguiente pasada usa el nuevo valor |
| 4 | Factura en `RECEIVED`, `EXTENDING` o `PROCESSING` más antigua que el límite | `ERROR` con exactamente `[TIMEOUT]`, sustituyendo cualquier otro issue; sin aviso |
| 5 | Igual que el caso 4, pero salió de su estado entretanto | El movimiento devuelve `null`; el barrido sigue |
| 6 | Falla una factura | Se registra y se sigue con la siguiente |
| 7 | Factura en `EXTRACTED` más antigua que el límite | Vuelve a encolar el proceso; no se mueve |
| 8 | Factura en `SENT` o cualquier otro estado | No se consulta |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.ts:53` — barrido: `@Cron` horario en UTC (l.66), `run` con `pg_try_advisory_xact_lock` (l.70) y `sweep` (l.85)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.ts:126` — `moveToIfIn` a `ERROR` con `issues: [TIMEOUT]`; las de `EXTRACTED` se reencolan (l.138-140)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:92` — solo `SEND_ERP_ERROR` avisa al entrar en `ERROR`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.spec.ts:'runs hourly, in UTC, under its own name'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.spec.ts:'the lock' > 'acts on nothing when another instance holds the advisory lock: no key read, no invoice read, no move, no job'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.spec.ts:'the timeout' > 'is read from the key on every pass: a value changed between two passes applies to the next'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.spec.ts:'the timeout' > 'is 60 minutes when the key has no value'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.spec.ts:'invoices stuck in RECEIVED, EXTENDING or PROCESSING' > 'each one moves to ERROR holding exactly TIMEOUT (replacing any other issue) from its own state, which the mover re-reads under lock'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.spec.ts:'invoices stuck in RECEIVED, EXTENDING or PROCESSING' > 'leaves an invoice that left its state meanwhile alone: the mover answers null and the sweep goes on'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.spec.ts:'invoices waiting in EXTRACTED' > 'get their processing job enqueued again and are not moved'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-timeout.scheduler.spec.ts:'never asks for SENT nor any other state: only the four states of the flow are looked up'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.spec.ts:'entering ERROR' > 'sends no notice for TIMEOUT'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el trabajo de proceso que se reencola.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar saca la factura de `ERROR` y quita `TIMEOUT`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-056 — Reprocesar es una sola operación con permiso propio que, con la cuenta y el rol del usuario, repite el paso 2 si la factura tiene `EXTENDING_FAILED` y, en otro caso, identifica, decide otra vez el paso 2 y pasa a `EXTENDING` o `EXTRACTED` (desde `IN_REVIEW` o `ERROR`)

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (operación Reprocesar, REST y GraphQL) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, `stepTwoDiscrepancies`, proveedor y sociedad) |

### Enunciado

Reprocesar es una sola operación, protegida por su propio permiso `businessPartnerPortal.purchaseInvoiceHeader.reprocess`, que actúa con la cuenta del usuario para que la máquina compruebe el rol de la arista manual. Con la factura en `IN_REVIEW` y `EXTENDING_FAILED` repite solo el paso 2 (`IN_REVIEW` → `EXTENDING`); en cualquier otro caso de `IN_REVIEW`, o desde `ERROR`, ejecuta la rutina compartida: identifica, decide otra vez el paso 2 y pasa a `EXTENDING` o `EXTRACTED` con los cambios de una entrada manual. Fuera de `IN_REVIEW` y `ERROR` responde 409; si la factura sale de su estado antes del movimiento responde 409 y conserva estado e issues, aunque la identificación idempotente pueda haber actualizado proveedor y sociedad.

### Casos exhaustivos

| # | Estado | Issues | Resultado |
| - | ------ | ------ | --------- |
| 1 | `IN_REVIEW` | Con `EXTENDING_FAILED` | Transición manual a `EXTENDING` con la cuenta; quita solo `EXTENDING_FAILED` |
| 2 | `IN_REVIEW` | Sin `EXTENDING_FAILED` | Rutina compartida con la cuenta y origen `RE_IDENTIFICATION`: `EXTENDING` o `EXTRACTED`, quitando los issues que solo quita una persona, `TIMEOUT` y `SEND_ERP_ERROR` y vaciando las discrepancias |
| 3 | `ERROR` | Cualquiera, incluso `EXTENDING_FAILED` | Rutina compartida, como el caso 2; nunca la repetición directa del paso 2 |
| 4 | `APPROVED`, `BLOCKED`, `EXTRACTED` u otro | — | 409 `purchaseInvoiceNotReprocessable`; no mueve nada |
| 5 | `IN_REVIEW` o `ERROR` | La factura sale de su estado antes del movimiento | 409; estado e issues como estaban; la identificación pudo actualizar proveedor y sociedad |
| 6 | Cualquiera válido | La cuenta no tiene rol en la arista | La negativa de la máquina llega al llamador |
| 7 | — | La factura no existe | 404 |
| 8 | Pantalla de detalle | `IN_REVIEW` o `ERROR` | Ofrece Reprocesar; no decide el destino ni comprueba permisos |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.ts:58` — `main`: 409 fuera de `IN_REVIEW`/`ERROR` (l.78-80), repetición del paso 2 con `EXTENDING_FAILED` en `IN_REVIEW` (l.82-95), rutina compartida (l.97-103) y 409 si devuelve `null` (l.108)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts:34` — rutina compartida con la cuenta: movimiento manual condicionado al estado de partida
- `backend/src/@api/business-partner-portal/purchase-invoice-header/controllers/business-partner-portal-reprocess-purchase-invoice-header.controller.ts:26` — endpoint REST con el permiso propio
- `backend/src/@api/business-partner-portal/purchase-invoice-header/resolvers/business-partner-portal-reprocess-purchase-invoice-header.resolver.ts:24` — mutación GraphQL con el permiso propio
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:293` — permiso `businessPartnerPortal.purchaseInvoiceHeader.reprocess`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:527` — `flowActionsOf`: Reprocesar en `IN_REVIEW` y `ERROR`

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.spec.ts:'moves an IN_REVIEW invoice holding EXTENDING_FAILED to EXTENDING (repeat step 2)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.spec.ts:'an invoice in review without EXTENDING_FAILED, or in error' > 'runs the routine with the current account, so the roles of the manual edge are checked'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.spec.ts:'an invoice in review without EXTENDING_FAILED, or in error' > 'keeps clearing what a manual reprocess clears: the person-owned issues, TIMEOUT, SEND_ERP_ERROR and the discrepancies'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.spec.ts:'an invoice in review without EXTENDING_FAILED, or in error' > 'answers 409 when the invoice left its state before the move: the routine answers null and nothing was written'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.spec.ts:'never takes the direct repeat of step 2 from ERROR: the issue only decides inside IN_REVIEW'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.spec.ts:'runs the transition with the current account and in manual mode: the role of the edge is checked, never automatic'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/reprocess/business-partner-portal-reprocess-purchase-invoice-header.handler.spec.ts:'throws NotFoundException when the invoice does not exist'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'moves only from the expected state: the guard of the mover is what protects a row that left it'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'flowActionsOf' > 'offers Reprocess alone to an invoice in review without a duplicate'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida.
- **BR-BPP-PURCHASE-INVOICE-HEADER-046** — la repetición del paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — lo que quita una entrada manual.
- **BR-BPP-PURCHASE-INVOICE-HEADER-050** — única salida de `ERROR`.
- **BR-AUTOMATION-STATE-MACHINE-003** — la arista manual exige un rol autorizado.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-057 — Guardar solo guarda; solo se editan facturas en `IN_REVIEW` o `ERROR`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-review/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (guardado de la revisión y actualización por id) |
| Efecto en  | business-partner-portal/purchase-invoice-header y sus hijos (líneas, impuestos de línea, desglose, valores personalizados) |

### Enunciado

Guardar una factura solo guarda: escribe cabecera, líneas, impuestos de línea, desglose y valores personalizados en una transacción y, tras confirmar, solo vuelve a leer la factura; no evalúa ninguna tabla de reglas, no ejecuta controles, no identifica ni mueve la factura, ni siquiera cuando se le asigna un proveedor (la persona reprocesa). Solo se puede editar una factura cuyo estado es de categoría `REVIEW` o `ERROR` (`IN_REVIEW` o `ERROR`); en cualquier otra categoría el guardado responde 409 sin escribir nada, y la pantalla bloquea la edición con el mismo criterio.

### Casos exhaustivos

| # | Categoría del estado | Acción | Resultado |
| - | -------------------- | ------ | --------- |
| 1 | `REVIEW` o `ERROR` | Guardar | Escribe todo en una transacción; tras confirmar solo relee |
| 2 | `ENTRY`, `WAITING`, `READY_TO_SEND`, `SENT` o `ARCHIVED` | Guardar o actualizar | 409 con la clave de traducción y el número; no escribe nada |
| 3 | Categoría no cargada | Guardar | Se rechaza: un bloqueo nunca se abre por omisión |
| 4 | `REVIEW` | Guardar asignando un proveedor | Copia el maestro (BR-BPP-PURCHASE-INVOICE-HEADER-063); no mueve ni cambia issues |
| 5 | `REVIEW` | Falla una escritura hija o se rechaza un valor personalizado | Se revierte todo el guardado |
| 6 | Pantalla | Factura en `REVIEW` o `ERROR` | Editable; en otra categoría o sin factura, bloqueada |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-assert-purchase-invoice-header-is-editable.function.ts:16` — categorías editables `REVIEW` y `ERROR` (l.6-9)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:63` — `loadEditable`: lee la factura con la categoría y aplica el bloqueo (l.85)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts:208` — `afterCommit`: solo relee la factura
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:84` — guardado de la revisión en una transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:41` — actualización por id con el mismo bloqueo y sin efectos tras confirmar
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:512` — `isInvoiceEditable`: el mismo criterio en la pantalla

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-assert-purchase-invoice-header-is-editable.function.spec.ts:'businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable' > 'carries the translation key and the invoice number so the client can render the reason'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-assert-purchase-invoice-header-is-editable.function.spec.ts:'businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable' > 'rejects an invoice whose state category was not loaded, so a lock never opens by omission'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'afterCommit' > 'only re-reads the saved invoice, with the caller constraint and handler meta: a save runs no rules and moves nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'afterCommit' > 'depends on neither the rules evaluation, the identification nor the state mover'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'before any write' > 'rejects a locked invoice with 409 and writes and even reads the context never'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'after the commit' > 'only re-reads the invoice: a save evaluates no rules table, moves nothing and identifies nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'after the commit' > 'does not move nor change the issues of an invoice that got a supplier: the reviewer reprocesses'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'a save only saves' > 'stores the data and runs nothing after the commit: no rules table, no check, no move'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'save' > 'stores header, lines, line taxes, breakdown and custom fields, and runs no rules table'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'save' > 'edition lock and payment method' > 'answers 409 for an invoice in SENT, writes nothing and runs no rule'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts:'edition lock by state category' > 'rejects the edition of an invoice whose state is in the SENT category'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la revisión deriva los importes en el servidor.
- **BR-BPP-PURCHASE-INVOICE-HEADER-063** — copia del maestro al asignar en la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar devuelve la factura al flujo tras guardar.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-058 — Una subida al FTP fallida deja la factura en `SENT` con `ARCHIVE_FAILED`, que se quita cuando un reintento termina bien

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | openspec/changes/archive/2026-10-24-split-invoice-state-and-issues/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md |
| Trigger en | business-partner-portal/purchase-invoice-header (evento de envío confirmado; prueba de conexión de archivo de la sociedad) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`); business-partner-portal/purchase-invoice-trace (`ARCHIVED`, `ARCHIVE_FAILED`) |

### Enunciado

Tras el envío confirmado, el trabajo de archivado sube el documento al FTP de la sociedad mientras la factura siga en la categoría `SENT`. Una subida confirmada pasa la factura a `ARCHIVED` quitando `ARCHIVE_FAILED` en el mismo movimiento, con la traza `ARCHIVED`. Si la subida falla sin remedio o agota los intentos, la factura se queda en `SENT`, se pone `ARCHIVE_FAILED` (sin duplicarlo y conservando los demás issues) junto con la traza `ARCHIVE_FAILED` en una sola transacción, y nunca se borra nada. Una prueba de conexión correcta de la sociedad vuelve a encolar todas sus facturas en `SENT`.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Factura fuera de la categoría `SENT` | El trabajo no hace nada |
| 2 | Subida confirmada | `SENT` → `ARCHIVED`, quitando `ARCHIVE_FAILED`, con la traza `ARCHIVED` en la transacción del movimiento; sin aviso |
| 3 | Fallo de transporte con intentos | Reintento; la factura sigue en `SENT` |
| 4 | Intentos agotados | Traza `ARCHIVE_FAILED` de tipo `TRANSPORT` y `ARCHIVE_FAILED` en una transacción; sigue en `SENT` |
| 5 | Fallo de configuración o de datos sin remedio | Igual que el caso 4, con tipo `CONFIGURATION` o `DATA`, al momento |
| 6 | Un reintento posterior vuelve a fallar | `ARCHIVE_FAILED` no se duplica |
| 7 | Falla la escritura de la traza | No se pone el issue |
| 8 | Prueba de conexión correcta de la sociedad | Vuelve a encolar sus facturas en `SENT`; el siguiente archivado correcto quita `ARCHIVE_FAILED` |
| 9 | Prueba de conexión fallida | No encola nada |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.listener.ts:26` — el evento de envío confirmado encola el archivado
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.ts:82` — `process`: solo en `SENT`; mueve a `ARCHIVED` quitando `ARCHIVE_FAILED` (l.111-127)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.ts:136` — `onWorkerFailed`: traza y `ARCHIVE_FAILED` en una transacción; la factura sigue en `SENT` (l.165-188)
- `backend/src/@app/business-partner-portal/legal-entity/application/test-archive-connection/business-partner-portal-test-archive-connection-legal-entity.handler.ts:82` — `enqueueSentInvoices`: reencola las facturas en `SENT` tras una prueba correcta

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.spec.ts:'a confirmed archive' > 'moves the invoice to ARCHIVED after the upload, never before, clearing ARCHIVE_FAILED in the same move'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.spec.ts:'a confirmed archive' > 'writes the ARCHIVED trace with the remote path inside the transaction of the move'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.spec.ts:'a failed attempt' > 'never deletes anything and never moves the invoice itself when the archive fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.spec.ts:'onWorkerFailed' > 'writes an ARCHIVE_FAILED trace of kind TRANSPORT and moves nothing when the attempts are exhausted: the invoice stays in SENT'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.spec.ts:'onWorkerFailed' > 'sets ARCHIVE_FAILED with the trace in ONE transaction, keeping the issues the invoice holds'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.spec.ts:'onWorkerFailed' > 'does not duplicate ARCHIVE_FAILED when a later retry fails again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.spec.ts:'onWorkerFailed' > 'sets the issue and writes the trace together or not at all: a failed trace write sets no issue'`
- `backend/src/@app/business-partner-portal/legal-entity/application/test-archive-connection/business-partner-portal-test-archive-connection-legal-entity.handler.spec.ts:'when the connection works' > 'enqueues again every invoice of the SENT category, and only those'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-050** — el envío confirmado que precede al archivado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-051** — `ARCHIVE_FAILED` es el issue de `SENT`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-059 — Sustituye a -038: el resolver desempata por el nombre leído entre los proveedores que comparten el CIF, no asigna el proveedor del canal si el CIF leído no coincide y nunca sobrescribe un CIF leído de proveedor o de cliente que discrepa del maestro; repetido sobre los mismos datos da el mismo resultado y no escribe cabecera ni trazas de copia (con varios candidatos repite la traza del desempate)

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-362 |
| Trigger en | business-partner-portal/purchase-invoice-header (identificación en `RECEIVED` con origen `IDENTIFICATION` y en cada `PROCESSING` con origen `RE_IDENTIFICATION`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`businessPartnerId`, `legalEntityId` y los datos fiscales copiados); business-partner-portal/purchase-invoice-trace (líneas de copia y traza informativa `SUPPLIER_NAME_TIEBREAK`) |

### Enunciado

El primer paso de la identificación (el «resolver») asigna `businessPartnerId` y `legalEntityId` a partir de los CIF que lleva la factura y decide solo con los datos actuales, sin marcas de pasadas anteriores. Un CIF leído que contradice al maestro nunca se sobrescribe ni se da por bueno: el proveedor del canal PORTAL no se asigna si su CIF no coincide con el leído (BR-BPP-PURCHASE-INVOICE-HEADER-041), y una sociedad solo se asigna por coincidencia única del CIF de cliente. Cuando el CIF leído coincide con varios proveedores, el nombre leído (`supplierLegalName`) desempata solo entre ellos: no corrige ningún dato leído, porque el CIF coincide con todos, y solo elige entre proveedores válidos. Nombre leído y nombres de los proveedores se normalizan (mayúsculas, sin acentos ni puntuación, sin formas jurídicas como `S.A.`, `S.L.` o `SLU`) y se comparan por palabras: la puntuación de cada candidato es la proporción de palabras del nombre más corto que aparecen en el otro, de modo que un prefijo o sufijo extra no penaliza. Se asigna el candidato con mejor puntuación solo si alcanza el umbral y le saca al segundo al menos el margen mínimo (nunca con empate); sin ganador claro, o sin nombre leído, el resultado sigue siendo `SEVERAL` y la factura va a revisión. Umbral y margen son claves key-value (`businessPartnerPortal.identification.supplierNameMatch.threshold`, por defecto 0,8, y `.margin`, por defecto 0,3) que se leen en cada identificación con varios candidatos. Siempre que el desempate corre (dos o más candidatos), con o sin ganador, el resolver escribe en la misma transacción una traza informativa `SUPPLIER_NAME_TIEBREAK` con el nombre leído, cada candidato con su puntuación y el proveedor ganador (nulo si no hay); la traza nunca se lee para decidir. El resolver no mueve la factura ni pone issues: devuelve un resultado en memoria para el veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-043). La actualización de la cabecera y las líneas de traza de la copia se confirman o se revierten juntas, y una segunda pasada sobre los mismos datos da el mismo resultado y no escribe la cabecera ni las trazas de copia; con varios candidatos escribe de nuevo la traza `SUPPLIER_NAME_TIEBREAK`.

### Casos exhaustivos

| # | Lado | Situación | Resultado |
| - | ---- | --------- | --------- |
| 1 | Proveedor | Canal PORTAL, factura sin proveedor, el CIF leído coincide con el del proveedor del canal, o falta alguno de los dos CIF | Asigna el proveedor del canal (`ASSIGNED_BY_CHANNEL`) y copia su maestro (BR-BPP-PURCHASE-INVOICE-HEADER-039), aunque no sea de tipo `SUPPLIER` |
| 2 | Proveedor | Canal PORTAL, el CIF leído contradice al del proveedor del canal | No asigna el del canal; busca el CIF leído entre los proveedores (BR-BPP-PURCHASE-INVOICE-HEADER-041) |
| 3 | Proveedor | Factura con proveedor asignado cuyo CIF coincide con el leído, o cuyo maestro no tiene CIF | Lo conserva (`KEPT`) sin copiar nada |
| 4 | Proveedor | Factura sin canal PORTAL, o con un proveedor asignado cuyo CIF ya no coincide: un único proveedor de tipo `SUPPLIER` comparte una clave del CIF leído | Asigna ese proveedor (`ASSIGNED_BY_TIN`) y copia su maestro |
| 5 | Proveedor | Como el caso 4, con varios candidatos y sin ganador claro por nombre (por debajo del umbral, empate, margen insuficiente o sin nombre leído) | No asigna ninguno (`SEVERAL`); un proveedor asignado antes queda vacío |
| 5b | Proveedor | Como el caso 4, o como el caso 2 (canal PORTAL cuyo proveedor contradice el CIF leído), con dos o más candidatos y un nombre leído que alcanza el umbral con el margen mínimo sobre el segundo | Asigna ese candidato (`ASSIGNED_BY_TIN`) y copia su maestro; en ambos casos, con varios candidatos, escribe la traza `SUPPLIER_NAME_TIEBREAK` |
| 6 | Proveedor | Como el caso 4, sin candidatos o sin CIF leído | No asigna ninguno (`NOT_FOUND`); un proveedor asignado antes queda vacío |
| 7 | Sociedad | El CIF de cliente leído coincide con la sociedad asignada | La conserva (`KEPT`) sin copiar nada |
| 8 | Sociedad | Una única sociedad coincide con el CIF de cliente leído | La asigna (`ASSIGNED_BY_TIN`), aunque sustituya a la del canal, y copia su maestro |
| 9 | Sociedad | Ninguna o varias coinciden, o falta el CIF de cliente | Conserva la sociedad asignada (o ninguna), no copia nada y no toca el CIF leído (`WITHOUT_LEGAL_ENTITY`, con el CIF leído para la traza) |
| 10 | Ambos | Segunda pasada sobre los mismos datos | Mismo resultado; no escribe cabecera ni trazas de copia (con varios candidatos escribe de nuevo la traza `SUPPLIER_NAME_TIEBREAK`) |
| 11 | Ambos | Falla la escritura de una línea de traza | No persiste nada: la cabecera se revierte con la traza |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:104` — servicio del resolver; `main` (l.119) decide proveedor y sociedad con la factura tal como se leyó y escribe cabecera y trazas en una transacción (l.158-172), o nada si no cambió nada
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:183` — `resolveSupplier`: canal PORTAL (l.196-229), conservación (l.232-242) y búsqueda por CIF (l.244-254), ambos con el desempate por nombre
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:258` — `resolveByReadTin`: busca los proveedores por el CIF leído y asigna al ganador, o devuelve cuántos coincidieron y la traza del desempate; lo comparten el canal PORTAL y la búsqueda por CIF
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:283` — `pickCandidate`: con varios candidatos lee umbral y margen y aplica el desempate por nombre
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-name-match.function.ts:71` — `businessPartnerPortalChooseSupplierByName`: ganador claro por umbral, margen y sin empate; `:50` puntuación por palabras y `:33` normalización del nombre
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:325` — `searchSuppliers`: solapamiento de `tinKeys` y tipo `SUPPLIER`, la misma consulta en las dos ramas, con el tenant cargado porque su nombre es el que se compara
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:358` — `resolveLegalEntity`: conservación, coincidencia única con copia y conservación sin copia

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'assigns the channel supplier and reports no mismatch when it has no tin in the master: nothing contradicts the CIF read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'reports no mismatch when the read CIF is missing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'PORTAL channel' > 'assigns the channel supplier even when it is not of type SUPPLIER'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'keeps the assigned supplier without a copy when the CIF matches its tin'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'keeps an assigned supplier whose master tin is NULL: a PORTAL re-evaluation never reports NOT_FOUND'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'searches by the stored keys of the invoice CIF among the SUPPLIER partners and assigns the only candidate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'assigns none and reports SEVERAL when two candidates share the CIF'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'clears a previously assigned supplier whose CIF no longer matches anything'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier' > 'reports NOT_FOUND without searching when the invoice carries no CIF'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'keeps the assigned legal entity without a copy when the customer CIF matches'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'lets a unique customer CIF match override the channel legal entity and copies it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'gives the same outcome and writes nothing when that invoice is identified again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'legal entity' > 'treats a missing customer CIF like one without a legal entity: keeps the assigned one and copies nothing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'persistence' > 'writes the header update and the copy trace lines in one transaction with the transaction in the repository options'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'persistence' > 'persists nothing when a trace write rejects'`

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier name tie-break' > 'TIN lookup (case 3)' > 'assigns the candidate whose name matches the read one and copies its master data'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier name tie-break' > 'TIN lookup (case 3)' > 'assigns the right candidate among ten'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier name tie-break' > 'TIN lookup (case 3)' > 'reads both keys on every identification, so a change applies to the next run'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier name tie-break' > 'PORTAL channel whose supplier contradicts the CIF read (case 1)' > 'assigns the candidate whose name matches and reports no mismatch'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-name-match.function.spec.ts:'businessPartnerPortalChooseSupplierByName' > 'has no winner when two candidates tie'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-name-match.function.spec.ts:'businessPartnerPortalChooseSupplierByName' > 'picks a winner whose lead equals the margin even when the float subtraction falls short'`

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier name tie-break' > 'trace' > 'writes the candidates with their scores and the winner, in the transaction of the other writes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier name tie-break' > 'trace' > 'writes the scores with a null winner when no candidate wins, and nothing else is written'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — comparación de CIF por claves normalizadas que usa el resolver.
- **BR-BPP-PURCHASE-INVOICE-HEADER-063** — copia del maestro al asignar.
- **BR-BPP-PURCHASE-INVOICE-HEADER-041** — rama del canal PORTAL cuando el CIF leído lo contradice.
- **BR-BPP-PURCHASE-INVOICE-HEADER-043** — el veredicto convierte el resultado en issues.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — puntos en los que corre la identificación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-038** — derogada; esta regla la sustituye.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — derogada antes por -038, que esta regla continúa.

## BR-BPP-PURCHASE-INVOICE-HEADER-060 — Sustituye a -044: el final de la extracción, en `RECEIVED`, pasa a `IN_REVIEW` con `EXTRACTION_FAILED`; si no, enruta: una factura dudosa sin proveedor concluido va a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, sin pasar por el modelo, y el resto a `EXTENDING` o `EXTRACTED`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | Backlog T-364 (pasar por el modelo la factura dudosa con proveedor concluido); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-044 |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura); business-partner-portal/purchase-invoice-header (fin de la extracción en `RECEIVED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, valores personalizados de cabecera); business-partner-portal/purchase-invoice-trace (`EXTRACTION_HANDLER_ERROR`) |

### Enunciado

Al terminar la extracción, con la factura en `RECEIVED`, se guardan los valores extraídos de las definiciones activas de cabecera, se emite el evento «factura extraída» y se espera a todos sus oyentes. Si falló un oyente o el guardado de valores, la factura pasa de `RECEIVED` a `IN_REVIEW` con `EXTRACTION_FAILED` (más `DOUBTFUL_DOCUMENT` si el documento era dudoso), en un solo movimiento y sin identificar. Si no, la rutina compartida identifica al proveedor (CIF leído, CIF del texto y desempate por nombre) y decide. Una factura no dudosa sigue como antes: decide el paso 2 y pasa a `EXTENDING` o `EXTRACTED`. Una factura dudosa (su documento se clasificó `DOUBTFUL`, BR-BPP-SUPPLIER-DOCUMENT-024) se decide primero por su proveedor: con el proveedor sin concluir (`SEVERAL`, `NOT_FOUND` o `TIN_MISMATCH`) pasa a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, sin decidir el paso 2 y sin llamar al modelo; con el proveedor concluido (`ASSIGNED_BY_CHANNEL`, `ASSIGNED_BY_TIN`, `ASSIGNED_BY_RULE` o `KEPT`) sigue el camino normal, y el paso 2 pide siempre los campos que causaron la duda (BR-BPP-PURCHASE-INVOICE-HEADER-061). La decisión del paso 2 no se escribe en la traza.

### Casos exhaustivos

| # | Documento | Oyentes y guardado de valores | Resultado |
| - | --------- | ----------------------------- | --------- |
| 1 | No dudoso | Todos bien | Rutina compartida desde `RECEIVED` con origen `IDENTIFICATION`: `EXTENDING` si hace falta el paso 2, `EXTRACTED` si no; sin traza |
| 2 | Dudoso, proveedor concluido (`ASSIGNED_BY_CHANNEL`, `ASSIGNED_BY_TIN`, `ASSIGNED_BY_RULE`, `KEPT`) | Todos bien | Rutina compartida desde `RECEIVED`: `EXTENDING` (el paso 2 pide los campos causantes de la duda); si la decisión no pide ningún campo, `EXTRACTED`; sin `DOUBTFUL_DOCUMENT` en este punto |
| 2b | Dudoso, proveedor sin concluir (`SEVERAL`, `NOT_FOUND`, `TIN_MISMATCH`) | Todos bien | `RECEIVED` → `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, tras los oyentes y tras identificar; sin decidir el paso 2 ni llamar al modelo; sin los issues de proveedor, que pone `PROCESSING` |
| 3 | No dudoso | Falla un oyente | Traza `EXTRACTION_HANDLER_ERROR` por oyente fallido, sin cuenta; `IN_REVIEW` con `EXTRACTION_FAILED` |
| 4 | Dudoso | Falla un oyente | Un solo movimiento a `IN_REVIEW` con los dos issues, sin identificar |
| 5 | Cualquiera | El almacén rechaza un valor, o no se pueden leer las definiciones | Traza con el paso; sigue con los oyentes y va a `IN_REVIEW` con `EXTRACTION_FAILED` (más `DOUBTFUL_DOCUMENT` si era dudoso), sin identificar |
| 6 | Cualquiera | Un oyente lento | Se espera a todos antes de mover |
| 7 | Cualquiera | El movimiento falla | Falla visiblemente: la factura no se queda en silencio en `RECEIVED` |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts` — `main`: guarda valores, espera a los oyentes, traza fallos, va a `IN_REVIEW` con `EXTRACTION_FAILED` (y `DOUBTFUL_DOCUMENT` si era dudoso) o llama a la rutina compartida con `isDoubtful`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts` — `main`: identifica; con `isDoubtful` y proveedor sin concluir mueve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` sin decidir el paso 2

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'custom field values of the header' > 'saves before the listeners run and before the routing (identification, step 2 decision and move)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'custom field values of the header' > 'when the store rejects a value' > 'does not make the flow throw, still runs the listeners and sends the invoice to review without identification'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'order (the flow waits for every handler)' > 'routes a clean invoice from RECEIVED and writes no trace'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'order (the flow waits for every handler)' > 'never writes the EXTRACTION_STEP_TWO_REQUESTED trace: the decision travels nowhere'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'hands the invoice to the shared routine with the RECEIVED state and the IDENTIFICATION origin: it identifies, decides step 2 and moves there'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'routes a doubtful document too, telling the routine it is doubtful: the supplier decides where it goes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'does not route when a listener failed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'doubtful document' > 'is routed after the handlers, not moved to review by this service'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'a failing handler' > 'leaves the invoice in review holding EXTRACTION_FAILED instead of losing it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'a failing handler' > 'moves a doubtful invoice with a failing handler to review once, holding both issues'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'fails visibly when the mover cannot move the invoice, instead of leaving the invoice silently in RECEIVED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'doubtful document' > 'goes to IN_REVIEW holding DOUBTFUL_DOCUMENT, without deciding step 2, when the supplier is SEVERAL'` (también `NOT_FOUND` y `TIN_MISMATCH`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'doubtful document' > 'goes the usual way (EXTENDING when step 2 is needed) when the supplier is ASSIGNED_BY_CHANNEL'` (también `ASSIGNED_BY_TIN`, `ASSIGNED_BY_RULE` y `KEPT`)

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-013** — crea la factura y confirma la transacción que precede a este flujo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida.
- **BR-BPP-PURCHASE-INVOICE-HEADER-061** — el paso 2 que puede seguir y que pide siempre los campos causantes de la duda.
- **BR-BPP-SUPPLIER-DOCUMENT-024** — la clasificación `DOUBTFUL` que marca la factura dudosa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — quién quita `DOUBTFUL_DOCUMENT` y `EXTRACTION_FAILED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-044** — derogada; esta regla la sustituye.

### Derogación

Derogada el 2026-11-07 por **BR-BPP-PURCHASE-INVOICE-HEADER-062** (Backlog T-374).
Razón: una factura dudosa con el proveedor sin concluir ya no va a `IN_REVIEW` solo con `DOUBTFUL_DOCUMENT`: lleva además la incidencia de su proveedor; el Enunciado y el caso 2b originales («sin los issues de proveedor») ya no describen ese caso. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-061 — Sustituye a -046: el paso 2 se decide en cada retorno al flujo, corre en `EXTENDING` y termina en `EXTRACTED` guardando la lista de campos discrepantes, salvo una factura dudosa cuyos campos causantes no confirma el modelo, que termina en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`; si falla, pasa a `IN_REVIEW` con `EXTENDING_FAILED`, desde donde la transición manual `IN_REVIEW` -> `EXTENDING`, permitida solo con ese issue, repite el paso 2; ningún paso lee la traza

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | Backlog T-364 (pasar por el modelo la factura dudosa con proveedor concluido); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-046 |
| Trigger en | business-partner-portal/purchase-invoice-header (decisión en la rutina compartida; entrada en `EXTENDING`; transición manual `IN_REVIEW` → `EXTENDING`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, `stepTwoDiscrepancies`, valores leídos, `extractedData`); business-partner-portal/purchase-invoice-trace (`EXTRACTION_STEP_TWO_FIELDS_READ`, `EXTRACTION_HANDLER_ERROR`) |

### Enunciado

El paso 2 (una segunda lectura del documento por un modelo) se decide con datos guardados cada vez que la rutina compartida devuelve la factura al flujo: hace falta si el perfil efectivo tiene algún campo, si un campo del diccionario con valor tiene una confianza del paso 1 bajo el umbral `businessPartnerPortal.extractionStepTwo.confidenceThreshold` (un umbral nulo apaga ese disparador) o si la factura es dudosa. Una factura es dudosa cuando el documento enlazado (1:1) tiene `classification = DOUBTFUL` (BR-BPP-SUPPLIER-DOCUMENT-024); sus campos causantes se recalculan en cada decisión con datos guardados: `supplierInvoiceNumber`, `invoiceDate` y `totalAmount` cuya confianza de `extractedData.header.confidence` está bajo `businessPartnerPortal.documentExtraction.doubtThreshold`; una confianza nula o ausente cuenta como 0, como en el clasificador, así que un valor que el paso 2 sustituyó (confianza nula) vuelve a contar como causante en una decisión posterior. De una factura dudosa el paso 2 pide SIEMPRE esos campos, aunque superen el umbral del paso 2 o este esté apagado; un doubtThreshold que no es un número hace fallar la decisión de forma visible. La decisión corre en cada retorno al flujo de la rutina compartida, así que Reprocesar una factura dudosa desde `IN_REVIEW` (sin `EXTENDING_FAILED`) vuelve a pedir esos campos al modelo; Reprocesar desde `ERROR` también pasa por la rutina compartida, así que una factura dudosa vuelve a pedir los campos causantes aunque una persona la hubiera aceptado con el movimiento manual a `EXTRACTED`, y la salida de la persona sigue siendo ese movimiento manual a `EXTRACTED`, que nunca ejecuta el paso 2. Entrar en `EXTENDING` encola el trabajo, que en cada intento recalcula los campos a leer; solo sustituye un valor que sigue igual al extraído, conserva una corrección humana, nunca crea posiciones ni escribe un campo `ENCRYPTED`, y en una transacción escribe lo leído, la traza y la lista `stepTwoDiscrepancies` (sustituyendo la anterior, sin valores) mientras mueve la factura a `EXTRACTED`; no pone issues. La excepción es la factura dudosa: con la conciliación en memoria, si algún campo causante no se encontró (`NOT_FOUND`), se sustituyó con discrepancia (`REPLACED` discrepante) o no tiene entrada, la misma transacción la mueve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` en lugar de a `EXTRACTED`; `EXTENDING` → `EXTRACTED` y `EXTENDING` → `IN_REVIEW` comparten escrituras y lista `stepTwoDiscrepancies`. Cuentan como confirmados `EQUAL`, `REPLACED` sin discrepancia y `KEPT_HUMAN_CORRECTION`, con o sin discrepancia: con `EQUAL` o `KEPT_HUMAN_CORRECTION` el valor actual es de una persona y prevalece. La decisión no lee la traza. Si agota los intentos, el error no tiene remedio, el almacén rechaza los valores personalizados o falla el encolado, la factura pasa a `IN_REVIEW` con `EXTENDING_FAILED`, desde donde la transición manual `IN_REVIEW` → `EXTENDING`, permitida solo con ese issue, repite el paso 2. Ningún paso lee la traza.

### Diagrama de cascada

```
rutina compartida ──decisión──► EXTENDING ──trabajo──► EXTRACTED (stepTwoDiscrepancies)
                                   │
                                   ├─ factura dudosa y campo causante no confirmado
                                   │    ▼
                                   │  IN_REVIEW + DOUBTFUL_DOCUMENT (mismas escrituras)
                                   │
                                   └─ fallo agotado / sin remedio / rechazo / encolado fallido
                                        ▼
                                   IN_REVIEW + EXTENDING_FAILED
                                        │ transición manual (solo con el issue)
                                        ▼
                                   EXTENDING (quita EXTENDING_FAILED)
```

### Casos exhaustivos

| # | Momento | Situación | Resultado |
| - | ------- | --------- | --------- |
| 1 | Decisión | El perfil efectivo tiene al menos un campo, obligatorio o no | `EXTENDING`; se piden los campos del perfil |
| 2 | Decisión | Perfil vacío; un campo del diccionario con valor bajo el umbral | `EXTENDING`; se pide ese campo con el contexto del diccionario |
| 3 | Decisión | Perfil vacío; todas las confianzas en o sobre el umbral, o umbral nulo | `EXTRACTED` |
| 4 | Decisión | Campo sin valor, sin confianza o fuera del diccionario | No dispara el paso 2 |
| 5 | Trabajo | La factura ya no está en `EXTENDING` | No hace nada |
| 6 | Trabajo | Respuesta del modelo | Sustituye solo valores iguales al extraído (`REPLACED`), conserva los distintos (`KEPT_HUMAN_CORRECTION`); guarda en la misma transacción que el paso a `EXTRACTED` la lista de entradas discrepantes `{ scope, origin, code, positionId }`; sin issues |
| 7 | Trabajo | Nada que leer | No llama al modelo y pasa a `EXTRACTED` |
| 8 | Trabajo | Lote pendiente | Se aplaza sin registrar fallo y recoge después con la referencia guardada |
| 9 | Trabajo | Fallo del modelo con intentos | Se reintenta con espera exponencial sin escribir nada |
| 10 | Trabajo | Intentos agotados o error sin remedio | Traza `EXTRACTION_HANDLER_ERROR`; `EXTENDING` → `IN_REVIEW` con `EXTENDING_FAILED` |
| 11 | Trabajo | El almacén rechaza los valores personalizados | No reintenta; traza y `IN_REVIEW` con `EXTENDING_FAILED`, sin pasar por `EXTRACTED` |
| 12 | Encolado | Falla al entrar en `EXTENDING` | Traza del paso de encolado y `IN_REVIEW` con `EXTENDING_FAILED` |
| 13 | Transición manual `IN_REVIEW` → `EXTENDING` | Con `EXTENDING_FAILED` | Se acepta, quita solo ese issue y encola un trabajo nuevo (id distinto) |
| 14 | Transición manual a `EXTENDING` | Sin `EXTENDING_FAILED`, también desde `ERROR` | Se rechaza; a `EXTENDING` desde `ERROR` solo llega Reprocesar |
| 15 | Decisión | Factura dudosa con un campo causante sobre el umbral del paso 2 (o umbral nulo) | `EXTENDING`; se pide ese campo con el contexto del diccionario |
| 16 | Decisión | Factura no dudosa | Sin campos causantes; decide como en los casos 1 a 4 |
| 17 | Decisión | Factura dudosa y `doubtThreshold` que no es un número | Falla visiblemente; la factura no se mueve |
| 18 | Trabajo | Factura dudosa; cada campo causante sale `EQUAL`, `REPLACED` sin discrepancia o `KEPT_HUMAN_CORRECTION` | Como el caso 6: `EXTRACTED`, sin issues |
| 19 | Trabajo | Factura dudosa; un campo causante sale `REPLACED` discrepante | `EXTENDING` → `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, con las escrituras y la lista `stepTwoDiscrepancies` en la misma transacción |
| 20 | Trabajo | Factura dudosa; el modelo no encuentra un campo causante (`NOT_FOUND`) o el campo no tiene entrada | `EXTENDING` → `IN_REVIEW` con `DOUBTFUL_DOCUMENT` |
| 21 | Trabajo | Factura no dudosa con discrepancias | `EXTRACTED` como en el caso 6; la tabla de negocio decide |
| 22 | Reprocesar | Factura dudosa en `IN_REVIEW` sin `EXTENDING_FAILED`, con proveedor o sin él | La rutina compartida decide otra vez el paso 2 y vuelve a pedir los campos causantes; sin proveedor, el modelo lee con el perfil por defecto y `PROCESSING` pone después `WITHOUT_SUPPLIER` |
| 23 | Reprocesar | Factura dudosa en `ERROR`, aunque una persona la aceptara antes con el movimiento manual a `EXTRACTED` | La rutina compartida decide otra vez el paso 2 y vuelve a pedir los campos causantes; el movimiento manual a `EXTRACTED` no ejecuta nunca el paso 2 y sigue siendo la salida de la persona |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts:42` — decisión pura: disparadores de perfil y de baja confianza y campos a leer
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.ts:54` — reúne perfil, diccionario, instantánea y umbral; la usan la rutina compartida y el trabajo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts:54` — la rutina compartida decide el paso 2 tras identificar
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:90` — `process`: solo en `EXTENDING` (l.95); concilia y mueve a `EXTRACTED`, o a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` si la duda sigue en pie, con `stepTwoDiscrepancies` (l.144-157); rechazo de valores a revisión (l.159-166)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:178` — `onWorkerFailed`: intentos agotados o error sin remedio a `IN_REVIEW` con `EXTENDING_FAILED` (`sendToReview`, l.254)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts:82` — conciliación de lo leído con lo actual y lo extraído
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.ts:48` — encolado; un fallo lleva a `IN_REVIEW` con `EXTENDING_FAILED` (`failVisibly`, l.66)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:94` — guarda de la transición manual a `EXTENDING`: exige `EXTENDING_FAILED` (l.94-105) y quita solo ese issue (l.109-110)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-entered.service.ts:73` — entrar en `EXTENDING` encola el trabajo

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'profile trigger' > 'is needed when the profile has one field, required or not'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'is needed with an empty profile when a dictionary field with a value is under the threshold'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'businessPartnerPortalDecideExtractionStepTwo' > 'low-confidence trigger' > 'is not needed with a null threshold, whatever the confidences are'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'moves to EXTENDING when step 2 is needed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'moves to EXTRACTED when step 2 is not needed'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a direct answer' > 'stores in the move, replacing the previous list, only the discrepant entries as { scope, origin, code, positionId } with no value, and sets no issue'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a direct answer' > 'writes inside the transaction of the move to EXTRACTED, so the writes and the move commit or roll back together'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a direct answer' > 'does not call the model when there is nothing to read, and still moves to EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the value store rejected the custom values' > 'moves the invoice from EXTENDING straight to IN_REVIEW adding EXTENDING_FAILED in one move, without passing through EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'onWorkerFailed' > 'traces the failure and moves the invoice to IN_REVIEW with EXTENDING_FAILED when the attempts are exhausted'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'a failed enqueue' > 'moves the invoice to IN_REVIEW adding EXTENDING_FAILED, so the stuck invoice is visible and can repeat step 2'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'gives a reprocess of the same invoice a different job id, so a retained completed job cannot swallow it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'KEEPS a human correction: the current value differs from what step 1 extracted'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'businessPartnerPortalReconcileExtractionStepTwo' > 'header fixed fields' > 'treats a field with no extracted value as extracted empty: a gap step 2 filled is not a discrepancy'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'the repeat of step 2: a manual move into EXTENDING' > 'is allowed while the invoice holds EXTENDING_FAILED and clears only that issue, in the transaction of the move'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:'the repeat of step 2: a manual move into EXTENDING' > 'refuses it for an invoice in ERROR too: ERROR to EXTENDING is reachable only through the reprocess operation'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'doubtful document' > 'requests a doubt-causing field even when its confidence is above the step 2 threshold'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'doubtful document' > 'requests nothing extra for a non-doubtful invoice'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.spec.ts:'doubtful document' > 'requests the doubt-causing field the step 2 threshold alone would not request, found through the 1:1 supplier document'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.spec.ts:'doubtful document' > 'fails visibly when a doubtful invoice has an invalid doubt threshold'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-find-doubt-causing-fields.function.spec.ts:'businessPartnerPortalFindDoubtCausingFields' > 'returns the key fields whose confidence is under the threshold'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-unresolved.function.spec.ts:'businessPartnerPortalIsDoubtUnresolved' > 'is unresolved when a causing field was NOT_FOUND'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'goes to EXTRACTED when the model confirms every causing field (EQUAL)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'goes to IN_REVIEW holding DOUBTFUL_DOCUMENT when a causing field is discrepant, in the same move as the writes and the discrepancy list'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'goes to IN_REVIEW holding DOUBTFUL_DOCUMENT when the model did not find a causing field (NOT_FOUND)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a non-doubtful invoice' > 'keeps going to EXTRACTED with a discrepancy, whatever the field: the business table decides'`

### Reglas relacionadas

- **BR-BPP-PARTNER-EXTRACTION-FIELD-001** — perfil efectivo que lee la decisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-030** — la instantánea `extractedData` que actualiza el paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida que decide el paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — la tabla de negocio lee `stepTwoDiscrepancies`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar repite el paso 2 con `EXTENDING_FAILED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-062** — el final de la extracción que enruta la factura dudosa.
- **BR-BPP-SUPPLIER-DOCUMENT-024** — la clasificación `DOUBTFUL` que marca la factura dudosa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-046** — derogada; esta regla la sustituye.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-PURCHASE-INVOICE-HEADER-070** (Backlog T-391).
Razón: el disparador por confianza desaparece, el paso 2 concilia la duda en la misma llamada que lee el perfil y la factura dudosa sin resolver ya no puede salir a `EXTRACTED`. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-062 — Sustituye a -060: el final de la extracción, en `RECEIVED`, pasa a `IN_REVIEW` con `EXTRACTION_FAILED`; si no, enruta: una factura dudosa sin proveedor concluido va a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` y la incidencia de su proveedor, sin pasar por el modelo, y el resto a `EXTENDING` o `EXTRACTED`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | Backlog T-374 (la factura dudosa sin proveedor lleva también la incidencia de su proveedor); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-060 |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura); business-partner-portal/purchase-invoice-header (fin de la extracción en `RECEIVED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, valores personalizados de cabecera); business-partner-portal/purchase-invoice-trace (`EXTRACTION_HANDLER_ERROR`) |

### Enunciado

Al terminar la extracción, con la factura en `RECEIVED`, se guardan los valores extraídos de las definiciones activas de cabecera, se emite el evento «factura extraída» y se espera a todos sus oyentes. Si falló un oyente o el guardado de valores, la factura pasa de `RECEIVED` a `IN_REVIEW` con `EXTRACTION_FAILED` (más `DOUBTFUL_DOCUMENT` si el documento era dudoso), en un solo movimiento y sin identificar. Si no, la rutina compartida identifica al proveedor (CIF leído, CIF del texto y desempate por nombre) y decide. Una factura no dudosa sigue como antes: decide el paso 2 y pasa a `EXTENDING` o `EXTRACTED`. Una factura dudosa (su documento se clasificó `DOUBTFUL`, BR-BPP-SUPPLIER-DOCUMENT-024) se decide primero por su proveedor: con el proveedor sin concluir (`SEVERAL`, `NOT_FOUND` o `TIN_MISMATCH`) pasa a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` y la incidencia de su proveedor (`SEVERAL_SUPPLIERS`, `WITHOUT_SUPPLIER` o `SUPPLIER_TIN_MISMATCH`, la misma correspondencia que aplica el veredicto), sin decidir el paso 2 y sin llamar al modelo; con el proveedor concluido (`ASSIGNED_BY_CHANNEL`, `ASSIGNED_BY_TIN`, `ASSIGNED_BY_RULE` o `KEPT`) sigue el camino normal, y el paso 2 pide siempre los campos que causaron la duda (BR-BPP-PURCHASE-INVOICE-HEADER-061). La decisión del paso 2 no se escribe en la traza.

### Casos exhaustivos

| # | Documento | Oyentes y guardado de valores | Resultado |
| - | --------- | ----------------------------- | --------- |
| 1 | No dudoso | Todos bien | Rutina compartida desde `RECEIVED` con origen `IDENTIFICATION`: `EXTENDING` si hace falta el paso 2, `EXTRACTED` si no; sin traza |
| 2 | Dudoso, proveedor concluido (`ASSIGNED_BY_CHANNEL`, `ASSIGNED_BY_TIN`, `ASSIGNED_BY_RULE`, `KEPT`) | Todos bien | Rutina compartida desde `RECEIVED`: `EXTENDING` (el paso 2 pide los campos causantes de la duda); si la decisión no pide ningún campo, `EXTRACTED`; sin `DOUBTFUL_DOCUMENT` en este punto |
| 2b | Dudoso, proveedor `SEVERAL` | Todos bien | `RECEIVED` → `IN_REVIEW` con `DOUBTFUL_DOCUMENT` y `SEVERAL_SUPPLIERS`, tras los oyentes y tras identificar; sin decidir el paso 2 ni llamar al modelo |
| 2c | Dudoso, proveedor `NOT_FOUND` | Todos bien | Igual, con `DOUBTFUL_DOCUMENT` y `WITHOUT_SUPPLIER` |
| 2d | Dudoso, proveedor `TIN_MISMATCH` (el CIF leído no coincide con el del proveedor del canal ni con ninguno) | Todos bien | Igual, con `DOUBTFUL_DOCUMENT` y `SUPPLIER_TIN_MISMATCH`, sin `WITHOUT_SUPPLIER` |
| 2e | Dudoso, `SEVERAL` con CIF discrepante | Todos bien | Igual, con `DOUBTFUL_DOCUMENT`, `SEVERAL_SUPPLIERS` y `SUPPLIER_TIN_MISMATCH` |
| 2f | Dudoso sin proveedor (2b a 2e); después se da de alta el proveedor con ese CIF | La factura está en `IN_REVIEW` con `WITHOUT_SUPPLIER` o `SUPPLIER_TIN_MISMATCH` y sin `SEVERAL_SUPPLIERS` | El oyente de alta de proveedor (BR-BPP-PURCHASE-INVOICE-HEADER-040) la libera: identifica, decide el paso 2, que pide los campos causantes de la duda (BR-BPP-PURCHASE-INVOICE-HEADER-061), y pasa a `EXTENDING` o `EXTRACTED` quitando los issues de proveedor y conservando `DOUBTFUL_DOCUMENT`; en `PROCESSING` ningún control posee `DOUBTFUL_DOCUMENT` y la factura vuelve a `IN_REVIEW` con él, para que una persona lo cierre (BR-BPP-PURCHASE-INVOICE-HEADER-052) |
| 3 | No dudoso | Falla un oyente | Traza `EXTRACTION_HANDLER_ERROR` por oyente fallido, sin cuenta; `IN_REVIEW` con `EXTRACTION_FAILED` |
| 4 | Dudoso | Falla un oyente | Un solo movimiento a `IN_REVIEW` con los dos issues, sin identificar |
| 5 | Cualquiera | El almacén rechaza un valor, o no se pueden leer las definiciones | Traza con el paso; sigue con los oyentes y va a `IN_REVIEW` con `EXTRACTION_FAILED` (más `DOUBTFUL_DOCUMENT` si era dudoso), sin identificar |
| 6 | Cualquiera | Un oyente lento | Se espera a todos antes de mover |
| 7 | Cualquiera | El movimiento falla | Falla visiblemente: la factura no se queda en silencio en `RECEIVED` |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts` — `main`: guarda valores, espera a los oyentes, traza fallos, va a `IN_REVIEW` con `EXTRACTION_FAILED` (y `DOUBTFUL_DOCUMENT` si era dudoso) o llama a la rutina compartida con `isDoubtful`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts` — `main`: identifica; con `isDoubtful` y proveedor sin concluir mueve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` y los issues de su proveedor sin decidir el paso 2
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-issues-of.function.ts` — `businessPartnerPortalSupplierIssuesOf`: la correspondencia resultado de identificación → issues de proveedor, compartida con el veredicto

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'custom field values of the header' > 'saves before the listeners run and before the routing (identification, step 2 decision and move)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'custom field values of the header' > 'when the store rejects a value' > 'does not make the flow throw, still runs the listeners and sends the invoice to review without identification'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'order (the flow waits for every handler)' > 'routes a clean invoice from RECEIVED and writes no trace'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'order (the flow waits for every handler)' > 'never writes the EXTRACTION_STEP_TWO_REQUESTED trace: the decision travels nowhere'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'hands the invoice to the shared routine with the RECEIVED state and the IDENTIFICATION origin: it identifies, decides step 2 and moves there'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'routes a doubtful document too, telling the routine it is doubtful: the supplier decides where it goes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'does not route when a listener failed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'doubtful document' > 'is routed after the handlers, not moved to review by this service'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'a failing handler' > 'leaves the invoice in review holding EXTRACTION_FAILED instead of losing it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'a failing handler' > 'moves a doubtful invoice with a failing handler to review once, holding both issues'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'fails visibly when the mover cannot move the invoice, instead of leaving the invoice silently in RECEIVED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'doubtful document' > 'goes to IN_REVIEW holding DOUBTFUL_DOCUMENT and the supplier issue, without deciding step 2, when the supplier is %s'` (`SEVERAL`, `NOT_FOUND`, `TIN_MISMATCH` y `SEVERAL` con CIF discrepante)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-supplier-issues-of.function.spec.ts:'maps NOT_FOUND to WITHOUT_SUPPLIER'` (también `SEVERAL`, el CIF discrepante solo o junto a `SEVERAL_SUPPLIERS`, y ningún issue para un proveedor concluido)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'doubtful document' > 'goes the usual way (EXTENDING when step 2 is needed) when the supplier is ASSIGNED_BY_CHANNEL'` (también `ASSIGNED_BY_TIN`, `ASSIGNED_BY_RULE` y `KEPT`)

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-013** — crea la factura y confirma la transacción que precede a este flujo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida.
- **BR-BPP-PURCHASE-INVOICE-HEADER-061** — el paso 2 que puede seguir y que pide siempre los campos causantes de la duda.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — el oyente de alta de proveedor, que ahora también libera la factura dudosa sin proveedor.
- **BR-BPP-PURCHASE-INVOICE-HEADER-043** — el veredicto, con la misma correspondencia de issues de proveedor.
- **BR-BPP-SUPPLIER-DOCUMENT-024** — la clasificación `DOUBTFUL` que marca la factura dudosa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — quién quita `DOUBTFUL_DOCUMENT` y `EXTRACTION_FAILED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-060** — derogada; esta regla la sustituye.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-PURCHASE-INVOICE-HEADER-072** (Backlog T-391).
Razón: la factura dudosa sin proveedor concluido ya no salta el paso 2 ni lleva la incidencia de su proveedor: va siempre a `EXTENDING`. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-063 — Sustituye a -039: al asignar proveedor o sociedad se vuelcan los datos fiscales del maestro, y del proveedor también la dirección de facturación activa (la principal; sin principal, la primera por `rowId`), entera y con el país como ISO alfa-2; un cambio posterior del maestro no toca la factura

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-374 (copiar la dirección de facturación del maestro a la factura); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-039. Decisión del dueño de 2026-11-07: «solo copiar si existe una dirección de facturación activa; si hay varias, la principal si está marcada, si no la primera de la lista» |
| Trigger en | business-partner-portal/purchase-invoice-header (asignación por el resolver, por la tabla de identificación de proveedor o por un usuario en la actualización por id y en el guardado de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (nombre, CIF y dirección de proveedor, CIF de cliente, posición fiscal); business-partner-portal/purchase-invoice-trace (línea de copia con valor anterior y nuevo) |

### Enunciado

Al asignar un proveedor o una sociedad a la factura se copian a la cabecera los datos vigentes del maestro, con una línea de traza `SUPPLIER_DATA_COPIED` o `LEGAL_ENTITY_DATA_COPIED` que guarda el origen y el valor anterior y nuevo de cada campo escrito; un cambio posterior del maestro no toca la factura, porque un proveedor o una sociedad que se conservan no se vuelven a copiar. Del proveedor se copian el nombre de su tenant, su CIF si lo tiene, su posición fiscal de compras solo si la factura no tiene ya una y su dirección de facturación; de la sociedad, su razón social (o su nombre si no la tiene) y su CIF si lo tiene.

La dirección es la dirección `BILLING` activa del proveedor. Si hay una sola, esa; si hay varias, la marcada como principal (`isPrimary`) y, si ninguna lo está, la primera por `rowId` ascendente. Se copia entera: línea 1, línea 2, ciudad, código postal, provincia y país, y un campo vacío del maestro vacía el campo de la factura. El país se copia como código ISO 3166-1 alfa-2; la provincia es el nombre de la división administrativa de nivel 2 y, si la dirección no la tiene, el de nivel 1. Cada campo de dirección escrito queda en la traza con el valor que tenía la factura. Si el proveedor no tiene ninguna dirección `BILLING` activa, la dirección de la factura se conserva como se leyó.

### Casos exhaustivos

| # | Disparo | Situación | Resultado |
| - | ------- | --------- | --------- |
| 1 | Resolver | Asigna proveedor (canal o CIF único) | Copia nombre del tenant, CIF, posición fiscal (si la factura no tiene) y dirección de facturación; traza con origen `IDENTIFICATION` o `RE_IDENTIFICATION` |
| 2 | Resolver | Conserva el proveedor o la sociedad (`KEPT`) | No copia: la factura no cambia aunque el maestro haya cambiado |
| 3 | Resolver | Asigna sociedad por CIF único | Copia razón social (o nombre) y CIF |
| 4 | Resolver | Sociedad sin coincidencia única | No copia nada |
| 5 | Tabla de identificación | `ASSOCIATE_TO_SUPPLIER` asocia un proveedor | Copia con origen `RULES_ENGINE` |
| 6 | Usuario (actualización por id o guardado de la revisión) | Cambia el proveedor o la sociedad a un id no nulo, o vuelve a seleccionar el mismo | Copia con origen `MANUAL_ASSIGNMENT` y la cuenta del usuario; lo copiado gana a lo que traiga el mismo payload |
| 7 | Usuario | Deja el selector sin tocar, o vacía el proveedor | No copia nada |
| 8 | Cualquiera | El maestro no tiene CIF | El CIF de la factura no se toca |
| 9 | Cualquiera | El maestro cambió desde la asignación anterior y se vuelve a asignar | Copia los valores ACTUALES del maestro |
| 10 | Cualquiera | El proveedor no tiene posición fiscal de compras, o la factura ya tiene una | No escribe posición fiscal |
| 11 | Cualquiera | El proveedor tiene una sola dirección `BILLING` activa | Copia esa dirección entera |
| 12 | Cualquiera | Varias `BILLING` activas, una marcada como principal | Copia la principal |
| 13 | Cualquiera | Varias `BILLING` activas, ninguna principal | Copia la primera por `rowId` ascendente |
| 14 | Cualquiera | Ninguna `BILLING` activa (solo hay inactivas u otros tipos) | La dirección de la factura se conserva como se leyó; la traza no lleva campos de dirección |
| 15 | Cualquiera | La dirección del maestro tiene un campo vacío | El campo de la factura queda vacío y la traza guarda el valor anterior y un `next` nulo |
| 16 | Cualquiera | La dirección no tiene división de nivel 2 | La provincia es el nombre de la división de nivel 1; sin ninguna, queda vacía |
| 17 | Cualquiera | La dirección tiene país | El país se copia como código ISO alfa-2, no como nombre ni como código alfa-3 |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.ts` — servicio de copia; `supplier` devuelve los cambios y la línea de traza, `findBillingAddress` elige la dirección y `legalEntity` copia los datos de la sociedad
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts` — copia del proveedor del canal, la del CIF único en `assignedByTin` y la de la sociedad
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts` — `prepare`: copia en la asignación manual cuando cambia el id o hay una selección explícita

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'copies the tenant name, the master tin and the fiscal position'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'keeps the invoice CIF out of the result when the master tin is NULL'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'does not preselect the fiscal position when the invoice already has one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'builds a trace line with origin, id and previous/new value of every written field'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'reads the active BILLING addresses of the partner with the country and the two administrative areas'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'copies the six address columns, the country as ISO alpha-2 and the province as the level-2 name'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'falls back to the level-1 name for the province when the address has no level 2'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'copies the address ENTIRELY: an empty master field empties the invoice field'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'takes the primary one when the partner has several active BILLING addresses'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'takes the first one by creation order when several are active and none is primary'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'leaves the address untouched when the partner has no active BILLING address'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'records every written address field in the trace with the previous value of the invoice'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'supplier' > 'billing address' > 'records the previous value and a null next when the master field is empty'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'copies the CURRENT master values when the supplier is assigned again after the master changed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'prefers the legal name over the name'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.spec.ts:'legal entity' > 'leaves the invoice customer CIF out of the result when the master tin is NULL'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'freeze after the assignment' > 'does not rewrite the invoice when the master changes later: a kept supplier is never copied again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'prepare' > 'repeats the copy, with its MANUAL_ASSIGNMENT trace, when the same supplier is selected again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts:'prepare' > 'does not copy a selection that cleared the supplier (a null id is not an assignment)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts:'assignment of a supplier or a legal entity' > 'lets the copied values win over the supplier values of the same payload'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'save' > 'supplier master-data copy' > 'copies once on a change, not on an untouched selector, and again on a re-selection of the same supplier'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'save' > 'supplier master-data copy' > 'copies the primary active BILLING address entirely and traces the address the invoice had'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts:'save' > 'supplier master-data copy' > 'keeps the address the invoice had when the supplier has no active BILLING address'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — el resolver decide cuándo asigna y, por tanto, cuándo copia.
- **BR-BPP-PURCHASE-INVOICE-HEADER-057** — el guardado de la revisión copia al asignar pero no reidentifica.
- **BR-BPP-SUPPLIER-DOCUMENT-024** — la dirección de la factura la escribe la extracción; esta regla la sustituye por la del maestro al asignar proveedor, si el maestro tiene una dirección de facturación activa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-039** — derogada; esta regla la sustituye.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-064 — Extiende -018: la previsualización de la revisión de una factura dudosa avisa, por cada campo clave leído bajo el umbral de duda, del campo y su confianza (`DOUBTFUL_FIELD`)

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `informational` |
| Origen     | Backlog T-374 (el revisor de una factura dudosa no sabe por dónde empezar); extiende BR-BPP-PURCHASE-INVOICE-HEADER-018 |
| Trigger en | business-partner-portal/purchase-invoice-header (operaciones de previsualización de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (avisos de la previsualización; no escribe nada) |

### Enunciado

La previsualización de la revisión (la misma derivación de BR-BPP-PURCHASE-INVOICE-HEADER-018) devuelve un aviso `DOUBTFUL_FIELD` por cada campo clave que causó la duda del documento, con `detail { field, confidence }` y sin fila asociada. Solo lo emite cuando el documento enlazado a la factura está clasificado `DOUBTFUL` (BR-BPP-SUPPLIER-DOCUMENT-024); una factura cuyo documento no es dudoso, o que no tiene documento enlazado, no lleva ninguno. Los campos clave son el número de factura del proveedor, la fecha de factura y el importe total, y el campo causante es el que tiene una confianza almacenada menor que el umbral de duda (`documentExtraction.doubtThreshold`, valor clave), contando una confianza ausente o nula como 0, igual que el clasificador. Si el umbral no está configurado o no es un número finito, no hay aviso y la previsualización no falla (el paso 2 de BR-BPP-PURCHASE-INVOICE-HEADER-061, en cambio, falla). El aviso es informativo: no impide guardar, no mueve la factura y no cambia sus issues. El frontend lo muestra por cada campo, con su nombre y su confianza.

### Casos exhaustivos

| # | Documento enlazado | Umbral de duda | Confianzas de los campos clave | Resultado |
| - | ------------------ | -------------- | ------------------------------ | --------- |
| 1 | `DOUBTFUL` | Configurado | Uno o varios bajo el umbral | Un `DOUBTFUL_FIELD` por campo, con su `field` y su `confidence` |
| 2 | `DOUBTFUL` | Configurado | Ausente o nula en un campo clave | Aviso para ese campo con confianza 0 |
| 3 | `DOUBTFUL` | Configurado | Todos en el umbral o por encima | Sin aviso |
| 4 | `DOUBTFUL` | No configurado o no numérico | Cualquiera | Sin aviso; la previsualización responde igual |
| 5 | Cualquier otra clasificación o sin documento | Cualquiera | Cualquiera | Sin aviso |
| 6 | `DOUBTFUL` | Configurado | La factura no tiene instantánea `extractedData` | Sin aviso |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt-reader.service.ts` — `main`: lee la clasificación del documento enlazado, el umbral y los campos bajo el umbral; la misma lectura que usa la decisión del paso 2
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts` — `doubtFields` del contexto de la revisión
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts` — emite un `DOUBTFUL_FIELD` por campo
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.ts` — `doubtfulFields`: muestra cada aviso

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'doubtful fields' > 'raises one DOUBTFUL_FIELD warning per field, with its confidence and no row'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'doubtful fields' > 'raises none when no field is doubtful'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'the fields that caused the doubt' > 'hands the stored confidences of the invoice to the doubt reader and exposes its fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'the fields that caused the doubt' > 'has no doubtful field for an invoice that is not doubtful'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'the fields that caused the doubt' > 'has no doubtful field, and does not fail, when the doubt threshold is not configured'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'the fields that caused the doubt' > 'reads no doubt from an invoice without confidences, whatever its classification'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt-reader.service.spec.ts:'reads the 1:1 supplier document of the invoice and reports the key fields under the threshold with their confidence'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt-reader.service.spec.ts:'counts a missing or null confidence as 0, like the classifier'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'read-only mode' > 'shows the fields that caused the doubt with their confidence from the preview'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión que esta regla extiende con el aviso; sigue vigente.
- **BR-BPP-PURCHASE-INVOICE-HEADER-061** — el paso 2 que lee el mismo umbral y los mismos campos causantes.
- **BR-BPP-SUPPLIER-DOCUMENT-024** — la clasificación `DOUBTFUL` que es el predicado del aviso.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-PURCHASE-INVOICE-HEADER-073** (Backlog T-391).
Razón: el aviso `DOUBTFUL_FIELD` con la confianza de cada campo se sustituye por un aviso por motivo de duda (`DOUBT_REASON`) y por acción del paso 2 (`DOUBT_ACTION`). La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-065 — La factura tiene una segunda máquina de estados en `erpStatusId` para el estado contable que informa el ERP: `PENDING` inicial, `POSTED`, `PAID` y `CANCELLED` sembrados una vez, transiciones manuales sin roles, y no mueve `stateId`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-369 (ACME pide que SAP informe si una factura enviada está contabilizada, pagada o anulada); apoya su diseño en BR-BPP-PURCHASE-INVOICE-HEADER-051 y BR-AUTOMATION-STATE-MACHINE-004 |
| Trigger en | business-partner-portal/purchase-invoice-header (arranque de la aplicación: el registrador de máquinas) |
| Efecto en  | automation (máquina `entityType` + `erpStatusId`, sus categorías, estados y transiciones); business-partner-portal/purchase-invoice-header (columna `erpStatusId`) |

### Enunciado

El estado contable de la factura en el ERP es otra dimensión distinta del estado del flujo del portal: el portal termina su trabajo en `ARCHIVED` y lo que pasa después lo informa el ERP. Por eso vive en una segunda máquina de estados de la misma entidad, identificada por `entityType` + `field = erpStatusId`, que no toca la máquina de `stateId` ni sus issues (BR-BPP-PURCHASE-INVOICE-HEADER-051). La columna `erpStatusId` es nullable y de solo lectura (ningún create ni update genérico puede escribirla): vacía significa que SAP todavía no ha informado de la factura. Al arrancar, el registrador declara la máquina con cuatro categorías (`PENDING`, `POSTED`, `PAID`, `CANCELLED`) y cuatro estados: `PENDING` es el único inicial y mínimo (el código depende de él y no se puede borrar), y `POSTED`, `PAID` y `CANCELLED` se siembran una sola vez con sus transiciones `PENDING` → `POSTED`, `PENDING` → `PAID`, `PENDING` → `CANCELLED`, `POSTED` → `PAID` y `POSTED` → `CANCELLED`; desde ese momento el cliente puede ampliarlos, ordenarlos, colorearlos y traducirlos sin desplegar. Todas las transiciones se siembran manuales y sin roles, de modo que nadie puede informar hasta que un administrador asigne el rol de SAP (fail-closed). Informar el estado del ERP nunca cambia `stateId`.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Primer arranque de la aplicación | Se crean la máquina de `erpStatusId`, sus 4 categorías, sus 4 estados (`PENDING` inicial) y las 5 transiciones manuales, sin roles |
| 2 | Arranque posterior, con la configuración editada por el cliente | No se vuelve a sembrar nada: la configuración del cliente se conserva, solo se garantizan los mínimos (`PENDING`) |
| 3 | Factura que SAP todavía no ha informado | `erpStatusId` es nulo y no tiene filas de historial en la máquina del ERP |
| 4 | Se informa el estado del ERP de una factura | `stateId` no cambia, solo `erpStatusId` y el historial de la máquina del ERP |
| 5 | Se intenta escribir `erpStatusId` por un create o un update genérico | Se rechaza: el campo es de solo lectura |
| 6 | Transición sembrada sin ningún rol asignado | Nadie puede ejecutarla hasta que un administrador asigne roles (BR-AUTOMATION-STATE-MACHINE-004) |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:211` — `erpStatusDeclaration`: categorías, estados y transiciones sembradas
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts:278` — `onApplicationBootstrap`: registra la segunda máquina junto a la de `stateId`
- `cliter/business-partner-portal/purchase-invoice-header.module.yaml` — `erpStatusId` (`readOnly`, nullable, relación a `AutomationStateMachineState`)
- `backend/src/database/migrations/drizzle/20261110094847_purchase-invoice-header-erp-status/migration.sql:1` — la columna `erp_status_id`

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'ERP accounting machine (erpStatusId)' > 'has PENDING as the only initial and non-deletable state; the other three are seeded once'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts:'ERP accounting machine (erpStatusId)' > 'declares exactly five manual transitions with no roles (fail-closed until an admin assigns them)'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-report-erp-status.e2e-spec.ts:'registration' > 'seeds the ERP machine next to the workflow one, with PENDING initial and the three reported states'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-051** — la máquina de `stateId` y sus issues; esta regla añade una dimensión aparte y no la modifica.
- **BR-BPP-PURCHASE-INVOICE-HEADER-066** — la operación que mueve `erpStatusId`.
- **BR-AUTOMATION-STATE-MACHINE-004** — la transición manual con cuenta deja la cuenta en el historial; las transiciones se siembran manuales para cumplirla.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-066 — SAP informa el estado contable con `report-erp-status`: permiso propio, solo facturas `SENT` o `ARCHIVED`, el primer aviso entra en `PENDING` y pasa al código informado en una transacción, y la máquina rechaza el código desconocido, la transición no permitida y la falta de rol

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-369; sigue el patrón del permiso propio de BR-BPP-SUPPLIER-DOCUMENT-022 |
| Trigger en | business-partner-portal/purchase-invoice-header (operación REST `POST business-partner-portal/purchase-invoice-header/report-erp-status`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`erpStatusId`); automation (historial de la máquina del ERP) |

### Enunciado

La operación `report-erp-status` es solo REST (sin GraphQL ni pantalla) y la llama la cuenta de servicio de SAP (`client_credentials`) con el id de la factura y el código del estado del ERP. Está protegida con `@Auth('businessPartnerPortal.purchaseInvoiceHeader.reportErpStatus')`, un permiso propio sembrado sin roles; el permiso genérico `update` no la abre. Solo acepta una factura cuyo `stateId` es `SENT` o `ARCHIVED`; con cualquier otro estado responde 409 con `business-partner-portal.error.purchaseInvoiceErpStatusNeedsSent`. Un código que la máquina del ERP no tiene configurado responde 409 con `business-partner-portal.error.purchaseInvoiceErpStatusUnknown`; una factura inexistente responde 404. En una sola transacción, con la fila bloqueada con `SELECT ... FOR UPDATE`: si `erpStatusId` es nulo (primer aviso) entra en la máquina por el puerto `enter` (estado inicial `PENDING`), y después mueve la factura con `transition` manual al código informado y escribe `erpStatusId`, nunca `stateId`. Ambas llamadas reciben la cuenta de SAP, de modo que las dos filas de historial llevan su `accountId`. La máquina decide el resto y su rechazo llega traducido y deshace la transacción entera, incluida la fila de entrada: una transición que no existe (el mismo código otra vez no tiene arista de un estado a sí mismo, ni `PAID` → `POSTED`) y una cuenta sin ninguno de los roles de la transición, o una transición sin roles asignados, responden 400 con los errores `stateMachine*` de `automation`. Para que SAP pueda informar, un administrador asigna a su cuenta SERVICE un rol que tenga el permiso `reportErpStatus` y asigna ese mismo rol a las transiciones del estado del ERP que SAP puede ejecutar.

### Casos exhaustivos

| # | Factura | Código informado | Cuenta | Resultado |
| - | ------- | ---------------- | ------ | --------- |
| 1 | `ARCHIVED`, `erpStatusId` nulo | Configurado | SAP, rol en la transición | 200; `enter` a `PENDING` y `transition` al código, dos filas de historial con la cuenta; `erpStatusId` escrito; `stateId` igual |
| 2 | `SENT`, `erpStatusId` nulo | Configurado | SAP, rol en la transición | 200, igual que el caso 1 |
| 3 | `ARCHIVED`, en `POSTED` | `PAID` | SAP, rol en la transición | 200; solo `transition` (sin nueva entrada), una fila de historial más |
| 4 | `SENT` o `ARCHIVED` | No configurado | Cualquiera con el permiso | 409 `purchaseInvoiceErpStatusUnknown`; nada se escribe |
| 5 | En cualquier otro estado (por ejemplo `APPROVED`) | Cualquiera | Cualquiera con el permiso | 409 `purchaseInvoiceErpStatusNeedsSent`; nada se escribe |
| 6 | No existe | Cualquiera | Cualquiera con el permiso | 404 |
| 7 | En `PAID` | `POSTED` | SAP | 400 `stateMachineManualTransitionNotFound`; nada cambia |
| 8 | En `PAID` | `PAID` | SAP | 400 `stateMachineManualTransitionNotFound`: no hay arista de un estado a sí mismo |
| 9 | `erpStatusId` nulo | `CANCELLED` (transición sin roles) | SAP | 400 `stateMachineTransitionForbidden`; la transacción se deshace: ni `erpStatusId` ni fila de entrada |
| 10 | `erpStatusId` nulo | Configurado | Con el permiso y sin ningún rol de la transición | 400 `stateMachineTransitionForbidden`; igual que el caso 9 |
| 11 | Cualquiera | Cualquiera | Sin el permiso `reportErpStatus` (aunque tenga `update`) | 403 |
| 12 | Cualquiera | Cualquiera | Sin token | 401 |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-erp-status-reporter.service.ts:61` — `main`: bloqueo de la fila, guarda `SENT`/`ARCHIVED`, código desconocido, `enter`, `transition` manual con la cuenta y escritura de `erpStatusId` en una transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/report-erp-status/business-partner-portal-report-erp-status-purchase-invoice-header.handler.ts:36` — `main`: pasa la cuenta que llama (nunca leída del cuerpo) al servicio
- `backend/src/@api/business-partner-portal/purchase-invoice-header/controllers/business-partner-portal-report-erp-status-purchase-invoice-header.controller.ts:34` — `@Auth` con el permiso propio y `@CurrentAccount()`
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:307` — el permiso `reportErpStatus`, sembrado sin roles
- `frontend/public/i18n/business-partner-portal/es.json` — mensajes de `purchaseInvoiceErpStatusNeedsSent` y `purchaseInvoiceErpStatusUnknown`

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-erp-status-reporter.service.spec.ts:'on the first report enters PENDING and moves to the reported code in ONE transaction, with the account in both history rows'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-erp-status-reporter.service.spec.ts:'writes only erpStatusId, in the transaction, and never stateId'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-erp-status-reporter.service.spec.ts:'rejects an invoice that is neither SENT nor ARCHIVED, touching nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-erp-status-reporter.service.spec.ts:'rejects an unknown code on a SENT or ARCHIVED invoice, writing nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/report-erp-status/business-partner-portal-report-erp-status-purchase-invoice-header.handler.spec.ts:'reports with the current account taken from the handler meta and returns the result'`
- `backend/src/@api/business-partner-portal/purchase-invoice-header/controllers/business-partner-portal-report-erp-status-purchase-invoice-header.controller.spec.ts:'is protected by the own reportErpStatus permission, not the generic update one'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-report-erp-status.e2e-spec.ts:'a report on an archived invoice' > 'the first report enters PENDING and moves to POSTED: two history rows with the SAP account, stateId untouched'`
- `backend/test/acceptance/business-partner-portal/purchase-invoice-report-erp-status.e2e-spec.ts:'a report on a sent invoice' > 'is fail-closed on a transition whose roles nobody assigned, and rolls the entry row back'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-065** — la segunda máquina que esta operación mueve.
- **BR-BPP-SUPPLIER-DOCUMENT-022** — patrón de permiso propio asignado al rol de la cuenta de servicio de la aplicación cliente.
- **BR-AUTOMATION-STATE-MACHINE-004** — entrada y transición manual con la cuenta: las filas de historial llevan su `accountId`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-067 — Extiende -052: aceptar la revisión de una factura dudosa es una operación con permiso propio que, solo en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, sin `EXTRACTION_FAILED` y con proveedor asignado, la mueve a mano a `EXTRACTED` con los cambios de toda entrada manual; la pantalla la ofrece solo en ese caso y exige confirmar número de factura del proveedor, fecha e importe total

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | Backlog T-385 (el reproceso de una factura dudosa vuelve a `IN_REVIEW` cuando el paso 2 no confirma los campos y la pantalla no ofrece otra salida); extiende BR-BPP-PURCHASE-INVOICE-HEADER-052 |
| Trigger en | business-partner-portal/purchase-invoice-header (operación `accept-review`, mutación `businessPartnerPortalAcceptReviewPurchaseInvoiceHeader`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, `stepTwoDiscrepancies`, historial de estados) |

### Enunciado

Aceptar la revisión es una entrada manual a `EXTRACTED` (BR-BPP-PURCHASE-INVOICE-HEADER-052) con operación y permiso propios (`businessPartnerPortal.purchaseInvoiceHeader.acceptReview`, sembrado sin rol), al estilo de BR-BPP-PURCHASE-INVOICE-HEADER-042. Solo acepta una factura que, leída tal como está guardada, cumple las cuatro condiciones a la vez: está en `IN_REVIEW`, tiene el issue `DOUBTFUL_DOCUMENT`, no tiene `EXTRACTION_FAILED` y tiene `businessPartnerId` asignado. Cualquier otra responde 409 con la traducción `business-partner-portal.error.purchaseInvoiceReviewNotAcceptable` y no mueve nada; una factura inexistente responde 404. La condición de estado es necesaria porque la transición manual `ERROR` -> `EXTRACTED` también existe y dejaría pasar una factura en `ERROR`. La operación mueve la factura a `EXTRACTED` en modo manual con la cuenta actual (nunca tomada del payload), de modo que la máquina comprueba los roles de la transición `IN_REVIEW` -> `EXTRACTED` y rechaza al que no tenga rol. Aplica los cambios de toda entrada manual (`businessPartnerPortalReprocessChanges`: vacía `stepTwoDiscrepancies` y quita `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`, `TIMEOUT` y `SEND_ERP_ERROR`) en la misma transacción del movimiento y no ejecuta ningún control: al entrar en `EXTRACTED` se encola `PROCESSING` (BR-BPP-PURCHASE-INVOICE-HEADER-053), que ejecuta todos los controles; como la factura ya no lleva `DOUBTFUL_DOCUMENT`, no vuelve a `IN_REVIEW` por ese motivo. Una factura dudosa cuyo proveedor resolvió `SEVERAL`, `NOT_FOUND` o `TIN_MISMATCH` queda sin `businessPartnerId` (BR-BPP-PURCHASE-INVOICE-HEADER-059) y por tanto no se puede aceptar ni se le ofrece la acción. La pantalla ofrece «Aceptar revisión» solo en ese caso (después de Reprocesar y de Aceptar duplicada si aplica), y la abre en un diálogo modal que muestra el valor actual del número de factura del proveedor, la fecha de factura y el importe total, cada uno con su casilla: el botón de aceptar queda deshabilitado hasta marcar las tres, y las casillas se vacían cada vez que se abre el diálogo.

### Casos exhaustivos

| # | Estado | `DOUBTFUL_DOCUMENT` | `EXTRACTION_FAILED` | Proveedor asignado | Resultado |
| - | ------ | ------------------- | ------------------- | ------------------ | --------- |
| 1 | `IN_REVIEW` | Sí | No | Sí | Pasa a `EXTRACTED` en modo manual con la cuenta actual y con los cambios de toda entrada manual; no ejecuta controles |
| 2 | `IN_REVIEW` | No | No | Sí | 409 `purchaseInvoiceReviewNotAcceptable`; no mueve nada |
| 3 | `IN_REVIEW` | Sí | Sí | Sí | 409 `purchaseInvoiceReviewNotAcceptable`; no mueve nada |
| 4 | `IN_REVIEW` | Sí | No | No | 409 `purchaseInvoiceReviewNotAcceptable`; no mueve nada |
| 5 | Cualquier otro (por ejemplo `ERROR`) | Sí | No | Sí | 409 `purchaseInvoiceReviewNotAcceptable`; no mueve nada |
| 6 | No existe la factura | — | — | — | 404 |
| 7 | Cuenta sin rol en la transición `IN_REVIEW` -> `EXTRACTED` | Sí | No | Sí | La máquina rechaza el movimiento y el rechazo llega al llamante; nada cambia |
| 8 | Cuenta sin el permiso `acceptReview` | Cualquiera | Cualquiera | Cualquiera | 403 en el endpoint; el handler no se ejecuta |
| 9 | Aceptada (caso 1) | — | — | — | El siguiente `PROCESSING` ejecuta todos los controles y la factura puede volver a `IN_REVIEW` por otro motivo, no por `DOUBTFUL_DOCUMENT` |
| 10 | El proveedor resolvió `SEVERAL`, `NOT_FOUND` o `TIN_MISMATCH` | Sí | No | No | Sin `businessPartnerId`: la pantalla no ofrece la acción y la operación responde 409 |
| 11 | Diálogo abierto con 0, 1 o 2 campos confirmados | — | — | — | El botón de aceptar está deshabilitado |
| 12 | Diálogo con los tres campos confirmados | — | — | — | El botón de aceptar ejecuta la operación, la pantalla relee la factura y muestra el aviso de éxito |
| 13 | Diálogo cancelado o reabierto | — | — | — | Cancelar no ejecuta nada; al reabrir, las casillas están vacías |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.ts:54` — `main`: las cuatro condiciones, el 409 y el movimiento manual con la cuenta actual
- `backend/src/@api/business-partner-portal/purchase-invoice-header/controllers/business-partner-portal-accept-review-purchase-invoice-header.controller.ts` — `@Auth('businessPartnerPortal.purchaseInvoiceHeader.acceptReview')` y reenvío de la cuenta actual
- `backend/src/@api/business-partner-portal/purchase-invoice-header/resolvers/business-partner-portal-accept-review-purchase-invoice-header.resolver.ts` — lo mismo para GraphQL
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:286` — el permiso `acceptReview`, sin rol
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:542` — `flowActionsOf`: cuándo se ofrece `ACCEPT_REVIEW`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.ts:605` — `onFlowAction`: abre el diálogo de tres confirmaciones

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.spec.ts:'moves an IN_REVIEW doubtful invoice with a supplier to EXTRACTED in MANUAL mode with the current account and the changes of every manual entry'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.spec.ts:'rejects with a 409 an invoice that %s: nothing is moved'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.spec.ts:'lets the refusal of the move reach the caller (the manual transition checks the roles)'`
- `backend/src/@api/business-partner-portal/purchase-invoice-header/controllers/business-partner-portal-accept-review-purchase-invoice-header.controller.spec.ts:'is protected by the own acceptReview permission, not the generic update one'`
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.spec.ts:'seeds the acceptReview permission of the purchase invoice with no role'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier left unassigned' > '%s leaves the invoice without a supplier'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'flowActionsOf' > 'Accept review'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.spec.ts:'accept review' > 'keeps Accept disabled until the three fields are confirmed one by one'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — `DOUBTFUL_DOCUMENT` solo lo quita una persona, con Reprocesar o con toda entrada manual a `EXTRACTED`; esta regla añade esa entrada manual para la factura dudosa y no cambia el enunciado de aquella.
- **BR-BPP-PURCHASE-INVOICE-HEADER-042** — el patrón de aceptar una duplicada (operación y permiso propios, cambios de toda entrada manual, sin controles).
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — entrar en `EXTRACTED` encola `PROCESSING`, que ejecuta los controles.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar, la otra salida de una factura dudosa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — el resolver deja sin proveedor los resultados `SEVERAL`, `NOT_FOUND` y `TIN_MISMATCH`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-061** y **BR-BPP-PURCHASE-INVOICE-HEADER-062** — los tres caminos por los que una factura llega con `DOUBTFUL_DOCUMENT`.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-PURCHASE-INVOICE-HEADER-075** (Backlog T-391).
Razón: aceptar la revisión no guardaba que la duda estaba resuelta: el reproceso la volvía a pedir. La regla se conserva para las citas históricas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-068 — Sustituye a -023 y -030: `extractedData` guarda lo que el modelo leyó sin ninguna confianza, `extraFields` es una lista de `{ name, value }` y el paso 2 actualiza el valor que sustituye

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `informational` |
| Origen     | Backlog T-391 (extracción con Claude en dos pasos, sin confianza por campo); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-023 y BR-BPP-PURCHASE-INVOICE-HEADER-030 |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura, BR-BPP-SUPPLIER-DOCUMENT-027); business-partner-portal/purchase-invoice-header (el paso 2 sustituye un valor, BR-BPP-PURCHASE-INVOICE-HEADER-070) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData`) |

### Enunciado

`extractedData` guarda los valores tal como el modelo del paso 1 los leyó y el mapeo los dejó, con nombres de campo de Aurora, y NO guarda ninguna confianza: ni la cabecera, ni las líneas, ni sus impuestos, ni el desglose llevan un objeto `confidence`, y el modelo no devuelve ninguna. Incluye `extraFields`, la lista de los campos extra que el modelo devolvió, cada uno `{ name, value }` con `name` la `key` del campo personalizado y `value` el texto leído; un campo extra que el modelo no encontró no entra, y los de una definición `ENCRYPTED` de la cabecera tampoco, porque la instantánea es texto en claro y el almacén de valores los cifra al guardarlos por clave. Se escribe una vez, en la misma transacción que crea la factura, y la revisión humana nunca la modifica (BR-BPP-PURCHASE-INVOICE-HEADER-017). El único escritor posterior es el paso 2 (BR-BPP-PURCHASE-INVOICE-HEADER-070 y BR-BPP-PURCHASE-INVOICE-HEADER-071), que actualiza el valor que sustituye: un valor fijo de la cabecera, de una línea o de una fila del desglose, o un campo personalizado de cabecera (el valor nuevo en su entrada de `extraFields`, o una entrada nueva si el paso 1 no leyó ninguna, creando la lista si faltaba). Un campo personalizado de línea no entra en la instantánea. Una instantánea sin `extraFields` se lee como sin valor del paso 1 para todo campo personalizado.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | La extracción crea la factura | `extractedData.header`, `positions` (con sus impuestos) y `taxBreakdowns` sin ninguna clave `confidence` |
| 2 | El modelo devuelve el campo extra `agencyCode` con valor `MAD01` | `extraFields` contiene `{ name: 'agencyCode', value: 'MAD01' }` |
| 3 | El modelo no devuelve ningún campo extra, o no encuentra uno de los pedidos | `extraFields` es una lista vacía, o sin la entrada de ese campo |
| 4 | Un campo extra pertenece a una definición `ENCRYPTED` de la cabecera | No entra en `extraFields`; el almacén de valores sí lo recibe por clave y lo cifra |
| 5 | Un guardado de revisión corrige un campo | `extractedData` no cambia: la revisión nunca escribe la instantánea |
| 6 | El paso 2 sustituye un campo personalizado de cabecera que el paso 1 había leído | Su entrada de `extraFields` lleva el valor nuevo |
| 7 | El paso 2 sustituye un campo personalizado de cabecera que el paso 1 no leyó | Se añade una entrada `{ name, value }`; si no había `extraFields`, se crea la lista |
| 8 | El paso 2 sustituye un valor fijo de cabecera, de línea o de una fila del desglose | La instantánea toma el valor nuevo; el resto no cambia |
| 9 | El paso 2 rellena un campo personalizado de línea | La instantánea no cambia |
| 10 | Instantánea sin `extraFields` | Cada campo personalizado cuenta como sin valor del paso 1: el valor extraído está vacío y no genera discrepancia |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — construye la instantánea sin confianza, con `extraFields` sin las claves cifradas
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — la escribe en la transacción que crea la factura y pasa al mapeo las claves `ENCRYPTED`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — `extraFields` de la respuesta del modelo como `{ name, value }`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts` — `applyToSnapshot()`: el valor que sustituye el paso 2 entra en la instantánea, sin confianza
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts` — escribe la instantánea junto con la cabecera cuando algo se sustituyó

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — derogada por esta regla: la instantánea ya no guarda la confianza por campo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-030** — derogada por esta regla: `extraFields` ya no lleva confianza.
- **BR-BPP-PURCHASE-INVOICE-HEADER-017** — la instantánea solo la escribe el pipeline; la extiende BR-BPP-PURCHASE-INVOICE-HEADER-069.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — los motivos de duda y las lecturas de cada modelo que acompañan a los valores.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo la respuesta cruda de escritura única; `extraFields` es la copia estructurada de los campos extra.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-069 — Extiende -017: `extractedData.doubt` guarda los motivos de duda del paso 1 y la revisión del paso 2, y `extractedData.readings` una entrada por cada lectura de un modelo con su modelo y la versión de su prompt

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `informational` |
| Origen     | Backlog T-391 (una factura dudosa llega a revisión con las correcciones propuestas y su historial); extiende BR-BPP-PURCHASE-INVOICE-HEADER-017 |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura, BR-BPP-SUPPLIER-DOCUMENT-027); business-partner-portal/purchase-invoice-header (el paso 2, BR-BPP-PURCHASE-INVOICE-HEADER-070) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData.doubt`, `extractedData.readings`) |

### Enunciado

Además de `{ header, positions, taxBreakdowns, extraFields }` (BR-BPP-PURCHASE-INVOICE-HEADER-017 y BR-BPP-PURCHASE-INVOICE-HEADER-068), `extractedData` guarda `doubt` y `readings`, que solo escribe el pipeline. `doubt = { reasons, review }`: `reasons` lleva un motivo por cada causa de duda —`MODEL_NEEDS_REVIEW { reviewReason }`, `KEY_FIELD_MISSING { field }` y `TOTALS_MISMATCH { taxBase, taxAmount, total }`, que escribe la extracción (BR-BPP-SUPPLIER-DOCUMENT-027)— y `review` es nulo hasta que el paso 2 revisa la duda. Cuando la revisa, `review = { actions, reconciled, humanReviewReason }` (las acciones con su evidencia, BR-BPP-PURCHASE-INVOICE-HEADER-071) y `reasons` gana un `OPERATION_INVALID { cause, field, operands, operator, result, value }` por cada valor numérico que el código no aplicó (BR-BPP-PURCHASE-INVOICE-HEADER-071; `cause` dice cuál de los tres casos es) y un `NOT_RECONCILED { humanReviewReason }` si el modelo no pudo conciliar (`reconciled = false`). `readings` es la lista de lecturas de un modelo: cada entrada es `{ step, model, promptVersion, replacedFields }`. La primera es la del paso 1 (`STEP_ONE`, con `replacedFields` vacío); el paso 2 añade una entrada `STEP_TWO` cada vez que llama al modelo, con los campos que sustituyó: el código del campo de cabecera, `positions[N].código` para una línea y `taxBreakdowns[N].base`, `.amount` o `.percentage` para una fila del desglose. El modelo es el que el proveedor informa en su respuesta y la versión del prompt es la constante del adaptador (`step-one-v4` y `step-two-v4` hoy; cambiar el prompt o su esquema obliga a subirla); en modo batch la versión viaja en el `custom_id` de la petición (`step-two-v<versión>`) y la recogida la lee de allí. `extractedData.stepTwo.requested` guarda además la lista de peticiones de campos de perfil que hicieron los pasos 2 que terminaron bien, cada una con ámbito, origen, código, contexto del diccionario, contexto del perfil y valores admitidos, en el orden en que se hicieron y sin repetir ninguna; la escribe solo el pipeline y de ella sale qué campos no hay que volver a pedir (BR-BPP-PURCHASE-INVOICE-HEADER-070). Un paso 2 que no llama al modelo (nada que leer, o una duda ya revisada sin campos de perfil) no añade lectura ni cambia `doubt` ni `stepTwo`. La revisión humana nunca escribe estas claves. Una instantánea sin `doubt` o sin `readings` se lee como sin motivos y sin acciones. Una vez la factura creada, la comparación entre lo que el modelo leyó y lo que la persona aceptó sale de `extractedData` y de los valores de la factura, no de la traza.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | La extracción crea una factura no dudosa | `doubt = { reasons: [], review: null }`; `readings` = la entrada `STEP_ONE` con el modelo y la versión del paso 1 |
| 2 | La extracción crea una factura dudosa | `doubt.reasons` con un motivo por cada causa que saltó; `review` nulo |
| 3 | El paso 2 revisa la duda | `doubt.review = { actions, reconciled, humanReviewReason }`; `reasons` suma un `OPERATION_INVALID` por acción rechazada y, con `reconciled = false`, un `NOT_RECONCILED` |
| 4 | El paso 2 llama al modelo | Una entrada `STEP_TWO` en `readings` con el modelo, la versión y `replacedFields` |
| 5 | El paso 2 sustituye el total de cabecera, el importe de la línea 2 y la base de la fila 1 del desglose | `replacedFields` = `totalAmount`, `positions[2].positionTotal`, `taxBreakdowns[1].base` |
| 5b | El paso 2 termina bien habiendo pedido los campos de perfil A y B | `stepTwo.requested` suma las peticiones de A y B a las que ya hubiera; un paso 2 que falla no añade ninguna |
| 6 | El paso 2 no llama al modelo | `readings` y `doubt` no cambian |
| 7 | El paso 2 va en batch | La petición lleva `custom_id` = la versión del prompt del paso 2; la lectura recogida lleva esa versión |
| 8 | Instantánea sin `doubt` o sin `readings` | La revisión de la factura no tiene motivos ni acciones |
| 9 | Un guardado de revisión | `extractedData` no cambia |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt.types.ts` — los tipos de los motivos, de la acción y de la revisión
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — escribe `doubt.reasons` y la entrada `STEP_ONE` de `readings`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.ts` — `businessPartnerPortalRecordExtractionStepTwo()`: guarda la revisión, los motivos que añade y la entrada `STEP_TWO`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-invoice-ocr.service.ts` — `reading` del paso 1 con el modelo que respondió y la versión del prompt
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-extraction-step-two.service.ts` — `reading` del paso 2, también al recoger un batch
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts` — `BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROMPT_VERSION`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'review flags and extraction snapshot' > 'stores the doubt reasons the extraction found, with no review yet (BR-BPP-PURCHASE-INVOICE-HEADER-069)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'review flags and extraction snapshot' > 'records the step 1 reading first: the model that answered and the prompt version'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'stores the review and a STEP_TWO reading with the fields it replaced in the snapshot'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'records the reading of a collected batch the same way'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-017** — la instantánea que esta regla extiende con `doubt` y `readings`; sigue vigente.
- **BR-BPP-PURCHASE-INVOICE-HEADER-068** — `extractedData` sin confianza.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** y **BR-BPP-PURCHASE-INVOICE-HEADER-071** — el paso 2 que escribe la revisión y la lectura, y el contrato de las acciones.
- **BR-BPP-PURCHASE-INVOICE-HEADER-073** — la previsualización de la revisión que muestra los motivos y las acciones.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — la extracción que escribe los motivos del paso 1.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-070 — Sustituye a -061: el paso 2 se decide en cada retorno al flujo y hace falta si el perfil efectivo tiene campos o si la factura es dudosa sin resolver; hace una sola llamada que lee los campos del perfil y concilia la duda una vez; una factura dudosa sin resolver termina siempre en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (el paso 2 concilia la duda en una sola llamada y ya no hay confianza); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-061 |
| Trigger en | business-partner-portal/purchase-invoice-header (decisión en la rutina compartida; entrada en `EXTENDING`; transición manual `IN_REVIEW` → `EXTENDING`; procesamiento de una factura en `EXTRACTED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, `stepTwoDiscrepancies`, valores leídos, `extractedData`); business-partner-portal/purchase-invoice-position y purchase-invoice-tax-breakdown (valores que sustituye); business-partner-portal/purchase-invoice-trace (`EXTRACTION_STEP_TWO_FIELDS_READ`, `EXTRACTION_HANDLER_ERROR`) |

### Enunciado

El paso 2 (una segunda lectura del documento por un modelo, Sonnet) se decide con datos guardados cada vez que la rutina compartida devuelve la factura al flujo, y hace falta en dos casos: el perfil efectivo tiene algún campo que ningún paso 2 terminado bien haya pedido ya con la misma petición, o la factura es dudosa sin resolver. La misma petición es la misma cuando coinciden el ámbito, el origen, el código, el contexto del diccionario, el contexto del perfil y los valores admitidos; un campo nuevo en el perfil, uno cuyo contexto o valores admitidos cambiaron y los campos de otro perfil de proveedor se piden, y uno sin cambios no se vuelve a pedir, de modo que Reprocesar una factura cuyo perfil no cambió no llama al modelo. Las peticiones ya hechas están en `extractedData.stepTwo.requested` (BR-BPP-PURCHASE-INVOICE-HEADER-069). No hay disparador por confianza: no se guarda ninguna (BR-BPP-PURCHASE-INVOICE-HEADER-068). Una factura es dudosa cuando el documento enlazado (1:1) tiene `classification = DOUBTFUL` (BR-BPP-SUPPLIER-DOCUMENT-027), y está sin resolver mientras `isDoubtResolved` es falso; solo aceptar la revisión lo pone a verdadero (BR-BPP-PURCHASE-INVOICE-HEADER-075). Entrar en `EXTENDING` encola el trabajo, que en cada intento recalcula desde datos guardados qué leer y hace UNA sola llamada al puerto del paso 2: lee los campos del perfil que aún no se pidieron y, si la factura es dudosa sin resolver y `extractedData.doubt.review` es nulo, concilia además la duda (la petición lleva `doubtReview` con los motivos y la lectura del paso 1; la respuesta, `review` con `fields`, `actions`, `reconciled` y `humanReviewReason`). La revisión de la duda se pide solo mientras `review` es nulo: una vez guardada no se vuelve a pedir, y solo la repetición del paso 2 tras `EXTENDING_FAILED`, que no llegó a guardarla, la vuelve a pedir. El modelo se llama solo si hay algo que leer, campos de perfil sin pedir o una revisión pendiente: con la duda ya revisada y sin campos de perfil por pedir el trabajo no llama al modelo. Cuando el paso 2 termina bien, el trabajo registra como pedidos los campos que la petición llevó de verdad: en una petición por lote son los del envío, que viajan con el trabajo junto a la referencia del lote, y no los del perfil al recoger la respuesta, porque un campo añadido mientras el lote esperaba se anotaría como leído sin haberse pedido nunca; al recoger solo se concilian y se trazan los campos que el envío pidió, identificados por ámbito, origen y código: un campo que el envío pidió y cuyo contexto o valores admitidos cambiaron mientras el lote esperaba se concilia igualmente con su respuesta (el perfil actual sigue mandando sobre lo que se puede escribir) y se registra con la petición que hizo el envío, de modo que el siguiente retorno al flujo pide la petición cambiada. Un paso 2 que falla no registra nada. Una respuesta sin la revisión que se pidió falla el intento, que se reintenta, y no mueve la factura; si el intento recogía un lote ya terminado, descarta antes su referencia, de modo que el reintento envía una petición nueva en lugar de recoger otra vez el mismo lote. Los valores de la revisión que pasan la comprobación de BR-BPP-PURCHASE-INVOICE-HEADER-071 entran por la misma conciliación que los del perfil: sustituyen solo un valor que sigue igual al extraído, conservan una corrección humana, nunca crean posiciones ni filas de desglose ni escriben un campo `ENCRYPTED`, y la respuesta de un campo de perfil gana a la de la revisión para el mismo campo cuando trae valor (una respuesta nula del perfil cede ante la revisión), salvo que la acción de la revisión sobre ese campo tenga una operación falsa: entonces no se aplica ningún valor de ese campo, tampoco el del perfil (BR-BPP-PURCHASE-INVOICE-HEADER-071). En una transacción el trabajo escribe lo leído, la traza y la lista `stepTwoDiscrepancies` (sin valores; se fusiona con la anterior: sustituye las entradas de los campos que lee y conserva las de los que no lee, BR-BPP-PURCHASE-INVOICE-HEADER-076), registra la revisión y la lectura en `extractedData` (BR-BPP-PURCHASE-INVOICE-HEADER-069) y mueve la factura: una factura dudosa sin resolver SIEMPRE a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, cualquiera que sea la conclusión del modelo, incluso con `reconciled = true`; cualquier otra a `EXTRACTED`, cuya entrada encola `PROCESSING`. Ninguna tabla de negocio la resuelve: no hay arista `IN_REVIEW` → `IN_REVIEW`, así que una factura dudosa sin resolver pasa siempre por `EXTENDING`, también cuando vuelve a la rutina compartida con Reprocesar. Tampoco la resuelve una entrada manual genérica a `EXTRACTED`, que quita `DOUBTFUL_DOCUMENT` pero no pone `isDoubtResolved`: el procesamiento de una factura en `EXTRACTED` que es dudosa sin resolver no ejecuta ninguna comprobación ni la tabla de negocio y la mueve de `PROCESSING` a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`. La decisión no lee la traza. Si el trabajo agota los intentos, el error no tiene remedio, el almacén rechaza los valores personalizados o falla el encolado, la factura pasa a `IN_REVIEW` con `EXTENDING_FAILED` (y con `DOUBTFUL_DOCUMENT` si es dudosa sin resolver, para que su revisión se pueda aceptar), desde donde la transición manual `IN_REVIEW` → `EXTENDING`, permitida solo con ese issue, repite el paso 2. Ningún paso lee la traza.

### Diagrama de cascada

```
rutina compartida ──decisión──► EXTENDING ──trabajo, una llamada──► EXTRACTED (stepTwoDiscrepancies)
                                   │
                                   ├─ factura dudosa sin resolver (haya o no campos de perfil)
                                   │    ▼
                                   │  IN_REVIEW + DOUBTFUL_DOCUMENT (mismas escrituras)
                                   │
                                   └─ fallo agotado / sin remedio / rechazo / encolado fallido
                                        ▼
                                   IN_REVIEW + EXTENDING_FAILED
                                        │ transición manual (solo con el issue)
                                        ▼
                                   EXTENDING (quita EXTENDING_FAILED)
```

### Casos exhaustivos

| # | Momento | Situación | Resultado |
| - | ------- | --------- | --------- |
| 1 | Decisión | El perfil efectivo tiene al menos un campo por pedir, obligatorio o no | `EXTENDING`; se piden los campos del perfil que faltan por pedir; si todos están ya pedidos y no hay duda sin resolver, `EXTRACTED` |
| 2 | Decisión | Perfil vacío o con todos sus campos ya pedidos, y factura no dudosa o dudosa con `isDoubtResolved` | `EXTRACTED`: no hay disparador por confianza, sea cual sea la instantánea |
| 3 | Decisión | Perfil vacío, factura dudosa sin resolver y `doubt.review` nulo | `EXTENDING`; se pide solo la revisión de la duda, con sus motivos y la lectura del paso 1 |
| 4 | Decisión | Factura dudosa sin resolver con `doubt.review` ya guardado y perfil vacío | `EXTENDING` igualmente; no se vuelve a pedir la revisión |
| 5 | Decisión | Factura dudosa sin resolver sin instantánea | `EXTENDING`; no hay revisión que pedir |
| 6 | Trabajo | La factura ya no está en `EXTENDING` | No hace nada |
| 7 | Trabajo | Campos de perfil y revisión pendiente | Una sola llamada que lee los dos |
| 8 | Trabajo | La revisión da valores que pasan la comprobación | Entran por la conciliación, también en las filas del desglose que existen |
| 9 | Trabajo | Nada que leer: perfil vacío y duda ya revisada, o factura no dudosa sin campos | No llama al modelo; la dudosa va a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, la otra a `EXTRACTED` |
| 10 | Trabajo | Factura dudosa sin resolver, con cualquier respuesta, también `reconciled = true` | Las escrituras y el paso a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` en la misma transacción |
| 11 | Trabajo | Factura no dudosa, con discrepancias | `EXTRACTED`; la tabla de negocio decide con `stepTwoDiscrepancies` |
| 12 | Trabajo | Se pidió la revisión y la respuesta no la trae | Falla el intento sin escribir nada; el reintento la vuelve a pedir. Con un lote recogido, la referencia del lote se descarta antes de fallar y el reintento envía una petición nueva |
| 13 | Trabajo | Lote pendiente | Se aplaza sin registrar fallo y recoge después con la referencia guardada |
| 14 | Trabajo | Fallo del modelo con intentos | Se reintenta con espera exponencial sin escribir nada |
| 15 | Trabajo | Intentos agotados o error sin remedio | Traza `EXTRACTION_HANDLER_ERROR`; `EXTENDING` → `IN_REVIEW` con `EXTENDING_FAILED`, más `DOUBTFUL_DOCUMENT` si la factura es dudosa sin resolver |
| 16 | Trabajo | El almacén rechaza los valores personalizados | No reintenta; traza y `IN_REVIEW` con `EXTENDING_FAILED` (más `DOUBTFUL_DOCUMENT` si es dudosa sin resolver), sin pasar por `EXTRACTED` |
| 17 | Encolado | Falla al entrar en `EXTENDING` | Traza del paso de encolado y `IN_REVIEW` con `EXTENDING_FAILED` (más `DOUBTFUL_DOCUMENT` si la factura es dudosa sin resolver) |
| 18 | Transición manual `IN_REVIEW` → `EXTENDING` | Con `EXTENDING_FAILED` | Se acepta, quita solo ese issue y encola un trabajo nuevo; si el fallo impidió guardar la revisión, se vuelve a pedir |
| 19 | Transición manual a `EXTENDING` | Sin `EXTENDING_FAILED`, también desde `ERROR` | Se rechaza; a `EXTENDING` desde `ERROR` solo llega Reprocesar |
| 20 | Reprocesar | Factura dudosa sin resolver, en `IN_REVIEW` sin `EXTENDING_FAILED` o en `ERROR` | La rutina compartida decide otra vez: `EXTENDING` y, sin pedir de nuevo la revisión ya guardada, vuelve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` |
| 21 | Reprocesar | Factura dudosa con `isDoubtResolved` | Se decide como una no dudosa: `EXTENDING` solo si el perfil tiene campos por pedir, si no `EXTRACTED` |
| 22 | Procesamiento | Factura dudosa sin resolver que una persona movió a `EXTRACTED` con la transición manual genérica | No se ejecuta ninguna comprobación ni la tabla de negocio; pasa de `PROCESSING` a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` |
| 24 | Trabajo | El perfil pidió un campo de cabecera o de línea y respondió nulo, y la revisión da un valor que pasa la comprobación | Se aplica el valor de la revisión; con un valor del perfil, gana el del perfil |
| 23 | Procesamiento | Factura dudosa con `isDoubtResolved` en `EXTRACTED` | Sigue el procesamiento normal: comprobaciones y tabla de negocio |
| 25 | Reprocesar | El perfil no cambió desde el último paso 2 que terminó bien | No se pide ningún campo y no se llama al modelo; sin duda sin resolver va a `EXTRACTED`, con una duda ya revisada vuelve por `EXTENDING` a `IN_REVIEW` sin llamar al modelo |
| 26 | Reprocesar | Se añadió un campo al perfil, cambió el contexto o los valores admitidos de uno, o la factura pasó a un proveedor con otro perfil | Se piden solo esos campos y se registran al terminar bien |
| 27 | Trabajo | Se añadió un campo al perfil mientras el lote esperaba | Al recoger no se concilia, no se traza y no se registra como pedido: el siguiente paso 2 lo pide |
| 28 | Trabajo | El paso 2 falla | No se registra ninguna petición como hecha: el reintento pide lo mismo |
| 29 | Reprocesar | Una persona añade una línea y reprocesa, y el perfil tiene un campo de línea ya pedido | No se vuelve a pedir: la petición no cambió, y las posiciones no forman parte de la petición; el modelo no da valor a la línea nueva y lo rellena la persona |
| 30 | Trabajo | Un campo que el lote pidió cambió de contexto o de valores admitidos mientras el lote esperaba | La respuesta se concilia; se registra la petición que hizo el lote, no la del perfil al recoger, y el siguiente retorno al flujo pide la petición cambiada |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts` — decisión pura: campos de perfil y duda sin resolver; `doubtReview` solo con `review` nulo
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.ts` — reúne perfil, instantánea, clasificación del documento e `isDoubtResolved`; la usan la rutina compartida y el trabajo
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt-reader.service.ts` — si el documento enlazado es `DOUBTFUL`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts` — la rutina compartida decide el paso 2 tras identificar
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts` — `process()`: comprobación y conciliación de la revisión, escrituras y paso a `IN_REVIEW` o `EXTRACTED` en una transacción; `obtainAnswer()`: recoge el lote o construye el contexto y envía, aplaza si el lote sigue pendiente y, sin la revisión pedida, descarta la referencia antes de fallar; `onWorkerFailed()`: `EXTENDING_FAILED`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts` — `main()`: tras reclamar la factura, si es dudosa sin resolver la mueve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` sin ejecutar comprobaciones ni la tabla de negocio
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts` — conciliación de lo leído con lo actual y lo extraído, también los valores de la revisión
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.ts` — guarda la revisión, la lectura y las peticiones hechas (`stepTwo.requested`) en `extractedData`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-job.types.ts` — lo que el lote lleva con el trabajo: la referencia y lo pedido al enviar
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts` — escribe valores, instantánea y traza con la `review` en la transacción del movimiento
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts` — la petición con `doubtReview`; esfuerzo `high` con revisión de duda y `low` solo con perfil
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.ts` — estrecha la respuesta con guardas, sin casts
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.ts` — encolado; un fallo lleva a `IN_REVIEW` con los issues de un paso 2 fallido
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-failure-issues.service.ts` — `main()`: `EXTENDING_FAILED` y, si la factura es dudosa sin resolver, `DOUBTFUL_DOCUMENT`; lo comparten el trabajo y el productor
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts` — guarda de la transición manual a `EXTENDING`: exige `EXTENDING_FAILED` y quita solo ese issue

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'doubtful invoice' > 'is always needed, even with an empty profile'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'doubtful invoice' > 'asks the doubt review when the stored review is null, with the reasons and the step 1 reading'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'doubtful invoice' > 'does not ask the doubt review again once the snapshot holds one'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'doubtful invoice' > 'treats isDoubtResolved as not doubtful: nothing to review and nothing needed'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'no confidence trigger' > 'is not needed with an empty profile and no doubt, whatever the snapshot holds'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'always ends in IN_REVIEW with DOUBTFUL_DOCUMENT, in the same move as the writes, even when the review reconciled'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'reads the profile fields and the review in the one call it makes'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'does not call the model for a doubt already reviewed with no profile field, and still ends in review'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'fails, writing nothing, when a review was asked and the answer has none: the retry asks again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'drops the batch ref when the collected answer has no review although one was asked, so the retry asks again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'a doubtful invoice nobody resolved (BR-BPP-PURCHASE-INVOICE-HEADER-070)' > 'never runs the business table: it moves to IN_REVIEW with DOUBTFUL_DOCUMENT, also after a manual entry to EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'a doubtful invoice nobody resolved (BR-BPP-PURCHASE-INVOICE-HEADER-070)' > 'goes on to the checks and the business table once the doubt is resolved'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a non-doubtful invoice' > 'keeps going to EXTRACTED with a discrepancy, whatever the field: the business table decides'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'a failed enqueue' > 'adds the issues of a failed step 2, DOUBTFUL_DOCUMENT included for an unresolved doubtful invoice (BR-BPP-PURCHASE-INVOICE-HEADER-070)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-failure-issues.service.spec.ts`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'what earlier successful runs already asked' > 'does not ask an unchanged field again, and the invoice needs no step 2'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'what earlier successful runs already asked' > 'asks only the field added to the profile'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'what earlier successful runs already asked' > 'asks the fields of a different supplier profile: same code, another context'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the requests it records for the next run' > 'records nothing when the model was not called, so a failed run asks the same again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a batch' > 'records what the submit asked, not the profile as it is when the batch is collected'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a batch' > 'reconciles a field whose context changed while the batch waited, and records the request the batch made'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a model failure' > 'propagates, writing nothing, so BullMQ retries it with backoff'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'onWorkerFailed' > 'a doubtful invoice (BR-BPP-PURCHASE-INVOICE-HEADER-070)' > 'keeps DOUBTFUL_DOCUMENT next to EXTENDING_FAILED, so the review can be accepted'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'onWorkerFailed' > 'a doubtful invoice (BR-BPP-PURCHASE-INVOICE-HEADER-070)' > 'adds it on an unrecoverable error too'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the value store rejected the custom values' > 'adds DOUBTFUL_DOCUMENT too when the invoice is doubtful and unresolved'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'values of the doubt review' > 'applies the review value when the profile asked the header field but answered null'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'values of the doubt review' > 'applies the review value to a line the profile asked but answered null'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-061** — derogada por esta regla: el disparador por confianza desaparece, la duda se concilia en la misma llamada y la factura dudosa ya no puede salir a `EXTRACTED`.
- **BR-BPP-PARTNER-EXTRACTION-FIELD-001** — perfil efectivo que lee la decisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-068** y **BR-BPP-PURCHASE-INVOICE-HEADER-069** — la instantánea que actualiza el paso 2 y la revisión y las lecturas que guarda.
- **BR-BPP-PURCHASE-INVOICE-HEADER-071** — la comprobación de la revisión de la duda.
- **BR-BPP-PURCHASE-INVOICE-HEADER-072** — el final de la extracción que lleva la factura a `EXTENDING`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-075** — aceptar la revisión marca la duda resuelta.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida que decide el paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — la tabla de negocio lee `stepTwoDiscrepancies`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar repite el paso 2 con `EXTENDING_FAILED`.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — la clasificación `DOUBTFUL` que marca la factura dudosa.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-071 — Contrato de la revisión de la duda del paso 2: acciones con evidencia y operación; el código solo comprueba la aritmética, un valor numérico solo se aplica si una operación que se cumple y cuyo resultado es ese valor lo respalda, si no no se aplica y deja `OPERATION_INVALID`, y el paso 2 nunca crea ni borra filas

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (el modelo propone correcciones que una persona puede verificar contra el documento) |
| Trigger en | business-partner-portal/purchase-invoice-header (trabajo del paso 2, BR-BPP-PURCHASE-INVOICE-HEADER-070) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData.doubt`, valores que sustituye); business-partner-portal/purchase-invoice-position y purchase-invoice-tax-breakdown (valores que sustituye); business-partner-portal/purchase-invoice-trace (`EXTRACTION_STEP_TWO_FIELDS_READ`) |

### Enunciado

La revisión que el modelo hace de una factura dudosa (BR-BPP-PURCHASE-INVOICE-HEADER-070) responde `fields` (los valores tras la revisión: `header`, `lines` por `positionNumber` y `taxBreakdowns` por `breakdownNumber`, solo de campos y filas que existen); una acción nombra un campo de cabecera por su código, un campo de línea como `lines[N].código` (N es el `positionNumber`) y un campo de una fila del desglose como `taxBreakdowns[N].código`, `actions`, `reconciled` y `humanReviewReason`. Cada acción es `{ field, kind, from, to, evidence, explanation, operation }`: `kind` es `confirm`, `correct`, `discard` o `reclassify`; `evidence` es una lista de fragmentos literales del documento, uno por elemento; y `operation` es `{ operands, operator, result }` con `operator` `add` (los operandos suman el resultado), `subtract` (el primer operando menos el resto da el resultado) o `none` (la cifra copiada tal como está impresa: un único operando igual al resultado). El código comprueba una sola cosa, la aritmética, con tolerancia de medio céntimo (0,005): `add` y `subtract` se cumplen cuando `operator(operands) = result`, y `none` solo con exactamente UN operando igual a `result`. Un valor NUMÉRICO de `fields` (de cabecera, de línea o de una fila del desglose) se aplica solo si se cumplen las tres cosas: una acción nombra ese campo, la operación de esa acción se cumple y el valor es el `result` de esa operación. Si varias acciones nombran el mismo campo, una operación `add` o `subtract` falsa en cualquiera de ellas rechaza el campo, y si no es la ÚLTIMA acción que lo nombra la que lo respalda (su operación se cumple y su resultado es el valor). Si no se cumplen, el valor de ese campo no se aplica (se quita de `fields`, también el de una línea o el de una fila del desglose) y tampoco se aplica la respuesta del perfil para ese mismo campo, de cabecera o de línea, y la revisión queda con un motivo `OPERATION_INVALID { cause, field, operands, operator, result, value }` (BR-BPP-PURCHASE-INVOICE-HEADER-069): `cause` es `OPERATION_FALSE` (la operación no se cumple), `VALUE_NOT_RESULT` (se cumple, pero su resultado es otro número que el valor escrito) o `NO_OPERATION` (ninguna acción nombra el campo; `operands` va vacío y `operator` y `result` nulos). Los valores que no son numéricos (texto, fecha) no necesitan operación: solo los rechaza una operación `add` o `subtract` falsa sobre su campo, y un `none` no se comprueba. La acción se conserva en el historial. Las evidencias no se verifican en código: las ve la persona junto al documento (BR-BPP-PURCHASE-INVOICE-HEADER-073). Los valores que pasan la comprobación se concilian como los de BR-BPP-PURCHASE-INVOICE-HEADER-070. Los valores de las filas del desglose se aplican solo a las filas que existen, identificadas por `breakdownNumber` (1 en adelante, en el orden en que están guardadas), y solo en `base`, `amount` y `percentage`; una acción nombra el campo de una fila como `taxBreakdowns[N].base`, y una respuesta para una fila que no existe se lista en `droppedTaxBreakdowns` de la traza y no se aplica (igual que `droppedLines` para una línea). El paso 2 nunca crea ni borra filas: un descarte o una reclasificación que necesitaría una fila nueva queda solo como acción. Toda acción queda en `extractedData.doubt.review` y en la traza `EXTRACTION_STEP_TWO_FIELDS_READ` (con las rechazadas), que además lleva `taxBreakdowns` y `droppedTaxBreakdowns`.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Acción con `subtract` cuyos operandos restan el resultado | El valor se aplica por la conciliación |
| 2 | Acción con `add` cuyos operandos suman el resultado | El valor se aplica por la conciliación |
| 3 | Diferencia de 0,005 entre el cálculo y el resultado | Se acepta; con más de 0,005 se rechaza |
| 4 | Acción con una operación falsa sobre un campo de cabecera | El valor no se aplica; motivo `OPERATION_INVALID` con `cause = OPERATION_FALSE`, `field`, `operands`, `operator`, `result` y `value`; la acción queda en el historial |
| 5 | Acción con una operación falsa sobre `taxBreakdowns[2].base` | El valor de esa fila no se aplica |
| 6 | Acción con operador `none` con un solo operando igual al resultado, y un valor numérico igual a él | Se cumple; el valor se concilia |
| 6b | Valor numérico cuya operación se cumple pero cuyo resultado es otro número | No se aplica; motivo con `cause = VALUE_NOT_RESULT` |
| 6c | Valor numérico que ninguna acción nombra | No se aplica; motivo con `cause = NO_OPERATION` y el valor escrito |
| 6d | Acción `none` con dos operandos, o con uno distinto del resultado, sobre un campo con valor numérico | No se cumple: no se aplica; `cause = OPERATION_FALSE` |
| 6e | Varias acciones nombran el mismo campo numérico | Respalda el valor la última, y una `add` o `subtract` falsa en cualquiera lo rechaza |
| 6f | Valor de texto o fecha sin acción, o con una `none` sin aritmética | Se aplica como hasta ahora |
| 6g | La revisión nombra un mismo campo numérico más de una vez (un código de cabecera repetido, una posición o una fila del desglose listadas dos veces) | Se comprueba cada valor: si alguno no es el resultado de su operación respaldo, se rechaza el campo y no se aplica ninguno de sus valores; el mismo valor respaldado repetido sigue siendo válido |
| 7 | Valor para la fila 1 del desglose y la fila existe, y su valor sigue igual al extraído | Se sustituye y la traza lo lista; `replacedFields` lleva `taxBreakdowns[1].base` |
| 8 | Valor para la fila 3 del desglose y la factura tiene dos filas | No se aplica; se lista en `droppedTaxBreakdowns` |
| 9 | La persona corrigió antes el valor de una fila | Se conserva su corrección |
| 10 | Una acción cuya evidencia no aparece en el documento | El código no lo detecta: la persona la ve junto al documento |
| 11 | Un descarte o una reclasificación que necesita una fila nueva | Solo queda la acción; no se crea ni se borra ninguna fila |
| 12 | Acción con una operación falsa sobre `lines[2].positionTotal` | El valor de esa línea no se aplica; motivo `OPERATION_INVALID` con ese `field`; las demás líneas no cambian |
| 13 | Acción con una operación falsa sobre un campo que el perfil también pide, de cabecera o de línea | Tampoco se aplica la respuesta del perfil para ese campo |
| 14 | Acción con una operación verdadera sobre `lines[1].positionTotal` | El valor de la línea se concilia como el de cualquier otro campo |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.ts` — `businessPartnerPortalCheckExtractionStepTwoOperations()`: la comprobación aritmética, que exige una operación que respalde cada valor numérico, los motivos `OPERATION_INVALID` y el valor rechazado de cabecera, línea o fila del desglose; `businessPartnerPortalDropRejectedAnswerValues()`: quita de la respuesta del perfil los campos rechazados
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt.types.ts` — los tipos de acción, operación y motivo, y las causas de `OPERATION_INVALID`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts` — el prompt (versión `step-two-v4`) que dice al modelo que cada valor numérico que cambia lo respalda una acción cuyo resultado es ese valor
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-two-answer.types.ts` — el esquema de la respuesta con `review` y la forma del nombre de campo de cada acción
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.ts` — estrecha `review` con guardas
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts` — `reconcileTaxBreakdowns()`: los valores de las filas existentes y los `dropped`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts` — escribe las filas del desglose por el servicio de actualización generado y la traza con `review`, `taxBreakdowns` y `droppedTaxBreakdowns`

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'accepts a subtraction: the first operand minus the rest equals the result'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'accepts a sum'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'tolerates half a cent and no more'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'rejects a false operation: the value is not applied and OPERATION_INVALID is reported'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'drops the value of a tax breakdown row field named taxBreakdowns[N].code when its operation is false'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'drops the value of a line field named lines[N].code when its operation is false'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'keeps a line value whose operation is true'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalDropRejectedAnswerValues' > 'drops the profile answer of the header and line fields whose action was rejected'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'a value that is not the result of its operation' > 'is not applied and reports VALUE_NOT_RESULT with the operation and the value written'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'a numeric value no action names' > 'is not applied and reports NO_OPERATION with the value and no operation'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'a false operation' > 'is also a none that does not hold: two operands, or one that is not the result'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'several actions naming the same field' > 'back the value with the LAST one: its operation holds and its result is the value'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'values that are not numeric' > 'keep today behavior: applied with no action, or with a none that does no arithmetic'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-check-extraction-step-two-operations.function.spec.ts:'businessPartnerPortalCheckExtractionStepTwoOperations' > 'a field the review names more than once' > 'rejects the field when an unbacked value comes before the backed one, and drops every entry'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'doubt review' > 'tells the model that every numeric value it changes is the result of one action, and none carries the printed figure'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'does not apply a value whose operation is false, and records OPERATION_INVALID'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'applies a tax breakdown value to the existing row and lists it in the reading'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'does not apply the profile answer for a header field whose review action was rejected'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'a line value with a false operation (BR-BPP-PURCHASE-INVOICE-HEADER-071)' > 'does not apply it when the operation is false, and records OPERATION_INVALID'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'a line value with a false operation (BR-BPP-PURCHASE-INVOICE-HEADER-071)' > 'does not apply the profile answer for that same line field either'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — el paso 2 que pide y aplica la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — `doubt.review` y los motivos `OPERATION_INVALID`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-073** — la previsualización muestra cada acción con su evidencia.
- **BR-BPP-PURCHASE-INVOICE-HEADER-068** — los valores que sustituye la revisión entran en la instantánea.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-072 — Sustituye a -062: el final de la extracción, en `RECEIVED`, pasa a `IN_REVIEW` con `EXTRACTION_FAILED` si falla un oyente o el guardado de valores; si no, enruta, y una factura dudosa va siempre a `EXTENDING` con o sin proveedor y sin incidencias de proveedor

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (la factura dudosa pasa siempre por el paso 2); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-062 |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura); business-partner-portal/purchase-invoice-header (fin de la extracción en `RECEIVED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, valores personalizados de cabecera); business-partner-portal/purchase-invoice-trace (`EXTRACTION_HANDLER_ERROR`) |

### Enunciado

Al terminar la extracción, con la factura en `RECEIVED`, se guardan los valores extraídos de las definiciones activas de cabecera, se emite el evento «factura extraída» y se espera a todos sus oyentes. Si falló un oyente o el guardado de valores, la factura pasa de `RECEIVED` a `IN_REVIEW` con `EXTRACTION_FAILED` (más `DOUBTFUL_DOCUMENT` si el documento era dudoso), en un solo movimiento y sin identificar. Si no, la rutina compartida identifica al proveedor (CIF leído, desempate por nombre) y decide el paso 2 (BR-BPP-PURCHASE-INVOICE-HEADER-070): una factura no dudosa pasa a `EXTENDING` o `EXTRACTED` según la decisión; una factura dudosa (su documento se clasificó `DOUBTFUL`, BR-BPP-SUPPLIER-DOCUMENT-027) va SIEMPRE a `EXTENDING`, tenga o no proveedor concluido, y no recibe en este punto ninguna incidencia de proveedor (`SEVERAL_SUPPLIERS`, `WITHOUT_SUPPLIER` ni `SUPPLIER_TIN_MISMATCH`): el paso 2 la deja en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`. La decisión del paso 2 no se escribe en la traza.

### Casos exhaustivos

| # | Documento | Oyentes y guardado de valores | Resultado |
| - | --------- | ----------------------------- | --------- |
| 1 | No dudoso | Todos bien | Rutina compartida desde `RECEIVED` con origen `IDENTIFICATION`: `EXTENDING` si hace falta el paso 2, `EXTRACTED` si no; sin traza |
| 2 | Dudoso, con proveedor concluido o sin él (`SEVERAL`, `NOT_FOUND`, `TIN_MISMATCH`) | Todos bien | Rutina compartida desde `RECEIVED`: `EXTENDING`, sin incidencias de proveedor y sin `DOUBTFUL_DOCUMENT` en este punto |
| 3 | No dudoso | Falla un oyente | Traza `EXTRACTION_HANDLER_ERROR` por oyente fallido, sin cuenta; `IN_REVIEW` con `EXTRACTION_FAILED` |
| 4 | Dudoso | Falla un oyente | Un solo movimiento a `IN_REVIEW` con los dos issues, sin identificar |
| 5 | Cualquiera | El almacén rechaza un valor, o no se pueden leer las definiciones | Traza con el paso; sigue con los oyentes y va a `IN_REVIEW` con `EXTRACTION_FAILED` (más `DOUBTFUL_DOCUMENT` si era dudoso), sin identificar |
| 6 | Cualquiera | Un oyente lento | Se espera a todos antes de mover |
| 7 | Cualquiera | El movimiento falla | Falla visiblemente: la factura no se queda en silencio en `RECEIVED` |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts` — `main`: guarda valores, espera a los oyentes, traza fallos, va a `IN_REVIEW` con `EXTRACTION_FAILED` (y `DOUBTFUL_DOCUMENT` si era dudoso) o llama a la rutina compartida
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts` — `main`: identifica, decide el paso 2 y mueve a `EXTENDING` o `EXTRACTED`; una dudosa sin resolver siempre pide el paso 2

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'routing' > 'routes a doubtful document like any other: the step 2 decision reads the doubt from stored data'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'a failing handler' > 'leaves the invoice in review holding EXTRACTION_FAILED instead of losing it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'a failing handler' > 'moves a doubtful invoice with a failing handler to review once, holding both issues'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.spec.ts:'fails visibly when the mover cannot move the invoice, instead of leaving the invoice silently in RECEIVED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.spec.ts:'doubtful invoice' > 'keeps the changes of the caller and adds no issue of its own'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-062** — derogada por esta regla: la factura dudosa sin proveedor concluido ya no salta el paso 2 ni lleva la incidencia de su proveedor.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — crea la factura y confirma la transacción que precede a este flujo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — el paso 2 que sigue y que deja la factura dudosa en `IN_REVIEW`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — quién quita `DOUBTFUL_DOCUMENT` y `EXTRACTION_FAILED`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-073 — Sustituye a -064: la previsualización de la revisión devuelve un aviso `DOUBT_REASON` por cada motivo de duda guardado y un `DOUBT_ACTION` por cada acción del paso 2 con su evidencia; es informativo

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `informational` |
| Origen     | Backlog T-391 (el revisor ve por qué es dudosa la factura y qué corrigió el paso 2); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-064 |
| Trigger en | business-partner-portal/purchase-invoice-header (operaciones de previsualización de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (avisos de la previsualización; no escribe nada) |

### Enunciado

La previsualización de la revisión (la misma derivación de BR-BPP-PURCHASE-INVOICE-HEADER-018) devuelve, sin fila asociada, un aviso `DOUBT_REASON` por cada motivo de `extractedData.doubt.reasons`, con `detail { reason, ...cifras }` (`reason` es el código del motivo y las cifras las de BR-BPP-PURCHASE-INVOICE-HEADER-069; los operandos de `OPERATION_INVALID` viajan como textos), y un aviso `DOUBT_ACTION` por cada acción de `extractedData.doubt.review`, con `detail { field, kind, from, to, evidence, explanation, operator, operands, result }`. Lee solo la instantánea, nunca la traza ni el documento, y sale igual después de aceptar la revisión. Una factura sin instantánea, o con una anterior a la duda, no lleva ninguno y la previsualización no falla. El aviso `DOUBTFUL_FIELD` ya no existe. Los avisos son informativos: no impiden guardar, no mueven la factura y no cambian sus issues; los importes derivados no cambian (BR-BPP-PURCHASE-INVOICE-HEADER-018). La pantalla muestra cada motivo con su texto traducido y cada acción con su tipo, el campo, de qué valor a cuál, su operación al lado (`191,21 − 21,34 = 169,87`; para un `none` cuyo único operando se muestra igual que su resultado, solo la cifra impresa que copió; un `none` que no se cumple se escribe con sus operandos y su resultado, como una suma o resta falsa, y nunca como cifra impresa), la explicación y cada fragmento de evidencia literal; un motivo `OPERATION_INVALID` se lee distinto según su `cause` (BR-BPP-PURCHASE-INVOICE-HEADER-071); no aplica nada por sí sola.

### Casos exhaustivos

| # | Instantánea | Resultado |
| - | ----------- | --------- |
| 1 | `doubt.reasons` con uno o varios motivos | Un `DOUBT_REASON` por motivo, con su `reason` y sus cifras y sin fila |
| 2 | Un motivo `OPERATION_INVALID` con operandos 10 y 5 | `detail.operands` = `['10', '5']` |
| 3 | `doubt.review` con acciones | Un `DOUBT_ACTION` por acción, con `evidence`, `explanation` y la operación aplanada; la pantalla escribe la operación junto al de/a |
| 3b | Una acción `none` con la cifra impresa 35,67 | La pantalla muestra la cifra impresa, sin aritmética |
| 3c | Una acción `none` con operando 289 y resultado 290 | La pantalla muestra `289,00 = 290,00`, no una cifra impresa |
| 4 | Sin motivos y sin revisión | Ningún aviso de duda; nunca `DOUBTFUL_FIELD` |
| 5 | Sin instantánea, o con una sin `doubt` | Ningún aviso de duda; la previsualización responde igual |
| 6 | Factura con la revisión ya aceptada | Los mismos avisos: salen de lo guardado |
| 7 | Cualquiera de los casos anteriores | Los totales y los demás avisos no cambian |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts` — emite un `DOUBT_REASON` por motivo y un `DOUBT_ACTION` por acción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts` — `readDoubt()`: `extractedData.doubt` de la instantánea; vacío si no existe
- `backend/src/@api/business-partner-portal/purchase-invoice-header/graphql/business-partner-portal-purchase-invoice-header.graphql` — los códigos de aviso `DOUBT_REASON` y `DOUBT_ACTION`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.ts` — `doubtReasons` y `doubtActions`: muestra cada aviso con su operación y su evidencia
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts` — `describeDoubtOperation()`: la operación como la lee el revisor y si es una cifra impresa copiada

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'raises one DOUBT_REASON per reason, with its figures and no row'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'raises one DOUBT_ACTION per action of the step 2 review, with its evidence and operation'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'raises none for an invoice without doubt, and never the old DOUBTFUL_FIELD'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'leaves the totals as the lines and the breakdown give them (BR-BPP-PURCHASE-INVOICE-HEADER-018)'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'shows each step 2 action with its kind, values, evidence and explanation'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'shows the printed figure a none action copied, instead of an arithmetic'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'shows a none that does not hold as an operation with its result, not as a printed figure'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'describeDoubtOperation'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-064** — derogada por esta regla: el aviso por campo con su confianza se sustituye por el motivo y la acción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión que esta regla extiende con los avisos; sigue vigente.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — la instantánea de la que salen los avisos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-071** — el contrato de las acciones y su evidencia.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-074 — Sustituye a -020: la suma de las líneas debe igualar el subtotal, y el subtotal más la aportación de cada fila del desglose (impuesto signo(base) × |cuota|, retención −signo(base) × |cuota|) debe igualar el total, dentro de la tolerancia de la sociedad; la cabecera no tiene descuento

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (la cabecera ya no tiene descuento); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-020 |
| Trigger en | business-partner-portal/purchase-invoice-header (paso de validación de impuestos de BR-BPP-PURCHASE-INVOICE-HEADER-045; y la derivación de la revisión, que firma `taxAmount` y `totalAmount` con la misma aportación) |
| Efecto en  | business-partner-portal/purchase-invoice-trace (`TOTAL_AMOUNT_MISMATCH`); business-partner-portal/purchase-invoice-header (`stateId`, y `taxAmount` y `totalAmount` derivados) |

### Enunciado


Se comprueban dos sumas, ambas dentro de `legalEntity.totalAmountTolerance` (por defecto 0,10) tras redondear los importes a 2 decimales. Primera: la suma de los importes netos de las líneas (`positionTotal`) iguala el `subtotal` de la cabecera (`check = LINES_VS_SUBTOTAL`). Segunda: el `subtotal` más la aportación de cada fila del desglose iguala el `totalAmount` (`check = TOTAL`). Cualquier fallo manda la factura a revisión con motivo `TOTAL_AMOUNT_MISMATCH`, con el importe esperado, el leído y la tolerancia en el detalle de la traza; los dos fallos pueden darse a la vez, y con las demás reglas todos los motivos se registran juntos.

La base de la fila da el signo y la cuota leída solo da la magnitud. Cuando el impuesto de la fila casó con el catálogo (BR-BPP-PURCHASE-INVOICE-HEADER-045) o es el `taxId` guardado y está en el catálogo activo, la fila aporta `signo(base) × |cuota|` si el impuesto no es una retención (`PASS_THROUGH` incluido) y `−signo(base) × |cuota|` si lo es (categoría `WITHHOLDING` o `RENTAL_WITHHOLDING`), sea cual sea el signo con el que se imprimió la cuota: una retención resta en una factura (base positiva) y suma en un abono (base negativa), y un impuesto impreso con el signo equivocado toma el de su base. Una fila sin impuesto del catálogo (sin casar, ambigua, o con un `taxId` guardado que ya no está en el catálogo activo) aporta su importe tal como se leyó, con su signo, sin firmarlo por la base: un importe negativo resta. Una fila con base nula o que redondea a cero no da signo y aporta como antes de este modelo: la retención resta su valor absoluto y cualquier otro impuesto suma el importe tal como se leyó (un suplido sin base suma su importe). Una fila sin importe aporta cero. Un suplido (`PASS_THROUGH`) es solo una fila que suma: queda fuera del subtotal porque este no lo incluye. Una factura sin filas de desglose usa el `taxAmount` de la cabecera, tal como se leyó (con su signo), como término de impuestos: esperado = `subtotal` + `taxAmount`. Una factura sin impuestos (`taxAmount` 0) exige subtotal igual a total. Con al menos una fila de desglose el `taxAmount` de la cabecera no interviene.

La derivación de la revisión usa la misma función de aportación para calcular el `taxAmount` de la factura y, con él, el `totalAmount`, de modo que la previsualización, el guardado y la identificación no pueden discrepar en un signo. Un descuento o comisión global es una línea más con importe negativo y su impuesto (BR-BPP-SUPPLIER-DOCUMENT-029): no tiene término propio en estas sumas, y la factura no tiene descuento de cabecera.

### Casos exhaustivos

| # | Líneas | Subtotal | Desglose (base, cuota leída) | Total leído | Resultado |
| - | ------ | -------- | ---------------------------- | ----------- | --------- |
| 1 | 100 | 100 | Sin impuestos | 100 | Sin motivo |
| 2 | 100 | 100 | Sin impuestos | 90 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 100, leído 90) |
| 3 | 60 + 30 | 100 | IVA 21 sobre 100 (21) | 121 | `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`, esperado 90, leído 100) |
| 4 | 99,90 | 100 | IVA 21 (21) | 121 | Sin motivo: la diferencia 0,10 iguala la tolerancia |
| 5 | 99,89 | 100 | IVA 21 (21) | 121 | `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) |
| 6 | 100 | 100 | IVA 21 (base 100, 21) y retención 15 casada (base 100, leída −15) | 106 | Sin motivo: la retención resta 15 |
| 7 | 100 | 100 | IVA 21 (base 100, 21) y retención 15 casada (base 100, leída +15) | 106 | Sin motivo: el signo impreso no cuenta, la retención resta 15 |
| 8 | 100 | 100 | IVA 21 (base 100, 21) y retención de alquiler 19 casada (base 100, leída +19) | 102 | Sin motivo |
| 9 | 100 | 100 | IVA 21 (base 100, 21) y suplido 20 casado como `PASS_THROUGH`, sin base | 141 | Sin motivo: el suplido sin base suma lo leído |
| 10 | 100 | 100 | Una fila sin casar o ambigua (base 100, leída −50) | 50 | Sin motivo: suma lo leído, con su signo, sin firmarlo por la base (la fila sí genera su `TAX_UNMATCHED` o `TAX_AMBIGUOUS`) |
| 11 | 100 | 100 | IVA 21 (21) y retención 15 casada (base 100, leída −15) | 136 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 106, leído 136) |
| 12 | 100 | 100 | Sin desglose, `taxAmount` de cabecera 21 | 121 | Sin motivo |
| 13 | 100 | 100 | Sin desglose, `taxAmount` de cabecera 21 | 130 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado 121, leído 130) |
| 14 | −100 | −100 | IVA 21 casado (base −100, leída −21) y retención 15 casada (base −100, leída −15) | −106 | Sin motivo: el IVA aporta −21 y la retención +15 |
| 15 | −100 | −100 | El mismo abono con la retención impresa +15 | −106 | Sin motivo: la magnitud es la misma y el signo lo da la base |
| 16 | −100 | −100 | El mismo abono, con total leído −136 | −136 | `TOTAL_AMOUNT_MISMATCH` (`TOTAL`, esperado −106, leído −136): la retención se suma de vuelta |
| 17 | 100 | 100 | IVA 21 con `taxId` guardado (base 100, leída −21) | 121 | Sin motivo: el impuesto impreso con el signo equivocado toma el de su base positiva |
| 18 | 100 | 100 | IVA 21 con `taxId` guardado, sin base o con base que redondea a 0 (leída −21) | 79 | Sin motivo: sin signo de base suma lo leído |
| 19 | 100 | 100 | Retención 15 con `taxId` guardado, sin base (leída 15) | 85 | Sin motivo: sin signo de base la retención resta su valor absoluto |
| 20 | 100 | 100 | IVA 21 (base 100, 21) y fila con `taxId` guardado de una retención (base 100, leída 15) | 106 | Sin motivo: la categoría del impuesto guardado fija que la fila resta |
| 21 | 100 | 100 | IVA 21 (base 100, 21) y fila con `taxId` guardado ausente del catálogo activo (base 100, leída 15) | 136 | Sin motivo: sin impuesto del catálogo suma lo leído |
| 22 | 191,21 + 30 − 21,34 (comisión global como línea negativa) | 199,87 | IVA 21 (base 169,87, 35,67) y exento (base 30, 0) | 235,54 | Sin motivo: la comisión es una línea más y la suma cuadra |

### Asunciones a verificar

- Una retención sin casar con el catálogo suma su importe tal como se leyó: si el OCR la lee en positivo, la suma falla y la factura va a revisión. Es el fallo visible buscado; el revisor la casa con su impuesto y, desde ese momento, el signo lo fija la base.
- Un impuesto del catálogo impreso con el signo equivocado respecto de su base ya no hace fallar la suma: la magnitud manda y el signo lo pone la base. Quien detecta una cuota de signo contrario a su base es el casado (BR-BPP-PURCHASE-INVOICE-HEADER-045), y solo para las filas sin `taxId`; esta suma no lo hace.
- La suma de líneas usa `positionTotal` (neto de la línea como se imprime, también el de una línea de descuento o comisión global, que es negativa). Un descuento de una línea queda dentro de su `positionTotal` y el `subtotal` de la cabecera es la suma de las líneas.
- Las filas de línea (`purchase-invoice-position-tax`) no aportan al total: el total se reconstruye solo con el desglose.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:143` — aportación de una fila: `signo(base) × |cuota|` (impuesto) o `−signo(base) × |cuota|` (retención); sin impuesto del catálogo suma lo leído; sin base la retención resta su valor absoluto y el resto suma lo leído
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:285` — las dos sumas y su traza `TOTAL_AMOUNT_MISMATCH`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:305` — la suma del total pasa la base de cada fila del desglose a la función de aportación
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:369` — la derivación calcula `taxAmount` (y de él `totalAmount`) con la misma función de aportación, pasando la base de cada fila
- `cliter/business-partner-portal/purchase-invoice-trace.module.yaml` — tipo de evento `TOTAL_AMOUNT_MISMATCH` y su `detail`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'accepts an invoice without taxes whose base equals its total'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'uses the header tax amount as the tax term when the invoice has no breakdown rows'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'ignores the header tax amount when the invoice has breakdown rows'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'rejects an invoice without taxes whose total differs from its base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'rejects lines that do not add up to the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'accepts a difference inside the total tolerance and rejects one beyond it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'subtracts a withholding read as a negative amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'subtracts a withholding read as a positive amount as well, on a positive base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'subtracts a rental withholding too'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'adds a pass-through expense outside the base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'adds an unmatched row as read, so a negative amount subtracts'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'adds an unmatched row with a base as read, not signed by its base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'adds a matched non-withholding tax as read when it has %s'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'reports expected and read totals with the withholding subtracted'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'accepts a credit note: VAT contributes -21 and the withholding +15'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'accepts the same credit note with the withholding printed positive'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'reports the expected credit-note total with the withholding added back'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'signs a matched tax printed with the wrong sign by its positive base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'still subtracts the absolute amount of a matched withholding without base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 3: sums of the document' > 'sign of each breakdown row comes from its base' > 'still adds a pass-through row without base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'takes the sign of the sums from the category of the stored tax'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'adds the amount as read when the stored tax is not in the catalog'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'all rules run' > 'collects every reason at once and never stops at the first'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'subtracts a withholding from the signed tax amount'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'signs a credit line by its base: VAT adds -21, the withholding adds +15'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'totals' > 'nets a credit line against an invoice line carrying the same VAT'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'rule 3: sums of the document' > 'adds up an invoice whose global commission is one more negative line with its own tax (Rodacar)'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-020** — derogada por esta regla: misma redacción y mismos casos, sin la frase sobre el descuento de cabecera, que ya no existe.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — derogada antes por BR-BPP-PURCHASE-INVOICE-HEADER-020: la categoría del impuesto ya no decide sola el signo; lo decide el signo de la base.
- **BR-BPP-PURCHASE-INVOICE-HEADER-045** — el casado con el catálogo decide la categoría de cada fila, y con ella el sentido de su signo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila con magnitudes; esta regla comprueba las sumas del documento.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión firma `taxAmount` y `totalAmount` con la misma aportación y delega aquí el signo de cada fila.
- **BR-BPP-SUPPLIER-DOCUMENT-029** — un descuento o comisión global es una línea negativa.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-075 — Sustituye a -067: aceptar la revisión de una factura dudosa es una operación con permiso propio que, solo en `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, sin `EXTRACTION_FAILED` y con proveedor asignado, la mueve a mano a `EXTRACTED` con los cambios de toda entrada manual y escribe `isDoubtResolved = true` en el mismo movimiento; la pantalla la ofrece solo en ese caso y exige confirmar número de factura del proveedor, fecha e importe total

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (aceptar la revisión no guardaba la duda como resuelta y el reproceso la volvía a pedir); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-067; extiende BR-BPP-PURCHASE-INVOICE-HEADER-052 |
| Trigger en | business-partner-portal/purchase-invoice-header (operación `accept-review`, mutación `businessPartnerPortalAcceptReviewPurchaseInvoiceHeader`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, `stepTwoDiscrepancies`, `isDoubtResolved`, historial de estados) |

### Enunciado

Aceptar la revisión es una entrada manual a `EXTRACTED` (BR-BPP-PURCHASE-INVOICE-HEADER-052) con operación y permiso propios (`businessPartnerPortal.purchaseInvoiceHeader.acceptReview`, sembrado sin rol), al estilo de BR-BPP-PURCHASE-INVOICE-HEADER-042. Solo acepta una factura que, leída tal como está guardada, cumple las cuatro condiciones a la vez: está en `IN_REVIEW`, tiene el issue `DOUBTFUL_DOCUMENT`, no tiene `EXTRACTION_FAILED` y tiene `businessPartnerId` asignado. Cualquier otra responde 409 con la traducción `business-partner-portal.error.purchaseInvoiceReviewNotAcceptable` y no mueve nada; una factura inexistente responde 404. La condición de estado es necesaria porque la transición manual `ERROR` -> `EXTRACTED` también existe y dejaría pasar una factura en `ERROR`. La operación mueve la factura a `EXTRACTED` en modo manual con la cuenta actual (nunca tomada del payload), de modo que la máquina comprueba los roles de la transición `IN_REVIEW` -> `EXTRACTED` y rechaza al que no tenga rol. Aplica los cambios de toda entrada manual (`businessPartnerPortalReprocessChanges`: vacía `stepTwoDiscrepancies` y quita `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED`, `EXTENDING_FAILED`, `TIMEOUT` y `SEND_ERP_ERROR`) en la misma transacción del movimiento y no ejecuta ningún control: al entrar en `EXTRACTED` se encola `PROCESSING` (BR-BPP-PURCHASE-INVOICE-HEADER-053), que ejecuta todos los controles; como la factura ya no lleva `DOUBTFUL_DOCUMENT`, no vuelve a `IN_REVIEW` por ese motivo. En ese mismo movimiento escribe `isDoubtResolved = true` (con los cambios del movimiento, como `isDuplicateForced`, nunca por la transición manual genérica): con la marca, ninguna vuelta posterior al flujo —Reprocesar incluido— pide de nuevo la revisión de la duda ni pone `DOUBTFUL_DOCUMENT`, porque la factura se decide como una no dudosa (BR-BPP-PURCHASE-INVOICE-HEADER-070). Una factura dudosa cuyo proveedor resolvió `SEVERAL`, `NOT_FOUND` o `TIN_MISMATCH` queda sin `businessPartnerId` (BR-BPP-PURCHASE-INVOICE-HEADER-059) y por tanto no se puede aceptar ni se le ofrece la acción. La pantalla ofrece «Aceptar revisión» solo en ese caso (después de Reprocesar y de Aceptar duplicada si aplica), y la abre en un diálogo modal que muestra el valor actual del número de factura del proveedor, la fecha de factura y el importe total, cada uno con su casilla: el botón de aceptar queda deshabilitado hasta marcar las tres, y las casillas se vacían cada vez que se abre el diálogo.

### Casos exhaustivos

| # | Estado | `DOUBTFUL_DOCUMENT` | `EXTRACTION_FAILED` | Proveedor asignado | Resultado |
| - | ------ | ------------------- | ------------------- | ------------------ | --------- |
| 1 | `IN_REVIEW` | Sí | No | Sí | Pasa a `EXTRACTED` en modo manual con la cuenta actual y con los cambios de toda entrada manual; no ejecuta controles |
| 2 | `IN_REVIEW` | No | No | Sí | 409 `purchaseInvoiceReviewNotAcceptable`; no mueve nada |
| 3 | `IN_REVIEW` | Sí | Sí | Sí | 409 `purchaseInvoiceReviewNotAcceptable`; no mueve nada |
| 4 | `IN_REVIEW` | Sí | No | No | 409 `purchaseInvoiceReviewNotAcceptable`; no mueve nada |
| 5 | Cualquier otro (por ejemplo `ERROR`) | Sí | No | Sí | 409 `purchaseInvoiceReviewNotAcceptable`; no mueve nada |
| 6 | No existe la factura | — | — | — | 404 |
| 7 | Cuenta sin rol en la transición `IN_REVIEW` -> `EXTRACTED` | Sí | No | Sí | La máquina rechaza el movimiento y el rechazo llega al llamante; nada cambia |
| 8 | Cuenta sin el permiso `acceptReview` | Cualquiera | Cualquiera | Cualquiera | 403 en el endpoint; el handler no se ejecuta |
| 9 | Aceptada (caso 1) | — | — | — | Queda `isDoubtResolved = true`; el siguiente `PROCESSING` ejecuta todos los controles y la factura puede volver a `IN_REVIEW` por otro motivo, no por `DOUBTFUL_DOCUMENT` |
| 10 | El proveedor resolvió `SEVERAL`, `NOT_FOUND` o `TIN_MISMATCH` | Sí | No | No | Sin `businessPartnerId`: la pantalla no ofrece la acción y la operación responde 409 |
| 11 | Diálogo abierto con 0, 1 o 2 campos confirmados | — | — | — | El botón de aceptar está deshabilitado |
| 12 | Diálogo con los tres campos confirmados | — | — | — | El botón de aceptar ejecuta la operación, la pantalla relee la factura y muestra el aviso de éxito |
| 13 | Diálogo cancelado o reabierto | — | — | — | Cancelar no ejecuta nada; al reabrir, las casillas están vacías |
| 14 | Aceptada, y después Reprocesar desde `ERROR` o `IN_REVIEW` | — | — | — | La rutina compartida decide como para una factura no dudosa: no pide la revisión de la duda ni pone `DOUBTFUL_DOCUMENT` |
| 15 | Entrada manual genérica a `EXTRACTED` (no la de aceptar la revisión) | — | — | — | No escribe `isDoubtResolved`: solo aceptar la revisión lo hace |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.ts:54` — `main`: las cuatro condiciones, el 409 y el movimiento manual con la cuenta actual
- `backend/src/@api/business-partner-portal/purchase-invoice-header/controllers/business-partner-portal-accept-review-purchase-invoice-header.controller.ts` — `@Auth('businessPartnerPortal.purchaseInvoiceHeader.acceptReview')` y reenvío de la cuenta actual
- `backend/src/@api/business-partner-portal/purchase-invoice-header/resolvers/business-partner-portal-accept-review-purchase-invoice-header.resolver.ts` — lo mismo para GraphQL
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:286` — el permiso `acceptReview`, sin rol
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:542` — `flowActionsOf`: cuándo se ofrece `ACCEPT_REVIEW`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.ts:605` — `onFlowAction`: abre el diálogo de tres confirmaciones
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts` — `isDoubtResolved` entre los cambios del movimiento, que se escriben con `stateId` en la misma actualización

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.spec.ts:'moves an IN_REVIEW doubtful invoice with a supplier to EXTRACTED in MANUAL mode with the current account and the changes of every manual entry'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.spec.ts:'rejects with a 409 an invoice that %s: nothing is moved'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.spec.ts:'lets the refusal of the move reach the caller (the manual transition checks the roles)'`
- `backend/src/@api/business-partner-portal/purchase-invoice-header/controllers/business-partner-portal-accept-review-purchase-invoice-header.controller.spec.ts:'is protected by the own acceptReview permission, not the generic update one'`
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.spec.ts:'seeds the acceptReview permission of the purchase invoice with no role'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.spec.ts:'supplier left unassigned' > '%s leaves the invoice without a supplier'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'flowActionsOf' > 'Accept review'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.spec.ts:'accept review' > 'keeps Accept disabled until the three fields are confirmed one by one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/accept-review/business-partner-portal-accept-review-purchase-invoice-header.handler.spec.ts:'marks the doubt resolved in the same move: no later return to the flow asks the doubt review again'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.spec.ts:'writes isDoubtResolved with the state, like isDuplicateForced'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-067** — derogada por esta regla: misma redacción, y además aceptar escribe `isDoubtResolved = true`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — `DOUBTFUL_DOCUMENT` solo lo quita una persona, con Reprocesar o con toda entrada manual a `EXTRACTED`; esta regla añade esa entrada manual para la factura dudosa y no cambia el enunciado de aquella.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — la decisión del paso 2 lee `isDoubtResolved`: con la marca, la factura no es dudosa para el flujo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-042** — el patrón de aceptar una duplicada (operación y permiso propios, cambios de toda entrada manual, sin controles).
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — entrar en `EXTRACTED` encola `PROCESSING`, que ejecuta los controles.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar, la otra salida de una factura dudosa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — el resolver deja sin proveedor los resultados `SEVERAL`, `NOT_FOUND` y `TIN_MISMATCH`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** y **BR-BPP-PURCHASE-INVOICE-HEADER-072** — los caminos por los que una factura llega con `DOUBTFUL_DOCUMENT`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-076 — Extiende -048: cuando el paso 2 lee solo parte del perfil, la lista `stepTwoDiscrepancies` sustituye las entradas de los campos que lee y conserva las de los que no lee

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (Reprocesar solo pide al modelo lo nuevo, BR-BPP-PURCHASE-INVOICE-HEADER-070); extiende BR-BPP-PURCHASE-INVOICE-HEADER-048 |
| Trigger en | business-partner-portal/purchase-invoice-header (trabajo del paso 2) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stepTwoDiscrepancies`); automation/rules-engine (campos `DISCREPANCY_*`) |

### Enunciado

BR-BPP-PURCHASE-INVOICE-HEADER-048 dice que cada paso 2 sustituye la lista `stepTwoDiscrepancies`. Esa regla suponía que cada paso 2 leía todo el perfil. Desde BR-BPP-PURCHASE-INVOICE-HEADER-070 un paso 2 pide solo los campos que ningún paso 2 anterior pidió con la misma petición, así que su lectura puede cubrir parte del perfil o nada. La lista que escribe ahora es la anterior con las entradas de cada campo que el paso 2 leyó (mismo ámbito, origen y código, en todas las posiciones) sustituidas por las que salen de su lectura, de modo que un campo que dejó de ser discrepante sale de la lista; las entradas de los campos que no leyó se conservan y un paso 2 que no lee ninguno deja la lista como estaba. Lo que sigue igual: toda entrada manual a `EXTRACTED`, también Reprocesar, vacía la lista antes (una revisión humana cuenta como revisión de todas las discrepancias), así que lo que se conserva son solo las discrepancias que nadie revisó. La traza `EXTRACTION_STEP_TWO_FIELDS_READ` lista solo los campos que ese paso 2 leyó.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | El paso 2 lee un campo que sigue siendo discrepante | Su entrada está en la lista |
| 2 | El paso 2 lee un campo que ya no es discrepante | Su entrada sale de la lista |
| 3 | El paso 2 no lee un campo que estaba en la lista | La entrada se conserva |
| 4 | El paso 2 no lee ningún campo | La lista queda como estaba |
| 5 | Una persona reprocesó la factura (la lista se vació) y el paso 2 lee solo un campo nuevo | La lista solo tiene las discrepancias de ese campo |
| 6 | Un campo `CUSTOM` y uno `FIXED` con el mismo código | Se sustituyen por separado: la clave es ámbito, origen y código |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-merge-extraction-step-two-discrepancies.function.ts` — `businessPartnerPortalMergeExtractionStepTwoDiscrepancies()`: la lista nueva a partir de la anterior y de las lecturas del paso 2
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts` — `process()`: guarda la lista fusionada en el movimiento
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.ts` — devuelve la lista guardada, que llega al trabajo por el contexto

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-merge-extraction-step-two-discrepancies.function.spec.ts:'businessPartnerPortalMergeExtractionStepTwoDiscrepancies' > 'keeps the discrepancy of a field this run did not read'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-merge-extraction-step-two-discrepancies.function.spec.ts:'businessPartnerPortalMergeExtractionStepTwoDiscrepancies' > 'replaces the previous entries of a field this run read: a discrepancy that went away is removed'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a direct answer' > 'keeps every stored discrepancy when it asks nothing'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — la tabla de negocio lee la lista; su enunciado sigue vigente y esta regla precisa cómo se escribe cuando el paso 2 lee parte del perfil.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — el paso 2 que solo pide lo nuevo.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-077 — Sustituye a -045: la validación fiscal casa cada fila con el catálogo; la fila sin casar exige revisión salvo con `sendWithUnmatchedTaxes` y la ambigua salvo con `sendWithAmbiguousTaxes`, dos opciones independientes; los hallazgos aritméticos exigen revisión siempre

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-416 (una factura con un impuesto ambiguo iba siempre a revisión aunque la sociedad enviara los impuestos sin casar); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-045 |
| Trigger en | business-partner-portal/purchase-invoice-header (último control de `PROCESSING`; y la previsualización de la revisión, que ejecuta las mismas reglas sobre las filas derivadas) |
| Efecto en  | business-partner-portal/purchase-invoice-position-tax y purchase-invoice-tax-breakdown (`taxId`); business-partner-portal/purchase-invoice-trace (`TAX_UNMATCHED`, `TAX_AMBIGUOUS` y las de importes); business-partner-portal/purchase-invoice-header (`issues`) |

### Enunciado

La validación fiscal corre en cada `PROCESSING`, sobre datos ya guardados y sin llamar al OCR ni a ningún modelo, y pone `TAX_ERROR` cuando algún hallazgo exige revisión o lo quita si no; no mueve la factura. Sin sociedad no puede correr (no hay país ni tolerancias) y deja `TAX_ERROR` como estaba. Cada fila de impuesto sin `taxId` guardado, de línea o del desglose, se casa con el catálogo `fiscal/tax` de compras activo del país de la sociedad, por porcentaje redondeado a 2 decimales: los no retención del territorio de la sociedad si hay alguno a ese porcentaje y, si no, los nacionales sin territorio, más siempre las retenciones nacionales a ese porcentaje; con posición fiscal en la cabecera se conservan solo los enlazados a ella. Una cuota de signo contrario al de la base de su fila solo casa con retenciones. Un candidato da el `taxId`; ninguno deja la fila sin casar (`TAX_UNMATCHED`, que exige revisión salvo con `sendWithUnmatchedTaxes = true`); dos o más dejan la fila ambigua (`TAX_AMBIGUOUS`, que exige revisión salvo con `sendWithAmbiguousTaxes = true`). Las dos opciones son independientes: ninguna implica la otra ni cubre su caso. Cada traza de fila sin casar o ambigua registra `sent` con el valor de su opción, y la ambigua registra además `candidateCodes`. Los hallazgos aritméticos (`TAX_AMOUNT_MISMATCH` y `TOTAL_AMOUNT_MISMATCH`) exigen revisión con cualquier valor de las dos opciones. Los `taxId` que cambian y todas las trazas se escriben en una transacción; una fila con `taxId` guardado lo conserva.

### Casos exhaustivos

| # | Fila leída | Catálogo (compra, activo, país de la sociedad) | `sendWithUnmatchedTaxes` | `sendWithAmbiguousTaxes` | Resultado de la fila | `TAX_ERROR` |
| - | ---------- | ---------------------------------------------- | ------------------------ | ------------------------ | -------------------- | ----------- |
| 1 | 21 % | Un impuesto al 21 % | cualquiera | cualquiera | `taxId` del impuesto | Se quita |
| 2 | 21,004 % | Un impuesto al 21 % | cualquiera | cualquiera | `taxId` del impuesto (porcentaje redondeado) | Se quita |
| 3 | 7 % | Ninguno al 7 % | `false` | cualquiera | Sin casar; traza `TAX_UNMATCHED` con `sent: false` | Se pone |
| 4 | 7 % | Ninguno al 7 % | `true` | cualquiera | Sin casar; traza `TAX_UNMATCHED` con `sent: true` | Se quita |
| 5 | 0 % | Dos al 0 %, cabecera sin posición fiscal | cualquiera | `false` | Sin casar; traza `TAX_AMBIGUOUS` con los códigos y `sent: false` | Se pone |
| 5b | 0 % | Dos al 0 %, cabecera sin posición fiscal | cualquiera | `true` | Sin casar; traza `TAX_AMBIGUOUS` con los códigos y `sent: true` | Se quita |
| 6 | 0 % | Dos al 0 %, solo uno enlazado a la posición fiscal de la cabecera | cualquiera | cualquiera | `taxId` del enlazado | Se quita |
| 7 | 7 % | Solo impuestos al 7 % que la posición fiscal no enlaza | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` | Se pone |
| 8 | 7 % | Uno nacional y uno del territorio de la sociedad, ninguno retención | cualquiera | cualquiera | `taxId` del territorial | Se quita |
| 9 | 7 % | Uno nacional y uno de OTRO territorio; sociedad sin territorio | cualquiera | cualquiera | `taxId` del nacional | Se quita |
| 10 | 7 % | Solo uno de otro territorio | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` | Se pone |
| 11 | Sin porcentaje | cualquiera | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` con porcentaje `null` | Se pone |
| 12 | 7 %, sociedad en Canarias | IGIC territorial e IRPF nacional (retención) al 7 %, sin posición fiscal | cualquiera | `false` | Sin casar; `TAX_AMBIGUOUS` con ambos códigos y `sent: false` | Se pone |
| 12b | 7 %, sociedad en Canarias | IGIC territorial e IRPF nacional (retención) al 7 %, sin posición fiscal | cualquiera | `true` | Sin casar; `TAX_AMBIGUOUS` con ambos códigos y `sent: true` | Se quita |
| 13 | 15 %, sociedad en Canarias | Solo IRPF nacional al 15 % | cualquiera | cualquiera | `taxId` del IRPF | Se quita |
| 14 | 7 %, sociedad en Canarias | IGIC e IRPF al 7 %; posición fiscal enlazada solo al IRPF | cualquiera | cualquiera | `taxId` del IRPF | Se quita |
| 15 | Línea de abono: base −13,18, 10 %, cuota −1,32 (mismo signo) | Un IVA al 10 %, ninguna retención al 10 % | cualquiera | cualquiera | `taxId` del IVA | Se quita |
| 16 | Base 100, 7 %, cuota −7 (signo contrario), Canarias | IGIC e IRPF al 7 % | cualquiera | cualquiera | `taxId` del IRPF | Se quita |
| 17 | Base −100, 15 %, cuota +15 (signo contrario) | IRPF al 15 % y otro no retención al 15 % | cualquiera | cualquiera | `taxId` del IRPF | Se quita |
| 18 | Base ±100, 7 %, cuota del mismo signo, Canarias | IGIC e IRPF al 7 % | cualquiera | `false` | Sin casar; `TAX_AMBIGUOUS`, sin desempate por texto, con `sent: false` | Se pone |
| 18b | Base ±100, 7 %, cuota del mismo signo, Canarias | IGIC e IRPF al 7 % | cualquiera | `true` | Sin casar; `TAX_AMBIGUOUS`, sin desempate por texto, con `sent: true` | Se quita |
| 19 | Base 100, 7 %, cuota −7 (signo contrario) | Ninguna retención al 7 % | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` | Se pone |
| 20 | Sin base, base 0, o cuota 0 o nula, Canarias | IGIC e IRPF al 7 % | cualquiera | `false` | Cuentan todos los candidatos: `TAX_AMBIGUOUS` con `sent: false` | Se pone |
| 20b | Sin base, base 0, o cuota 0 o nula, Canarias | IGIC e IRPF al 7 % | cualquiera | `true` | Cuentan todos los candidatos: `TAX_AMBIGUOUS` con `sent: true` | Se quita |
| 21 | Fila con `taxId` guardado (aunque sea ambigua, sin casar o de signo contrario) | cualquiera | cualquiera | cualquiera | Conserva el `taxId`; no escribe ni traza el casado | No lo pone por esa fila |
| 22 | Cualquiera, factura sin sociedad | — | — | — | El control no corre | Queda como estaba |
| 23 | Una fila con cuota o sumas fuera de tolerancia (BR-BPP-PURCHASE-INVOICE-HEADER-011, -074), incluso con una fila ambigua enviada | Dos al 0 % en la fila ambigua | `true` | `true` | Traza del hallazgo aritmético junto a la de la fila | Se pone |
| 24 | 7 %, sin impuesto al 7 % | Ninguno al 7 % | `false` | `true` | Sin casar; `TAX_UNMATCHED` con `sent: false`: la opción de ambiguos no cubre las filas sin casar | Se pone |
| 25 | 0 %, dos al 0 % | Dos al 0 %, cabecera sin posición fiscal | `true` | `false` | Sin casar; `TAX_AMBIGUOUS` con `sent: false`: la opción de sin casar no cubre las filas ambiguas | Se pone |

### Asunciones a verificar

- **[ASUNCIÓN]**: el territorio se elige entre los impuestos que ya tienen el porcentaje leído y la posición fiscal se aplica después sobre el conjunto combinado; si nada del conjunto está enlazado a la posición fiscal, la fila queda sin casar y no recurre a los demás nacionales.
- **[ASUNCIÓN]**: con sociedad en Canarias, el tipo cero y el exento del IGIC comparten porcentaje: solo la posición fiscal o un revisor los desempatan.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.ts:42` — control fiscal de `PROCESSING`: sin sociedad no cambia nada; pasa las dos opciones de la sociedad, escribe `taxId` y trazas en una transacción y devuelve `TAX_ERROR` puesto o quitado
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:199` — `businessPartnerPortalValidatePurchaseInvoiceTaxes`: casado por porcentaje, territorio, retenciones, posición fiscal y signo; en la regla 1 (l.227-264) cada opción decide si su fila exige revisión y qué `sent` registra la traza; decide qué hallazgos exigen revisión
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:89` — `businessPartnerPortalSelectTerritorialTaxes`: territorio de la sociedad o, si no hay, nacionales, más las retenciones nacionales
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:245` — la previsualización de la revisión ejecuta la misma función sobre las filas derivadas
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts:228` — lleva `sendWithAmbiguousTaxes` de la sociedad al contexto de la revisión
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:80` — la validación fiscal es el último control de `PROCESSING`
- `cliter/business-partner-portal/legal-entity.module.yaml` — la opción `sendWithAmbiguousTaxes` y la ayuda de las dos opciones

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'ambiguous tax (two candidates at 21 %)' > 'sets TAX_ERROR and traces sent false when the legal entity does not send ambiguous taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'ambiguous tax (two candidates at 21 %)' > 'sets no TAX_ERROR and traces sent true when the legal entity sends ambiguous taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'records an unmatched tax in the trace and sets no TAX_ERROR when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'sends to review a 0 % with two candidates and lists their codes, whatever the unmatched flag says'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'goes to review with sent false when the legal entity does not send ambiguous taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'goes on, with sent true and the candidates, when the legal entity sends ambiguous taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'is not covered by the unmatched flag: ambiguous still goes to review'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'does not cover an unmatched row: the ambiguous flag leaves it in review'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'still raises TAX_AMOUNT_MISMATCH on an ambiguous row sent anyway'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'still raises TOTAL_AMOUNT_MISMATCH with both flags on'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'unmatched tax (no candidate)' > 'goes on, with a trace row saying it was sent, when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional legal entity' > 'keeps a national withholding at the same rate as a regional tax: ambiguous with both codes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'breaks the tie with the fiscal position of the header'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'stored taxId of a row (chosen by a reviewer or by an earlier run)' > 'keeps the stored taxId of an ambiguous row and raises nothing for it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'carries the ambiguous flag of the legal entity into the TAX_AMBIGUOUS warning'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'takes tolerances and territory from the legal entity, as numbers, and the catalog of its country'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-045** — derogada por esta regla: mismos criterios de casado y mismos casos, con la fila ambigua enviable por `sendWithAmbiguousTaxes` en lugar de exigir siempre revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila, casada o no; sigue exigiendo revisión con las dos opciones activas.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — comprueba las sumas del documento; sigue exigiendo revisión con las dos opciones activas.
- **BR-BPP-PURCHASE-INVOICE-HEADER-078** — qué recibe el ERP de una fila sin impuesto del catálogo, sea sin casar o ambigua enviada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el proceso en el que corre.
- **BR-BPP-PURCHASE-INVOICE-HEADER-019** — derogada antes; -045 la sustituyó y conservó sus criterios de casado.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-078 — Extiende -074: en el envío al ERP cada fila de impuesto lleva porcentaje, cuota e `isWithholding` y nunca un código de impuesto; una fila sin impuesto del catálogo (sin casar, o ambigua enviada) es retención solo si su cuota tiene el signo contrario al de su base

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-416 (una fila ambigua enviada llega al ERP igual que una sin casar); extiende BR-BPP-PURCHASE-INVOICE-HEADER-074 |
| Trigger en | business-partner-portal/purchase-invoice-header (envío al ERP: construcción de la carga que recibe el puerto) |
| Efecto en  | Puerto de envío al ERP (cada fila de impuesto de la carga) |

### Enunciado

BR-BPP-PURCHASE-INVOICE-HEADER-074 firma las sumas con la aportación de cada fila, y una fila sin impuesto del catálogo suma lo leído. Esta regla fija lo que ve el ERP de esas filas. Al enviar una factura, cada fila de impuesto, de línea o del desglose, viaja con tres datos: porcentaje, cuota e `isWithholding`; ninguna fila lleva código de impuesto, el ERP deriva su indicador por su cuenta. Una fila cuyo `taxId` es un impuesto activo del catálogo de categoría `WITHHOLDING` o `RENTAL_WITHHOLDING` es retención. Una fila sin impuesto del catálogo (sin casar, ambigua enviada por `sendWithAmbiguousTaxes`, o con un `taxId` guardado que el catálogo ya no lista) es retención solo cuando su cuota guardada tiene el signo contrario al de su base (el neto de la línea o la base de su fila del desglose), el mismo filtro con el que la validación elige candidatos; con cuota cero, base cero o sin base, no es retención. Cualquier otra fila es un impuesto ordinario.

### Casos exhaustivos

| # | Fila | Base | Cuota | Resultado en la carga |
| - | ---- | ---- | ----- | --------------------- |
| 1 | `taxId` de un impuesto del catálogo que no es retención | cualquiera | cualquiera | Porcentaje, cuota e `isWithholding: false` |
| 2 | `taxId` de una retención del catálogo | cualquiera | cualquiera | Porcentaje, cuota e `isWithholding: true` |
| 3 | Sin casar o ambigua enviada (sin impuesto del catálogo) | 100 | −7 (signo contrario) | Porcentaje, cuota e `isWithholding: true`; sin código de impuesto |
| 4 | Sin casar o ambigua enviada | 100 | 7 (mismo signo) | Porcentaje, cuota e `isWithholding: false`; sin código de impuesto |
| 5 | Sin casar o ambigua enviada, en una línea de abono | −100 | −7 (mismo signo) | `isWithholding: false` |
| 6 | Sin casar o ambigua enviada, en una línea de abono | −100 | 7 (signo contrario) | `isWithholding: true` |
| 7 | Sin casar o ambigua enviada | cualquiera | 0 o nula | `isWithholding: false`: no hay signo contrario |
| 8 | `taxId` guardado que el catálogo activo ya no lista | 100 | −7 | Se trata como una fila sin impuesto del catálogo: `isWithholding: true` |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.ts:58` — construye la carga de envío en cada intento; `isWithholding` (l.96) decide por la categoría del impuesto del catálogo o, sin él, por el signo de la cuota frente al de su base, y la fila no lleva código de impuesto

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'is a withholding when its amount has the sign opposite to the line net amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'is an ordinary tax when its amount has the same sign as the line net amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'is a withholding on a credit line when its amount is positive'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'is an ordinary tax when the amount is zero: there is no opposite sign'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'treats a stored tax that is not in the active catalog as unmatched'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — las sumas del documento; una fila sin impuesto del catálogo suma lo leído, y aquí viaja igual al ERP.
- **BR-BPP-PURCHASE-INVOICE-HEADER-077** — decide cuándo una fila sin casar o ambigua llega a enviarse.

---
