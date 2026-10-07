---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/purchase-invoice-header
  - business-partner-portal/business-partner
last_updated: 2026-10-07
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

- **BR-BPP-SUPPLIER-DOCUMENT-012** — crea la factura sin número; el trigger se lo da al insertar (derogada; la sustituye **BR-BPP-SUPPLIER-DOCUMENT-013**).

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-002** — la identificación que usa esta comparación empieza donde termina esa regla.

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

La identificación corre en dos pasos ordenados sobre una factura en `EXTRACTED`: «resolver» y «veredicto» (BR-BPP-PURCHASE-INVOICE-HEADER-005). El paso «resolver» asigna `businessPartnerId` y `legalEntityId` y copia los datos fiscales del maestro (BR-BPP-PURCHASE-INVOICE-HEADER-006), decidiendo solo con los datos actuales (sin contador ni marca de evaluaciones previas); NUNCA mueve la factura ni envía avisos: entrega un resultado (`outcome`) que es la única entrada del veredicto. Todas sus escrituras (cabecera y líneas de traza de copia) confirman o se revierten juntas, y no llama al OCR ni a ninguna IA.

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
outcome { proveedor, sociedad, divergencia }  ──►  veredicto (BR-...-005)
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
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.ts:25` — tipo del `outcome` (el hueco donde T-135 insertará las reglas de equivalencia de CIF)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:18` — `main()`: resolver y después veredicto, el `outcome` pasa sin cambios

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
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'runs resolve with the invoice and the origin, then hands its outcome to the verdict unchanged'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'does not run the verdict when resolve fails'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-002** — extiende: la identificación empieza cuando esa regla deja la factura en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — comparación de CIF y claves almacenadas (`business-partner.tinKeys`) que usan todas las decisiones de esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-005** — veredicto: consume el `outcome` de este paso y es quien mueve y avisa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — define qué se copia del maestro cuando este paso asigna.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — las cuatro entradas desde las que corre este paso.
- **BR-BPP-PURCHASE-INVOICE-HEADER-008** — divergencia de CIF del proveedor del canal (caso 1 de esta regla).
- **BR-BPP-SUPPLIER-DOCUMENT-003** — el documento de origen aporta el canal y la sociedad por el vínculo 1:1 con la factura.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-005 — El paso «veredicto» bloquea sin proveedor, manda a revisión con varios proveedores o CIF de cliente sin sociedad, y el proveedor tiene prioridad

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142) |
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

---

## BR-BPP-PURCHASE-INVOICE-HEADER-006 — Al asignar proveedor o sociedad se vuelcan los datos fiscales del maestro y un cambio posterior del maestro no toca la factura

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142) |
| Trigger en | business-partner-portal/purchase-invoice-header (asignación por el paso «resolver» o por un usuario en la actualización por id) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`supplierLegalName`, `supplierTin`, `fiscalPositionId`, `legalEntityLegalName`, `legalEntityTin`); business-partner-portal/purchase-invoice-trace (`SUPPLIER_DATA_COPIED`, `LEGAL_ENTITY_DATA_COPIED`) |

### Enunciado

Cada vez que el paso «resolver» o un usuario asigna un proveedor o una sociedad, se copian del maestro vigente en ese momento: del proveedor, `supplierLegalName` = nombre del `tenant` del socio, `supplierTin` = `tin` del socio solo si lo tiene, y `fiscalPositionId` = `purchasesFiscalPositionId` solo si la factura no tiene posición fiscal (sigue siendo editable); de la sociedad, `legalEntityLegalName` = `legalName` si existe y, si no, `name`, y `legalEntityTin` = `tin` solo si lo tiene. Un `tin` nulo en el maestro nunca borra el CIF que ya lleva la factura, y la dirección del proveedor nunca se toca (la lee el OCR). Cada copia deja UNA línea de traza con el origen (`IDENTIFICATION`, `MANUAL_ASSIGNMENT` o `RE_IDENTIFICATION`), el id asignado y el valor anterior y nuevo de cada campo escrito, en la misma transacción que la copia; la cuenta es la del usuario en una asignación manual y `NULL` cuando actuó el sistema. Asignar de nuevo repite la copia con los valores actuales; un cambio posterior en el maestro NO modifica ninguna factura asignada, porque nada escucha esos cambios salvo la liberación de BR-BPP-PURCHASE-INVOICE-HEADER-007, que solo toca facturas `BLOCKED_WITHOUT_SUPPLIER` (sin proveedor).

En la asignación manual (actualización por id), la copia solo corre cuando `businessPartnerId` o `legalEntityId` del payload es no nulo y distinto del guardado; los valores copiados ganan a los `supplier*`/`legalEntity*` del mismo payload, y la copia y sus trazas se confirman en la misma transacción que el resto de la actualización.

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

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.ts:59` — `supplier()`: valores del proveedor y línea de traza (devuelve, no persiste)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.ts:114` — `legalEntity()`: valores de la sociedad y línea de traza
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:104` — el resolver persiste valores y trazas en una transacción
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:106` — `Obj.diffAtomic`: solo un id que cambia es una asignación
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:111` — copia de la asignación manual, con la cuenta del usuario y la posición fiscal resultante del payload
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:146` — los valores copiados se mezclan sobre el delta del payload (ganan)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:156` — delta y trazas en una única transacción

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

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — paso «resolver»: decide cuándo se asigna y llama a esta copia.
- **BR-BPP-PURCHASE-INVOICE-HEADER-005** — el veredicto usa el CIF de cliente leído ANTES de que esta copia lo sobrescriba.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — la liberación por maestro solo mueve facturas bloqueadas sin proveedor, por eso no rompe el congelado.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — la dirección del proveedor que escribe la extracción es la que esta copia nunca toca.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-007 — Los pasos programáticos se repiten en cada entrada manual a `EXTRACTED`, en la asignación manual desde `BLOCKED_WITHOUT_SUPPLIER` y cuando el maestro trae el proveedor

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-purchase-invoice-identification/spec.md (Backlog T-142) |
| Trigger en | business-partner-portal/purchase-invoice-header (fin de extracción, transición manual, actualización por id); business-partner-portal/business-partner (eventos `created` y `updated`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId` y campos de identificación vía BR-BPP-PURCHASE-INVOICE-HEADER-004 y -005) |

### Enunciado

La identificación (resolver, veredicto y control de duplicados de BR-BPP-PURCHASE-INVOICE-HEADER-009) se invoca de forma EXPLÍCITA desde cinco puntos y nunca desde un oyente del evento de transición: (1) al completar la extracción, solo con la factura limpia en `EXTRACTED`; (2) tras cada transición MANUAL hacia `EXTRACTED` (la transición manual genérica rechaza con conflicto una factura que está en `DUPLICATE`, ver BR-BPP-PURCHASE-INVOICE-HEADER-009: de ahí solo se sale con «forzar duplicada»); (3) tras una asignación manual de proveedor sobre una factura `BLOCKED_WITHOUT_SUPPLIER`, que la devuelve a `EXTRACTED` por la arista automática (sin la comprobación de rol de la transición manual, decisión del propietario) y la reidentifica; (4) cuando se crea o actualiza en el maestro un socio con `tin` y `type` que contiene `SUPPLIER`, que libera cada factura `BLOCKED_WITHOUT_SUPPLIER` cuyo `supplierTin` coincide. (5) tras «forzar duplicada», que devuelve la factura de `DUPLICATE` a `EXTRACTED` y la reidentifica (BR-BPP-PURCHASE-INVOICE-HEADER-009). Repetirlo no vuelve a llamar al OCR ni a ninguna IA ni recrea la factura; el origen de la copia es `IDENTIFICATION` en (1) y `RE_IDENTIFICATION` en (2), (3), (4) y (5). Un movimiento automático hacia `EXTRACTED` no ejecuta la identificación por sí mismo: la ejecuta quien lo hizo.

### Casos exhaustivos

| # | Entrada | Situación | Qué ocurre |
| - | ------- | --------- | ---------- |
| 1 | Fin de extracción | Documento `INVOICE` y ningún oyente del evento «factura extraída» falló | Factura en `EXTRACTED` y se ejecuta la identificación con origen `IDENTIFICATION` |
| 2 | Fin de extracción | Documento `DOUBTFUL` | La factura acaba en `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-002); no se identifica |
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

### Diagrama de cascada

```
(1) fin de extracción ──────────────┐
(2) transición manual a EXTRACTED ──┤
(3) asignación manual de proveedor  │
    sobre BLOCKED_WITHOUT_SUPPLIER ─┼─► [mover a EXTRACTED, automático, en 3 y 4]
(4) maestro crea/actualiza SUPPLIER ┘            │
                                                 ▼
                      resolver (-004) ─► veredicto (-005) ─► BLOCKED / IN_REVIEW / EXTRACTED
                                                                  │
                                              avisos a contactos de la sociedad
```

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-completion.service.ts:88` — entrada 1: `DOUBTFUL` o fallo de oyente van a `IN_REVIEW` y no identifican; solo una factura limpia llega a la llamada de la línea 94
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:83` — entrada 2: solo identifica si la transición no es automática y el destino es `EXTRACTED`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts:175` — entrada 3: asignación de proveedor sobre `BLOCKED_WITHOUT_SUPPLIER`, tras confirmar la actualización
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.ts:44` — entrada 4: oyente de `created` y `updated` del socio
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-business-partner-released.listener.ts:62` — liberación factura a factura, con su propio `try/catch`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.ts:54` — cuerpo de la transición extraído del manejador para que el flujo no dependa de él (evita un ciclo de DI/ESM)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:18` — pipeline común a las cuatro entradas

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
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts:'depends only on resolve, verdict and the duplicate check: no OCR provider, so re-running never repeats the OCR'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-002** — extiende: esa regla decide cuándo una factura recién extraída llega limpia a `EXTRACTED` (entrada 1); sus casos 2 a 4 no identifican.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** y **-005** — los dos pasos que ejecutan las cuatro entradas.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia de la asignación manual (entrada 3) y su congelado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — comparación de CIF con la que la entrada 4 elige las facturas.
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

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-resolve.service.ts:144` — caso 1 del resolver: calcula `tinMismatch` (CIF leído y `tin` del maestro presentes y sin claves en común)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:57` — traza `SUPPLIER_TIN_MISMATCH` con `readTin` y `supplierTin`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.ts:97` — aviso `SUPPLIER_TIN_MISMATCH`, tras el movimiento y solo con sociedad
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-005** — el veredicto la traza y la avisa; no la convierte en movimiento de estado.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia sobrescribe `supplierTin` con el del maestro, por eso la reevaluación no repite el aviso.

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

Tras el veredicto (BR-BPP-PURCHASE-INVOICE-HEADER-005), la identificación comprueba si la factura es un duplicado. La comprobación solo corre sobre una factura que sigue en `EXTRACTED` (con proveedor resuelto), y se omite cuando `isDuplicateForced` es `true` o cuando, tras normalizar, falta el CIF (`supplierTin`) o el número del proveedor (`supplierInvoiceNumber`). La decisión es un `COUNT` en base de datos, nunca la lectura de una página de filas: cuenta las facturas recibidas ANTES que esta (`rowId` menor que el de la propia factura: la columna de identidad crece en orden de inserción, de modo que la original nunca pasa a `DUPLICATE` por una copia posterior) cuyo `supplierTin` comparte una clave con el de esta (BR-BPP-PURCHASE-INVOICE-HEADER-003, calculado en SQL sobre el valor guardado porque la factura no tiene columna de claves) y cuyo `supplierInvoiceNumber` es igual tras normalizarlo. El número se normaliza pasándolo a mayúsculas y eliminando todo espacio en blanco (espacios, tabuladores, saltos de línea y espacio duro, también los internos); el resto de caracteres se conserva, de modo que `A-1` y `A1` son números distintos. No hay más filtros: ni por estado de la otra factura ni por sociedad. Cuando dos copias salen juntas de `BLOCKED_WITHOUT_SUPPLIER`, la primera recibida sigue su flujo y solo la segunda pasa a `DUPLICATE`. Con un recuento mayor que cero la factura pasa automáticamente a `DUPLICATE` y, una vez confirmado el movimiento, se envía el aviso `DUPLICATE_INVOICE` a los contactos suscritos de su sociedad (entrar en `DUPLICATE` no avisa por sí mismo); sin sociedad el movimiento se hace y no se avisa.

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-005** — el veredicto precede a esta comprobación, que solo aplica a una factura que sigue en `EXTRACTED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-007** — la comprobación corre en las cuatro entradas de la identificación, y forzar reutiliza la reidentificación con origen `RE_IDENTIFICATION`.
