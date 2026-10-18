---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/purchase-invoice-header
  - business-partner-portal/business-partner
last_updated: 2026-10-13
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
paths:
  - backend/src/@app/business-partner-portal/purchase-invoice-header/**
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/**
  - backend/src/database/procedures/business_partner_portal_set_purchase_invoice_header_invoice_number/**
  - backend/src/database/procedures/business_partner_portal_trg_set_purchase_invoice_header_invoice_number/**
  - backend/src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql
  - cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/**
  - backend/src/@app/business-partner-portal/business-partner/application/create/business-partner-portal-create-business-partner.handler.ts
  - backend/src/@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.handler.ts
  - backend/src/database/migrations/drizzle/20261006161538_business_partner_tin_keys/**
  - backend/src/database/migrations/drizzle/20261006162708_backfill-business-partner-tin-keys/**
  - backend/src/database/migrations/drizzle/20261006231856_add-purchase-invoice-header-is-duplicate-forced/**
  - cliter/business-partner-portal/business-partner.aurora.yaml
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/**
  - cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml
---

# Reglas de Purchase Invoice Header

> **Glosario**:
>
> - **Número interno (`invoiceNumber`)**: número de la factura en nuestro sistema, distinto del `supplierInvoiceNumber` que imprime el proveedor.
> - **Evento «factura extraída»**: aviso síncrono (el flujo espera a sus oyentes) que las extensiones de cliente escuchan para completar campos no estándar antes de la identificación y las reglas.
> - **Campos adicionales**: los nombres que se piden al OCR, que son las `key` de las definiciones activas de campos personalizados de la cabecera y de la línea de factura; el núcleo no nombra ninguno ni crea definiciones.
> - **Campo personalizado**: campo definido por el cliente en runtime (`tools`, `hasCustomFields`) sin cambiar el esquema; se identifica por la `key` inmutable de su definición.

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

Un CIF se normaliza pasándolo a mayúsculas y eliminando TODO carácter fuera de `A-Z` y `0-9` (espacios, guiones, puntos, barras, paréntesis, etc.; solo ASCII, a propósito, para que el SQL de la migración de relleno defina lo mismo). Cada CIF normalizado produce dos claves: el valor completo y el valor sin sus dos primeros caracteres cuando ambos son letras (prefijo de país). Dos CIF coinciden cuando comparten al menos una clave; un CIF nulo o sin letras ni dígitos no coincide con nada. Una etiqueta impresa (`RNC`, `NIF`) NO se elimina: se conserva como letras, límite conocido. Los socios de negocio guardan sus claves en `business-partner.tinKeys` (`varchar[]`, índice GIN, `readOnly`, `NULL` cuando no hay ninguna clave), que calculan los manejadores de creación y de actualización por id a partir del `tin` resultante y que rellenó una migración Drizzle personalizada para los socios existentes; así la búsqueda de proveedor por CIF es un solapamiento de arrays indexado (BR-BPP-PURCHASE-INVOICE-HEADER-004) y no hay columna normalizada en las facturas.

### Casos exhaustivos

| # | CIF A | CIF B | ¿Coinciden? | Motivo |
| - | ----- | ----- | ----------- | ------ |
| 1 | `B-83910570` | `b83910570` | Sí | Misma clave completa tras normalizar mayúsculas y guion |
| 2 | `B 83910570` o `B.83910570` | `B83910570` | Sí | Espacios y puntos se eliminan |
| 3 | `B/83910570` o `(B)83910570` | `B83910570` | Sí | Cualquier carácter fuera de `A-Z0-9` se elimina |
| 4 | `ESB83910570` | `B83910570` | Sí | La clave sin prefijo de A (`B83910570`) es la clave completa de B |
| 5 | `FR 12 345678901` | `12345678901` | Sí | Prefijo `FR` de dos letras: la clave sin prefijo coincide |
| 6 | `ESB83910570` | `FRB83910570` | Sí | Comparten la clave sin prefijo `B83910570`; el prefijo de país no se compara |
| 7 | `B83910570` | `B83910570` | Sí | Una sola clave (sus dos primeros caracteres no son ambos letras), la misma |
| 8 | `B83910570` | `B83910571` | No | Ninguna clave en común |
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
- `cliter/business-partner-portal/business-partner.aurora.yaml:77` — `tinKeys` con `readOnly: true`, GIN

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts:'businessPartnerPortalTinKeys' > 'removes every character outside A-Z and 0-9: %j becomes the single key B83910570'`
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

- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — usa esta comparación (y el solapamiento indexado de `tinKeys`) para casar proveedor y sociedad.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — la liberación por maestro filtra las facturas bloqueadas con la misma comparación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — la divergencia con el proveedor del canal PORTAL es «no coinciden» según esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — la identificación que usa esta comparación empieza donde termina esa regla.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-004 — El paso «resolver» asigna proveedor y sociedad por CIF, con el canal PORTAL y la sociedad del canal como excepciones derivadas de los datos, sin bloquear ni avisar

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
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
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.ts:28` — tipo del `outcome`, la única entrada del veredicto; la evaluación del motor de reglas (BR-BPP-PURCHASE-INVOICE-HEADER-024) puede sustituir su `supplier` por `ASSIGNED_BY_RULE` sin discrepancia
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:32` — `main()`: resolver, evaluación del motor de reglas (BR-BPP-PURCHASE-INVOICE-HEADER-024) y veredicto; el `outcome` pasa sin cambios salvo tras una asociación por regla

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — las tablas de identificación y de negocio del motor de reglas se evalúan, por ese orden, entre este paso y el veredicto.
- **BR-BPP-SUPPLIER-DOCUMENT-003** — el documento de origen aporta el canal y la sociedad por el vínculo 1:1 con la factura.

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
| Estado    | `active`                                                               |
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
| 1 | Resolver o usuario | Proveedor con `tenant` de nombre «Acme Supplies SL» y `tin` `B83910570` | `supplierLegalName` = «Acme Supplies SL», `supplierTin` = `B83910570`; la dirección conserva lo leído | `SUPPLIER_DATA_COPIED` con previo/nuevo de cada campo |
| 2 | Resolver o usuario | El `tin` del proveedor es `NULL` | `supplierTin` no se escribe: se conserva el CIF leído | La línea no incluye `supplierTin` |
| 3 | Resolver o usuario | El socio no tiene `tenant` con nombre | `supplierLegalName` no se escribe | La línea no incluye `supplierLegalName` |
| 4 | Resolver o usuario | Factura sin posición fiscal y proveedor con `purchasesFiscalPositionId` P | `fiscalPositionId` = P | Incluida en la línea |
| 5 | Resolver o usuario | La factura ya tiene posición fiscal Q (o el payload la trae), o el proveedor no tiene ninguna | `fiscalPositionId` se conserva (Q) | No incluida |
| 6 | Resolver o usuario | Sociedad con `legalName` «IAG7 Norte SA» y `name` «IAG7 Norte» | `legalEntityLegalName` = «IAG7 Norte SA» | `LEGAL_ENTITY_DATA_COPIED` |
| 7 | Resolver o usuario | Sociedad con `legalName` `NULL` y `name` «IAG7 Sur» | `legalEntityLegalName` = «IAG7 Sur» | `LEGAL_ENTITY_DATA_COPIED` |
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — la acción `ASSOCIATE_TO_SUPPLIER` de la tabla de identificación del motor de reglas también asigna proveedor y repite esta copia con origen `RULES_ENGINE`; ese caso lo cubre aquella regla (caso 1), no esta.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — la dirección del proveedor que escribe la extracción es la que esta copia nunca toca.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — el guardado de la revisión es la operación que trae los selectores; la derivación de importes es independiente de esta copia.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-007 — Los pasos programáticos se repiten en cada entrada manual a `EXTRACTED`, en la asignación manual desde `BLOCKED_WITHOUT_SUPPLIER` y cuando el maestro trae el proveedor

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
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
| 15 | Maestro | `tin` del socio `B/83910570` y factura bloqueada con CIF leído `ES-B83910570` | Coinciden con la normalización ampliada de BR-BPP-PURCHASE-INVOICE-HEADER-003: se libera |
| 16 | Maestro | Falla una factura | Se registra en el log y continúa con la siguiente; el evento no espera, así que nunca falla la operación del maestro |
| 17 | Maestro | El estado `BLOCKED_WITHOUT_SUPPLIER` no está configurado | El oyente falla visiblemente con un error que nombra el estado |
| 18 | Actualización por id | Cualquier otro guardado de una factura editable, incluido el que cambia `businessPartnerId` o `legalEntityId` fuera de `BLOCKED_WITHOUT_SUPPLIER` (caso 9, que copia los datos del maestro) | Tras confirmar el guardado, y su copia si la hubo, se ejecutan SOLO las dos evaluaciones del motor de reglas, identificación y luego negocio (BR-BPP-PURCHASE-INVOICE-HEADER-024), con la cuenta del usuario; no se ejecuta la identificación |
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

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:88` — entrada 1: `DOUBTFUL` o fallo de oyente van a `IN_REVIEW` y no identifican; solo una factura limpia llega a la llamada de la línea 94
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:94` — entrada 2: solo identifica si la transición no es automática y el destino es `EXTRACTED`, con la cuenta del usuario
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:187` — entrada 3: asignación de proveedor sobre `BLOCKED_WITHOUT_SUPPLIER`, tras confirmar la actualización; cualquier otro guardado ejecuta solo la evaluación del motor (`:203`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.ts:44` — entrada 4: oyente de `created` y `updated` del socio
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.ts:62` — liberación factura a factura, con su propio `try/catch`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:54` — cuerpo de la transición extraído del manejador para que el flujo no dependa de él (evita un ciclo de DI/ESM)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:32` — pipeline común a las cuatro entradas (incluye la evaluación del motor de reglas)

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
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.spec.ts:'matches with the widened normalization: a partner tin B/83910570 releases an invoice read as ES-B83910570'`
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — las dos evaluaciones del motor de reglas que la identificación incluye y que cada guardado manual vuelve a ejecutar (casos 18 y 19).
- **BR-AUTOMATION-STATE-MACHINE-003** — la entrada 3 y la 4 usan la arista automática sembrada `BLOCKED_WITHOUT_SUPPLIER → EXTRACTED`; la transición manual sigue comprobando rol.
- **BR-AUTOMATION-STATE-MACHINE-007** — todo movimiento pasa por el puerto de transición.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-008 — Un CIF leído distinto del proveedor del canal PORTAL emite el aviso `SUPPLIER_TIN_MISMATCH` y deja traza

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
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
| 9 | Canal PORTAL con divergencia, pero una acción `ASSOCIATE_TO_SUPPLIER` asigna el proveedor antes del veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-024) | La regla explica la divergencia: el `outcome` pasa a `ASSIGNED_BY_RULE` sin discrepancia | No | No | Sin cambio por esta causa |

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — una asociación por regla anula la divergencia (caso 9).

---

## BR-BPP-PURCHASE-INVOICE-HEADER-009 — Una factura en `EXTRACTED` con el mismo CIF de proveedor y número de factura del proveedor que otra pasa a `DUPLICATE` y avisa; forzarla la devuelve al flujo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md F7 y sección 3 (Backlog T-143) |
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
- `cliter/business-partner-portal/purchase-invoice-header.aurora.yaml` — campo `isDuplicateForced` y `additionalApis` `force-duplicate`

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


---

## BR-BPP-PURCHASE-INVOICE-HEADER-010 — Cada impuesto leído se casa con el catálogo fiscal por porcentaje, territorio y posición fiscal; sin casar o ambiguo manda la factura a revisión

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md F4 (Backlog T-148) |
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
- `backend/src/@bridges/fiscal/tax/adapters/fiscal-purchase-tax-reader.adapter.ts:28` — lectura del catálogo por el puerto `BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER`
- `cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml` — tipos de evento `TAX_UNMATCHED` y `TAX_AMBIGUOUS` y su `detail`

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
| Origen    | .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md F4 (Backlog T-148) |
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

- Comparar magnitudes oculta un signo equivocado en una fila de IVA (por ejemplo un IVA leído en negativo). Con el modelo de signo por la base, la suma de BR-BPP-PURCHASE-INVOICE-HEADER-020 tampoco lo atrapa en una fila casada con el catálogo (la firma por su base); solo el casado de BR-BPP-PURCHASE-INVOICE-HEADER-019 lo ve, y únicamente en filas sin `taxId` guardado (una cuota de signo contrario al de su base solo casa con retenciones). Una fila sin casar sí suma lo leído y falla visiblemente.
- La base de una línea es `positionTotal`, no `subtotal` (cantidad × precio unitario, antes de descuentos): una línea con descuento tiene su impuesto sobre el neto.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:223` — comprobación de la cuota de cada fila, con magnitudes y tolerancia de la sociedad
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-round-amount.function.ts:6` — redondeo a la escala del campo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — el mapeador usa el mismo redondeo al calcular el subtotal de línea
- `cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml` — tipo de evento `TAX_AMOUNT_MISMATCH` y su `detail`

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
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md F4 y F6 (Backlog T-148) |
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
- `cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml` — tipo de evento `TOTAL_AMOUNT_MISMATCH` y su `detail`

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
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md F8 (Backlog T-135); derogada por BR-BPP-PURCHASE-INVOICE-HEADER-016   |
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
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md F8 (Backlog T-135); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-005 |
| Trigger en | business-partner-portal/purchase-invoice-header (resultado del paso «resolver», BR-BPP-PURCHASE-INVOICE-HEADER-004, tras la evaluación del motor de reglas, BR-BPP-PURCHASE-INVOICE-HEADER-024) |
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
| 10 | Asignado por una regla (`ASSIGNED_BY_RULE`, BR-BPP-PURCHASE-INVOICE-HEADER-024), sin discrepancia de CIF | Resuelta | Se queda en `EXTRACTED`: ni bloqueo ni revisión por el proveedor | No | Ninguno |
| 11 | Cualquiera (p. ej. `NOT_FOUND`) | Cualquiera | La factura ya no está en `EXTRACTED` (una acción de las reglas la movió): no se mueve ni se avisa del bloqueo | Según la sociedad: se escribe igual | Ninguno de bloqueo; `SUPPLIER_TIN_MISMATCH` sí si hay divergencia y sociedad |

Las filas 1 a 9 suponen la factura en `EXTRACTED`, que es lo habitual; la fila 11 cubre la que una acción de las reglas ya movió.

### Diagrama de cascada

```
outcome del resolver (tras la evaluación del motor, BR-BPP-PURCHASE-INVOICE-HEADER-024)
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — la evaluación del motor de reglas precede a este paso y puede asociar el proveedor o mover la factura.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-015 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-002: tras crear la factura se guardan los valores extraídos de las definiciones de cabecera, se emite y se espera el evento «factura extraída»; después pasa a `EXTRACTED`, y a `IN_REVIEW` si el documento era dudoso o un oyente o el guardado de valores falló

| Campo      | Valor                                                                 |
| ---------- | --------------------------------------------------------------------- |
| Estado     | `active`                                                              |
| Severidad  | `blocking`                                                            |
| Origen     | Backlog T-165 (campos personalizados en la cabecera y la línea de factura); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-002 |
| Trigger en | business-partner-portal/supplier-document (job de extracción, tras BR-BPP-SUPPLIER-DOCUMENT-013) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId` y valores de campos personalizados de la cabecera); business-partner-portal/purchase-invoice-trace (fila `EXTRACTION_HANDLER_ERROR`) |

### Enunciado

Cuando la transacción de BR-BPP-SUPPLIER-DOCUMENT-013 se ha confirmado, el flujo hace tres cosas por este orden. Primero guarda, por `key` y a través del puerto de valores de campos personalizados (que abre su propia transacción), los valores extraídos cuyo nombre es la `key` de una definición ACTIVA de la cabecera de factura: salta el valor en blanco (un texto vacío en una definición numérica se guardaría como 0), se queda con la primera aparición si el OCR repite un nombre y no escribe nada si ningún nombre coincide. Los valores de las definiciones de LÍNEA no los guarda el núcleo: los completa un oyente de cliente (PRD F5). Segundo, emite `businessPartnerPortal.purchaseInvoiceHeader.extracted` e invoca a todos sus oyentes esperándolos con `Promise.allSettled` (no con `emitAsync`, que rechaza en el primer oyente que falla mientras los demás siguen ejecutándose, ni con `@EmitEvent`, que usa `emit` y no espera). La carga lleva el id de la factura (`purchaseInvoiceHeaderId`), los campos adicionales que el OCR encontró (`extraFields`: nombre, valor, confianza) y los nombres pedidos al OCR que no encontró (`missingExtraFieldNames`). Tercero, solo cuando los oyentes han terminado, la factura pasa de `RECEIVED` a `EXTRACTED` con una transición automática: es el punto de entrega a la identificación y a las reglas, que por tanto ven los valores ya guardados (BR-BPP-PURCHASE-INVOICE-HEADER-024). Si el documento era `DOUBTFUL`, la factura pasa después de `EXTRACTED` a `IN_REVIEW`.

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — el motor de reglas compara los valores que este flujo ha guardado.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-016 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-013: la factura se evalúa en el motor de reglas entre el resolver y el veredicto, con un campo comparable por cada definición activa de campo personalizado de la cabecera, y cada guardado manual la vuelve a evaluar

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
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

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-split-purchase-invoice-rules-identification/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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
- `cliter/business-partner-portal/purchase-invoice-header.aurora.yaml:364` — declaración del campo (`readOnly: true`) y su semántica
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — cada fila de la instantánea lleva además la confianza del OCR por campo.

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-019** — el guardado no vuelve a ejecutar la validación de impuestos contra el catálogo.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — la extracción deja `hasManualTaxAmounts = true` y las cuotas leídas en el desglose.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-019 — Cada impuesto leído se casa con el catálogo fiscal por porcentaje, territorio y posición fiscal; una cuota de signo contrario al de su base solo casa con retenciones; sin casar o ambiguo manda la factura a revisión

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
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
- `backend/src/@bridges/fiscal/tax/adapters/fiscal-purchase-tax-reader.adapter.ts:28` — lectura del catálogo por el puerto `BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER`
- `cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml` — tipos de evento `TAX_UNMATCHED` y `TAX_AMBIGUOUS` y su `detail`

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

---

## BR-BPP-PURCHASE-INVOICE-HEADER-020 — La suma de las líneas debe igualar el subtotal, y el subtotal más la aportación de cada fila del desglose (impuesto signo(base) × |cuota|, retención −signo(base) × |cuota|) debe igualar el total, dentro de la tolerancia de la sociedad

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-13-purchase-invoice-tax-sign-and-grouped-selector/specs/business-partner-portal-purchase-invoice-tax-validation/spec.md (Backlog T-267) |
| Trigger en | business-partner-portal/purchase-invoice-header (paso de validación de impuestos de BR-BPP-PURCHASE-INVOICE-HEADER-019; y la derivación de la revisión, que firma `taxAmount` y `totalAmount` con la misma aportación) |
| Efecto en  | business-partner-portal/purchase-invoice-trace (`TOTAL_AMOUNT_MISMATCH`); business-partner-portal/purchase-invoice-header (`stateId`, y `taxAmount` y `totalAmount` derivados) |

### Enunciado

Se comprueban dos sumas, ambas dentro de `legalEntity.totalAmountTolerance` (por defecto 0,10) tras redondear los importes a 2 decimales. Primera: la suma de los importes netos de las líneas (`positionTotal`) iguala el `subtotal` de la cabecera (`check = LINES_VS_SUBTOTAL`). Segunda: el `subtotal` más la aportación de cada fila del desglose iguala el `totalAmount` (`check = TOTAL`). Cualquier fallo manda la factura a revisión con motivo `TOTAL_AMOUNT_MISMATCH`, con el importe esperado, el leído y la tolerancia en el detalle de la traza; los dos fallos pueden darse a la vez, y con las demás reglas todos los motivos se registran juntos.

La base de la fila da el signo y la cuota leída solo da la magnitud. Cuando el impuesto de la fila casó con el catálogo (BR-BPP-PURCHASE-INVOICE-HEADER-019) o es el `taxId` guardado y está en el catálogo activo, la fila aporta `signo(base) × |cuota|` si el impuesto no es una retención (`PASS_THROUGH` incluido) y `−signo(base) × |cuota|` si lo es (categoría `WITHHOLDING` o `RENTAL_WITHHOLDING`), sea cual sea el signo con el que se imprimió la cuota: una retención resta en una factura (base positiva) y suma en un abono (base negativa), y un impuesto impreso con el signo equivocado toma el de su base. Una fila sin impuesto del catálogo (sin casar, ambigua, o con un `taxId` guardado que ya no está en el catálogo activo) aporta su importe tal como se leyó, con su signo, sin firmarlo por la base: un importe negativo resta. Una fila con base nula o que redondea a cero no da signo y aporta como antes de este modelo: la retención resta su valor absoluto y cualquier otro impuesto suma el importe tal como se leyó (un suplido sin base suma su importe). Una fila sin importe aporta cero. Un suplido (`PASS_THROUGH`) es solo una fila que suma: queda fuera del subtotal porque este no lo incluye. Una factura sin filas de desglose usa el `taxAmount` de la cabecera, tal como se leyó (con su signo), como término de impuestos: esperado = `subtotal` + `taxAmount`. Una factura sin impuestos (`taxAmount` 0) exige subtotal igual a total. Con al menos una fila de desglose el `taxAmount` de la cabecera no interviene.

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
- Un impuesto del catálogo impreso con el signo equivocado respecto de su base ya no hace fallar la suma: la magnitud manda y el signo lo pone la base. Quien detecta una cuota de signo contrario a su base es el casado (BR-BPP-PURCHASE-INVOICE-HEADER-019), y solo para las filas sin `taxId`; esta suma no lo hace.
- La suma de líneas usa `positionTotal` (neto de la línea como se imprime). Si en el futuro la extracción rellenara descuentos por línea, `positionTotal` seguiría siendo el neto y el `subtotal` de la cabecera su suma.
- Las filas de línea (`purchase-invoice-position-tax`) no aportan al total: el total se reconstruye solo con el desglose.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:143` — aportación de una fila: `signo(base) × |cuota|` (impuesto) o `−signo(base) × |cuota|` (retención); sin impuesto del catálogo suma lo leído; sin base la retención resta su valor absoluto y el resto suma lo leído
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:285` — las dos sumas y su traza `TOTAL_AMOUNT_MISMATCH`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:305` — la suma del total pasa la base de cada fila del desglose a la función de aportación
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:369` — la derivación calcula `taxAmount` (y de él `totalAmount`) con la misma función de aportación, pasando la base de cada fila
- `cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml` — tipo de evento `TOTAL_AMOUNT_MISMATCH` y su `detail`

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-019** — el casado con el catálogo decide la categoría de cada fila, y con ella el sentido de su signo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila con magnitudes; esta regla comprueba las sumas del documento.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión firma `taxAmount` y `totalAmount` con la misma aportación y delega aquí el signo de cada fila.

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

Desde el enlace, la factura es la dueña de su documento de proveedor (BR-BPP-SUPPLIER-DOCUMENT-017), así que borrar la factura borra también ese documento. Los dos caminos de borrado pasan por el mismo servicio de borrado de la factura, que borra, con las mismas opciones de repositorio (es decir, dentro de la misma transacción), la fila del documento enlazado (se busca por `purchaseInvoiceHeaderId`) y después la fila de la factura; el servicio no toca el almacenamiento y devuelve el descriptor del fichero del documento. El borrado por API abre UNA transacción con ambos borrados. La acción `DELETE` del motor de reglas los hace dentro de su savepoint y devuelve el descriptor en su salida; el servicio de evaluación lo lee de las acciones `DELETE` que tuvieron éxito. En ambos caminos el fichero se borra del lado PRIVADO (BR-BPP-SUPPLIER-DOCUMENT-004) SOLO cuando la transacción ya se ha confirmado: si se deshace, el documento y su fichero siguen existiendo. Si borrar el fichero falla, la factura y el documento siguen borrados y el fallo se registra en el log sin lanzarse (BR-BPP-SUPPLIER-DOCUMENT-019). Una factura sin documento enlazado se borra como siempre. El guard de BR-BPP-SUPPLIER-DOCUMENT-017 se mantiene para el borrado directo de un documento `LINKED`.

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — la acción `DELETE` del motor de reglas y los efectos externos tras confirmar.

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-024** — la acción `DELETE` del motor de reglas.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-023 — `extractedData` guarda junto a cada valor extraído la confianza del OCR por campo (de 0 a 1), copiada tal cual, y `null` cuando el OCR no la dio, no leyó el valor o el valor lo calcula el mapeo

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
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

### Implementa

- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts:13` — el tipo de confianza se deriva de las claves de cada entidad (cabecera, línea, impuesto)
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.ts:75` — copia la confianza de cada campo con `readConfidence`, `null` si falta o si no hay valor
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
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'stores the header confidence per Aurora key, with the address columns taking the one of the address'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'positions' > 'gives the position total no confidence when the tax-inclusive reading converted it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'tax breakdowns' > 'gives the deduced percentage and base no confidence and keeps the one of the amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'gives each position and each breakdown the confidence of its own source'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice' > 'field confidence' > 'leaves the invoice rows without a confidence key: they are inserted as they are'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-017** — la instantánea que esta regla amplía con la confianza por campo.
- **BR-BPP-SUPPLIER-DOCUMENT-016** — la deducción del desglose: porcentaje y base deducidos llevan confianza `null`.
- **BR-BPP-SUPPLIER-DOCUMENT-018** — la conciliación de importes de línea: un total convertido lleva confianza `null`.

---

---

## BR-BPP-PURCHASE-INVOICE-HEADER-024 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-016: la factura se evalúa entre el resolver y el veredicto primero en la tabla de identificación de proveedor (solo `ASSOCIATE_TO_SUPPLIER`, sin máquina de estados) y después en la tabla de negocio, y cada guardado manual repite las dos evaluaciones en ese orden

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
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
