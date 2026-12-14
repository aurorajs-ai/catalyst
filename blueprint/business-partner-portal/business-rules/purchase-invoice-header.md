---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/purchase-invoice-header
  - business-partner-portal/business-partner
last_updated: 2026-11-24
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
  - blueprint/business-partner-portal/purchase-invoice-header.module.yaml
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/**
  - backend/src/@app/business-partner-portal/business-partner/application/create/business-partner-portal-create-business-partner.handler.ts
  - backend/src/@app/business-partner-portal/business-partner/application/update/business-partner-portal-update-business-partner-by-id.handler.ts
  - backend/src/database/migrations/drizzle/20261006161538_business_partner_tin_keys/**
  - backend/src/database/migrations/drizzle/20261006162708_backfill-business-partner-tin-keys/**
  - backend/src/database/migrations/drizzle/20261006231856_add-purchase-invoice-header-is-duplicate-forced/**
  - blueprint/business-partner-portal/business-partner.module.yaml
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/**
  - blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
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
- `blueprint/business-partner-portal/purchase-invoice-header.module.yaml` — `invoiceNumber` con `readOnly: true`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the mapped header with the document legal entity and no supplier relation'` — el servicio no envía `invoiceNumber`.
- Sin prueba automática del SQL: se comprobó a mano contra un Postgres desechable (casos 1 a 6).

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-012** — crea la factura sin número; el trigger se lo da al insertar (derogada; la sustituye **BR-BPP-SUPPLIER-DOCUMENT-013**).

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
- `blueprint/business-partner-portal/business-partner.module.yaml:77` — `tinKeys` con `readOnly: true`, GIN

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

- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — usa esta comparación (y el solapamiento indexado de `tinKeys`) para casar proveedor y sociedad.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la liberación por alta de proveedor filtra con la misma comparación las facturas en revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-041** — la divergencia con el proveedor del canal PORTAL es «no coinciden» según esta regla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-044** — la identificación que usa esta comparación sigue al fin de la extracción.

---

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

- Comparar magnitudes oculta un signo equivocado en una fila de IVA (por ejemplo un IVA leído en negativo). Con el modelo de signo por la base, la suma de BR-BPP-PURCHASE-INVOICE-HEADER-020 tampoco lo atrapa en una fila casada con el catálogo (la firma por su base); solo el casado de BR-BPP-PURCHASE-INVOICE-HEADER-045 lo ve, y únicamente en filas sin `taxId` guardado (una cuota de signo contrario al de su base solo casa con retenciones). Una fila sin casar sí suma lo leído y falla visiblemente.
- La base de una línea es `positionTotal`, no `subtotal` (cantidad × precio unitario, antes de descuentos): una línea con descuento tiene su impuesto sobre el neto.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:295` — comprobación de la cuota de cada fila, con magnitudes y tolerancia de la sociedad
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-round-amount.function.ts:13` — redondeo a la escala del campo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — el mapeador usa el mismo redondeo al calcular el subtotal de línea
- `blueprint/business-partner-portal/purchase-invoice-trace.module.yaml` — tipo de evento `TAX_AMOUNT_MISMATCH` y su `detail`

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

- **BR-BPP-PURCHASE-INVOICE-HEADER-085** — extiende esta regla: la cuota de la fila de un impuesto de línea se compara a 4 decimales y la de una fila del desglose a céntimos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-010** — define el paso que ejecuta esta comprobación y el casado de cada fila con el catálogo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — usa el signo para las sumas; esta regla solo mira magnitudes.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-017 — `extractedData` es la instantánea estructurada de lo que extrajo el pipeline y solo la escribe el pipeline

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | openspec/changes/archive/2026-10-12-add-bpp-purchase-invoice-review-screen/proposal.md (Backlog T-154) |
| Trigger en | business-partner-portal/supplier-document (la extracción crea la factura, BR-BPP-SUPPLIER-DOCUMENT-013) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData`) |

### Enunciado

`purchase-invoice-header.extractedData` guarda, con la forma `{ header, positions, taxBreakdowns }` y nombres de campo de Aurora (cada línea con sus impuestos), lo que el pipeline de extracción leyó del documento. Solo lo escribe el pipeline —la extracción, en la misma transacción que crea la factura, y cualquier paso intermedio futuro junto con el campo que corrige—; la revisión humana nunca lo modifica, ningún create o update genérico puede escribirlo y no duplica `supplier-document.ocrData`, que sigue siendo la copia cruda de solo lectura en la API (BR-BPP-SUPPLIER-DOCUMENT-040). Es una instantánea deliberada: no se sincroniza con las ediciones posteriores, de modo que conserva lo leído tras corregir la factura y la revisión puede compararlo con lo editado.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | La extracción crea la factura desde un documento | `extractedData` = `{ header, positions (con sus impuestos), taxBreakdowns }` de los mismos valores mapeados que se guardan en la factura; se escribe en la transacción de creación |
| 2 | El `header` de la instantánea | No contiene `extractedData` ni `hasManualTaxAmounts` (la bandera es de la factura, no de lo leído) |
| 3 | El revisor guarda la revisión (cabecera, líneas, impuestos, desglose) | `extractedData` queda idéntico: el guardado no lo escribe aunque corrija la factura |
| 4 | Un guardado de revisión trae `extractedData` en el payload | Se rechaza: el input GraphQL de guardado no tiene ese campo y el error nombra `extractedData`; la factura no cambia |
| 5 | Creación o actualización genérica con `extractedData` | `readOnly: true` en el `FieldSchema` (`@ApplySchema` en los handlers genéricos): se rechaza; solo la extracción lo escribe, llamando al servicio de creación sin pasar por el esquema de campos |
| 6 | El pipeline y `ocrData` | `ocrData` (BR-BPP-SUPPLIER-DOCUMENT-040) sigue siendo la respuesta cruda del OCR de solo lectura en la API; `extractedData` es otra columna, ya estructurada y mapeada |
| 7 | Factura extraída antes de existir la columna, o no creada por el pipeline | `extractedData` es `NULL` («sin instantánea»): no hay total leído ni CIF leído de la instantánea y las filas leídas del desglose son las guardadas (BR-BPP-PURCHASE-INVOICE-HEADER-018, casos 11 y 12) |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:139` — construye la instantánea con los mismos valores mapeados, sin la bandera ni la propia instantánea en su `header`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts:80` — la crea en la misma transacción que la factura (`{ ...mapped.header, id, stateId }` incluye `extractedData`)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/domain/business-partner-portal-purchase-invoice-header.field-schema.ts:288` — `extractedData` con `readOnly: true`
- `blueprint/business-partner-portal/purchase-invoice-header.module.yaml:364` — declaración del campo (`readOnly: true`) y su semántica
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

- **BR-BPP-SUPPLIER-DOCUMENT-040** — `ocrData` es la extracción cruda de solo lectura en la API; `extractedData` es otra columna, estructurada.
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

- **BR-BPP-PURCHASE-INVOICE-HEADER-085** — extiende esta regla: cuota de línea a 4 decimales, base del desglose redondeada una vez y subtotal por grupos de tipo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — su regla de cuota × porcentaje produce el aviso `TAX_AMOUNT_MISMATCH` de una cuota manual; esta regla no repite su tabla de casos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-020** — su suma de líneas y de total produce el aviso `TOTAL_AMOUNT_MISMATCH` y fija el signo de las retenciones y el lugar del suplido; esta regla no repite su tabla de casos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-017** — la instantánea de la que sale el total leído y las filas leídas del desglose.
- **BR-BPP-PURCHASE-INVOICE-HEADER-045** — el guardado no vuelve a ejecutar la validación de impuestos contra el catálogo.
- **BR-BPP-SUPPLIER-DOCUMENT-013** — la extracción deja `hasManualTaxAmounts = true` y las cuotas leídas en el desglose.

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

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:242` — `discrepancyFields`: un campo `BOOLEAN` por campo del diccionario, de cabecera o de línea
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:297` — `storedDiscrepancies`: lee la columna persistida con las opciones de la ejecución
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-088** — la tabla de negocio que publica los campos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — la entrada manual a `EXTRACTED` vacía la lista.
- **BR-BPP-PURCHASE-INVOICE-HEADER-033** — derogada; esta regla la sustituye.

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

- **BR-BPP-PURCHASE-INVOICE-HEADER-089** — `APPROVE` y la liberación del bloqueo llevan a `APPROVED`.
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
| 8 | Sin issues (o solo `RULE_REVIEW`) | Quita `RULE_REVIEW` si estaba y evalúa la tabla de negocio (BR-BPP-PURCHASE-INVOICE-HEADER-088); no escribe si los issues no cambian |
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-088** — tabla de negocio.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — cómo se componen los issues.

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

## BR-BPP-PURCHASE-INVOICE-HEADER-065 — La factura tiene una segunda máquina de estados en `erpStatusId` para el estado contable que informa el ERP: `PENDING` inicial, `POSTED`, `PAID` y `CANCELLED` sembrados una vez, transiciones manuales sin roles, y no mueve `stateId`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-369 (IAG7 pide que SAP informe si una factura enviada está contabilizada, pagada o anulada); apoya su diseño en BR-BPP-PURCHASE-INVOICE-HEADER-051 y BR-AUTOMATION-STATE-MACHINE-004 |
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
- `blueprint/business-partner-portal/purchase-invoice-header.module.yaml` — `erpStatusId` (`readOnly`, nullable, relación a `AutomationStateMachineState`)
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
- **BR-BPP-SUPPLIER-DOCUMENT-040** — `ocrData` sigue siendo la respuesta cruda de solo lectura en la API; `extraFields` es la copia estructurada de los campos extra.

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** y **BR-BPP-PURCHASE-INVOICE-HEADER-071** — el paso 2 que escribe la revisión y la lectura, y el contrato de las acciones. Derogadas: las vigentes son **BR-BPP-PURCHASE-INVOICE-HEADER-080** y **BR-BPP-PURCHASE-INVOICE-HEADER-081**.
- **BR-BPP-PURCHASE-INVOICE-HEADER-073** — la previsualización de la revisión que muestra los motivos y las acciones. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-082**.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — la extracción que escribe los motivos del paso 1.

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — el paso 2 que sigue y que deja la factura dudosa en `IN_REVIEW`. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-080**.
- **BR-BPP-PURCHASE-INVOICE-HEADER-052** — quién quita `DOUBTFUL_DOCUMENT` y `EXTRACTION_FAILED`.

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

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:151` — aportación de una fila: `signo(base) × |cuota|` (impuesto) o `−signo(base) × |cuota|` (retención); sin impuesto del catálogo suma lo leído; sin base la retención resta su valor absoluto y el resto suma lo leído
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:323` — las dos sumas y su traza `TOTAL_AMOUNT_MISMATCH`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:352` — la suma del total pasa la base de cada fila del desglose a la función de aportación
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:425` — la derivación calcula `taxAmount` (y de él `totalAmount`) con la misma función de aportación, pasando la base de cada fila
- `blueprint/business-partner-portal/purchase-invoice-trace.module.yaml` — tipo de evento `TOTAL_AMOUNT_MISMATCH` y su `detail`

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
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'rule 3: sums of the document' > 'adds up an invoice whose global commission is one more negative line with its own tax (Europcar)'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-085** — extiende esta regla: `LINES_VS_SUBTOTAL` compara con el subtotal la suma de los grupos por tipo, cada uno redondeado una vez.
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
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — la decisión del paso 2 lee `isDoubtResolved`: con la marca, la factura no es dudosa para el flujo. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-080**.
- **BR-BPP-PURCHASE-INVOICE-HEADER-042** — el patrón de aceptar una duplicada (operación y permiso propios, cambios de toda entrada manual, sin controles).
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — entrar en `EXTRACTED` encola `PROCESSING`, que ejecuta los controles.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar, la otra salida de una factura dudosa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — el resolver deja sin proveedor los resultados `SEVERAL`, `NOT_FOUND` y `TIN_MISMATCH`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** y **BR-BPP-PURCHASE-INVOICE-HEADER-072** — los caminos por los que una factura llega con `DOUBTFUL_DOCUMENT`. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-080**.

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
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — el paso 2 que solo pide lo nuevo. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-080**.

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

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.ts:73` — construye la carga de envío en cada intento; lee los impuestos de los `taxId` guardados por id (l.112), sin mirar su país, y `isWithholding` (l.118) decide por la categoría del impuesto activo hallado o, sin él (id no hallado o sin `taxId`), por el signo de la cuota frente al de su base; la fila no lleva código de impuesto
- `backend/src/@bridges/business-partner-portal/purchase-tax/ports/business-partner-portal-purchase-tax-reader.port.ts:24` — `findActivePurchaseTaxesByIds`: los impuestos de compra activos entre los ids dados, sea cual sea su país
- `backend/src/@bridges/business-partner-portal/purchase-tax/adapters/fiscal-purchase-tax-reader.adapter.ts:35` — adaptador de `findActivePurchaseTaxesByIds` sobre `fiscal/tax`

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'is a withholding when its amount has the sign opposite to the line net amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'is an ordinary tax when its amount has the same sign as the line net amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'is a withholding on a credit line when its amount is positive'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'is an ordinary tax when the amount is zero: there is no opposite sign'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-payload.service.spec.ts:'an unmatched row' > 'treats a stored tax that is not in the active catalog as unmatched'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — las sumas del documento; una fila sin impuesto del catálogo suma lo leído, y aquí viaja igual al ERP.
- **BR-BPP-PURCHASE-INVOICE-HEADER-079** — decide cuándo una fila sin casar o ambigua llega a enviarse.

---

---

## BR-BPP-PURCHASE-INVOICE-HEADER-079 — Sustituye a -077: la validación fiscal casa cada fila con el catálogo del país y el territorio del proveedor asignado (su dirección de facturación); sin proveedor no corre y sin dirección de facturación toda fila queda sin casar; la fila sin casar exige revisión salvo con `sendWithUnmatchedTaxes` y la ambigua salvo con `sendWithAmbiguousTaxes`; los hallazgos aritméticos exigen revisión siempre

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-421 (el catálogo se leía por el país de la sociedad, y una factura de un proveedor de otro país no casaba sus impuestos); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-077 |
| Trigger en | business-partner-portal/purchase-invoice-header (último control de `PROCESSING`; y la previsualización de la revisión, que ejecuta las mismas reglas sobre las filas derivadas) |
| Efecto en  | business-partner-portal/purchase-invoice-position-tax y purchase-invoice-tax-breakdown (`taxId`); business-partner-portal/purchase-invoice-trace (`TAX_UNMATCHED`, `TAX_AMBIGUOUS` y las de importes); business-partner-portal/purchase-invoice-header (`issues`) |

### Enunciado

La validación fiscal corre en cada `PROCESSING`, sobre datos ya guardados y sin llamar al OCR ni a ningún modelo, y pone `TAX_ERROR` cuando algún hallazgo exige revisión o lo quita si no; no mueve la factura. Sin sociedad no puede correr (no hay tolerancias ni opciones de envío) y deja `TAX_ERROR` como estaba. Sin proveedor asignado tampoco corre (no hay país contra el que casar): no casa ninguna fila, no escribe trazas y quita el `TAX_ERROR` de una pasada anterior; el único fallo es el del proveedor no encontrado (BR-BPP-PURCHASE-INVOICE-HEADER-041, -043). El catálogo es el del país del PROVEEDOR asignado, porque la factura trae los impuestos de ese país, y no el de la sociedad que la recibe: se localiza por su dirección de facturación del maestro (`partner_address` activa de tipo `BILLING`, la principal si hay y, si no, la primera por `rowId`, la misma elección que BR-BPP-PURCHASE-INVOICE-HEADER-063). Cada fila de impuesto sin `taxId` guardado, de línea o del desglose, se casa con el catálogo `fiscal/tax` de compras activo de ese país, por porcentaje redondeado a 2 decimales: los no retención del territorio del proveedor (`administrativeAreaLevel1Id` de esa dirección) si hay alguno a ese porcentaje y, si no, los nacionales sin territorio, más siempre las retenciones nacionales a ese porcentaje; con territorio nulo cuentan solo los nacionales; con posición fiscal en la cabecera se conservan solo los enlazados a ella. Un proveedor canario casa así con el IGIC. Un proveedor sin dirección de facturación activa, o un país sin impuestos de compra registrados, da un catálogo vacío: toda fila queda sin casar. Una cuota de signo contrario al de la base de su fila solo casa con retenciones. Un candidato da el `taxId`; ninguno deja la fila sin casar (`TAX_UNMATCHED`, que exige revisión salvo con `sendWithUnmatchedTaxes = true`); dos o más dejan la fila ambigua (`TAX_AMBIGUOUS`, que exige revisión salvo con `sendWithAmbiguousTaxes = true`). `sendWithUnmatchedTaxes` está pensada para cuando los datos maestros del proveedor no son precisos y falta lo que lo sitúa fiscalmente (sin dirección de facturación activa o sin territorio), de modo que sus filas no casan con el catálogo y, aun así, la sociedad quiere enviar la factura. Las dos opciones y las tolerancias siguen siendo de la sociedad y las dos opciones son independientes (ninguna implica la otra ni cubre su caso). La previsualización de la revisión usa el mismo catálogo, con el país y el territorio del proveedor efectivo (el del payload o, si no, el guardado; nulo lo quita); sin proveedor o sin sociedad tampoco corre, ni siquiera con los avisos aritméticos de este control, igual que en `PROCESSING`. El catálogo de la previsualización es el del país del proveedor aunque no haya sociedad, para que un impuesto elegido en la revisión derive su porcentaje y su importe; sin sociedad lo único que no corre es el control (casado, hallazgos y avisos). Cada traza de fila sin casar o ambigua registra `sent` con el valor de su opción, y la ambigua registra además `candidateCodes`. Los hallazgos aritméticos (`TAX_AMOUNT_MISMATCH` y `TOTAL_AMOUNT_MISMATCH`) exigen revisión con cualquier valor de las dos opciones. Los `taxId` que cambian y todas las trazas se escriben en una transacción; una fila con `taxId` guardado lo conserva.

### Casos exhaustivos

| # | Fila leída | Catálogo (compra, activo, país del proveedor) | `sendWithUnmatchedTaxes` | `sendWithAmbiguousTaxes` | Resultado de la fila | `TAX_ERROR` |
| - | ---------- | ---------------------------------------------- | ------------------------ | ------------------------ | -------------------- | ----------- |
| 1 | 21 % | Un impuesto al 21 % | cualquiera | cualquiera | `taxId` del impuesto | Se quita |
| 2 | 21,004 % | Un impuesto al 21 % | cualquiera | cualquiera | `taxId` del impuesto (porcentaje redondeado) | Se quita |
| 3 | 7 % | Ninguno al 7 % | `false` | cualquiera | Sin casar; traza `TAX_UNMATCHED` con `sent: false` | Se pone |
| 4 | 7 % | Ninguno al 7 % | `true` | cualquiera | Sin casar; traza `TAX_UNMATCHED` con `sent: true` | Se quita |
| 5 | 0 % | Dos al 0 %, cabecera sin posición fiscal | cualquiera | `false` | Ambigua; traza `TAX_AMBIGUOUS` con los códigos y `sent: false` | Se pone |
| 5b | 0 % | Dos al 0 %, cabecera sin posición fiscal | cualquiera | `true` | Ambigua; traza `TAX_AMBIGUOUS` con los códigos y `sent: true` | Se quita |
| 6 | 0 % | Dos al 0 %, solo uno enlazado a la posición fiscal de la cabecera | cualquiera | cualquiera | `taxId` del enlazado | Se quita |
| 7 | 7 % | Solo impuestos al 7 % que la posición fiscal no enlaza | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` | Se pone |
| 8 | 7 % | Uno nacional y uno del territorio del proveedor, ninguno retención | cualquiera | cualquiera | `taxId` del territorial | Se quita |
| 9 | 7 % | Uno nacional y uno de OTRO territorio; proveedor sin territorio | cualquiera | cualquiera | `taxId` del nacional | Se quita |
| 10 | 7 % | Solo uno de otro territorio | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` | Se pone |
| 11 | Sin porcentaje | cualquiera | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` con porcentaje `null` | Se pone |
| 12 | 7 %, proveedor en Canarias | IGIC territorial e IRPF nacional (retención) al 7 %, sin posición fiscal | cualquiera | `false` | Ambigua; `TAX_AMBIGUOUS` con ambos códigos y `sent: false` | Se pone |
| 12b | 7 %, proveedor en Canarias | IGIC territorial e IRPF nacional (retención) al 7 %, sin posición fiscal | cualquiera | `true` | Ambigua; `TAX_AMBIGUOUS` con ambos códigos y `sent: true` | Se quita |
| 13 | 15 %, proveedor en Canarias | Solo IRPF nacional al 15 % | cualquiera | cualquiera | `taxId` del IRPF | Se quita |
| 14 | 7 %, proveedor en Canarias | IGIC e IRPF al 7 %; posición fiscal enlazada solo al IRPF | cualquiera | cualquiera | `taxId` del IRPF | Se quita |
| 15 | Línea de abono: base −13,18, 10 %, cuota −1,32 (mismo signo) | Un IVA al 10 %, ninguna retención al 10 % | cualquiera | cualquiera | `taxId` del IVA | Se quita |
| 16 | Base 100, 7 %, cuota −7 (signo contrario), Canarias | IGIC e IRPF al 7 % | cualquiera | cualquiera | `taxId` del IRPF | Se quita |
| 17 | Base −100, 15 %, cuota +15 (signo contrario) | IRPF al 15 % y otro no retención al 15 % | cualquiera | cualquiera | `taxId` del IRPF | Se quita |
| 18 | Base ±100, 7 %, cuota del mismo signo, Canarias | IGIC e IRPF al 7 % | cualquiera | `false` | Ambigua; `TAX_AMBIGUOUS`, sin desempate por texto, con `sent: false` | Se pone |
| 18b | Base ±100, 7 %, cuota del mismo signo, Canarias | IGIC e IRPF al 7 % | cualquiera | `true` | Ambigua; `TAX_AMBIGUOUS`, sin desempate por texto, con `sent: true` | Se quita |
| 19 | Base 100, 7 %, cuota −7 (signo contrario) | Ninguna retención al 7 % | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` | Se pone |
| 20 | Sin base, base 0, o cuota 0 o nula, Canarias | IGIC e IRPF al 7 % | cualquiera | `false` | Cuentan todos los candidatos: `TAX_AMBIGUOUS` con `sent: false` | Se pone |
| 20b | Sin base, base 0, o cuota 0 o nula, Canarias | IGIC e IRPF al 7 % | cualquiera | `true` | Cuentan todos los candidatos: `TAX_AMBIGUOUS` con `sent: true` | Se quita |
| 21 | Fila con `taxId` guardado (aunque sea ambigua, sin casar o de signo contrario) | cualquiera | cualquiera | cualquiera | Conserva el `taxId`; no escribe ni traza el casado | No lo pone por esa fila |
| 22 | Cualquiera, factura sin sociedad (en `PROCESSING` y en la previsualización) | — | — | — | El control no corre; en la previsualización el catálogo sigue siendo el del país del proveedor y un impuesto elegido deriva su porcentaje y su importe | Queda como estaba |
| 22b | Cualquiera, factura con sociedad y sin proveedor asignado | — | — | — | El control no corre: no casa ninguna fila ni escribe trazas | Se quita (quita el de una pasada anterior) |
| 23 | Una fila con cuota o sumas fuera de tolerancia (BR-BPP-PURCHASE-INVOICE-HEADER-011, -074), incluso con una fila ambigua enviada | Dos al 0 % en la fila ambigua | `true` | `true` | Traza del hallazgo aritmético junto a la de la fila | Se pone |
| 24 | 7 %, sin impuesto al 7 % | Ninguno al 7 % | `false` | `true` | Sin casar; `TAX_UNMATCHED` con `sent: false`: la opción de ambiguos no cubre las filas sin casar | Se pone |
| 25 | 0 %, dos al 0 % | Dos al 0 %, cabecera sin posición fiscal | `true` | `false` | Ambigua; `TAX_AMBIGUOUS` con `sent: false`: la opción de sin casar no cubre las filas ambiguas | Se pone |
| 26 | 10 %, proveedor italiano y sociedad española | IVA italiano al 10 % y IVA español al 10 % | cualquiera | cualquiera | `taxId` del IVA italiano: el catálogo es el del país del proveedor | Se quita |
| 27 | 21 %, proveedor sin dirección de facturación activa | Cualquiera (el catálogo del proveedor queda vacío) | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` con `sent: false` | Se pone |
| 27b | 21 %, proveedor sin dirección de facturación activa | Cualquiera (el catálogo del proveedor queda vacío) | `true` | cualquiera | Sin casar; `TAX_UNMATCHED` con `sent: true` | Se quita |
| 28 | 21 %, país del proveedor sin impuestos de compra activos | Ninguno | `false` | cualquiera | Sin casar; `TAX_UNMATCHED` con `sent: false` | Se pone |
| 29 | 7 %, dirección de facturación del proveedor sin territorio | IGIC territorial y un impuesto nacional al 7 % | cualquiera | cualquiera | `taxId` del nacional: sin territorio solo cuentan los nacionales | Se quita |

### Asunciones a verificar

- **[ASUNCIÓN]**: el territorio se elige entre los impuestos que ya tienen el porcentaje leído y la posición fiscal se aplica después sobre el conjunto combinado; si nada del conjunto está enlazado a la posición fiscal, la fila queda sin casar y no recurre a los demás nacionales.
- **[ASUNCIÓN]**: con proveedor en Canarias, el tipo cero y el exento del IGIC comparten porcentaje: solo la posición fiscal o un revisor los desempatan.
- **[ASUNCIÓN]**: un proveedor con varias direcciones de facturación activas se localiza por una sola (la principal o la primera); si esa dirección no es la fiscal real, las filas no casan y `sendWithUnmatchedTaxes` es la salida.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.ts:63` — control fiscal de `PROCESSING`: sin sociedad no cambia nada (l.66); sin proveedor quita `TAX_ERROR` y no lee ni escribe nada (l.70); lee el catálogo del país del proveedor, o uno vacío sin dirección de facturación (l.78-86); escribe `taxId` y trazas en una transacción (l.152-171) y devuelve `TAX_ERROR` puesto o quitado
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-supplier-fiscal-location.service.ts:27` — `BusinessPartnerPortalSupplierFiscalLocationService`: país y territorio de la dirección de facturación activa del proveedor, `null` si no tiene
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-select-billing-address.function.ts:5` — `businessPartnerPortalSelectBillingAddress`: la principal o, si no, la primera por `rowId` (la elección de BR-BPP-PURCHASE-INVOICE-HEADER-063)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:200` — `businessPartnerPortalValidatePurchaseInvoiceTaxes`: casado por porcentaje, territorio del proveedor, retenciones, posición fiscal y signo; en la regla 1 (l.235-264) cada opción decide si su fila exige revisión y qué `sent` registra la traza; decide qué hallazgos exigen revisión
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:90` — `businessPartnerPortalSelectTerritorialTaxes`: territorio del proveedor o, si no hay, nacionales, más las retenciones nacionales
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:250` — la previsualización de la revisión ejecuta la misma función sobre las filas derivadas; sin proveedor o sin sociedad no corre (l.340-343)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts:213` — `loadSupplierTaxScope`: catálogo y territorio del proveedor efectivo, con o sin sociedad; sin proveedor, nulo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:80` — la validación fiscal es el último control de `PROCESSING`
- `blueprint/business-partner-portal/legal-entity.module.yaml` — las opciones `sendWithUnmatchedTaxes` y `sendWithAmbiguousTaxes` y la ayuda de las dos

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'looks the catalog up by the country of the supplier, not by the one of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'matches an Italian supplier 10 % against the Italian tax, whatever the legal entity country'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'does not run without a supplier: it clears TAX_ERROR and reads and writes nothing'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'changes nothing without a legal entity: it cannot run, and TAX_ERROR stays as it is'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'records an unmatched tax in the trace and sets no TAX_ERROR when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'supplier without billing address' > 'leaves every row TAX_UNMATCHED against an empty catalog and sets TAX_ERROR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'supplier without billing address' > 'lets sendWithUnmatchedTaxes decide: with the flag TAX_ERROR is cleared'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'ambiguous tax (two candidates at 21 %)' > 'sets TAX_ERROR and traces sent false when the legal entity does not send ambiguous taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.spec.ts:'ambiguous tax (two candidates at 21 %)' > 'sets no TAX_ERROR and traces sent true when the legal entity sends ambiguous taxes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-supplier-fiscal-location.service.spec.ts:'BusinessPartnerPortalSupplierFiscalLocationService' > 'returns the country and territory of the billing address'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-supplier-fiscal-location.service.spec.ts:'BusinessPartnerPortalSupplierFiscalLocationService' > 'prefers the primary address over an earlier one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-supplier-fiscal-location.service.spec.ts:'BusinessPartnerPortalSupplierFiscalLocationService' > 'returns null when the supplier has no billing address'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-select-billing-address.function.spec.ts:'businessPartnerPortalSelectBillingAddress' > 'picks the primary address even when it comes later'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-select-billing-address.function.spec.ts:'businessPartnerPortalSelectBillingAddress' > 'picks the first one (input is ordered by rowId) when none is primary'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'prefers the taxes of the supplier region over the national ones, without ambiguity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'never uses a regional tax for a supplier without region'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional supplier' > 'keeps a national withholding at the same rate as a regional tax: ambiguous with both codes'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'territory' > 'national withholdings of a regional supplier' > 'does not add a national withholding for a supplier without region'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'is not covered by the unmatched flag: ambiguous still goes to review'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'does not cover an unmatched row: the ambiguous flag leaves it in review'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'ambiguous tax (two or more candidates)' > 'still raises TAX_AMOUNT_MISMATCH on an ambiguous row sent anyway'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'businessPartnerPortalValidatePurchaseInvoiceTaxes' > 'rule 1: candidates' > 'unmatched tax (no candidate)' > 'goes on, with a trace row saying it was sent, when the legal entity sends unmatched taxes'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'warnings' > 'raises no tax warning at all without a supplier: the control does not run'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'warnings' > 'raises no tax warning without a legal entity: the control does not run, as in PROCESSING'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'the supplier tax scope' > 'takes the catalog and the territory from the billing location of the stored supplier'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'the supplier tax scope' > 'the supplier of the payload wins over the stored one'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'the supplier tax scope' > 'a null supplier in the payload clears it: the tax control does not run'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'the supplier tax scope' > 'a supplier without billing address gets an empty catalog and no territory'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.spec.ts:'BusinessPartnerPortalPurchaseInvoiceReviewContextService' > 'the invoice, its legal entity and the catalog' > 'an invoice without legal entity has strict tolerances and reads no legal entity, but keeps the catalog of the supplier country'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-077** — derogada por esta regla: mismos criterios de casado, mismas opciones y mismos casos, con el catálogo y el territorio del proveedor asignado en lugar de los de la sociedad.
- **BR-BPP-PURCHASE-INVOICE-HEADER-063** — la dirección de facturación del proveedor que localiza el catálogo se elige igual que la que se vuelca a la factura.
- **BR-BPP-PURCHASE-INVOICE-HEADER-041** y **-043** — el fallo de un proveedor no asignado es el único que queda sin proveedor.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — comprueba la cuota de cada fila, casada o no; sigue exigiendo revisión con las dos opciones activas.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — comprueba las sumas del documento; sigue exigiendo revisión con las dos opciones activas.
- **BR-BPP-PURCHASE-INVOICE-HEADER-078** — qué recibe el ERP de una fila sin impuesto del catálogo; el envío lee los impuestos guardados por id y no por país.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el proceso en el que corre.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-080 — Sustituye a -070: el paso 2 se decide en cada retorno al flujo y hace falta si el perfil efectivo tiene campos o si la factura es dudosa sin resolver; hace una sola llamada que lee los campos del perfil y concilia la duda una vez, y la revisión responde cada motivo y propone correcciones del IVA de línea que el código valida y aplica todo o nada; una factura dudosa sin resolver termina en `IN_REVIEW` con `DOUBTFUL_DOCUMENT` salvo que ese paso 2 resuelva la duda, y entonces pasa a `EXTRACTED` con `isDoubtResolved`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-420 (factura Malpensa Gestioni 2026/000012: cuatro «Cancellation Chg» de 87 € en la base «Escluso art.15» de 348,00 se leyeron al 10 % y la duda no se podía resolver sin una persona); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-070 |
| Trigger en | business-partner-portal/purchase-invoice-header (decisión en la rutina compartida; entrada en `EXTENDING`; transición manual `IN_REVIEW` → `EXTENDING`; procesamiento de una factura en `EXTRACTED`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`stateId`, `issues`, `isDoubtResolved`, `stepTwoDiscrepancies`, valores leídos, `extractedData`); business-partner-portal/purchase-invoice-position (valores que sustituye e importes de línea) y purchase-invoice-position-tax (porcentaje, alta y baja de la fila de impuesto de línea); business-partner-portal/purchase-invoice-tax-breakdown (valores que sustituye); business-partner-portal/purchase-invoice-trace (`EXTRACTION_STEP_TWO_FIELDS_READ`, `EXTRACTION_HANDLER_ERROR`) |

### Enunciado

El paso 2 (una segunda lectura del documento por un modelo, Sonnet) se decide con datos guardados cada vez que la rutina compartida devuelve la factura al flujo, y hace falta en dos casos: el perfil efectivo tiene algún campo que ningún paso 2 terminado bien haya pedido ya con la misma petición, o la factura es dudosa sin resolver. La misma petición es la misma cuando coinciden el ámbito, el origen, el código, el contexto del diccionario, el contexto del perfil y los valores admitidos; un campo nuevo en el perfil, uno cuyo contexto o valores admitidos cambiaron y los campos de otro perfil de proveedor se piden, y uno sin cambios no se vuelve a pedir, de modo que Reprocesar una factura cuyo perfil no cambió no llama al modelo. Las peticiones ya hechas están en `extractedData.stepTwo.requested` (BR-BPP-PURCHASE-INVOICE-HEADER-069). No hay disparador por confianza: no se guarda ninguna (BR-BPP-PURCHASE-INVOICE-HEADER-068). Una factura es dudosa cuando el documento enlazado (1:1) tiene `classification = DOUBTFUL` (BR-BPP-SUPPLIER-DOCUMENT-027), y está sin resolver mientras `isDoubtResolved` es falso; lo pone a verdadero aceptar la revisión (BR-BPP-PURCHASE-INVOICE-HEADER-075) o un paso 2 que resuelve la duda (esta regla, más abajo). Entrar en `EXTENDING` encola el trabajo, que en cada intento recalcula desde datos guardados qué leer y hace UNA sola llamada al puerto del paso 2: lee los campos del perfil que aún no se pidieron y, si la factura es dudosa sin resolver y `extractedData.doubt.review` es nulo, concilia además la duda (la petición lleva `doubtReview` con los motivos, la lectura del paso 1, las filas del resumen de impuestos impreso y, solo con proveedor localizado, los porcentajes del catálogo; la respuesta, `review` con `fields`, `actions`, `reconciled`, `humanReviewReason`, `reasonAnswers` y `lineTaxCorrections`). La revisión de la duda se pide solo mientras `review` es nulo: una vez guardada no se vuelve a pedir, y solo la repetición del paso 2 tras `EXTENDING_FAILED`, que no llegó a guardarla, la vuelve a pedir. El modelo se llama solo si hay algo que leer, campos de perfil sin pedir o una revisión pendiente: con la duda ya revisada y sin campos de perfil por pedir el trabajo no llama al modelo. Cuando el paso 2 termina bien, el trabajo registra como pedidos los campos que la petición llevó de verdad: en una petición por lote son los del envío, que viajan con el trabajo junto a la referencia del lote, y no los del perfil al recoger la respuesta, porque un campo añadido mientras el lote esperaba se anotaría como leído sin haberse pedido nunca; al recoger solo se concilian y se trazan los campos que el envío pidió, identificados por ámbito, origen y código: un campo que el envío pidió y cuyo contexto o valores admitidos cambiaron mientras el lote esperaba se concilia igualmente con su respuesta (el perfil actual sigue mandando sobre lo que se puede escribir) y se registra con la petición que hizo el envío, de modo que el siguiente retorno al flujo pide la petición cambiada. Un paso 2 que falla no registra nada. Una respuesta sin la revisión que se pidió falla el intento, que se reintenta, y no mueve la factura; si el intento recogía un lote ya terminado, descarta antes su referencia, de modo que el reintento envía una petición nueva en lugar de recoger otra vez el mismo lote. Los valores de la revisión que pasan la comprobación de BR-BPP-PURCHASE-INVOICE-HEADER-081 entran por la misma conciliación que los del perfil: sustituyen solo un valor que sigue igual al extraído, conservan una corrección humana, nunca crean posiciones ni filas de desglose ni escriben un campo `ENCRYPTED`, y la respuesta de un campo de perfil gana a la de la revisión para el mismo campo cuando trae valor (una respuesta nula del perfil cede ante la revisión), salvo que la acción de la revisión sobre ese campo tenga una operación falsa: entonces no se aplica ningún valor de ese campo, tampoco el del perfil (BR-BPP-PURCHASE-INVOICE-HEADER-081). En una transacción el trabajo escribe lo leído, las correcciones del IVA de línea que se aplican, la traza y la lista `stepTwoDiscrepancies` (sin valores; se fusiona con la anterior: sustituye las entradas de los campos que lee y conserva las de los que no lee, BR-BPP-PURCHASE-INVOICE-HEADER-076), registra la revisión y la lectura en `extractedData` (BR-BPP-PURCHASE-INVOICE-HEADER-069) y mueve la factura: una factura dudosa sin resolver a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, salvo que este paso 2 resuelva la duda (más abajo); cualquier otra a `EXTRACTED`, cuya entrada encola `PROCESSING`. Ninguna tabla de negocio resuelve la duda: no hay arista `IN_REVIEW` → `IN_REVIEW`, así que una factura dudosa sin resolver pasa siempre por `EXTENDING`, también cuando vuelve a la rutina compartida con Reprocesar. Tampoco la resuelve una entrada manual genérica a `EXTRACTED`, que quita `DOUBTFUL_DOCUMENT` pero no pone `isDoubtResolved`: el procesamiento de una factura en `EXTRACTED` que es dudosa sin resolver no ejecuta ninguna comprobación ni la tabla de negocio y la mueve de `PROCESSING` a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`. La decisión no lee la traza. Si el trabajo agota los intentos, el error no tiene remedio, el almacén rechaza los valores personalizados o falla el encolado, la factura pasa a `IN_REVIEW` con `EXTENDING_FAILED` (y con `DOUBTFUL_DOCUMENT` si es dudosa sin resolver, para que su revisión se pueda aceptar), desde donde la transición manual `IN_REVIEW` → `EXTENDING`, permitida solo con ese issue, repite el paso 2. Ningún paso lee la traza.

La revisión de la duda responde cada motivo y puede proponer corregir el IVA de línea. La petición añade, por cada posición, el porcentaje de impuesto que lleva ahora (o que no lleva ninguno), las filas del resumen de impuestos que imprime el documento y, solo cuando el proveedor está localizado (factura asignada a un proveedor con dirección de facturación activa), los porcentajes del catálogo de compras activo del país y el territorio de esa dirección, sin retenciones; sin proveedor localizado no se da ningún porcentaje y se le pide al modelo que no proponga correcciones. La respuesta añade dos listas requeridas en la revisión: `reasonAnswers` (por cada motivo de la duda, por su posición en la lista dada: `reasonIndex`, `answered`, `explanation`; `answered` es verdadero solo si el documento zanja ese motivo, y la explicación cita los fragmentos literales que lo zanjan) y `lineTaxCorrections` (`positionNumber`, `to`, `evidence`; `evidence` es un solo texto con los fragmentos literales que la justifican; `to` es un porcentaje del catálogo, o `null` si la línea no lleva impuesto; el porcentaje de partida se lee de la posición guardada, nunca del modelo). El prompt es `step-two-v6` (BR-BPP-PURCHASE-INVOICE-HEADER-069).

El esquema de la respuesta depende de la petición. Una llamada sin revisión de la duda envía un esquema sin `review`, solo con `header` y `lines`; el esquema completo, con `review` requerido, se envía solo cuando se pide la revisión. La razón es medida: la API rechazó el esquema completo de `step-two-v6` en cada llamada («The compiled grammar is too large», factura 2026/000017, 2026-11-18) y las dos variantes funcionan por separado. En el esquema de la revisión los valores que cambia son textos planos: `fields.lines` y `fields.taxBreakdowns` son listas planas con una entrada por valor y el número de su línea o fila, que el código agrupa por número; un texto vacío significa «ninguno» en `humanReviewReason` y en el `from` y el `to` de una acción, y «no encontrado» en un valor de `fields.header`, `fields.lines` o `fields.taxBreakdowns`; el código lo guarda como nulo, de modo que la revisión guardada no cambia y un valor no encontrado no sustituye al extraído.

El código decide, el modelo solo propone. Un conjunto de correcciones vacío se aplica sin cambios y sin ninguna comprobación. Uno con alguna corrección se valida entero y se aplica todo o nada: (1) la factura tiene proveedor con dirección de facturación (`NO_SUPPLIER`); (2) se conocen las cifras impresas, que salen de la respuesta cruda del paso 1 guardada en `supplier-document.ocrData` y deben tener tantas líneas como posiciones (`NO_PRINTED_FIGURES`); (3) cada posición corregida existe (`UNKNOWN_POSITION`); (4) cada porcentaje propuesto está en el catálogo del país del proveedor (`TAX_NOT_IN_CATALOG`; 13,52 % no está en ninguno), y `to = null` no necesita catálogo; (5) la conversión a neto de BR-BPP-SUPPLIER-DOCUMENT-033 se repite con los importes impresos, el porcentaje corregido en las líneas corregidas y el porcentaje que la posición guarda ahora en las demás, y debe dar una lectura (`CONVERSION_UNMATCHED`); (6) la base de cada porcentaje, sumada sobre las líneas, coincide con su fila impresa del resumen dentro de `rowAmountTolerance` de la sociedad (`ROW_BASE_MISMATCH`): una línea sin porcentaje y una al 0 % cuentan contra la fila exenta y solo cuentan las filas de tipo `TAX`; (7) base neta convertida más las cuotas impresas es el total impreso dentro de `totalAmountTolerance` (`TOTAL_MISMATCH`), con la convención de signos de BR-BPP-PURCHASE-INVOICE-HEADER-074: la base de la fila da el signo y la cuota impresa solo la magnitud, de modo que un impuesto o recargo de equivalencia suma `signo(base) × |cuota|` y una retención resta `signo(base) × |cuota|` sea cual sea el signo impreso (una fila sin base, o con base 0, resta el valor absoluto de su cuota si es una retención y suma las demás tal como están impresas); (8) ninguna posición que cambiaría fue corregida por una persona después del paso 1 (`HUMAN_CORRECTION`). Si todo cuadra, el trabajo escribe, en la transacción del movimiento y con los servicios generados, los importes de la posición (`unitPrice`, `subtotal`, `positionTotal`); la fila de impuesto de línea con el porcentaje nuevo y `taxId` nulo, para que la validación fiscal de `PROCESSING` la case otra vez; un `to` nulo borra las filas de impuesto de la línea; y un porcentaje nuevo en una línea sin fila de impuesto la crea. Es la única excepción a que el paso 2 no crea ni borra filas (BR-BPP-PURCHASE-INVOICE-HEADER-081): solo toca la fila de impuesto de una línea que ya existe, nunca posiciones ni filas del desglose. La instantánea actualiza las posiciones y `readings.replacedFields` gana `positions[N].taxes` y `positions[N].positionTotal`.

Los motivos nuevos quedan en `extractedData.doubt.reasons` y se ven como avisos `DOUBT_REASON` (BR-BPP-PURCHASE-INVOICE-HEADER-073): `REASON_UNANSWERED` por cada motivo que la revisión no respondió con `answered = true` (o no respondió); el aviso nombra qué motivo quedó sin responder (`askedReason`), y la explicación del modelo se conserva en `extractedData.doubt` pero no se muestra; y `LINE_TAX_CORRECTION_REJECTED` cuando el conjunto no se aplicó: aviso con la causa, y el detalle se conserva en `extractedData.doubt` para diagnóstico.

El paso 2 resuelve la duda solo si se cumplen todas estas condiciones en esa misma pasada: la revisión se pidió y llegó; cada motivo está respondido con `answered = true`; el conjunto de correcciones se aplicó o estaba vacío; no hay `OPERATION_INVALID` (BR-BPP-PURCHASE-INVOICE-HEADER-081); `reconciled = true`; y el proveedor está localizado (asignado y con dirección de facturación), también cuando el conjunto de correcciones está vacío. Entonces, en la misma transacción que las escrituras, el trabajo pone `isDoubtResolved = true` y mueve la factura a `EXTRACTED` sin `DOUBTFUL_DOCUMENT`, y esa entrada encola `PROCESSING`, que sigue como el de una factura no dudosa. Si falta cualquiera, la factura va a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` como antes. Una corrección humana previa se conserva: la conciliación solo sustituye un valor que sigue igual al extraído, y una corrección de IVA que cambiaría una posición ya corregida por una persona se rechaza entera con `HUMAN_CORRECTION`.

Riesgo aceptado (decisión del responsable, 2026-11-18): un motivo de texto libre, como `MODEL_NEEDS_REVIEW`, queda respondido por la palabra del modelo y su cita del documento, sin un control del código; un documento con instrucciones dirigidas al modelo podría responderlo y evitar la revisión humana de ese motivo. Lo acotan dos hechos: sin proveedor localizado no hay resolución, y en `EXTRACTED` el procesamiento vuelve a comprobar los importes (BR-BPP-PURCHASE-INVOICE-HEADER-011, -074) y los impuestos contra el catálogo del país del proveedor (BR-BPP-PURCHASE-INVOICE-HEADER-079).

### Diagrama de cascada

```
rutina compartida ──decisión──► EXTENDING ──trabajo, una llamada──► EXTRACTED (stepTwoDiscrepancies)
                                   │
                                   ├─ factura dudosa sin resolver, la duda se resuelve en esta pasada
                                   │    (motivos respondidos, correcciones aplicadas o vacías,
                                   │     sin OPERATION_INVALID, reconciled, proveedor localizado)
                                   │    ▼
                                   │  EXTRACTED + isDoubtResolved = true (mismas escrituras)
                                   │
                                   ├─ factura dudosa sin resolver, cualquier otro caso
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
| 3 | Decisión | Perfil vacío, factura dudosa sin resolver y `doubt.review` nulo | `EXTENDING`; se pide solo la revisión de la duda, con sus motivos, la lectura del paso 1, el resumen impreso y, con proveedor localizado, los porcentajes del catálogo |
| 4 | Decisión | Factura dudosa sin resolver con `doubt.review` ya guardado y perfil vacío | `EXTENDING` igualmente; no se vuelve a pedir la revisión |
| 5 | Decisión | Factura dudosa sin resolver sin instantánea | `EXTENDING`; no hay revisión que pedir |
| 6 | Trabajo | La factura ya no está en `EXTENDING` | No hace nada |
| 7 | Trabajo | Campos de perfil y revisión pendiente | Una sola llamada que lee los dos |
| 8 | Trabajo | La revisión da valores que pasan la comprobación | Entran por la conciliación, también en las filas del desglose que existen |
| 9 | Trabajo | Nada que leer: perfil vacío y duda ya revisada, o factura no dudosa sin campos | No llama al modelo; la dudosa va a `IN_REVIEW` con `DOUBTFUL_DOCUMENT`, la otra a `EXTRACTED` |
| 10 | Trabajo | Factura dudosa sin resolver y la duda no se resuelve en esta pasada (cualquier condición del caso 31 falla) | Las escrituras y el paso a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` en la misma transacción, también con `reconciled = true` |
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
| 31 | Trabajo | Todos los motivos respondidos, correcciones aplicadas, sin `OPERATION_INVALID`, `reconciled = true` y proveedor localizado | Misma transacción: `isDoubtResolved = true` y paso a `EXTRACTED` sin `DOUBTFUL_DOCUMENT`; `PROCESSING` se encola |
| 32 | Trabajo | Como el 31, con el conjunto de correcciones vacío | Igual: se resuelve; un conjunto vacío no necesita comprobaciones |
| 33 | Trabajo | Un motivo con `answered = false` o sin entrada en `reasonAnswers` | No se resuelve: `IN_REVIEW` con `DOUBTFUL_DOCUMENT` y un `REASON_UNANSWERED` visible que nombra ese motivo (la explicación del modelo se guarda y no se muestra) |
| 34 | Trabajo | La revisión propone un porcentaje que no está en el catálogo del país del proveedor | No se aplica ninguna corrección; `LINE_TAX_CORRECTION_REJECTED` con causa `TAX_NOT_IN_CATALOG`; `IN_REVIEW` con `DOUBTFUL_DOCUMENT` |
| 35 | Trabajo | La revisión propone 13,52 % | Rechazada con `TAX_NOT_IN_CATALOG`: ningún catálogo trae ese porcentaje; no se escribe nada de impuestos |
| 36 | Trabajo | Con las correcciones, la conversión no cuadra con el subtotal ni el total impresos | `CONVERSION_UNMATCHED`; todo o nada |
| 37 | Trabajo | La base de un porcentaje no coincide con su fila impresa del resumen dentro de `rowAmountTolerance` | `ROW_BASE_MISMATCH`; todo o nada |
| 38 | Trabajo | Base neta más cuotas impresas no es el total impreso dentro de `totalAmountTolerance` | `TOTAL_MISMATCH`; todo o nada |
| 38b | Trabajo | Factura con IRPF (retención) impresa con signo positivo o negativo, sin base, o factura rectificativa (bases negativas) | La retención resta con cualquier signo impreso (sin base, su valor absoluto) y el signo de cada fila lo da su base; si la suma cuadra, se aplica |
| 39 | Trabajo | La corrección cambiaría una posición que una persona ya corrigió tras el paso 1 | `HUMAN_CORRECTION`; no se aplica ninguna corrección y la posición conserva su valor |
| 40 | Trabajo | Una posición corregida que no existe, o cifras impresas ausentes o con distinto número de líneas que posiciones | `UNKNOWN_POSITION` o `NO_PRINTED_FIGURES`; todo o nada |
| 41 | Trabajo | Factura sin proveedor asignado, con correcciones propuestas | `NO_SUPPLIER`; no se aplica nada; no se resuelve; `IN_REVIEW` con `DOUBTFUL_DOCUMENT` |
| 42 | Trabajo | Factura sin proveedor asignado, sin correcciones y con todos los motivos respondidos | No se resuelve: el proveedor no está localizado; `IN_REVIEW` con `DOUBTFUL_DOCUMENT` |
| 43 | Trabajo | Proveedor asignado sin dirección de facturación activa (catálogo vacío), todos los motivos respondidos | No se resuelve; con correcciones propuestas, además `NO_SUPPLIER`; `IN_REVIEW` con `DOUBTFUL_DOCUMENT` |
| 44 | Trabajo | Factura Malpensa 2026/000012: cuatro «Cancellation Chg» de 87 € en la base «Escluso art.15» de 348,00, la revisión corrige las cuatro a `to = null` | Se valida y se aplica: las cuatro pierden el impuesto, el alojamiento se convierte al neto (vía 2a de BR-BPP-SUPPLIER-DOCUMENT-033, 79,09 €) y, con los motivos respondidos y proveedor localizado, la factura pasa a `EXTRACTED` |
| 45 | Trabajo | La corrección pone un porcentaje a una línea que no tenía fila de impuesto | Se crea la fila con ese porcentaje y sin `taxId` |
| 46 | Trabajo | La corrección cambia el porcentaje de una línea con fila de impuesto | La fila se actualiza con el porcentaje nuevo y `taxId` nulo; la instantánea y `replacedFields` lo reflejan |
| 47 | Trabajo | Una revisión que ya estaba guardada (no se pidió en esta pasada) | No se resuelve nada: el trabajo no llama al modelo y la dudosa vuelve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.ts` — decisión pura: campos de perfil y duda sin resolver; `doubtReview` solo con `review` nulo
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-decision.service.ts` — reúne perfil, instantánea, clasificación del documento e `isDoubtResolved`; la usan la rutina compartida y el trabajo
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt-reader.service.ts` — si el documento enlazado es `DOUBTFUL`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.ts` — la rutina compartida decide el paso 2 tras identificar
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts` — `process()`: comprobación y conciliación de la revisión, validación de las correcciones de IVA de línea, resolución de la duda (`outcomeOfAnswer`), escrituras y paso a `IN_REVIEW` o `EXTRACTED` con `isDoubtResolved` en una transacción; `obtainAnswer()`: recoge el lote o construye el contexto y envía, aplaza si el lote sigue pendiente y, sin la revisión pedida, descarta la referencia antes de fallar; `onWorkerFailed()`: `EXTENDING_FAILED`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts` — `main()`: tras reclamar la factura, si es dudosa sin resolver la mueve a `IN_REVIEW` con `DOUBTFUL_DOCUMENT` sin ejecutar comprobaciones ni la tabla de negocio
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts` — conciliación de lo leído con lo actual y lo extraído, también los valores de la revisión
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.ts` — `businessPartnerPortalValidateLineTaxCorrections`: validación todo o nada de las correcciones y qué escribir en cada posición
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.ts` — las cifras impresas salen de `supplier-document.ocrData`, estrechadas sin casts
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.ts` — `readLineTax`: catálogo del proveedor sin retenciones, cifras impresas, tolerancias de la sociedad e impuestos de cada posición
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt.types.ts` — los motivos `REASON_UNANSWERED` y `LINE_TAX_CORRECTION_REJECTED` y las causas de rechazo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.ts` — las tres columnas de importe de una línea, convertida o no
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.ts` — guarda la revisión (con `reasonAnswers` y `lineTaxCorrections`), la lectura y las peticiones hechas (`stepTwo.requested`) en `extractedData`, añade `REASON_UNANSWERED` y `LINE_TAX_CORRECTION_REJECTED` y actualiza la instantánea y `replacedFields` con el IVA y el importe de línea corregidos
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-job.types.ts` — lo que el lote lleva con el trabajo: la referencia y lo pedido al enviar
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts` — escribe valores, instantánea y traza con la `review` en la transacción del movimiento; `writeLineTax`: importes de la posición y alta, cambio o baja de su fila de impuesto con los servicios generados
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts` — la petición con `doubtReview` (tipo de línea, resumen impreso, catálogo solo con proveedor) y `step-two-v6`; esfuerzo `high` con revisión de duda y `low` solo con perfil
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-two-answer.types.ts` — el esquema del perfil (sin `review`) y el completo con `review`, `reasonAnswers` y `lineTaxCorrections` requeridos, con los valores de la revisión como textos planos
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.ts` — agrupa por número las listas planas de la revisión y mapea el texto vacío a nulo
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
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'ends in IN_REVIEW with DOUBTFUL_DOCUMENT, in the same move as the writes, when nothing resolves the doubt (no supplier located)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'reads the profile fields and the review in the one call it makes'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'does not call the model for a doubt already reviewed with no profile field, and still ends in review'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'fails, writing nothing, when a review was asked and the answer has none: the retry asks again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a doubtful invoice (the document was classified DOUBTFUL)' > 'drops the batch ref when the collected answer has no review although one was asked, so the retry asks again'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'a doubtful invoice nobody resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'never runs the business table: it moves to IN_REVIEW with DOUBTFUL_DOCUMENT, also after a manual entry to EXTRACTED'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:'a doubtful invoice nobody resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'goes on to the checks and the business table once the doubt is resolved'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a non-doubtful invoice' > 'keeps going to EXTRACTED with a discrepancy, whatever the field: the business table decides'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.spec.ts:'a failed enqueue' > 'adds the issues of a failed step 2, DOUBTFUL_DOCUMENT included for an unresolved doubtful invoice (BR-BPP-PURCHASE-INVOICE-HEADER-080)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-failure-issues.service.spec.ts`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'what earlier successful runs already asked' > 'does not ask an unchanged field again, and the invoice needs no step 2'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'what earlier successful runs already asked' > 'asks only the field added to the profile'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts:'what earlier successful runs already asked' > 'asks the fields of a different supplier profile: same code, another context'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the requests it records for the next run' > 'records nothing when the model was not called, so a failed run asks the same again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a batch' > 'records what the submit asked, not the profile as it is when the batch is collected'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a batch' > 'reconciles a field whose context changed while the batch waited, and records the request the batch made'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'a model failure' > 'propagates, writing nothing, so BullMQ retries it with backoff'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'onWorkerFailed' > 'a doubtful invoice (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'keeps DOUBTFUL_DOCUMENT next to EXTENDING_FAILED, so the review can be accepted'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'onWorkerFailed' > 'a doubtful invoice (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'adds it on an unrecoverable error too'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the value store rejected the custom values' > 'adds DOUBTFUL_DOCUMENT too when the invoice is doubtful and unresolved'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'values of the doubt review' > 'applies the review value when the profile asked the header field but answered null'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.spec.ts:'values of the doubt review' > 'applies the review value to a line the profile asked but answered null'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'moves to EXTRACTED with isDoubtResolved and no issue when every reason is answered and the corrections are applied (AC 7)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'writes the corrected tax and the repeated conversion in the transaction of the move, with the snapshot'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'resolves a doubt with a located supplier when the review proposes no correction'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'keeps the invoice in IN_REVIEW with the reason in view when a reason is not answered (AC 3)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'applies nothing and goes to review with the cause when a corrected tax is not in the catalog (AC 4, 5)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'applies no correction and does not resolve the doubt without a supplier (AC 6)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve the doubt without a supplier even when the review proposes nothing and answers everything (AC 6)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'keeps the correction of a person: the position was changed after step 1 (BR-BPP-PURCHASE-INVOICE-HEADER-081)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve the doubt when the review did not reconcile'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'the doubt is resolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve the doubt when a numeric value was not backed by its operation'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'applies it: the cancellations lose the tax and the conversion of the accommodation is repeated (path 2a)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'applies a correction to another percentage of the catalog'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'accepts a row base within the row tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'applies nothing and needs nothing when the review proposes no correction'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'has no supplier (no catalog)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'has no printed figures'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'has printed lines that are not the stored positions'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'corrects a position the invoice does not have'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'proposes a percentage that is not in the catalog'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'proposes 13.52 %, which no catalog has (AC 5)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'does not make the lines add up to the printed subtotal or total again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'leaves a row base outside the row tolerance of its printed summary row'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'leaves a rate of the lines that the printed summary does not have'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'does not add up base + tax to the printed total'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.spec.ts:'businessPartnerPortalAnthropicMapStepTwoAnswer' > 'doubt review' > 'maps an empty text of a review value to null: the model found nothing, nothing replaces'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'businessPartnerPortalAnthropicBuildStepTwoRequest' > 'doubt review' > 'says there are no catalog percentages when the catalog is empty, listing none'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'validates the lines without a correction with the rate they store, not the printed one'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'an invoice with a withholding (BR-BPP-PURCHASE-INVOICE-HEADER-074)' > 'subtracts a withholding printed positive'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'an invoice with a withholding (BR-BPP-PURCHASE-INVOICE-HEADER-074)' > 'subtracts a withholding printed negative'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'an invoice with a withholding (BR-BPP-PURCHASE-INVOICE-HEADER-074)' > 'subtracts the absolute amount of a withholding that has no base'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'an invoice with a withholding (BR-BPP-PURCHASE-INVOICE-HEADER-074)' > 'a credit note (negative bases)' > 'signs a tax printed as %s with its negative base'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'the set holds' > 'an invoice with a withholding (BR-BPP-PURCHASE-INVOICE-HEADER-074)' > 'a credit note (negative bases)' > 'signs a withholding printed as %s with its negative base'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'resolves when every term holds'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve without a review'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve when a reason is answered false'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve when a reason has no answer'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'reads the first answer of a repeated reasonIndex, like the record'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve when the correction set was not applied'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve without a line tax verdict'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve when an operation was invalid'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve when the model could not reconcile'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.spec.ts:'businessPartnerPortalIsDoubtResolved (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'does not resolve without a located supplier (no catalog)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'businessPartnerPortalDerivePurchaseInvoiceReview' > 'the doubt' > 'keeps the code of the reason as `reason` even when a figure carries that name'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'PurchaseInvoiceHeaderFormComponent' > 'read-only mode' > 'names the reason that stayed unanswered, not the code of the entry'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'would change a position whose tax a person already corrected'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'businessPartnerPortalValidateLineTaxCorrections' > 'one condition fails: nothing is applied' > 'would change a position whose amount a person already corrected'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'stores them in the review'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'adds a visible REASON_UNANSWERED for a reason answered false, with its explanation'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'treats a reason the model did not answer at all as unanswered, without explanation'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'adds no unanswered reason when every reason was answered'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'adds LINE_TAX_CORRECTION_REJECTED with the cause when the set was not applied'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'an applied set' > 'writes the new tax and amounts of the changed positions in the snapshot, and only those'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'an applied set' > 'records what it replaced as positions[N].taxes and positions[N].positionTotal'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the answers to the reasons and the line tax corrections (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'an applied set' > 'does not touch the snapshot positions when the set is empty'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'the line tax corrections of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'writes the converted amounts of a position through the generated update service, on the transaction'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'the line tax corrections of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'removes the tax rows of a line that must carry no tax'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'the line tax corrections of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'changes the percentage of the tax row and clears its taxId, so the tax validation matches it again'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'the line tax corrections of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'creates the tax row of a line that had none'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'the line tax corrections of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'writes them after the reconciliation of the positions and before the trace'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'the line tax corrections of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'writes nothing about taxes when no set was applied'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'charges the summary prints as exempt (Malpensa Gestioni 2026/000012, reduced)' > 'converts only the accommodation when the cancellations carry no percentage (path 2a)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.spec.ts:'rejects a review without the answers to the reasons or the line tax corrections'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'constrains the answer with the profile schema, which has no review: the full schema blows the grammar limit of the API'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'sends the schema with the review only when a doubt review is asked'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'keeps the review schema under the size of the last full schema the API compiled (step-two-v5)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.spec.ts:'maps an empty text of an action to null, the way the stored action says "none"'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.spec.ts:'keeps the reason the model gives when the review did not reconcile'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'gives the current tax rate of every position and says when it has none'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'gives the printed tax summary rows'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'lists the catalog percentages of the supplier country only when the invoice has a supplier'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'asks to answer every reason separately and to propose line tax corrections only with the catalog (BR-BPP-PURCHASE-INVOICE-HEADER-080)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'describes reasonAnswers and lineTaxCorrections in the schema, required in the review'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'line tax context of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'gives the printed summary and the catalog percentages of the supplier country, without withholdings'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'line tax context of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'gives the territorial selection of the supplier region'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'line tax context of the doubt review (BR-BPP-PURCHASE-INVOICE-HEADER-080)' > 'reads no supplier or catalog when no doubt review is asked'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — derogada por esta regla: conserva su contenido y cambia el final del paso 2: la revisión responde cada motivo y propone correcciones del IVA de línea que el código valida, y una factura dudosa puede salir a `EXTRACTED` con `isDoubtResolved` cuando el paso 2 resuelve la duda.
- **BR-BPP-PURCHASE-INVOICE-HEADER-061** — derogada antes por BR-BPP-PURCHASE-INVOICE-HEADER-070: el disparador por confianza desaparece y la duda se concilia en la misma llamada.
- **BR-BPP-PARTNER-EXTRACTION-FIELD-001** — perfil efectivo que lee la decisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-068** y **BR-BPP-PURCHASE-INVOICE-HEADER-069** — la instantánea que actualiza el paso 2 y la revisión y las lecturas que guarda.
- **BR-BPP-PURCHASE-INVOICE-HEADER-081** — el contrato de la revisión de la duda y la comprobación aritmética; su única excepción a que el paso 2 nunca crea ni borra filas es el alta y la baja de la fila de impuesto de una posición que esta regla valida y aplica. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-086**.
- **BR-BPP-PURCHASE-INVOICE-HEADER-073** — la previsualización muestra `REASON_UNANSWERED` y `LINE_TAX_CORRECTION_REJECTED` como avisos `DOUBT_REASON`. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-082**.
- **BR-BPP-PURCHASE-INVOICE-HEADER-079** — la validación fiscal de `PROCESSING` casa otra vez la fila de impuesto de línea con `taxId` nulo que escribe esta regla; y el catálogo del proveedor del que salen los porcentajes.
- **BR-BPP-SUPPLIER-DOCUMENT-033** y **BR-BPP-SUPPLIER-DOCUMENT-035** — la conversión a neto que se repite con los importes impresos y el tipo de línea por la naturaleza del cargo que lee el paso 1.
- **BR-BPP-PURCHASE-INVOICE-HEADER-072** — el final de la extracción que lleva la factura a `EXTENDING`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-075** — aceptar la revisión marca la duda resuelta; el paso 2 que la resuelve la marca igual.
- **BR-BPP-PURCHASE-INVOICE-HEADER-040** — la rutina compartida que decide el paso 2.
- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — la tabla de negocio lee `stepTwoDiscrepancies`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-056** — Reprocesar repite el paso 2 con `EXTENDING_FAILED`.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — la clasificación `DOUBTFUL` que marca la factura dudosa.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-082 — Sustituye a -073: la previsualización de la revisión devuelve un aviso `DOUBT_REASON` por cada motivo de duda guardado y un `DOUBT_ACTION` solo por cada acción del paso 2 que cambia un valor y cuyo campo ningún motivo `OPERATION_INVALID` rechazó, con `{ field, kind, from, to }`; un motivo sin resolver (`REASON_UNANSWERED`) no es un aviso propio: marca como `unanswered` el motivo al que apunta; es informativo

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `informational` |
| Origen     | Backlog T-427 (la pantalla de una factura dudosa mostraba una tarjeta por acción del paso 2, también las que solo confirman un valor, con su evidencia y la explicación del modelo, y una tarjeta por motivo sin resolver que repetía el motivo); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-073 |
| Trigger en | business-partner-portal/purchase-invoice-header (operaciones de previsualización de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-header (avisos de la previsualización; no escribe nada) |

### Enunciado

La previsualización de la revisión (la misma derivación de BR-BPP-PURCHASE-INVOICE-HEADER-018) devuelve, sin fila asociada, un aviso `DOUBT_REASON` por cada motivo de `extractedData.doubt.reasons`, con `detail { reason, ...cifras }` (`reason` es el código del motivo y las cifras las de BR-BPP-PURCHASE-INVOICE-HEADER-069; los operandos de `OPERATION_INVALID` viajan como textos), salvo los motivos `REASON_UNANSWERED` cuyo `reasonIndex` apunta a un motivo existente de esa misma lista (la posición en `doubt.reasons`, que es la lista que el paso 2 preguntó al modelo): no salen como aviso propio, y el aviso del motivo al que apuntan lleva `unanswered: true` en su `detail`. Un `REASON_UNANSWERED` cuyo índice no apunta a ningún motivo se conserva como su propio aviso `DOUBT_REASON`. Devuelve además un aviso `DOUBT_ACTION` por cada acción de `extractedData.doubt.review` que cambia un valor, con `detail { field, kind, from, to }` y nada más (ni evidencia, ni explicación, ni operación). Una acción no cambia un valor cuando su `kind` es `confirm` o cuando `from` y `to` son iguales tras `trim` (dos nulos cuentan como iguales); esas no salen. Las de `kind` `correct`, `discard` o `reclassify` con valores distintos salen, salvo la acción cuyo `field` es el `field` de un motivo `OPERATION_INVALID` de `doubt.reasons`: ese valor se rechazó, la factura conserva el anterior y el motivo ya lo explica en pantalla, así que no se muestra como un cambio. La revisión completa sigue en la traza `EXTRACTION_STEP_TWO_FIELDS_READ` (`detail.review`). Lee solo la instantánea, nunca la traza ni el documento, y sale igual después de aceptar la revisión. Una factura sin instantánea, o con una anterior a la duda, no lleva ninguno y la previsualización no falla. Los avisos son informativos: no impiden guardar, no mueven la factura y no cambian sus issues; los importes derivados no cambian (BR-BPP-PURCHASE-INVOICE-HEADER-018). La pantalla muestra cada motivo con su texto traducido (un `OPERATION_INVALID` se lee distinto según su `cause`, BR-BPP-PURCHASE-INVOICE-HEADER-071, y su operación se escribe con sus operandos y su resultado, `191,21 − 21,34 = 169,87`); dentro de la tarjeta de un motivo marcado `unanswered` añade la línea fija «La segunda lectura no lo resolvió»; y cada acción en una sola línea: la etiqueta traducida del campo (el código tal cual si no tiene etiqueta), el valor anterior y el nuevo (un valor nulo o vacío se escribe «—», en los dos lados). No aplica nada por sí sola.

### Casos exhaustivos

| # | Instantánea | Resultado |
| - | ----------- | --------- |
| 1 | `doubt.reasons` con uno o varios motivos | Un `DOUBT_REASON` por motivo, con su `reason` y sus cifras y sin fila |
| 2 | Un motivo `OPERATION_INVALID` con operandos 10 y 5 | `detail.operands` = `['10', '5']` |
| 3 | `doubt.review` con una acción `correct` de `300` a `261` | Un `DOUBT_ACTION` con `detail` exactamente `{ field, kind: 'correct', from: '300', to: '261' }` |
| 3b | Una acción `confirm`, aunque sus valores difieran | Ningún `DOUBT_ACTION` |
| 3c | Una acción `correct` con `from` igual a `to` tras `trim`, o con los dos nulos | Ningún `DOUBT_ACTION` |
| 3d | Una acción `discard` o `reclassify` con valores distintos | Un `DOUBT_ACTION` por acción |
| 3e | Una acción cuyo `field` es el de un motivo `OPERATION_INVALID` | Ningún `DOUBT_ACTION` para ella; una acción sobre otro campo sí sale |
| 3f | Una acción `discard` con `to` nulo, o con `from` nulo | La pantalla escribe «—» en el lado nulo («Subtotal: de 12 a —») |
| 4 | Sin motivos y sin revisión | Ningún aviso de duda; nunca `DOUBTFUL_FIELD` |
| 5 | Sin instantánea, o con una sin `doubt` | Ningún aviso de duda; la previsualización responde igual |
| 6 | Factura con la revisión ya aceptada | Los mismos avisos: salen de lo guardado |
| 7 | `REASON_UNANSWERED` con `reasonIndex` que apunta a un motivo existente | Ningún aviso propio; el `DOUBT_REASON` de ese motivo lleva `unanswered: true` |
| 8 | `REASON_UNANSWERED` con `reasonIndex` fuera de la lista | Se conserva como su propio `DOUBT_REASON`, sin `unanswered` en ningún otro |
| 9 | Un motivo marcado `unanswered` | La pantalla añade en su tarjeta la línea «La segunda lectura no lo resolvió» |
| 10 | Una acción sobre un campo sin etiqueta (una línea, una fila del desglose) | La pantalla escribe el código del campo tal cual |
| 11 | Cualquiera de los casos anteriores | Los totales y los demás avisos no cambian |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts` — `doubtWarnings()`: emite un `DOUBT_REASON` por motivo (plegando `REASON_UNANSWERED` en el motivo al que apunta) y un `DOUBT_ACTION` por acción que cambia un valor y cuyo campo no rechazó un `OPERATION_INVALID`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts` — `readDoubt()`: `extractedData.doubt` de la instantánea; vacío si no existe
- `backend/src/@api/business-partner-portal/purchase-invoice-header/graphql/business-partner-portal-purchase-invoice-header.graphql` — los códigos de aviso `DOUBT_REASON` y `DOUBT_ACTION`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.ts` — `doubtReasons` y `doubtActions`: una línea por acción («—» para un valor vacío) y la línea fija de un motivo sin resolver
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts` — `describeDoubtOperation()`: la operación de un valor rechazado como la lee el revisor; `fieldLabelKey()`: la clave de traducción de un código de campo

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'raises one DOUBT_REASON per reason, with its figures and no row'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'REASON_UNANSWERED' > 'marks the reason it points at as unanswered and raises no notice of its own'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'REASON_UNANSWERED' > 'keeps its own notice when its index points at no reason'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'DOUBT_ACTION' > 'raises one notice per changed value, with exactly the field, kind and both values'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'DOUBT_ACTION' > 'raises none for a confirm, even when its values differ'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'DOUBT_ACTION' > 'raises none when the values are equal once trimmed, null and null included'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'DOUBT_ACTION' > 'raises none for an action whose field a reason already rejected, and still one for another field'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'DOUBT_ACTION' > 'shows discard and reclassify actions that change the value'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'raises none for an invoice without doubt, and never the old DOUBTFUL_FIELD'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'the doubt' > 'leaves the totals as the lines and the breakdown give them (BR-BPP-PURCHASE-INVOICE-HEADER-018)'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'shows one line per step 2 action: the field label, the previous value and the new one'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'shows an em dash for a null new value'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'shows an em dash for a null previous value'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'shows the raw code of a field that has no label'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'shows a fixed line inside the card of a reason the second reading did not resolve'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-form.component.spec.ts:'writes a none operation of a rejected value with its operand and result'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'describeDoubtOperation'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'fieldLabelKey'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-073** — derogada por esta regla: la previsualización mostraba cada acción con su evidencia, su operación y la explicación del modelo, y cada motivo sin resolver como un aviso propio.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión que esta regla extiende con los avisos; sigue vigente.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — la instantánea de la que salen los avisos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-080** — el paso 2 que registra `REASON_UNANSWERED` con el `reasonIndex` de la lista de motivos que preguntó.
- **BR-BPP-PURCHASE-INVOICE-HEADER-081** — el contrato de las acciones (`kind`, `from`, `to`) que esta regla filtra. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-086**.

## BR-BPP-PURCHASE-INVOICE-HEADER-083 — Extiende -080: la petición del paso 2 da, por cada posición con descuento de línea, el precio unitario antes del descuento, el descuento y el total después de él; el prompt pasa a `step-two-v7`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-430 (una línea con cantidad 1, precio unitario 82,24 y total 67,24 llegaba al paso 2 sin su descuento de 15,00: las cifras no cuadraban y el modelo podía reescribir `unitPrice` o `positionTotal` y borrar el descuento); extiende BR-BPP-PURCHASE-INVOICE-HEADER-080 |
| Trigger en | business-partner-portal/purchase-invoice-header (construcción de la petición del paso 2) |
| Efecto en  | Petición del paso 2 al modelo (lista de posiciones y prompt de sistema); versión del prompt de cada lectura guardada |

### Enunciado

BR-BPP-PURCHASE-INVOICE-HEADER-080 fija qué recibe el modelo del paso 2 por cada posición: el porcentaje de impuesto que lleva y las demás cifras guardadas. Esta regla añade el descuento de línea que la posición guarda (BR-BPP-SUPPLIER-DOCUMENT-039: `unitPrice` bruto, antes del descuento y sin impuesto; `discountAmount` el descuento; `discountPercent` el porcentaje impreso, 0 si no hay; `positionTotal` neto). La petición lleva `discountAmount` y `discountPercent` de cada posición, leídos de la posición guardada. Una posición con `discountAmount` distinto de 0 se lista diciendo que su precio unitario es el anterior al descuento de línea y que su total es el posterior (`unit price 82.24 before a line discount of 15, total 67.24`, con `(10 %)` tras el importe cuando `discountPercent` no es 0). Una posición sin descuento se lista como antes, sin ninguna mención. El prompt de sistema añade que, en una posición listada, precio unitario x cantidad - descuento de línea = total, de modo que una línea con descuento no es un error que corregir. El esquema de la respuesta no cambia. El prompt pasa a `step-two-v7` (BR-BPP-PURCHASE-INVOICE-HEADER-069): desde esta regla es esa versión la que se registra en cada lectura, y el `step-two-v6` que cita BR-BPP-PURCHASE-INVOICE-HEADER-080 era la vigente cuando esa regla se escribió. Las posiciones guardadas antes de BR-BPP-SUPPLIER-DOCUMENT-039 tienen descuento 0 y se listan sin mención.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Posición con `discountAmount` 0 | Se lista como antes: cantidad, precio unitario, total, impuesto; sin mención al descuento |
| 2 | Posición con `discountAmount` distinto de 0 y `discountPercent` 0 | Se lista con `unit price U before a line discount of D, total T` |
| 3 | Posición con `discountAmount` distinto de 0 y `discountPercent` distinto de 0 | Igual que el caso 2, con `(P %)` tras el importe del descuento |
| 4 | Posición guardada antes de la regla de descuento | Descuento 0: caso 1 |
| 5 | Cualquier petición del paso 2, con o sin revisión de la duda | El prompt de sistema explica que precio unitario x cantidad - descuento = total; el esquema de la respuesta no cambia |
| 6 | Lectura del paso 2 guardada | Registra `step-two-v7` |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts` — `positionLine` lista el descuento y su porcentaje solo cuando hay descuento; el prompt de sistema explica la cuenta de la línea; `step-two-v7`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.ts` — `main` carga `discountAmount` y `discountPercent` de la posición guardada en la posición de la petición
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.types.ts` — la posición de la petición lleva `discountAmount` y `discountPercent`

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'writes the figures of an undiscounted position exactly as before'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'states that the unit price is before the line discount and the total after it (BR-BPP-PURCHASE-INVOICE-HEADER-083)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'adds the printed percentage of the line discount when there is one'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'tells the model that a discounted line is not an error (BR-BPP-PURCHASE-INVOICE-HEADER-083)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'doubt review' > 'pins the prompt version recorded in every step-two reading'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'carries the line discount a position stores, with its printed percentage (BR-BPP-PURCHASE-INVOICE-HEADER-083)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'lists the stored positions as locators, with their amounts as numbers'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-080** — la petición del paso 2 que esta regla extiende con el descuento de línea; su versión de prompt `step-two-v6` queda superada por `step-two-v7`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — la instantánea que guarda la versión del prompt de cada lectura.
- **BR-BPP-SUPPLIER-DOCUMENT-041** — el descuento de línea que la posición guarda y que esta regla da al modelo.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-084 — Extiende -018: el importe de cada línea de la revisión lo calcula el servidor desde cantidad, precio unitario y un único descuento (porcentaje o importe); una línea guardada que no cambia conserva sus importes y una petición con los dos descuentos, o con ninguno, se rechaza con 400

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-432 (en la pantalla de revisión solo se podía editar el importe de la línea: cantidad, precio unitario y descuento ni se editaban ni se guardaban, y la línea quedaba incoherente); extiende BR-BPP-PURCHASE-INVOICE-HEADER-018 |
| Trigger en | business-partner-portal/purchase-invoice-header (operaciones de previsualización y de guardado de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-position (`quantity`, `unitPrice`, `subtotal`, `discountPercent`, `discountAmount`, `positionTotal`) |

### Enunciado

BR-BPP-PURCHASE-INVOICE-HEADER-018 dice que el cliente envía «el importe de cada línea». Esta regla lo cambia para la línea: el cliente nunca envía `positionTotal`; envía `quantity`, `unitPrice` y exactamente uno de `discountPercent` y `discountAmount` (el que la persona escribió en último lugar; «sin descuento» es `discountPercent: 0`), y el servidor deriva el otro y el importe con una sola función que usan la previsualización y el guardado, así que lo previsualizado se guarda tal cual. Cada cifra se redondea a céntimos, mitad lejos de cero, con la misma función que BR-BPP-PURCHASE-INVOICE-HEADER-018 (la cantidad a 4 decimales y el porcentaje a 2, que son las escalas de sus columnas): `subtotal = redondear(cantidad × precio unitario)`; con porcentaje, `discountAmount = redondear(subtotal × porcentaje / 100)`; con importe, `discountPercent = subtotal = 0 ? 0 : redondear(importe / subtotal × 100)`; `positionTotal = redondear(subtotal − discountAmount)`. El impuesto de línea y la base del desglose de BR-BPP-PURCHASE-INVOICE-HEADER-018 se calculan sobre ese `positionTotal`. Una línea que ya existe y cuya cantidad, precio unitario y campo de descuento enviados (comparados una vez redondeados a la escala de su columna) son iguales a los guardados conserva sus `subtotal`, `discountPercent`, `discountAmount` y `positionTotal` guardados, sin recalcular: las líneas convertidas desde un precio con impuestos (BR-BPP-SUPPLIER-DOCUMENT-039) no cumplen `subtotal = cantidad × precio unitario` al céntimo, y recalcularlas cambiaría totales que nadie tocó; el invariante guardado `subtotal − discountAmount = positionTotal` de BR-BPP-SUPPLIER-DOCUMENT-039 se mantiene en ambos caminos. Una línea nueva (sin fila guardada) se calcula siempre. Una línea que envía los dos campos de descuento, o ninguno, se rechaza con un 400 visible (`business-partner-portal.error.purchaseInvoiceLineDiscountExactlyOne`), sin alternativa silenciosa y antes de escribir nada. El cliente envía solo la clave del descuento que escribió: la otra va ausente, nunca nula (el guardado valida un nulo presente contra un decimal no anulable y lo rechaza con un 400), y cantidad, precio unitario, porcentaje e importe salen ya redondeados a la escala de su columna, para que la previsualización y el guardado reciban los mismos valores.

La pantalla fija qué descuento cuenta como escrito. Una línea cargada empieza con el importe como descuento escrito cuando su `discountPercent` guardado es 0 y su `discountAmount` no es 0 (la extracción guarda así un descuento impreso solo como importe); en cualquier otro caso empieza con el porcentaje. Así, cambiar la cantidad o el precio de esa línea conserva su descuento en importe en vez de enviar un 0 %. Una línea añadida en la pantalla empieza con cantidad 1, precio unitario 0 y descuento 0 %.

Las columnas opcionales de la rejilla siguen al contenido: cantidad y precio unitario se muestran cuando alguna línea tiene cantidad distinta de 1 o algún descuento, y las de descuento cuando alguna línea tiene descuento. Un control de opciones permite mostrar u ocultar cada grupo sin guardar la elección; ninguno de los dos grupos se puede ocultar mientras alguna línea tenga descuento, y el de cantidad y precio unitario tampoco mientras alguna línea tenga una cantidad distinta de 1 (si se dan las dos causas, la pantalla da la razón del descuento). Un descuento vaciado en el campo cuenta como sin descuento.

Mientras las columnas de cantidad y precio unitario están ocultas, en edición el importe de la línea es un campo que la persona escribe, y lo escrito es el precio unitario de la línea con cantidad 1 y sin descuento: al escribir, la pantalla fija `quantity` = 1, `unitPrice` = lo escrito, `discountPercent` = 0, `discountAmount` = 0 y el descuento escrito = porcentaje, y el servidor calcula el `positionTotal` (igual al precio). El campo se enlaza al propio `unitPrice`, así que el importe que devuelve la previsualización no pisa lo que se está escribiendo. Con las columnas visibles el importe es solo texto, y en consulta siempre lo es. Como las columnas solo se pueden ocultar con todas las cantidades en 1 y sin descuento, si la persona escribe un descuento en una columna de descuento visible, el bloqueo del descuento vuelve a mostrar cantidad y precio unitario y el importe pasa a ser solo texto.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Línea nueva con cantidad 2, precio 50 y `discountPercent` 10 | `subtotal` 100, `discountAmount` 10, `positionTotal` 90; se crea con esas cifras |
| 2 | Línea con cantidad 2, precio 50 y `discountAmount` 12,50 | `subtotal` 100, `discountPercent` 12,5, `positionTotal` 87,50 |
| 3 | `discountAmount` con `subtotal` 0 (cantidad 0) | `discountPercent` 0 (no se divide por cero); `positionTotal` = −`discountAmount` |
| 4 | Línea guardada convertida desde un precio con impuestos: cantidad 3, precio 8,26, `subtotal` y `positionTotal` guardados 24,79, y el cliente reenvía lo mismo | Conserva 24,79 (recalcular daría 24,78); no se escribe ninguna columna de importe |
| 5 | Línea guardada y el cliente cambia la cantidad, el precio unitario o el campo de descuento | Se recalcula entera según el enunciado; se escriben solo las columnas que cambian de valor |
| 6 | Línea con importes negativos (abono) | Mismas fórmulas con redondeo mitad lejos de cero: −10,05 con un 10 % da `discountAmount` −1,01 y `positionTotal` −9,04 |
| 7 | Cantidad con más de 4 decimales, o precio o porcentaje con más de 2 | Se redondean a la escala de su columna antes de calcular |
| 8 | La línea envía `discountPercent` y `discountAmount` a la vez | 400 con `purchaseInvoiceLineDiscountExactlyOne`; no se escribe nada |
| 9 | La línea no envía ninguno de los dos (ausentes o nulos) | 400 igual que el caso 8; un `0` enviado cuenta como enviado |
| 10 | Previsualización y guardado del mismo payload | Mismas cifras por línea (`quantity`, `unitPrice`, `subtotal`, `discountPercent`, `discountAmount`, `positionTotal`), mismos impuestos, desglose y totales: la previsualización las devuelve y el guardado las escribe |
| 11 | El cliente envía `positionTotal` | No se acepta: el esquema de la entrada no lo declara |
| 12 | Línea cargada con `discountPercent` guardado 0 y `discountAmount` 5 (descuento impreso solo como importe), y la persona cambia la cantidad | El descuento escrito es el importe: se envía `discountAmount` 5 (sin `discountPercent`) y se conserva el descuento |
| 13 | Línea cargada con `discountPercent` guardado 10, o con descuento 0 y 0 | El descuento escrito es el porcentaje: se envía `discountPercent` |
| 14 | El cliente envía un descuento nulo explícito (por ejemplo `discountPercent: null` con `discountAmount` 5) | 400 del esquema de campos antes de la transacción; la clave que no se escribió va ausente |
| 15 | Línea añadida en la pantalla | Empieza con cantidad 1, precio unitario 0, descuento 0 % y descuento escrito = porcentaje |
| 16 | Ninguna línea tiene cantidad distinta de 1 ni descuento | Sin columnas de cantidad, precio unitario ni descuento, salvo que la persona las muestre desde el control de opciones |
| 17 | Alguna línea tiene cantidad distinta de 1, sin descuento | Se muestran cantidad y precio unitario; no las de descuento |
| 18 | Alguna línea tiene descuento (porcentaje o importe distinto de 0) | Se muestran las cuatro columnas y ninguno de los dos grupos se puede ocultar desde el control de opciones |
| 19 | La persona muestra u oculta un grupo desde el control de opciones | Solo afecta a la pantalla; la elección no se guarda |
| 20 | Cantidad con más de 4 decimales, o precio, porcentaje o importe con más de 2, escritos en la pantalla | Salen redondeados a la escala de su columna, y la previsualización y el guardado reciben el mismo valor |
| 21 | Alguna línea tiene cantidad distinta de 1, sin descuento | El control de cantidad y precio unitario queda desactivado, con la razón de la cantidad; no se pueden ocultar |
| 22 | Alguna línea tiene cantidad distinta de 1 y descuento | Ambos controles desactivados; la pantalla da la razón del descuento |
| 23 | En edición, con cantidad y precio unitario ocultos, la persona escribe 75,5 en el importe de una línea | La línea pasa a `quantity` 1, `unitPrice` 75,5, `discountPercent` 0, `discountAmount` 0 y descuento escrito = porcentaje; el servidor calcula `positionTotal` 75,5 |
| 24 | Con cantidad y precio unitario visibles | El importe de la línea es solo texto, como antes |
| 25 | En consulta | El importe es siempre texto |
| 26 | Con las columnas ocultas, la persona muestra las de descuento y escribe un descuento | Cantidad y precio unitario vuelven a mostrarse (bloqueo del descuento) y el importe pasa a ser solo texto |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.ts:64` — calcula las seis cifras de la línea, conserva las guardadas si no cambia nada y rechaza dos descuentos o ninguno
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-build-purchase-invoice-review-derive-input.function.ts:47` — única construcción de la entrada de la derivación: calcula cada línea con la fila guardada de su id
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts` — impuestos, desglose y subtotal sobre el `positionTotal` calculado, que devuelve con las demás cifras de la línea
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-build-purchase-invoice-review-write-plan.function.ts:100` — crea la línea con las cifras calculadas y actualiza solo las columnas de importe que cambian
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-review-context.service.ts:299` — carga las cinco columnas de importe de la línea guardada
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.ts:116` — el guardado escribe las cifras derivadas de cada línea
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:197` — descuento escrito con el que empieza una línea cargada
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:342` — qué envía la pantalla por línea: cantidad, precio y un solo descuento, redondeados y con la otra clave ausente
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:822` — línea añadida: cantidad 1, precio 0, descuento 0 %
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:1006` — columnas opcionales que necesita la factura
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.ts:834` — visibilidad de las columnas y control de opciones sin persistencia
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.ts:805` — bloqueo de la ocultación por cantidad distinta de 1 y razón que se muestra
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.ts:940` — el importe escrito es el precio unitario con cantidad 1 y sin descuento

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'derives the discount amount from a percent'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'derives the discount percent from an amount'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'answers a zero percent when the subtotal is zero, instead of dividing by it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'keeps a converted line that does not satisfy subtotal = quantity x unit price'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'a changed stored line is recomputed'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'exactly one discount field must be sent (BR-BPP-PURCHASE-INVOICE-HEADER-084)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-build-purchase-invoice-review-derive-input.function.spec.ts:'line amounts (BR-BPP-PURCHASE-INVOICE-HEADER-084)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-build-purchase-invoice-review-write-plan.function.spec.ts:'updates the amount columns of a stored line whose quantity, price or discount changed'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/preview/business-partner-portal-preview-purchase-invoice-header.handler.spec.ts:'computes the line amount from quantity, price and discount, and taxes the discounted amount (BR-BPP-PURCHASE-INVOICE-HEADER-084)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'rejects a line that sends both discount fields with 400 before the transaction opens (BR-BPP-PURCHASE-INVOICE-HEADER-084)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'accepts a line that carries only the discount amount through the field schema'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'rejects an explicit null discount on the line with 400: an absent key is the only way to not send it'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/business-partner-portal-save-purchase-invoice-header.handler.spec.ts:'does not rewrite the amounts of a stored line whose quantity, price and discount are the same'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'starts a line printed with an amount-only discount with the amount as the written figure'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'keeps the percent as the written figure when the stored percent is not 0'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'sends only the discount amount once the amount is the source'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'omits the discount key the person did not write from the preview payload too'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'rounds the sent figures to the scale of their column so preview and save agree'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'shows the quantity and unit price columns when a line has a quantity other than 1'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'disables the quantity and unit price toggle, with its own reason, while a line has a quantity other than 1'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'releases the quantity lock once every quantity is back to 1'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'shows only the discount reason when both locks apply'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'is an input bound to the unit price, and typing sets quantity 1, no discount, source percent'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'keeps what is typed when the preview writes the line amount back'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'stays read-only text while the quantity and unit price columns are visible'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'is text in view mode'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'becomes read-only again when a discount is typed in a visible discount column'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'disables both toggles, with the reason, while a line has a discount'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-085** — extiende esta regla: los importes de la línea se calculan a 4 decimales y no a céntimos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de los importes de la revisión que esta regla extiende: el importe de la línea deja de ser un dato del cliente y pasa a calcularse en el servidor.
- **BR-BPP-SUPPLIER-DOCUMENT-041** — el descuento de línea que la posición guarda y el invariante `subtotal − discountAmount = positionTotal`, que esta regla conserva.

---

---

## BR-BPP-PURCHASE-INVOICE-HEADER-085 — Extiende -011, -018, -074 y -084: la revisión (previsualización y guardado) calcula los valores de línea a 4 decimales y la cuota de línea a 4 decimales; la base de cada fila del desglose es la suma sin redondear de sus líneas redondeada una vez a céntimos, su cuota automática es esa suma × porcentaje / 100 redondeada a céntimos, el subtotal es la suma de los grupos por tipo cada uno redondeado una vez y el total es el subtotal más las cuotas del desglose con su signo

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-444 (la cuota de cada impuesto de línea se redondeaba línea a línea y la del desglose se calculaba sobre la base de cada tipo, de modo que la suma de las cuotas de línea de un tipo difería en céntimos de la cuota del desglose; guardar la revisión recalculaba línea a línea, así que cuadrar solo la extracción no bastaba; factura Barceló 4000079792, id 77c5e7e0-5e40-4bfa-a7e6-a790b91caed8); extiende BR-BPP-PURCHASE-INVOICE-HEADER-011, BR-BPP-PURCHASE-INVOICE-HEADER-018, BR-BPP-PURCHASE-INVOICE-HEADER-074 y BR-BPP-PURCHASE-INVOICE-HEADER-084 |
| Trigger en | business-partner-portal/purchase-invoice-header (operaciones de previsualización y de guardado de la revisión) |
| Efecto en  | business-partner-portal/purchase-invoice-position (`unitPrice`, `subtotal`, `discountAmount`, `positionTotal`), purchase-invoice-position-tax (`amount`), purchase-invoice-tax-breakdown (`base`, `amount`), purchase-invoice-header (`subtotal`, `taxAmount`, `totalAmount`) |

### Enunciado

(1) Valores de línea. La revisión trata los valores de una línea como datos de cálculo a 4 decimales, con la función de BR-BPP-PURCHASE-INVOICE-HEADER-084 y la escala de las columnas `numeric(12,4)`: el cliente envía y el servidor redondea `unitPrice` y `discountAmount` a 4 decimales, `discountPercent` a 2 y `quantity` a 4; `subtotal`, `discountAmount` derivado, `discountPercent` derivado y `positionTotal` se calculan con la misma fórmula de BR-BPP-PURCHASE-INVOICE-HEADER-084, pero cada cifra de dinero a 4 decimales en vez de a céntimos. Una línea guardada cuya cantidad, precio unitario y campo de descuento enviados, redondeados a esas escalas, son los guardados, conserva sus importes. La pantalla muestra los importes redondeados a céntimos, pero el valor que conserva y envía sigue con 4 decimales.

(2) Cuota de línea. La cuota de cada impuesto de línea es `positionTotal × redondear(porcentaje, 2) / 100` redondeada a 4 decimales (la misma fórmula del paso 1, BR-BPP-SUPPLIER-DOCUMENT-043); sustituye a «redondeada a céntimos» del caso 1 de BR-BPP-PURCHASE-INVOICE-HEADER-018.

(3) Desglose. La base de cada fila del desglose es la suma sin redondear (a 4 decimales) del `positionTotal` de las líneas del grupo, redondeada una sola vez a céntimos al salir; la cuota automática es `redondear(suma sin redondear × redondear(porcentaje, 2) / 100)` a céntimos, y no se calcula desde la base ya redondeada. La cuota manual y la de un suplido (`PASS_THROUGH`, igual a su base) no cambian.

(4) Subtotal y total. El subtotal de la cabecera es la suma de los grupos por tipo, cada grupo redondeado una sola vez a céntimos (`businessPartnerPortalGroupedLinesSubtotal`): así lo imprime la factura. La clave del grupo de una línea es el conjunto de sus impuestos ordinarios (`taxId`, o `UNMATCHED:<porcentaje>` sin impuesto del catálogo), ordenado; las retenciones (`WITHHOLDING`, `RENTAL_WITHHOLDING`) no entran en la clave, así que una línea con IVA y retención cuenta una sola vez, bajo su IVA; una línea con dos impuestos ordinarios forma su grupo propio; las líneas sin impuesto ordinario (ninguno, o solo retenciones) forman un grupo; una línea con un impuesto `PASS_THROUGH` queda fuera del subtotal. El total es el subtotal más las cuotas de las filas del desglose con su signo, como en BR-BPP-PURCHASE-INVOICE-HEADER-018.

(5) Validación de impuestos (los números de regla 2 y 3 son los de la función de validación, no los de este catálogo). La comprobación `LINES_VS_SUBTOTAL` de BR-BPP-PURCHASE-INVOICE-HEADER-074 (regla 3 de la función) usa la misma suma agrupada, y no la suma de líneas redondeadas una a una. La comprobación de la cuota de cada fila de BR-BPP-PURCHASE-INVOICE-HEADER-011 (regla 2 de la función) compara la base y la cuota de las filas de impuesto de línea a 4 decimales y las de las filas del desglose a céntimos, para no avisar de un descuadre que solo es el redondeo de una misma cifra.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Guardado de la revisión de Barceló 4000079792: líneas al 21 % con netos de 818,1818 y otros, y líneas al 10 % | Desglose 21 %: base 2345,45 y cuota 492,55; 10 %: base 3508,36 y cuota 350,84 |
| 2 | Barceló, subtotal y total | Subtotal 5853,81 (3508,36 + 2345,45; sumar todas las líneas de una vez y redondear daría 5853,82); cuota 843,39; total 6697,20, sin aviso `TOTAL_AMOUNT_MISMATCH` |
| 3 | Barceló, línea 990,00 con el 21 % incluido | `positionTotal` 818,1818 y cuota de línea 171,8182; la suma de las cuotas de línea de cada tipo, redondeada una vez, es la cuota de su fila del desglose |
| 4 | Guardar una revisión de Barceló sin editar nada | Los valores de línea llegan como se extrajeron (4 decimales) y el guardado deriva las mismas bases y cuotas que la extracción |
| 5 | Línea de 33,33 al 21 % | Cuota de línea 6,9993, no 7,00; el céntimo se decide al sumar las líneas |
| 6 | Línea guardada con precio unitario 8,2600 que el cliente reenvía igual, o con 8,2601 | Igual: conserva sus importes guardados; 8,2601 difiere después de los céntimos y la línea se recalcula (cantidad 3: `subtotal` y `positionTotal` 24,7803) |
| 7 | Se envían cantidad 1,00005, `unitPrice` 2,00005 y `discountPercent` 12,345 | Se redondean a 1,0001, 2,0001 y 12,35 (mitad lejos de cero, a la escala de su columna) |
| 8 | Línea con IVA 21 % y IRPF (retención) | Cuenta una sola vez en el subtotal, en el grupo del IVA (la retención no entra en la clave) |
| 9 | Línea con IVA 21 % y recargo de equivalencia | Forma su propio grupo, clave de los dos impuestos |
| 10 | Línea con un impuesto `PASS_THROUGH` (suplido) | Fuera del subtotal; su fila del desglose tiene cuota = base y suma al total |
| 11 | Líneas sin impuesto ordinario | Un solo grupo, redondeado una vez |
| 12 | Impuesto sin entrada del catálogo | La clave es `UNMATCHED:<porcentaje>`, como la de la fila del desglose |
| 13 | Sin líneas | Subtotal 0 |
| 14 | Línea al 21 % con la cuota guardada con 4 decimales (171,8182) | La comprobación de BR-BPP-PURCHASE-INVOICE-HEADER-011 compara a 4 decimales y no avisa por el redondeo; una diferencia real sigue avisando con `rowAmountTolerance` |
| 15 | Fila del desglose con base y cuota leídas a céntimos | La comprobación de BR-BPP-PURCHASE-INVOICE-HEADER-011 las compara a céntimos |
| 16 | Modo manual de la cuota del desglose | La cuota tecleada manda; la base sigue siendo la suma redondeada una vez |
| 17 | La pantalla muestra un precio unitario de 818,1818 | Se ve 818,18 en lectura, y el valor que se conserva y se reenvía sigue siendo 818,1818 |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.ts:70` — valores de línea a 4 decimales: `unitPrice` y `discountAmount` a 4, `discountPercent` a 2, `quantity` a 4
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.ts:270` — la derivación: cuota de línea (línea 298), base sin redondear del grupo (línea 322), cuota automática desde esa base (línea 352) y subtotal por grupos (línea 369)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.ts:15` — la cuota de línea a 4 decimales
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.ts:31` — la suma de los grupos por tipo, cada uno redondeado una vez
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:228` — la validación: la escala de la comprobación de la cuota de cada fila de la regla 011 por clase de fila (línea 301) y `LINES_VS_SUBTOTAL` de la regla 074 con la suma agrupada (línea 339)
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:350` — envía `unitPrice` y `discountAmount` a 4 decimales y `discountPercent` a 2
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.ts:477` — el campo del descuento en importe avanza de 0,0001 en 0,0001

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'Barcelo 2026/000031: 4-decimal lines, one rounding in the footer (BR-BPP-PURCHASE-INVOICE-HEADER-085)' > 'derives the breakdown base and amount of each rate as the invoice prints them'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'Barcelo 2026/000031: 4-decimal lines, one rounding in the footer (BR-BPP-PURCHASE-INVOICE-HEADER-085)' > 'keeps each line at 4 decimals and each line tax with its fraction of a cent'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'Barcelo 2026/000031: 4-decimal lines, one rounding in the footer (BR-BPP-PURCHASE-INVOICE-HEADER-085)' > 'sums the per-type groups, each rounded once: the subtotal and total the invoice prints'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'Barcelo 2026/000031: 4-decimal lines, one rounding in the footer (BR-BPP-PURCHASE-INVOICE-HEADER-085)' > 'raises no false mismatch for the 4-decimal line taxes'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-derive-purchase-invoice-review.function.spec.ts:'line taxes' > 'derives the amount as line amount x percentage at 4 decimals'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'rounds the amounts half away from zero to 4 decimals, not to cents (BR-BPP-PURCHASE-INVOICE-HEADER-085)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'rounds the sent quantity and unit price to 4 decimals and the percent to 2'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'keeps a stored line whose 4-decimal unit price is sent back unchanged'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-compute-purchase-invoice-line-amounts.function.spec.ts:'recomputes a line whose unit price differs from the stored one only after the cents'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.spec.ts:'adds the groups of each tax rounded once to cents: Barcelo prints 5853.81, not 5853.82'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.spec.ts:'counts a line with VAT and a withholding once, under its VAT'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.spec.ts:'treats a rental withholding like a withholding'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.spec.ts:'keeps the lines without any ordinary tax in one group of their own'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.spec.ts:'keys a line with two ordinary taxes by both, apart from the lines with only one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.spec.ts:'keys a tax without catalog entry by its percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.spec.ts:'leaves a line that carries a pass-through tax out of the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-grouped-lines-subtotal.function.spec.ts:'is 0 without lines'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'compares a position tax at the 4 decimals of a line value: no mismatch from two cent roundings (BR-BPP-PURCHASE-INVOICE-HEADER-085)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'adds the 4-decimal lines up and rounds their sum once, not line by line (BR-BPP-PURCHASE-INVOICE-HEADER-085)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:'compares the sum of the tax groups, each rounded once, with the subtotal (BR-BPP-PURCHASE-INVOICE-HEADER-085)'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts:'re-sends the 4-decimal unit price and discount amount of an unedited line untouched'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'holds a 4-decimal discount amount as typed and lets the input step by 0.0001'`
- `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.spec.ts:'shows a 4-decimal unit price rounded to cents in view mode while the value keeps 4'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — extendida: la cuota de la fila de un impuesto de línea se compara a 4 decimales y la de una fila del desglose a céntimos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — extendida: `LINES_VS_SUBTOTAL` suma los grupos por tipo, cada uno redondeado una vez.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — extendida: la cuota de línea se calcula a 4 decimales, la base del desglose se redondea una vez a céntimos desde la suma sin redondear y el subtotal suma los grupos por tipo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-084** — extendida: los importes de la línea se calculan a 4 decimales y no a céntimos.
- **BR-BPP-SUPPLIER-DOCUMENT-043** — la extracción guarda los valores de línea con la misma escala y la misma fórmula de cuota.

## BR-BPP-PURCHASE-INVOICE-HEADER-086 — Sustituye a -081 y extiende -080 y -083: la revisión de la duda del paso 2 puede proponer quitar filas del desglose que no son un impuesto (`removedTaxBreakdowns`) y el código las borra, en la base y en `extractedData.taxBreakdowns`, solo si sin ellas las filas restantes cuadran con el subtotal y el total dentro de la tolerancia, todo o nada; el prompt pasa a `step-two-v8`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-449 (factura ade28b78-d250-4ce9-b85b-0b409aa2eed7: la primera lectura tomó la línea impresa «Non Hotel Sup -626.80 -626.80» como fila 3 del desglose y la revisión solo pudo corregirla a base 0, dejando una fila sin impuesto, porcentaje ni etiqueta en la tabla); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-081 y extiende BR-BPP-PURCHASE-INVOICE-HEADER-080 y BR-BPP-PURCHASE-INVOICE-HEADER-083 |
| Trigger en | business-partner-portal/purchase-invoice-header (trabajo del paso 2, BR-BPP-PURCHASE-INVOICE-HEADER-080) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData.doubt`, `extractedData.taxBreakdowns`, valores que sustituye); business-partner-portal/purchase-invoice-position y purchase-invoice-tax-breakdown (valores que sustituye y baja de filas); business-partner-portal/purchase-invoice-position-tax (alta o baja de la fila de una posición, solo por una corrección del IVA de línea); business-partner-portal/purchase-invoice-trace (`EXTRACTION_STEP_TWO_FIELDS_READ`); petición del paso 2 (prompt y esquema, versión `step-two-v8`) |

### Enunciado

La revisión que el modelo hace de una factura dudosa (BR-BPP-PURCHASE-INVOICE-HEADER-080) responde `fields` (los valores tras la revisión: `header`, `lines` por `positionNumber` y `taxBreakdowns` por `breakdownNumber`, solo de campos y filas que existen); una acción nombra un campo de cabecera por su código, un campo de línea como `lines[N].código` (N es el `positionNumber`) y un campo de una fila del desglose como `taxBreakdowns[N].código`, `actions`, `reconciled` y `humanReviewReason`. Cada acción es `{ field, kind, from, to, evidence, explanation, operation }`: `kind` es `confirm`, `correct`, `discard` o `reclassify`; `evidence` es una lista de fragmentos literales del documento, uno por elemento; y `operation` es `{ operands, operator, result }` con `operator` `add` (los operandos suman el resultado), `subtract` (el primer operando menos el resto da el resultado) o `none` (la cifra copiada tal como está impresa: un único operando igual al resultado). El código comprueba una sola cosa, la aritmética, con tolerancia de medio céntimo (0,005): `add` y `subtract` se cumplen cuando `operator(operands) = result`, y `none` solo con exactamente UN operando igual a `result`. Un valor NUMÉRICO de `fields` (de cabecera, de línea o de una fila del desglose) se aplica solo si se cumplen las tres cosas: una acción nombra ese campo, la operación de esa acción se cumple y el valor es el `result` de esa operación. Si varias acciones nombran el mismo campo, una operación `add` o `subtract` falsa en cualquiera de ellas rechaza el campo, y si no es la ÚLTIMA acción que lo nombra la que lo respalda (su operación se cumple y su resultado es el valor). Si no se cumplen, el valor de ese campo no se aplica (se quita de `fields`, también el de una línea o el de una fila del desglose) y tampoco se aplica la respuesta del perfil para ese mismo campo, de cabecera o de línea, y la revisión queda con un motivo `OPERATION_INVALID { cause, field, operands, operator, result, value }` (BR-BPP-PURCHASE-INVOICE-HEADER-069): `cause` es `OPERATION_FALSE` (la operación no se cumple), `VALUE_NOT_RESULT` (se cumple, pero su resultado es otro número que el valor escrito) o `NO_OPERATION` (ninguna acción nombra el campo; `operands` va vacío y `operator` y `result` nulos). Los valores que no son numéricos (texto, fecha) no necesitan operación: solo los rechaza una operación `add` o `subtract` falsa sobre su campo, y un `none` no se comprueba. La acción se conserva en el historial. Las evidencias no se verifican en código: las ve la persona junto al documento (BR-BPP-PURCHASE-INVOICE-HEADER-073). Los valores que pasan la comprobación se concilian como los de BR-BPP-PURCHASE-INVOICE-HEADER-080. La numeración 1..N de las filas es la de antes de borrar ninguna. Los valores de las filas del desglose se aplican solo a las filas que existen, identificadas por `breakdownNumber` (1 en adelante, en el orden en que están guardadas), y solo en `base`, `amount` y `percentage`; una acción nombra el campo de una fila como `taxBreakdowns[N].base`, y una respuesta para una fila que no existe se lista en `droppedTaxBreakdowns` de la traza y no se aplica (igual que `droppedLines` para una línea). El paso 2 nunca crea posiciones ni filas del desglose y nunca borra posiciones; solo borra una fila del desglose cuando la revisión la lista en `removedTaxBreakdowns` y el código acepta el conjunto según el párrafo siguiente, y solo crea o borra la fila de impuesto (`purchase-invoice-position-tax`) de una posición cuando una corrección del IVA de línea se valida y se aplica según BR-BPP-PURCHASE-INVOICE-HEADER-080 (un porcentaje nuevo en una línea sin fila la crea, y que la línea no lleve impuesto borra la suya); un descarte o una reclasificación que necesitaría una fila nueva queda solo como acción. `removedTaxBreakdowns` es una lista de `{ breakdownNumber, evidence }` (`evidence` es un texto con los fragmentos literales impresos) que el modelo rellena con las filas del desglose de la primera lectura que no son un impuesto (por ejemplo una línea impresa que solo repite descuentos o importes que ya están dentro de la base de otras filas), en lugar de corregirlas a cero; la lista vacía no hace nada. El código valida el conjunto entero y lo aplica todo o nada: (0) la factura tiene tantas filas del desglose guardadas como leyó el paso 1 (si no, una persona añadió o borró filas y la numeración del modelo, la de la primera lectura, ya no coincide con la de las filas guardadas), (1) todo `breakdownNumber` existe, (2) ninguna fila señalada lleva una corrección humana (su base, cuota o porcentaje guardados difieren de los que leyó el paso 1) ni la añadió una persona (no tiene fila equivalente en el paso 1) y (3) sin esas filas, con los valores que la revisión deja en las restantes, la suma de las bases de las filas restantes iguala el subtotal de la cabecera y el subtotal más las cuotas, tal como están leídas, de las filas restantes iguala el total, ambas dentro de `totalAmountTolerance` de la sociedad, y con una base o una cuota nula contando como 0. Esta comprobación NO es la aritmética de BR-BPP-PURCHASE-INVOICE-HEADER-074 (regla 3): no distingue el signo ni las retenciones ni los suplidos, de modo que una factura cuyas filas restantes incluyan una retención, un recargo de equivalencia o un suplido no cuadra por esta vía, se rechaza con `TOTALS_MISMATCH` y va a revisión. Si se cumple, en la misma transacción que el resto de escrituras del paso 2 se borra cada fila de `purchase-invoice-tax-breakdown` por su id, se quita de `extractedData.taxBreakdowns` por su número y la traza `EXTRACTION_STEP_TWO_FIELDS_READ` la lista en `removedTaxBreakdowns` con los valores que tenía y su evidencia; si no, no se borra ninguna y la revisión queda con un motivo `TAX_BREAKDOWN_REMOVAL_REJECTED { cause, detail }` (BR-BPP-PURCHASE-INVOICE-HEADER-069) con `cause` `UNKNOWN_BREAKDOWN`, `HUMAN_CORRECTION` (también cuando el número de filas guardadas difiere del que leyó el paso 1) o `TOTALS_MISMATCH`, y la duda no se resuelve (BR-BPP-PURCHASE-INVOICE-HEADER-080). Una fila señalada no recibe antes su valor corregido: se borra. Toda acción queda en `extractedData.doubt.review` y en la traza `EXTRACTION_STEP_TWO_FIELDS_READ` (con las rechazadas), que además lleva `taxBreakdowns` y `droppedTaxBreakdowns`.

El prompt de sistema de la revisión pasa a `step-two-v8` y el esquema de la respuesta lleva `removedTaxBreakdowns` obligatorio en `review` (lista de `{ breakdownNumber, evidence }`). Una respuesta sin `removedTaxBreakdowns` (un lote pedido con `step-two-v7` y recogido después del despliegue) se lee como lista vacía; cualquier otro valor que no sea una lista es una respuesta con forma incorrecta. El prompt dice que nunca se añade ni se quita una posición y nunca se añade una fila, que una fila de la primera lectura que no es un impuesto se lista en `removedTaxBreakdowns` con su evidencia en lugar de corregirla a cero, que nunca se lista una fila que sea un impuesto real, y que el código valida el conjunto contra los totales y lo aplica todo o nada. Cada lectura guardada registra `step-two-v8` (BR-BPP-PURCHASE-INVOICE-HEADER-069 y -083).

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
| 11 | Un descarte o una reclasificación que necesita una fila nueva | Solo queda la acción; no se crea ninguna posición ni fila del desglose |
| 12 | Acción con una operación falsa sobre `lines[2].positionTotal` | El valor de esa línea no se aplica; motivo `OPERATION_INVALID` con ese `field`; las demás líneas no cambian |
| 13 | Acción con una operación falsa sobre un campo que el perfil también pide, de cabecera o de línea | Tampoco se aplica la respuesta del perfil para ese campo |
| 14 | Acción con una operación verdadera sobre `lines[1].positionTotal` | El valor de la línea se concilia como el de cualquier otro campo |
| 15 | Una corrección del IVA de línea validada y aplicada según BR-BPP-PURCHASE-INVOICE-HEADER-080 que pone un porcentaje a una línea sin fila de impuesto, o que la deja sin impuesto | Se crea la fila de impuesto de esa posición, o se borra la suya; es la única creación de filas del paso 2 |
| 16 | Una corrección del IVA de línea que se rechaza | No se crea ni se borra ninguna fila |
| 17 | Una corrección del IVA de línea que cambia una posición | Nunca crea ni borra una posición ni una fila del desglose |
| 18 | Factura ade28b78: filas 10 % (base 3508,36, cuota 350,84), 21 % (2345,45, 492,55) y una tercera sin porcentaje (base -626,80); subtotal 5853,81 y total 6697,20; la revisión lista la fila 3 con evidencia «Non Hotel Sup -626.80 -626.80» | Se acepta: 3508,36 + 2345,45 = 5853,81 y 5853,81 + 350,84 + 492,55 = 6697,20; se borra la fila 3 de la tabla y de `extractedData.taxBreakdowns`, que queda con dos filas; la traza la lista en `removedTaxBreakdowns` |
| 19 | La revisión lista la fila 2 (un impuesto real) de esa misma factura | Se rechaza: sin ella las bases suman 2881,56 y el subtotal es 5853,81; no se borra ninguna fila; motivo `TAX_BREAKDOWN_REMOVAL_REJECTED` con `cause = TOTALS_MISMATCH`; la factura queda en `IN_REVIEW` |
| 20 | Las bases cuadran con el subtotal pero el subtotal más las cuotas restantes no es el total, fuera de la tolerancia | Se rechaza todo el conjunto con `cause = TOTALS_MISMATCH` |
| 21 | La revisión lista la fila 3 y la fila 9, y la factura tiene tres filas | Se rechaza todo el conjunto, también la fila 3, con `cause = UNKNOWN_BREAKDOWN`; no se borra ninguna |
| 22 | La fila señalada la corrigió una persona después del paso 1 | Se rechaza todo el conjunto con `cause = HUMAN_CORRECTION`; se conserva la fila |
| 23 | La diferencia con el subtotal o con el total es igual a la tolerancia de la sociedad, o mayor | Igual a la tolerancia se acepta; mayor se rechaza |
| 24 | La revisión corrige la base de la fila 1 y lista la fila 3 | Los totales se calculan con la base corregida de la fila 1 que la revisión deja, no con la guardada antes |
| 25 | La revisión lista la misma fila dos veces | Cuenta una vez |
| 26 | `removedTaxBreakdowns` vacía | No hace nada y no comprueba los totales |
| 27 | La revisión también da un valor corregido para la fila que lista | No se escribe ese valor: la fila se borra |
| 28 | Rechazo del conjunto de filas a quitar | La duda no se resuelve (BR-BPP-PURCHASE-INVOICE-HEADER-080): la factura termina en `IN_REVIEW` con `DOUBTFUL_DOCUMENT` y el motivo a la vista |
| 29 | La fila señalada no tiene fila equivalente en el paso 1 (la añadió una persona) | Se rechaza todo el conjunto con `cause = HUMAN_CORRECTION`; se conserva la fila |
| 30 | El número de filas del desglose guardadas difiere del que leyó el paso 1 (una persona añadió o borró filas antes de que el paso 2 volviera a ejecutarse) | Se rechaza todo el conjunto con `cause = HUMAN_CORRECTION`, aunque la fila señalada esté intacta y los totales cuadrasen; no se borra ninguna |
| 31 | Las filas restantes incluyen una retención, un recargo de equivalencia o un suplido, de modo que la suma de sus cuotas leídas no da el total aunque la factura sea válida según BR-BPP-PURCHASE-INVOICE-HEADER-074 | Se rechaza todo el conjunto con `cause = TOTALS_MISMATCH` y la factura va a revisión |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-tax-breakdown-removals.function.ts` — `businessPartnerPortalValidateTaxBreakdownRemovals()`: la validación todo o nada del conjunto contra el subtotal, el total y la tolerancia (sin la aritmética de BR-BPP-PURCHASE-INVOICE-HEADER-074)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-doubt.types.ts` — `BusinessPartnerPortalRemovedTaxBreakdown`, el motivo `TAX_BREAKDOWN_REMOVAL_REJECTED` y sus causas
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts` — `validateTaxBreakdownRemoval()` tras la conciliación, con la numeración 1..N intacta, y `taxBreakdownRemovalsOf()` que resuelve el id de cada fila aceptada
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts` — borra las filas aceptadas por id en la misma transacción, sin actualizarlas antes, y las lista en la traza
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.ts` — quita las filas aceptadas de `extractedData.taxBreakdowns`, guarda `removedTaxBreakdowns` en `doubt.review` y añade el motivo del rechazo
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-is-doubt-resolved.function.ts` — un rechazo de la baja de filas impide resolver la duda
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-two-answer.types.ts` — `removedTaxBreakdowns` en el esquema de la respuesta
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.ts` — estrecha `removedTaxBreakdowns` con guardas
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts` — el prompt `step-two-v8` con la instrucción de `removedTaxBreakdowns`

Las demás piezas (comprobación aritmética, conciliación de filas, corrección del IVA de línea) son las de BR-BPP-PURCHASE-INVOICE-HEADER-081, que esta regla restablece con la excepción nueva.

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-tax-breakdown-removals.function.spec.ts:'businessPartnerPortalValidateTaxBreakdownRemovals (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'accepts the ade28b78 case: without row 3 the bases and the amounts match the header'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-tax-breakdown-removals.function.spec.ts:'businessPartnerPortalValidateTaxBreakdownRemovals (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'rejects the whole set when the remaining bases do not add up to the subtotal'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-tax-breakdown-removals.function.spec.ts:'businessPartnerPortalValidateTaxBreakdownRemovals (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'rejects a row number the invoice does not have'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-tax-breakdown-removals.function.spec.ts:'businessPartnerPortalValidateTaxBreakdownRemovals (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'rejects the set when a targeted row carries a human correction'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'tax breakdown rows that are not a tax (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'removes the accepted row from the database write and from the snapshot, and resolves the doubt'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'tax breakdown rows that are not a tax (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'rejects the whole set when the remaining rows do not match the totals, removing nothing'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-two-answer.function.spec.ts:'businessPartnerPortalAnthropicMapStepTwoAnswer' > 'doubt review' > 'reads an absent removedTaxBreakdowns as none: a step-two-v7 batch collected after the deploy'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'tax breakdown rows that are not a tax (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'keeps a row a person added: a targeted row with no step 1 counterpart is a human correction'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'tax breakdown rows that are not a tax (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'rejects the set when a person added a row, as the numbering no longer matches step 1'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'tax breakdown rows that are not a tax (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'validates with the values the review corrects in the remaining rows'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'the tax breakdown rows the doubt review removed (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'deletes each accepted row by its id through the generated service, on the transaction'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'the tax breakdown removals (BR-BPP-PURCHASE-INVOICE-HEADER-086)' > 'takes an accepted row out of the snapshot and keeps the other rows in order'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'doubt review' > 'lets the review list a row that is not a tax instead of correcting it to zero (BR-BPP-PURCHASE-INVOICE-HEADER-086)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'doubt review' > 'pins the prompt version recorded in every step-two reading'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-081** — derogada por esta regla: conserva todo su contenido y acota «nunca crea ni borra filas del desglose» con la baja validada de filas que no son un impuesto.
- **BR-BPP-PURCHASE-INVOICE-HEADER-080** — extendida: el paso 2 que pide y aplica la revisión; la baja de filas es otro conjunto que el código valida y aplica todo o nada, y su rechazo impide resolver la duda.
- **BR-BPP-PURCHASE-INVOICE-HEADER-083** — extendida: su prompt `step-two-v7` queda superado por `step-two-v8`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — la validación del total de la factura, con signo, retenciones y suplidos: la baja NO la aplica, comprueba una condición más simple (bases restantes = subtotal y subtotal + cuotas leídas restantes = total).
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — `doubt.review.removedTaxBreakdowns`, el motivo `TAX_BREAKDOWN_REMOVAL_REJECTED` y la versión del prompt de cada lectura.
- **BR-BPP-PURCHASE-INVOICE-HEADER-082** — la previsualización no cambia: la baja de filas no genera un `DOUBT_ACTION`.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-087 — La tabla de negocio publica un campo por cada campo personalizado activo de cabecera (`CF_<clave>`) y de línea (`LINE_CF_<clave>`) y un campo `DISCREPANCY_*` por cada campo del diccionario; el vocabulario se fija al arrancar

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | retro-documentada desde código existente; cubre la parte de BR-BPP-PURCHASE-INVOICE-HEADER-034 que su derogación (2026-10-24) no pasó a ninguna sucesora |
| Trigger en | business-partner-portal/purchase-invoice-header (registro de la entidad factura en el motor de reglas, al arrancar) |
| Efecto en  | automation/rules-engine (vocabulario de campos de la tabla de negocio) |

### Enunciado

Al arrancar, el backend lee una vez las definiciones activas de campos personalizados de la cabecera y de la línea de la factura y publica en la tabla de negocio, en este orden: un campo `CF_<clave>` por cada definición de cabecera, un campo `LINE_CF_<clave>` por cada definición de línea y un campo `DISCREPANCY_*` por cada campo del diccionario de extracción. La clave entra tal cual, sin pasar a mayúsculas, de modo que dos claves que solo difieren en mayúsculas son dos campos distintos; ningún campo lleva el id de la definición. El tipo del campo sigue al de la definición: TEXT y DATE se publican como `TEXT`, NUMBER como `NUMBER`, BOOLEAN como `BOOLEAN` y SELECT como `OPTIONS` con las opciones activas de la definición; MULTISELECT y ENCRYPTED no tienen campo de valor, aunque sí su campo de discrepancia. Un campo de cabecera lee el valor guardado de la factura; uno de línea es una lista con un valor por posición, en orden de `positionNumber`, `null` en la posición sin valor. Un SELECT devuelve el código de la opción guardada, o `null` si esa opción ya no está activa. Cada campo `DISCREPANCY_*` es `BOOLEAN` sin opciones: el de una fila FIXED del diccionario lleva su código en mayúsculas con `_` (`DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `DISCREPANCY_LINE_QUANTITY`) y el de una definición CUSTOM su clave tal cual (`DISCREPANCY_CF_<clave>`, `DISCREPANCY_LINE_CF_<clave>`); qué valor lee lo fija BR-BPP-PURCHASE-INVOICE-HEADER-048. Una definición creada, desactivada o cambiada después del arranque no cambia el vocabulario hasta el siguiente reinicio del backend.

### Casos exhaustivos

| # | Definición o fila del diccionario | Campo de valor | Campo de discrepancia |
| - | --------------------------------- | -------------- | --------------------- |
| 1 | Cabecera TEXT o DATE, clave `ref` | `CF_ref`, `TEXT` | `DISCREPANCY_CF_ref`, `BOOLEAN` |
| 2 | Cabecera NUMBER | `CF_<clave>`, `NUMBER` (`100.00` vale `100`) | `DISCREPANCY_CF_<clave>` |
| 3 | Cabecera BOOLEAN | `CF_<clave>`, `BOOLEAN`, sin opciones | `DISCREPANCY_CF_<clave>` |
| 4 | Cabecera SELECT | `CF_<clave>`, `OPTIONS` con las opciones activas; devuelve el código de la opción guardada, `null` si ya no está activa | `DISCREPANCY_CF_<clave>` |
| 5 | Cabecera MULTISELECT o ENCRYPTED | Ninguno | `DISCREPANCY_CF_<clave>` |
| 6 | Línea, cualquier tipo publicado | `LINE_CF_<clave>`, una lista con un valor por posición en orden de `positionNumber` | `DISCREPANCY_LINE_CF_<clave>`, de línea |
| 7 | Línea, factura sin posiciones | Lista vacía | Lista vacía |
| 8 | Claves `Locator` y `locator` | Dos campos distintos | Dos campos distintos |
| 9 | Fila FIXED de cabecera `supplierInvoiceNumber` | — | `DISCREPANCY_SUPPLIER_INVOICE_NUMBER` |
| 10 | Fila FIXED de línea `quantity` | — | `DISCREPANCY_LINE_QUANTITY`, de línea |
| 11 | Ninguna definición activa | Ninguno | Solo los de las filas FIXED |
| 12 | Definición creada o desactivada con el backend arrancado | Sin cambio hasta reiniciar | Sin cambio hasta reiniciar |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:102` — `onApplicationBootstrap`: lee una vez las definiciones activas de cabecera y de línea y registra la entidad
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:78` — `fields`: valores de cabecera, valores de línea y discrepancias, en ese orden
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:97` — `headerValueField`; `lineValueField` en l.117
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:158` — `valueField`: el tipo del campo según el de la definición
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts:245` — `discrepancyFields`: un campo por fila FIXED y por definición activa
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.ts:20` — código `CF_<clave>` / `LINE_CF_<clave>`; el de discrepancia en l.35

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'the declared vocabulary' > 'declares CF_<key>, LINE_CF_<key> and 23 discrepancy fields for 21 FIXED rows, one header and one line definition'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'the declared vocabulary' > 'orders the fields: header values, line values, then discrepancies'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'the declared vocabulary' > 'declares the 21 FIXED discrepancies and nothing else without definitions'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'the declared vocabulary' > 'never names a field after a definition id'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'the declared vocabulary' > 'keeps keys that differ only in case as distinct fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'the declared vocabulary' > 'declares a BOOLEAN custom field, header and line, without options and keeps DATE as TEXT'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'the declared vocabulary' > 'registers no value field for a %s definition but keeps its discrepancy fields'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'header custom value resolvers' > 'resolves a NUMBER as a number'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'header custom value resolvers' > 'SELECT' > 'resolves null when the stored option is no longer active'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'line custom value resolvers' > 'resolves one value per position in order, null for a position without value'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts:'line custom value resolvers' > 'resolves an empty list for an invoice without positions'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:'dictionary-derived fields' > 'reads the active definitions of the HEADER and of the POSITION entity types once each at bootstrap'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — qué valor lee cada campo `DISCREPANCY_*`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-088** — cuándo se evalúa la tabla de negocio y qué acciones ofrece.
- **BR-BPP-EXTRACTION-FIELD-001** — el diccionario: campos fijos sembrados y campos personalizados activos.
- **BR-BPP-PURCHASE-INVOICE-HEADER-034** — derogada; esta regla recoge su parte sobre los campos publicados.

---

---

## BR-BPP-PURCHASE-INVOICE-HEADER-088 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-049: la tabla de negocio solo se evalúa en `PROCESSING` sin issues, ofrece `REVIEW`, `HOLD`, `APPROVE`, `DELETE` y `FORWARD_PDF`, no ofrece `MOVE_TO_STATE` ni `STATE`, y un `APPROVE` recogido en el mismo paso que un `HOLD` o un `REVIEW` se excluye

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-12-13-separate-rules-engine-evaluation-from-effects/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md (Backlog T-493); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-049 |
| Trigger en | business-partner-portal/purchase-invoice-header (`PROCESSING` sin issues) |
| Efecto en | automation/rules-engine (vocabulario de la entidad factura y exclusión declarada de `APPROVE`); business-partner-portal/purchase-invoice-header (`stateId`, `issues`); business-partner-portal/purchase-invoice-trace (acción excluida) |

### Enunciado

Sucesora de **BR-BPP-PURCHASE-INVOICE-HEADER-049**. La tabla de negocio se evalúa solo en `PROCESSING` y solo cuando la factura no tiene issues (sin contar `RULE_REVIEW`, que se quita antes de evaluar); es lo último del proceso. Ofrece las acciones `DELETE`, `APPROVE`, `HOLD`, `REVIEW` y `FORWARD_PDF`, sin enlace a la máquina de estados, así que no ofrece `MOVE_TO_STATE` ni el campo `STATE`; las reglas guardadas con ellos se purgaron con una migración. `HOLD` y `REVIEW` mueven por aristas automáticas desde el estado guardado y escriben el issue en el mismo punto de guardado; las acciones leen el estado guardado, así que cada una ve lo que escribió la anterior, mientras que las condiciones de la tabla ven los valores congelados al empezar el paso (BR-AUTOMATION-RULES-ENGINE-032). Si ninguna regla mueve la factura, se queda en `PROCESSING`.

Lo que cambia respecto de -049: `APPROVE` declara que lo excluyen `HOLD` y `REVIEW` (BR-AUTOMATION-RULES-ENGINE-033), así que un `APPROVE` recogido en el mismo paso que un `HOLD` o un `REVIEW` no se ejecuta, sea cual sea el orden de sus reglas y el resultado de la otra acción. Antes `APPROVE` fallaba solo si una acción anterior ya había movido la factura; ahora no tiene guarda propia de estado, porque la tabla solo se evalúa tras tomar `PROCESSING`; desde `BLOCKED` la máquina sí permite la arista automática a `APPROVED` (la usa la liberación), y un `HOLD` del mismo paso queda cubierto por la exclusión; desde los demás estados no hay arista automática.

### Diagrama de cascada

```
PROCESSING sin issues (BR-053)
  │
  ▼
automation/rules-engine: evaluate(tabla de negocio)
  │  COLLECT: reglas cumplidas ──▶ acciones recogidas
  │  ¿APPROVE junto a HOLD o REVIEW recogidos?
  │        │ sí                         │ no
  │        ▼                            ▼
  │   APPROVE excluded             APPROVE se aplica
  │   (ACTION_EXCLUDED)            (PROCESSING → APPROVED)
  ▼
APPLY: HOLD / REVIEW / APPROVE / DELETE / FORWARD_PDF
  │  cada una en su punto de guardado, desde el estado guardado
  ▼
business-partner-portal/purchase-invoice-header
  │  stateId + issues (HELD, RULE_REVIEW)
  ▼
business-partner-portal/purchase-invoice-trace
     un RULE_ACTION por acción: succeeded | failed | excluded
```

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | `PROCESSING` con algún issue distinto de `RULE_REVIEW` | No se evalúa la tabla; `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-053) |
| 2 | `PROCESSING` sin issues, o solo con `RULE_REVIEW` | Quita `RULE_REVIEW` y evalúa la tabla |
| 3 | `APPROVE` sin `HOLD` ni `REVIEW` en el paso | `PROCESSING` → `APPROVED` por arista automática sin cuenta (BR-BPP-PURCHASE-INVOICE-HEADER-089) |
| 4 | `HOLD` con `days` entero > 0 | `PROCESSING` → `BLOCKED` con `HELD` (BR-BPP-PURCHASE-INVOICE-HEADER-089) |
| 5 | `REVIEW` | `PROCESSING` → `IN_REVIEW` con `RULE_REVIEW`, conservando los demás issues |
| 6 | `DELETE` | Borra la factura (BR-BPP-PURCHASE-INVOICE-HEADER-021) |
| 7 | `FORWARD_PDF` | No escribe nada; el correo sale tras confirmar |
| 8 | `HOLD` o `REVIEW` tras otra acción que ya movió la factura | Falla por la arista que falta y no deshace nada |
| 9 | `APPROVE` y `HOLD` recogidos en el mismo paso, en cualquier orden de prioridad o en la misma regla | `APPROVE` no se ejecuta: estado `excluded` y error `ACTION_EXCLUDED` que nombra el `HOLD` y su regla; el `HOLD` se aplica como siempre |
| 10 | `APPROVE` y `REVIEW` recogidos en el mismo paso | Igual que el caso 9 con `REVIEW`: la factura acaba en `IN_REVIEW` con `RULE_REVIEW` y el `APPROVE` queda `excluded` |
| 11 | `HOLD` y `REVIEW` recogidos en el mismo paso, sin `APPROVE` | No se excluyen entre sí: se aplica el primero en el orden del paso y el segundo falla por la arista que falta (caso 8) |
| 12 | `HOLD` que falla y `APPROVE` recogido en el mismo paso | `APPROVE` `excluded` igualmente; la factura sigue en `PROCESSING`; la traza muestra las dos acciones (BR-BPP-PURCHASE-INVOICE-HEADER-089) |
| 13 | `APPROVE` con el estado guardado distinto de `PROCESSING` y sin `HOLD` ni `REVIEW` en el paso | No ocurre en el flujo: la tabla solo se evalúa tras tomar `PROCESSING` (BR-BPP-PURCHASE-INVOICE-HEADER-053). La acción no lleva guarda propia: desde `BLOCKED` la máquina sí permite la arista automática a `APPROVED` (la usa la liberación), y desde los demás estados no hay arista automática y falla sin escribir |
| 14 | Una acción excluida | No cuenta como hecha: no programa liberación, no envía el aviso de estado, no reenvía el PDF ni borra el fichero de un documento |
| 15 | Una acción excluida en la traza | Se registra como `RULE_ACTION` con `status: excluded`, sin `output` y con el error `ACTION_EXCLUDED` y su mensaje |
| 16 | Una regla de la tabla condiciona sobre un campo que una acción del mismo paso cambia | La condición ve el valor anterior a la acción (BR-AUTOMATION-RULES-ENGINE-032) |
| 17 | Ninguna regla mueve la factura | Se queda en `PROCESSING`; ninguna otra acción de la tabla la mueve y solo el barrido por tiempo (BR-BPP-PURCHASE-INVOICE-HEADER-055) la pasa a `ERROR` si se atasca |
| 18 | Reglas guardadas con `MOVE_TO_STATE` o `STATE` | Purgadas por migración; el editor no los ofrece |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:69` — acciones `DELETE`, `APPROVE`, `HOLD`, `REVIEW` y `FORWARD_PDF`.
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:124` — declaración sin campo `STATE` ni enlace a la máquina de estados; `APPROVE` (`:150`) con `excludes: [HOLD, REVIEW]` (`:155`) y sin guarda de estado, `HOLD` (`:158`), `REVIEW` (`:179`).
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:245` — `moveFromProcessing`: arista automática desde el estado guardado y escritura del issue en el punto de guardado de la acción.
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.ts:86` — si hay algún issue distinto de `RULE_REVIEW` pasa a `IN_REVIEW`; si no, quita `RULE_REVIEW` (`:94`) y evalúa la tabla de negocio, lo último del proceso (`:97`).
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:218` — `hasSucceeded` y los lectores de `heldDays`, documentos borrados y PDF reenviados solo toman acciones `succeeded`, así que una `excluded` no produce efecto posterior a la confirmación.
- `backend/src/@app/business-partner-portal/purchase-invoice-trace/shared/services/business-partner-portal-purchase-invoice-trace-rules-engine-recorder.service.ts:30` — un `RULE_ACTION` por acción con su `status` (`:46`), `output` y `error`.
- `backend/src/database/migrations/drizzle/20261023203110_remove-move-to-state-and-state-field-from-invoice-business-rules/migration.sql:1` — purga de las reglas guardadas con `MOVE_TO_STATE` o `STATE`.

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:200` — `'entity and vocabulary' > 'declares no STATE field: the business table runs only in PROCESSING'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:206` — `'entity and vocabulary' > 'declares exactly DELETE, APPROVE, HOLD, REVIEW and FORWARD_PDF and no stateMachines binding, so the engine offers no MOVE_TO_STATE'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:391` — `'APPROVE' > 'is excluded by HOLD and REVIEW collected in the same evaluation'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:395` — `'APPROVE' > 'requests the transition from the PERSISTED state id and reads the invoice once: no state guard of its own'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:414` — `'APPROVE' > 'fails when the state machine rejects the edge from the persisted state, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:488` — `'HOLD' > 'fails, through the missing edge, when the invoice already left PROCESSING (a REVIEW ran first)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:509` — `'REVIEW' > 'moves the invoice to IN_REVIEW as an automatic transition and writes the stateId and RULE_REVIEW together'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:588` — `'actions of one evaluation share the persisted state' > 'REVIEW then HOLD: the HOLD fails through the missing edge and undoes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:662` — `'an excluded action' > 'does not take an excluded DELETE, HOLD or FORWARD_PDF for one that happened'`
- `backend/src/@app/business-partner-portal/purchase-invoice-trace/shared/services/business-partner-portal-purchase-invoice-trace-rules-engine-recorder.service.spec.ts:158` — `'records an excluded action as a RULE_ACTION with its status and its ACTION_EXCLUDED error'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:228` — `'an invoice with an issue' > 'moves to IN_REVIEW writing both issues in the move, without evaluating the business table'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:309` — `'an invoice with no issue' > 'ignores RULE_REVIEW to decide, clears it before it evaluates, and leaves the others as they were'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing.service.spec.ts:319` — `'an invoice with no issue' > 'leaves the invoice in PROCESSING when no rule moves it: nothing else moves it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1015` — `'excludes an action whose excluding action sits in a LATER rule (priority is irrelevant)'` (el motor aplica la exclusión que la tabla declara)

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-049** — derogada; esta regla la sustituye. Se conserva todo salvo el caso «`APPROVE` tras `HOLD` o `REVIEW` falla»: ahora se excluye.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — el proceso que toma `PROCESSING` y evalúa la tabla; solo esa vía la evalúa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-089** — `HOLD`, la liberación y `APPROVE`, incluido el caso del `HOLD` que falla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-048** — campos de discrepancia de la tabla.
- **BR-BPP-PURCHASE-INVOICE-HEADER-021** — borrado de la factura por `DELETE`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-055** — el barrido por tiempo de las facturas atascadas en `PROCESSING`.
- **BR-AUTOMATION-RULES-ENGINE-033** — la exclusión declarada que usa `APPROVE`.
- **BR-AUTOMATION-RULES-ENGINE-032** — el paso en dos fases: las condiciones ven hechos congelados y las acciones se aplican después de recoger.

**Severidad `blocking`**: una aprobación que se aplicara junto a una retención o a una revisión mandaría al ERP una factura que una regla del cliente quiso retener, y sin la exclusión un `HOLD` que falla dejaba la factura en `PROCESSING` con el `APPROVE` aprobándola.

---

## BR-BPP-PURCHASE-INVOICE-HEADER-089 — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-054: `HOLD` pone `HELD` y pasa a `BLOCKED`; la liberación quita `HELD` y pasa a `APPROVED`; `APPROVE` declara que lo excluyen `HOLD` y `REVIEW` y mueve por la arista automática desde el estado guardado; si el `HOLD` falla y el `APPROVE` se excluye, la factura sigue en `PROCESSING` y la traza muestra las dos

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-12-13-separate-rules-engine-evaluation-from-effects/specs/business-partner-portal-purchase-invoice-lifecycle/spec.md (Backlog T-493); sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-054 |
| Trigger en | business-partner-portal/purchase-invoice-header (acciones `HOLD` y `APPROVE` de la tabla de negocio; fin del bloqueo; liberación manual) |
| Efecto en | business-partner-portal/purchase-invoice-header (`stateId`, `issues`); business-partner-portal/purchase-invoice-trace (acciones `failed` y `excluded`); aviso `HOLD_RELEASED` |

### Enunciado

Sucesora de **BR-BPP-PURCHASE-INVOICE-HEADER-054**. La acción `HOLD` de la tabla de negocio exige un número entero de días mayor que 0, pasa la factura de `PROCESSING` a `BLOCKED` poniendo `HELD` en el mismo punto de guardado y, tras confirmar la evaluación, programa la liberación para esos días. La liberación, automática al vencer o manual con la operación «liberar bloqueo», solo actúa sobre una factura que sigue en `BLOCKED`, la pasa a `APPROVED` quitando `HELD` en el mismo movimiento y después envía el aviso `HOLD_RELEASED`; una transición manual genérica sobre una factura en `BLOCKED` se rechaza con 409.

`APPROVE` mueve la factura a `APPROVED` por la arista automática desde el estado guardado, sin cuenta, y declara que lo excluyen `HOLD` y `REVIEW` (BR-AUTOMATION-RULES-ENGINE-033): un `APPROVE` recogido en el mismo paso que un `HOLD` o un `REVIEW` no se ejecuta, también cuando la otra acción falla. Si el `HOLD` falla, su punto de guardado se deshace y el `APPROVE` queda excluido: la factura sigue en `PROCESSING`, sin `HELD` y sin movimiento a `APPROVED`, y la traza guarda el `HOLD` como `failed` con su error y el `APPROVE` como `excluded` con `ACTION_EXCLUDED`; no se programa liberación ni se envía aviso de estado.

### Diagrama de cascada

```
automation/rules-engine: evaluate(tabla de negocio) sobre PROCESSING
  │  recogidas: HOLD (regla «Retener importes altos») y APPROVE
  │  APPROVE declara excludes [HOLD, REVIEW] ──▶ queda excluded
  ▼
APPLY
  ├─ HOLD ok ──▶ stateId = BLOCKED + issue HELD (mismo savepoint)
  │                │ tras confirmar
  │                ▼
  │            programa la liberación (días del HOLD)
  │                │ vence el bloqueo / liberación manual
  │                ▼
  │            BLOCKED → APPROVED, quita HELD ──▶ aviso HOLD_RELEASED
  │
  └─ HOLD falla ──▶ savepoint deshecho: la factura sigue en PROCESSING
                     ├─ traza: HOLD failed (ACTION_FAILED)
                     └─ traza: APPROVE excluded (ACTION_EXCLUDED)
                        sin liberación programada ni aviso de estado
```

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | `HOLD` con `days` entero > 0 en `PROCESSING` | `BLOCKED` con `HELD`; tras confirmar, programa la liberación con esos días |
| 2 | `HOLD` con `days` 0, negativo, decimal, texto o vacío | La acción falla (sin test propio; sale del código de la acción) |
| 3 | `HOLD` cuando otra acción ya movió la factura | Falla por la arista que falta; no se programa nada |
| 4 | Vence el bloqueo con la factura en `BLOCKED` | `APPROVED` en modo automático sin cuenta, quitando `HELD`; aviso `HOLD_RELEASED` |
| 5 | Vence el bloqueo con la factura ya fuera de `BLOCKED` | No mueve ni avisa |
| 6 | Liberación manual en `BLOCKED` | `APPROVED` en modo manual con la cuenta del usuario, quitando `HELD`; aviso |
| 7 | Liberación manual fuera de `BLOCKED` | 409 con la clave de traducción; no mueve nada |
| 8 | Transición manual genérica en `BLOCKED` | 409 que remite a liberar bloqueo |
| 9 | `APPROVE` solo, en `PROCESSING` | `APPROVED` por arista automática sin cuenta, desde el estado guardado |
| 10 | `APPROVE` recogido con un `HOLD` o un `REVIEW` en el mismo paso, en cualquier orden de prioridad | `APPROVE` `excluded` con `ACTION_EXCLUDED` que nombra la acción y la regla excluyentes; no se ejecuta y no escribe; antes de -089 fallaba al aplicarse tras ellos y se aprobaba si el `HOLD` había fallado |
| 11 | `HOLD` que falla y `APPROVE` en el mismo paso | `HOLD` `failed` con su error, sin escritura; `APPROVE` `excluded`; la factura sigue en `PROCESSING`; la traza guarda las dos acciones |
| 12 | Caso 11 | Sin `HELD`, sin movimiento a `APPROVED`, sin liberación programada, sin aviso de estado, sin PDF reenviado ni fichero borrado |
| 13 | `APPROVE` con el estado guardado distinto de `PROCESSING` y sin `HOLD` ni `REVIEW` en el paso | No ocurre en el flujo: la tabla solo se evalúa tras tomar `PROCESSING` (BR-BPP-PURCHASE-INVOICE-HEADER-053). La acción no lleva guarda propia: desde `BLOCKED` la máquina sí permite la arista automática a `APPROVED` (la usa la liberación), y desde los demás estados no hay arista automática y falla sin escribir |
| 14 | Un `HOLD` `excluded` o `failed`, o un `HOLD` posterior que encuentra la factura ya `BLOCKED` | No programa liberación por sí mismo: solo cuenta el `HOLD` `succeeded` que movió la factura y la dejó `BLOCKED` |
| 15 | Falla el movimiento de la liberación, o la factura no tiene sociedad | No hay aviso |

### Implementa

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:150` — `APPROVE`: `excludes: [HOLD, REVIEW]` (`:155`) y movimiento a `APPROVED` con `moveFromProcessing`, sin guarda de estado propia (`:156`).
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:158` — `HOLD`: valida `days` entero > 0 (`:164-171`), mueve a `BLOCKED` poniendo `HELD` (`:174`) y devuelve los días.
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts:245` — `moveFromProcessing`: arista automática desde el estado guardado y escritura del estado y del issue en el punto de guardado de la acción.
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts:110` — `main`: programa la liberación tras confirmar solo si un `HOLD` `succeeded` dejó la factura en `BLOCKED` (`:128-135`, `:153-165`); una acción `failed` o `excluded` no produce efecto posterior (`:218`).
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-release-producer.service.ts:35` — `schedule`: trabajo retardado de liberación.
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-release.worker.ts:42` — liberación automática al vencer.
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.ts:56` — liberador: exige `BLOCKED` (`:75`), mueve a `APPROVED` quitando `HELD` (`:93-109`) y avisa (`:113`).
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/release-hold/business-partner-portal-release-hold-purchase-invoice-header.handler.ts:31` — operación de liberación manual.
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:79` — guarda 409 de la transición manual sobre `BLOCKED` (`:79-93`).
- `backend/src/@app/business-partner-portal/purchase-invoice-trace/shared/services/business-partner-portal-purchase-invoice-trace-rules-engine-recorder.service.ts:30` — registra cada acción, la `failed` y la `excluded` incluidas, con su `status` y su `error`.

### Tests

- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:442` — `'HOLD' > 'moves the PERSISTED state to BLOCKED as an automatic transition, writes the stateId and HELD together and reports the days'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:488` — `'HOLD' > 'fails, through the missing edge, when the invoice already left PROCESSING (a REVIEW ran first)'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:361` — `'APPROVE' > 'moves the PERSISTED PROCESSING state to APPROVED as an automatic transition with no account, then writes the stateId'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:391` — `'APPROVE' > 'is excluded by HOLD and REVIEW collected in the same evaluation'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts:414` — `'APPROVE' > 'fails when the state machine rejects the edge from the persisted state, and writes nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:523` — `'HOLD' > 'schedules the release AFTER the commit, with the days of the HOLD action'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:563` — `'HOLD' > 'schedules with the days of the HOLD that moved the invoice when a later HOLD found it already BLOCKED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:577` — `'HOLD' > 'schedules nothing when the HOLD action failed'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:629` — `'an excluded action' > 'leaves no post-commit effect when a HOLD failed and the APPROVE was excluded'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:662` — `'an excluded action' > 'does not take an excluded DELETE, HOLD or FORWARD_PDF for one that happened'`
- `backend/src/@app/business-partner-portal/purchase-invoice-trace/shared/services/business-partner-portal-purchase-invoice-trace-rules-engine-recorder.service.spec.ts:158` — `'records an excluded action as a RULE_ACTION with its status and its ACTION_EXCLUDED error'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1089` — `'reports a failed HOLD and an excluded APPROVE together, with no write of either left'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.spec.ts:72` — `'automatic release (the hold expired)' > 'moves a blocked invoice to APPROVED in AUTOMATIC mode with no account, clearing HELD in the same move, then emits HOLD_RELEASED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.spec.ts:99` — `'automatic release (the hold expired)' > 'does NOT release again an invoice that is no longer in BLOCKED (released by hand before the job fired): no move, no notice'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.spec.ts:120` — `'manual release' > 'moves a blocked invoice in MANUAL mode with the current account, clearing HELD in the same move, then emits HOLD_RELEASED'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.spec.ts:144` — `'manual release' > 'rejects an invoice that is not blocked with a 409 carrying statusCode and the translation key, and moves nothing'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.spec.ts:360` — `'an invoice in BLOCKED' > 'rejects a manual move with a 409 that points to release-hold: nothing is moved, no notice goes out'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-054** — derogada; esta regla la sustituye. Se conserva la mecánica de `HOLD` y de la liberación; cambia `APPROVE`: antes solo movía desde `PROCESSING` y fallaba tras un `HOLD` o un `REVIEW` aplicados, ahora lo excluye la declaración.
- **BR-BPP-PURCHASE-INVOICE-HEADER-088** — la tabla de negocio que ofrece las acciones y su vocabulario.
- **BR-BPP-PURCHASE-INVOICE-HEADER-053** — la tabla solo se evalúa tras tomar `PROCESSING`, que es lo que hace innecesaria una guarda de estado en `APPROVE`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-050** — `APPROVED` encola el envío.
- **BR-BPP-PURCHASE-INVOICE-HEADER-051** — `HELD` es el único issue de `BLOCKED`.
- **BR-AUTOMATION-RULES-ENGINE-033** — la exclusión declarada que aplica a `APPROVE`.

**Severidad `blocking`**: un `APPROVE` que se aplicara tras un `HOLD` fallido aprobaría una factura que una regla del cliente quiso retener, y la traza no explicaría por qué; la exclusión por declaración cubre el orden y el fallo que la guarda de estado no veía.

**Diferencias título vs. código**: coincide. El caso 2 sale del código de la acción y no tiene test propio. El caso 14 sale de la condición del servicio de evaluación; lo cubren los tests de `:563`, `:577` y `:662`.

