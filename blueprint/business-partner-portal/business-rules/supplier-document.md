---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/supplier-document
last_updated: 2026-12-03
keywords:
  - supplier document
  - documento de proveedor
  - private file
  - archivo privado
  - signed url
  - url firmada
  - short ttl
  - expiración corta
  - file visibility
  - visibilidad de archivo
  - download link
  - enlace de descarga
  - supplier document status
  - estado de documento de proveedor
  - validate supplier document
  - validar documento de proveedor
  - reject supplier document
  - rechazar documento de proveedor
  - recover supplier document
  - recuperar documento de proveedor
  - validation transition guard
  - guard de transición de validación
  - recovery transition guard
  - guard de transición de recuperación
  - rejection notes cleanup
  - limpieza de notas de rechazo
  - one to one purchase invoice
  - uno a uno factura de compra
  - unique purchase invoice link
  - vínculo único con factura de compra
  - duplicate link guard
  - guard de vínculo duplicado
  - raw received document
  - documento recibido en bruto
  - reception channel
  - canal de recepción
  - legal entity
  - sociedad
  - ocr data write once
  - extraction job
  - job de extracción
  - classification
  - clasificación
  - doubt check
  - comprobación de duda
  - extraction step one
  - paso 1 de la extracción
  - global discount line
  - línea de descuento global
  - discarded document
  - documento descartado
  - extraction retry
  - reintento de extracción
  - missing configuration
  - configuración ausente
  - reception service
  - servicio de recepción
  - ocrData de solo lectura
  - read-only ocrData
  - unidentified document
  - documento sin identificar
  - purchase invoice creation
  - creación de la factura de compra
  - single transaction
  - transacción única
paths:
  - backend/src/@app/business-partner-portal/supplier-document/**
  - backend/src/@config/bullmq/business-partner-portal-queue.module.ts
  - backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/**
  - backend/src/@app/business-partner-portal/anthropic/**
  - backend/src/@api/business-partner-portal/supplier-document/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/**
---

# Reglas de Supplier Document

> **Glosario**:
>
> - **Supplier Document**: el documento RECIBIDO en bruto (PDF/imagen) antes de
>   procesarlo, no todavía una factura. Llega por uno de tres canales de
>   recepción (`receptionChannel`): `EMAIL` (extraído del buzón de una
>   sociedad por el job de ingesta), `MANUAL` (subido a mano en el back
>   office) o `PORTAL` (subido por un proveedor autenticado en el portal).
>   Solo el canal `PORTAL` conoce el proveedor y el tenant en el momento de
>   la creación; `EMAIL` y `MANUAL` llegan SIN identificar y se vinculan a un
>   proveedor/tenant más tarde, por un flujo posterior de identificación.
> - **Sociedad (Legal Entity)**: la empresa del grupo que recibió el
>   documento, vía `legalEntityId`. Se registra cuando se conoce: en `EMAIL`
>   es la sociedad dueña del buzón donde entró. En `MANUAL` la fija el
>   operario si da de alta el documento desde el formulario de
>   administración; la subida de ficheros de administración no la admite
>   todavía y la deja en `null`. En `PORTAL` es
>   obligatoria desde el alta: la única sociedad asignada al proveedor, o la
>   que elige si tiene varias.
> - **Status**: estado actual del documento en el lifecycle.
>   Valores: `PENDING_UPLOAD`, `UPLOADED`, `VALIDATED`, `SENT_FOR_PROCESSING`,
>   `PROCESSING`, `PROCESSED`, `LINKED`, `ERROR`, `REJECTED`, `DISCARDED`.
> - **Job de extracción**: tarea de cola (BullMQ) que lee el fichero del
>   documento, llama al OCR y deja el resultado en el propio documento. Se
>   encola al recibir el documento, con `jobId` igual al id del documento.
> - **Clasificación (`classification`)**: veredicto del job sobre si el
>   documento es una factura: `INVOICE`, `DOUBTFUL` (factura que salta la
>   comprobación de duda, requiere revisión humana) o `NOT_INVOICE`. Es `null`
>   hasta que el job clasifica.
> - **Comprobación de duda**: la que hace el job tras leer el documento con el
>   modelo del paso 1: el modelo pide revisión, falta el número, la fecha o el
>   total, o base más cuota no igualan el total (diferencia de más de 0,01).
>   No usa confianza ni umbrales.
> - **Admin global**: vista del listado sin parámetro `tenant` en la ruta
>   (`!isTenant()`). Operario administrativo, no el propio supplier.
> - **Vista tenant**: vista filtrada por supplier (con `tenant` en la ruta);
>   el supplier solo ve sus propios documentos.
> - **rejectionNotes**: campo de texto opcional que describe el motivo del
>   rechazo. Solo tiene valor cuando el documento está en `REJECTED`.


> **Nota de migración (2026-07-07)**: reglas importadas verbatim del catálogo del
> repo legacy `aurora` (identificadores preservados). Las secciones `### Implementa`
> y `### Tests` referencian rutas y líneas del código LEGACY: la lógica de
> validate/recover llega a catalyst en el change `add-bpp-supplier-document-flow`
> (follow-up 2 de `add-business-partner-portal-bc`), momento en el que estas
> referencias se actualizarán a las rutas de catalyst.

---

## BR-BPP-SUPPLIER-DOCUMENT-001 — Transición de validación restringida a origen UPLOADED

| Campo     | Valor                                                                                   |
| --------- | --------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                |
| Severidad | `blocking`                                                                              |
| Origen    | `openspec/changes/archive/2026-05-11-add-validate-supplier-document-action/proposal.md` |

### Enunciado

Un `supplier-document` solo puede transicionar manualmente al estado `VALIDATED` cuando su `status` actual es `UPLOADED`. Cualquier otro origen produce un error `BadRequestException` y el documento no se modifica. La acción se ejecuta exclusivamente desde la vista admin global (`!isTenant()`).

### Casos exhaustivos

| #   | Status actual         | Resultado del POST /validate                                  |
| --- | --------------------- | ------------------------------------------------------------- |
| 1   | `UPLOADED`            | OK — transiciona a `VALIDATED`. Auditoría registra el cambio  |
| 2   | `PENDING_UPLOAD`      | 400 BadRequest — guard rechaza                                |
| 3   | `VALIDATED`           | 400 BadRequest — ya validado                                  |
| 4   | `SENT_FOR_PROCESSING` | 400 BadRequest                                                |
| 5   | `PROCESSING`          | 400 BadRequest                                                |
| 6   | `PROCESSED`           | 400 BadRequest                                                |
| 7   | `LINKED`              | 400 BadRequest                                                |
| 8   | `ERROR`               | 400 BadRequest — fuera de scope, ruta de remediación distinta |
| 9   | `REJECTED`            | 400 BadRequest — debe recuperarse primero (ver BR-002)        |
| 10  | `DISCARDED`           | 400 BadRequest — descartado por el job de extracción (BR-006) |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/validate/business-partner-portal-validate-supplier-document.handler.ts:20-22` — constante `VALIDATABLE_STATUSES = [UPLOADED]`
- `backend/src/@app/business-partner-portal/supplier-document/application/validate/business-partner-portal-validate-supplier-document.handler.ts:48-52` — guard `if (!VALIDATABLE_STATUSES.includes(document.status)) throw new BadRequestException(...)`
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list-actions-cell.component.ts:35-37` — constante frontend `VALIDATABLE_STATUSES = [UPLOADED]`
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list-actions-cell.component.ts:156` — condición de visibilidad de la acción `validate` en el grid (`canUpdate() && VALIDATABLE_STATUSES.includes(row.status)`)

### Tests

No existen tests de escenarios para esta regla. Las specs scaffolded por Aurora (`business-partner-portal-validate-supplier-document.handler.spec.ts`, `.controller.spec.ts`, `.resolver.spec.ts`) son minimalistas: solo verifican `expect(handler).toBeDefined()`. La verificación del guard se hace por e2e manual durante el ciclo OpenSpec (apply → archive).

---

## BR-BPP-SUPPLIER-DOCUMENT-002 — Transición de recuperación restringida a origen REJECTED con limpieza de `rejectionNotes`

| Campo     | Valor                                                                              |
| --------- | ---------------------------------------------------------------------------------- |
| Estado    | `active`                                                                           |
| Severidad | `blocking`                                                                         |
| Origen    | `openspec/changes/archive/2026-05-13-recover-supplier-document-action/proposal.md` |

### Enunciado

Un `supplier-document` solo puede recuperarse desde el estado `REJECTED` hacia `UPLOADED`. La operación es atómica: en el mismo `UPDATE` SQL se cambia el `status` a `UPLOADED` y se limpia el campo `rejectionNotes` a `null`. Cualquier otro origen produce `BadRequestException` y el documento no se modifica. La acción se ejecuta exclusivamente desde la vista admin global (`!isTenant()`).

### Casos exhaustivos

| #   | Status actual             | rejectionNotes previo | Resultado del POST /recover                                                         |
| --- | ------------------------- | --------------------- | ----------------------------------------------------------------------------------- |
| 1   | `REJECTED`                | `"motivo X"`          | OK — `status = UPLOADED`, `rejectionNotes = null`. Auditoría preserva valor previo  |
| 2   | `REJECTED`                | `null`                | OK — `status = UPLOADED`, `rejectionNotes` sigue `null`                             |
| 3   | `UPLOADED`                | `null`                | 400 BadRequest — ya no está rechazado                                               |
| 4   | `VALIDATED`               | (cualquiera)          | 400 BadRequest                                                                      |
| 5   | `SENT_FOR_PROCESSING`     | (cualquiera)          | 400 BadRequest                                                                      |
| 6   | `PROCESSING`              | (cualquiera)          | 400 BadRequest                                                                      |
| 7   | `PROCESSED`               | (cualquiera)          | 400 BadRequest                                                                      |
| 8   | `LINKED`                  | (cualquiera)          | 400 BadRequest                                                                      |
| 9   | `ERROR`                   | (cualquiera)          | 400 BadRequest — fuera de scope, no es recovery desde error técnico                 |
| 10  | `PENDING_UPLOAD`          | `null`                | 400 BadRequest                                                                      |
| 11  | (cualquiera) soft-deleted | (cualquiera)          | 404 NotFound — `FindSupplierDocumentByIdQuery` no retorna registros soft-deleted    |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/recover/business-partner-portal-recover-supplier-document.handler.ts:20-22` — constante `RECOVERABLE_STATUSES = [REJECTED]`
- `backend/src/@app/business-partner-portal/supplier-document/application/recover/business-partner-portal-recover-supplier-document.handler.ts:48-52` — guard `if (!RECOVERABLE_STATUSES.includes(document.status)) throw new BadRequestException(...)`
- `backend/src/@app/business-partner-portal/supplier-document/application/recover/business-partner-portal-recover-supplier-document.handler.ts:65-73` — `updateByIdService.main({ id, status: UPLOADED, rejectionNotes: null })` atómico (un único UPDATE SQL)
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list-actions-cell.component.ts:48-50` — constante frontend `RECOVERABLE_STATUSES = [REJECTED]`
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list-actions-cell.component.ts:164` — condición de visibilidad de la acción `recover` en el grid (`canUpdate() && RECOVERABLE_STATUSES.includes(row.status)`)

### Tests

No existen tests de escenarios para esta regla. Specs scaffolded por Aurora minimalistas (`expect(handler).toBeDefined()`). Verificación del guard hecha por e2e manual durante el ciclo OpenSpec (apply → archive).

---

## BR-BPP-SUPPLIER-DOCUMENT-003 — Cardinalidad 1:1 documento↔factura de compra

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | `openspec/changes/archive/2026-07-10-add-purchase-invoice-supplier-document-link/proposal.md` |
| Trigger en | business-partner-portal/supplier-document (create / update-by-id con `purchaseInvoiceHeaderId`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (queda enlazada a lo sumo por un documento) |

### Enunciado

Como máximo un `supplier-document` puede referenciar una misma
`purchase-invoice-header`. El invariante se garantiza en dos niveles: (1) un índice
único sobre `supplier-document.purchaseInvoiceHeaderId` a nivel de base de datos, y
(2) un guard de aplicación que, antes de persistir, comprueba que no exista ya otro
documento activo enlazado a esa factura y lanza `ConflictException` con un mensaje
accionable. El índice es no-parcial y no cuenta las filas con `purchaseInvoiceHeaderId`
a `null` como colisión (Postgres permite múltiples `NULL` en un índice único), de modo
que varios documentos sin factura conviven sin conflicto.

### Casos exhaustivos

| #   | Operación          | `purchaseInvoiceHeaderId` del payload      | Estado previo del vínculo                          | Resultado                                                             |
| --- | ------------------ | ------------------------------------------ | -------------------------------------------------- | -------------------------------------------------------------------- |
| 1   | create             | FK a una factura sin documento             | ninguna otra fila usa esa FK                       | OK — persiste                                                        |
| 2   | create             | FK a una factura ya enlazada por otro doc  | otro documento activo ya usa esa FK                | 409 Conflict — guard lo bloquea antes de tocar BD                    |
| 3   | create             | `null`                                     | (irrelevante)                                      | OK — guard es no-op; varios `null` no colisionan                    |
| 4   | update-by-id       | FK ya usada por OTRO documento             | otro documento activo usa esa FK                   | 409 Conflict — guard con exclusión de self detecta el otro          |
| 5   | update-by-id       | la MISMA FK que ya tenía este documento    | solo este documento usa esa FK                     | OK — guard gateado por cambio (`payload.FK !== actual.FK`), no corre |
| 6   | update-by-id       | FK nueva no usada por nadie                | ninguna otra fila usa esa FK                       | OK — guard pasa (excluye self)                                       |
| 7   | update-by-id       | `null` (desenlazar)                        | (irrelevante)                                      | OK — guard es no-op                                                  |
| 8   | (defensa en BD)    | FK duplicada burlando el guard             | carrera / escritura directa                        | violación del índice único `bpp_sup_doc_pur_inv_hdr_id`             |

### Asunciones a verificar

- **[ASUNCIÓN]**: el índice único es no-parcial (cubre también filas soft-deleted). Un documento soft-deleted que conserve su `purchaseInvoiceHeaderId` seguiría ocupando el slot de esa factura; hoy no se ha observado el caso porque el flujo no reasigna FKs de documentos borrados. Si en el futuro se permite reenlazar una factura cuyo documento previo fue soft-deleted, habrá que revisar a índice parcial `WHERE deleted_at IS NULL`.

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.schema.ts:75` — `uniqueIndex('bpp_sup_doc_pur_inv_hdr_id').on(table.purchaseInvoiceHeaderId)` (invariante en BD)
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-purchase-invoice-link.service.ts:36-58` — `assertPurchaseInvoiceHeaderNotAlreadyLinked(purchaseInvoiceHeaderId, excludeSupplierDocumentId?, handlerMeta?)`: no-op si la FK es `null`; query GLOBAL (`constraint` no reenviado desde el cliente) con `where` `and`+`ne` para excluir self en update; lanza `ConflictException` si encuentra otro documento
- `backend/src/@app/business-partner-portal/supplier-document/application/create/business-partner-portal-create-supplier-document.handler.ts:40-44` — llamada al guard antes de `createService.main`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.ts:53-59` — llamada al guard gateada por cambio de FK (`payload.purchaseInvoiceHeaderId !== supplierDocument.purchaseInvoiceHeaderId`), pasando `payload.id` como exclusión de self
- `backend/src/@api/business-partner-portal/business-partner-portal.module.ts:90` — registro del guard como provider del módulo del BC (HR-MODULES-001)

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-purchase-invoice-link.service.spec.ts` — 4 casos jest: no-op con FK `null`; `ConflictException` cuando otro documento ya usa la FK; `where` con `and`+`ne` (exclusión de self) en update; verificación de que el `constraint` pasado a `findSupplierDocumentService.main` es `undefined` (query global, no burlable por el cliente).

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-001** — mismo agregado; gobierna la transición a `VALIDATED` dentro del lifecycle cuyo estado terminal esperado es `LINKED` (vínculo con la factura).
- **BR-BPP-SUPPLIER-DOCUMENT-002** — mismo agregado; gobierna la recuperación desde `REJECTED`.

---

## BR-BPP-SUPPLIER-DOCUMENT-004 — Los archivos de supplier-document se almacenan siempre como privados y se leen mediante una URL firmada de expiración corta acuñada por lectura (nunca persistida).

| Campo      | Valor                                                                              |
| ---------- | ---------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                        |
| Severidad  | `blocking`                                                                         |
| Origen     | `openspec/changes/archive/2026-08-03-add-storage-account-private-files/proposal.md` |
| Trigger en | business-partner-portal/supplier-document (upload-files admin y tenant; find-by-id) |
| Efecto en  | storage-account (escritura al store privado; firma por lectura vía puerto cross-BC) |

### Enunciado

Todo archivo de un `supplier-document` se almacena SIEMPRE como privado — política
fija, sin toggle por archivo ni conmutador en runtime — y su `file.url` se persiste
como la referencia canónica SIN firmar. La URL firmada se acuña POR LECTURA, con
expiración corta (10 minutos), a través del puerto cross-BC
`STORAGE_ACCOUNT_SIGNED_URL`, y nunca se persiste: una firma guardada caducaría y
las lecturas posteriores serían rechazadas. Si la firma falla, el error se propaga
y el documento nunca sale con una URL sin firmar (fail-closed).

### Casos exhaustivos

| #   | Operación                     | Estado del `file`                     | Resultado                                                                       |
| --- | ----------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 1   | upload admin                  | (cualquiera)                          | OK — se escribe al store privado; descriptor con `visibility: 'private'` y url SIN firmar |
| 2   | upload tenant (supplier)      | (cualquiera)                          | OK — misma política fija, idéntica al admin                                     |
| 3   | find-by-id admin              | `visibility: 'private'` con `url`     | OK — devuelve `file.url` firmada con TTL de 10 min; nunca la referencia cruda   |
| 4   | find-by-id admin              | documento sin `file`                  | OK — pasa sin tocar; el puerto de firma NO se invoca                            |
| 5   | find-by-id admin              | `file` público (`visibility` ausente) | OK — pasa sin tocar; el puerto de firma NO se invoca                            |
| 6   | find-by-id admin              | `visibility: 'private'` sin `url`     | OK — pasa sin tocar (el gate exige ambas condiciones)                           |
| 7   | find-by-id admin              | fallo al firmar                       | El error se propaga — no se devuelve url cruda ni sin firmar (fail-closed)      |
| 8   | find-by-id admin              | documento inexistente                 | `NotFoundException` — y nunca se intenta firmar                                 |
| 9   | find-by-id tenant             | `visibility: 'private'` con `url`     | OK — devuelve `file.url` firmada con el mismo gate y TTL que el admin           |
| 10  | detalle en frontend           | url root-relativa (provider local)    | Enlace de descarga con el ORIGEN de la API prefijado (evita resolver contra el origen de la SPA) |
| 11  | detalle en frontend           | url absoluta (p. ej. Azure)           | Enlace de descarga con la url tal cual, sin tocar                               |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.ts:190` — subida admin: `uploadFiles([...], { visibility: 'private' })`
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document-tenant.handler.ts:173` — subida tenant: misma política fija
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:13` — `SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS = 10 * 60 * 1000` (TTL corto)
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:27` — gate: solo firma si `visibility === PRIVATE` **y** hay `url`; en otro caso devuelve el documento intacto
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:33` — `signedUrl.signReadUrl(file.url, expirationMs)` vía el puerto cross-BC; el error se propaga (fail-closed)
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.handler.ts:48` — lectura admin: firma antes de devolver
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.ts:47` — lectura tenant: firma el resultado antes de devolverlo (`NotFoundException` en `:39` sin firmar)
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-detail-dialog.component.ts` — diálogo de detalle: lee el documento por id al abrirse y construye el enlace de descarga con la url firmada; prefija el origen de la API solo si la url es root-relativa

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.spec.ts` — 4 casos: firma una url privada vía el puerto; pasa sin tocar un documento sin `file` (sin invocar el puerto); pasa sin tocar un `file` público (sin invocar el puerto); propaga el error de firma sin devolver url sin firmar.
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.handler.spec.ts` — 4 casos: devuelve `file.url` firmada y nunca la referencia cruda; propaga el error de firma (fail-closed); no intenta firmar si el documento no tiene `file`; lanza `NotFoundException` sin firmar cuando el documento no existe.
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.spec.ts` — 3 casos: delega en el servicio estándar con el `constraint` recibido y devuelve `file.url` firmada; lanza `NotFoundException` sin firmar cuando el servicio no encuentra nada; propaga el error de firma (fail-closed).

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-001** — mismo agregado; gobierna la transición a `VALIDATED`. Ortogonal: el lifecycle no altera la política de privacidad del archivo.
- **BR-BPP-SUPPLIER-DOCUMENT-002** — mismo agregado; gobierna la recuperación desde `REJECTED`. Ortogonal por el mismo motivo.
- **BR-BPP-SUPPLIER-DOCUMENT-003** — mismo agregado; gobierna el vínculo 1:1 con la factura de compra. Relacionada de refilón: el detalle de la factura muestra el archivo del documento enlazado, y por tanto depende de esta firma por lectura.

### Derogación

Derogada el 2026-10-27 por **BR-BPP-SUPPLIER-DOCUMENT-022** (Backlog T-280). Razón: la descarga REST del archivo por id de factura lee los bytes del store privado sin ninguna URL, y el Enunciado original («se leen mediante una URL firmada») ya no describe todos los accesos. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-SUPPLIER-DOCUMENT-005 — `ocrData` es la extracción original y es de escritura única

| Campo      | Valor                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                     |
| Severidad  | `blocking`                                                                                      |
| Origen     | retro-documentada; derogada por BR-BPP-SUPPLIER-DOCUMENT-040 (Backlog T-429)                   |
| Trigger en | business-partner-portal/supplier-document (update-by-id)                                        |
| Efecto en  | business-partner-portal/supplier-document (columna `ocrData`)                                   |

### Enunciado

Una vez que `ocrData` tiene un valor persistido (no `null`), ningún escritor puede modificarlo: el único camino de escritura hacia esa columna (`BusinessPartnerPortalUpdateSupplierDocumentByIdHandler.main()`) rechaza con `ConflictException` (409) cualquier payload cuyo `ocrData` difiera del valor ya guardado, ANTES de persistir. Reenviar el mismo valor (el formulario admin reenvía el registro completo, `ocrData` incluido) se acepta sin error. La primera escritura (persistido `null`) siempre se acepta. Las operaciones masivas `update` y `upsert` están excluidas del agregado (`excludedOperations`), así que este handler es la única vía de escritura a vigilar.

### Casos exhaustivos

| # | `ocrData` persistido | `ocrData` del payload      | Resultado                                                          |
| - | --------------------- | --------------------------- | ------------------------------------------------------------------- |
| 1 | `null`                 | valor A                     | OK — primera escritura, se persiste A                               |
| 2 | valor A                | valor B (distinto)          | 409 `ConflictException` — se rechaza; `updateByIdService` NO se llama |
| 3 | valor A                | valor A (idéntico, eco)     | OK — se persiste (no-op semántico); el formulario reenvía el registro completo |
| 4 | valor A                | ausente del payload         | OK — el guard ni siquiera evalúa el `Obj.diffAtomic`: su propia condición `payload.ocrData !== undefined` corta antes |
| 5 | valor A                | `null` explícito            | 409 `ConflictException` — se rechaza igual que cualquier otro valor distinto; `updateByIdService` NO se llama |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.ts:67-75` — guard: compara `payload.ocrData` contra `supplierDocument.ocrData` con `Obj.diffAtomic` (comparación profunda, no por referencia) y lanza `ConflictException` si difieren y ya había un valor persistido
- `packages/core-back/src/domain/shared/obj.ts:253-263` — `Obj.diffAtomic`: comparación profunda vía `Obj.isEqual`, no shallow — la base que hace fiable la detección de "difiere" sobre un valor `jsonb`

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'accepts the first write when the persisted ocrData is null'`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'rejects a second write that DIFFERS from the persisted ocrData — update service NOT called'`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'accepts an identical echo of the already-persisted ocrData'`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'accepts a payload that omits ocrData over a persisted non-null value'`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'rejects ocrData: null over a persisted non-null ocrData — update service NOT called'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-003** — mismo agregado; gobierna el vínculo 1:1 con la factura de compra, evaluado en el mismo handler antes que este guard.

### Derogación

Derogada el 2026-11-21 por **BR-BPP-SUPPLIER-DOCUMENT-040** (Backlog T-429).
Razón: `ocrData` pasa a ser de solo lectura en la API (`readOnly: true` en el YAML): el field-schema rechaza la clave en cualquier create o update de la API, así que el guard de escritura única del handler de update por id (409 ante un segundo valor distinto) ya no es alcanzable y se retiró. El Enunciado original («el único camino de escritura es el handler de update por id») ya no describe el sistema. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-SUPPLIER-DOCUMENT-006 — El job de extracción clasifica el documento con umbrales de key-value: descarta lo que no es factura y marca como dudosa la factura de baja confianza

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                    |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-146 (extracción y clasificación de cada documento recibido; derogada por BR-BPP-SUPPLIER-DOCUMENT-012) |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `ocrConfidenceScore`, `processedAt`) |

### Enunciado

Tras llamar al OCR, el job clasifica el documento con la confianza de clasificación (`confidence`, de 0 a 1) y los dos umbrales leídos de key-value en CADA job: `businessPartnerPortal.documentExtraction.discardThreshold` y `businessPartnerPortal.documentExtraction.doubtThreshold`. Si el OCR dice que no es factura (`isInvoice = false`) o `confidence < discardThreshold`, el documento queda `DISCARDED` con clasificación `NOT_INVOICE` y el flujo termina ahí. Si no, con `confidence < doubtThreshold` la clasificación es `DOUBTFUL` y el estado `PROCESSED`; en otro caso es `INVOICE` y `PROCESSED`. El resultado se persiste en UNA sola escritura junto con `ocrData` (la respuesta original completa), `ocrConfidenceScore` (`confidence` por 100, redondeado a 2 decimales), `processedAt` y `errorCode`/`errorMessage` a `null`. El documento descartado conserva su `ocrData`. El job solo extrae un documento en estado `UPLOADED` o `PROCESSING` (este último es el reintento de su propio job): con cualquier otro estado (por ejemplo `REJECTED` o `VALIDATED`, porque un operador actuó mientras el job esperaba) termina sin llamar al OCR ni escribir nada. Antes de la escritura final vuelve a leer el documento y, si ya no está en `PROCESSING`, descarta el resultado sin escribir. Este job NO crea ninguna factura de compra; la creación de la factura lee `classification`.

### Casos exhaustivos

| # | `isInvoice` | `confidence` frente a los umbrales         | `classification` | `status`    |
| - | ----------- | ------------------------------------------- | ---------------- | ----------- |
| 1 | `false`     | cualquiera (también 0.99)                   | `NOT_INVOICE`    | `DISCARDED` |
| 2 | `true`      | `< discardThreshold`                        | `NOT_INVOICE`    | `DISCARDED` |
| 3 | `true`      | `= discardThreshold` (frontera: no descarta) | `DOUBTFUL` si `< doubtThreshold`, si no `INVOICE` | `PROCESSED` |
| 4 | `true`      | `>= discardThreshold` y `< doubtThreshold`  | `DOUBTFUL`       | `PROCESSED` |
| 5 | `true`      | `= doubtThreshold` (frontera: no es dudosa) | `INVOICE`        | `PROCESSED` |
| 6 | `true`      | `> doubtThreshold`                          | `INVOICE`        | `PROCESSED` |
| 7 | cualquiera  | el documento no está en `UPLOADED` ni `PROCESSING` al recoger el job | sin cambios | sin cambios (no se llama al OCR) |
| 8 | cualquiera  | el estado dejó de ser `PROCESSING` mientras corría el OCR | sin cambios | sin cambios (se descarta el resultado) |

### Asunciones a verificar

- **[ASUNCIÓN]**: no se valida `doubtThreshold >= discardThreshold`. Con los umbrales invertidos la rama `DOUBTFUL` queda inalcanzable; la responsabilidad de configurarlos con sentido es de quien edita key-value.

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:232` — `classify()`: regla de descarte y de duda
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:94` — `extract()`: precondición de estado, relectura antes de la escritura única del resultado
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts` — claves `discardThreshold`, `doubtThreshold` y `extraFieldNames` sembradas al arrancar con `value: null`

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores ocrData, the 0..100 score, the classification and the final status in ONE write'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'isInvoice=%s confidence=%s -> classification %s, status %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'still stores the original response of a discarded document'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'reads the configuration on every job, so a changed threshold applies to the next one'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'does not extract or write anything for a document in %backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'extracts a document left in PROCESSING (a retry of its own job)'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'skips the final write when an operator changed the status while the OCR ran'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-005** — mismo agregado; el job solo escribe `ocrData` cuando estaba a `null` y, si ya tenía valor, termina sin llamar al OCR ni escribir nada.
- **BR-BPP-SUPPLIER-DOCUMENT-008** — mismo agregado; una clave de umbral sin valor hace fallar el job antes de llamar al OCR.

### Derogación

Derogada el 2026-10-05 por **BR-BPP-SUPPLIER-DOCUMENT-012** (Backlog T-147).
Razón: el job ya crea la factura de compra de un documento `INVOICE` o `DOUBTFUL`, y escribe el resultado del documento en la misma transacción que la factura, no en una escritura propia.

---

## BR-BPP-SUPPLIER-DOCUMENT-007 — El fallo de extracción deja rastro en el documento, se reintenta con backoff exponencial y solo pasa a `ERROR` al agotar los intentos

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                     |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-146 (extracción y clasificación de cada documento recibido)                          |
| Trigger en | business-partner-portal/supplier-document (fallo del job de extracción)                        |
| Efecto en  | business-partner-portal/supplier-document (`errorCode`, `errorMessage`, `retryCount`, `lastRetryAt`, `status`, `processedAt`) |

### Enunciado

La cola de extracción reintenta un job fallido con backoff exponencial; los intentos máximos y el retardo base salen de las variables de entorno `BPP_DOCUMENT_EXTRACTION_MAX_ATTEMPTS` (5 por defecto) y `BPP_DOCUMENT_EXTRACTION_BACKOFF_MS` (2000 por defecto). En cada intento fallido el documento recibe `errorCode` (`OCR_FAILED` salvo que el error lleve su propio código), `errorMessage`, `retryCount` igual a los intentos realizados y `lastRetryAt`. El estado pasa a `ERROR` (con `processedAt`) solo cuando se agotan los intentos o el error es irrecuperable; mientras queden intentos el estado no se toca. El fallo nunca modifica `ocrData` ni `ocrConfidenceScore`. Antes de escribir el rastro se vuelve a leer el documento: si su estado ya no es `UPLOADED` ni `PROCESSING` (un operador lo rechazó o validó mientras el job reintentaba) no se escribe nada y se registra en el log. Un fallo al escribir este rastro se registra en el log y no se propaga, porque se ejecuta dentro de un listener de eventos del worker. Al recoger el job el documento pasa a `PROCESSING` con `sentForProcessingAt`; en el éxito el job limpia `errorCode` y `errorMessage`.

### Casos exhaustivos

| # | Fallo                                         | Intentos realizados frente al máximo | Escritura en el documento                                                                 |
| - | --------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1 | error del OCR o del almacenamiento            | `< máximo`                            | `errorCode = OCR_FAILED`, `errorMessage`, `retryCount`, `lastRetryAt`; el estado no cambia |
| 2 | error del OCR o del almacenamiento            | `>= máximo`                           | lo anterior más `status = ERROR` y `processedAt`                                          |
| 3 | error irrecuperable (BR-008, documento o fichero ausente, petición inválida al OCR) | cualquiera                | lo anterior con el `errorCode` del propio error, más `status = ERROR` y `processedAt`     |
| 4 | el propio fallo de escritura del rastro       | cualquiera                            | se registra en el log; no se relanza                                                      |
| 5 | cualquier fallo con el documento ya fuera de `UPLOADED`/`PROCESSING` | cualquiera     | no se escribe nada; se registra en el log                                                 |

### Implementa

- `backend/src/@config/bullmq/business-partner-portal-queue.module.ts:116` — intentos y backoff exponencial desde el entorno
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:178` — `onWorkerFailed()`: rastro del fallo y transición a `ERROR`, solo si el documento sigue en `UPLOADED`/`PROCESSING`
- `backend/src/@config/bullmq/business-partner-portal-queue.module.ts:57` — `businessPartnerPortalQueueDeclarations`: la cola se declara con su retención y figura en el registro y en Bull Board

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'records errorCode, message, retryCount and lastRetryAt but leaves the status alone while retries remain'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'sets ERROR and processedAt when the attempts are exhausted'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'sets ERROR immediately for an unrecoverable error, with its own errorCode'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'never writes ocrData, whatever the failure'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'writes nothing when the document is already in %backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker'`
- `backend/src/@config/bullmq/business-partner-portal-queue.module.spec.ts:'reads attempts and the exponential backoff delay from the environment'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-005** — mismo agregado; el rastro del fallo nunca toca `ocrData`.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-SUPPLIER-DOCUMENT-028** (Backlog T-391).
Razón: el documento ya no tiene `ocrConfidenceScore`, que esta regla nombraba; el resto del enunciado no cambia. La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-008 — Una configuración de extracción ausente o inválida hace fallar el job de forma visible, sin reintentos y sin valor por defecto

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-146 (extracción y clasificación de cada documento recibido); derogada por BR-BPP-SUPPLIER-DOCUMENT-014                          |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`errorCode`, `errorMessage`, `status`)              |

### Enunciado

El job lee en cada ejecución tres claves de key-value: `businessPartnerPortal.documentExtraction.discardThreshold` (número de 0 a 1), `businessPartnerPortal.documentExtraction.doubtThreshold` (número de 0 a 1) y `businessPartnerPortal.documentExtraction.extraFieldNames` (array de textos, que puede ir vacío). El código no define ningún valor por defecto. Si una clave no tiene valor (ausente, inactiva o `null`) el job falla con `CONFIG_MISSING`; si el valor no tiene la forma esperada, o si leer la clave lanza un error (por ejemplo un array con JSON malformado), falla con `CONFIG_INVALID` nombrando la clave. También es `CONFIG_INVALID` la petición que el adaptador de OCR rechaza como inválida por un límite del proveedor (por ejemplo, más campos extra de los que admite): el núcleo no conoce el límite, solo el error agnóstico `BusinessPartnerPortalInvoiceOcrInvalidRequestError`. En todos estos casos el `errorMessage` nombra la clave (en el rechazo del adaptador, `businessPartnerPortal.documentExtraction.extraFieldNames`), el fallo es irrecuperable (BullMQ no gasta reintentos) y el documento pasa a `ERROR` (ver BR-007). Cuando falla la lectura de una clave, no se lee el fichero ni se llama al OCR; cuando es el adaptador quien rechaza la petición, el job ya ha leído el fichero y ha intentado la llamada. Un documento sin fichero (`FILE_MISSING`) o que ya no existe (`DOCUMENT_NOT_FOUND`) falla igual de forma irrecuperable.

### Casos exhaustivos

| # | Valor de la clave                                              | `errorCode`       | ¿Llama al OCR? | ¿Se reintenta? |
| - | -------------------------------------------------------------- | ----------------- | -------------- | -------------- |
| 1 | sin valor (`null`, ausente o inactiva)                         | `CONFIG_MISSING`  | no             | no             |
| 2 | umbral fuera de 0..1, no numérico o `NaN`                      | `CONFIG_INVALID`  | no             | no             |
| 3 | `extraFieldNames` que no es un array de textos                 | `CONFIG_INVALID`  | no             | no             |
| 4 | `extraFieldNames` igual a `[]`                                 | — (válido)        | sí             | —              |
| 6 | la lectura de la clave lanza un error (p. ej. JSON malformado) | `CONFIG_INVALID`  | no             | no             |
| 7 | el adaptador de OCR rechaza la petición como inválida (p. ej. demasiados campos extra) | `CONFIG_INVALID` | se intenta | no |
| 5 | umbral válido entre 0 y 1, ambos incluidos                     | — (válido)        | sí             | —              |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:304` — `readKey()`: `CONFIG_MISSING` / `CONFIG_INVALID` (también si la lectura lanza) con `UnrecoverableError`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:284` — `readConfig()`: las tres claves, leídas en cada job
- `backend/src/@api/business-partner-portal/shared/types/business-partner-portal.types.ts` — `BusinessPartnerKeysEnum` con las tres claves
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr-invalid-request.error.ts` — error agnóstico del puerto de OCR que el adaptador lanza y el job traduce a `CONFIG_INVALID`

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'a key without value (%s) fails with an unrecoverable CONFIG_MISSING naming the key, before any OCR call or write'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'an invalid value for %s (%j) fails with an unrecoverable CONFIG_INVALID'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'accepts an empty list of extra fields'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'turns an error thrown while reading a key into an unrecoverable CONFIG_INVALID naming the key'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'maps an invalid-request error of the OCR port to an unrecoverable CONFIG_INVALID'`
- `backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.spec.ts:'throws the provider-agnostic invalid-request error for 21 extra fields'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'passes the configured extra field names to the OCR port together with the file bytes'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-007** — mismo agregado; fija cómo el fallo irrecuperable queda registrado en el documento.

### Derogación

Derogada el 2026-10-11 por **BR-BPP-SUPPLIER-DOCUMENT-014** (Backlog T-165).
Razón: los campos adicionales que se piden al OCR ya no salen de la clave key-value `businessPartnerPortal.documentExtraction.extraFieldNames` (retirada) sino de las definiciones activas de campos personalizados de la cabecera y la línea; el Enunciado original («tres claves de key-value») ya no describe la configuración.

---

## BR-BPP-SUPPLIER-DOCUMENT-009 — Todo canal de recepción crea el documento a través de un único servicio que, una vez persistido, encola su job de extracción solo si nace en `UPLOADED`

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-146 (extracción y clasificación de cada documento recibido)                          |
| Trigger en | business-partner-portal/supplier-document (alta de documento)                                  |
| Efecto en  | business-partner-portal/supplier-document (cola de extracción)                                 |

### Enunciado

El alta de un documento recibido pasa siempre por `BusinessPartnerPortalSupplierDocumentReceptionService`: crea el documento y, solo después de persistirlo y únicamente si el documento nace en estado `UPLOADED` (ya tiene su fichero), encola su job de extracción con `jobId` igual al id del documento (como mucho un job vivo por documento). Un documento creado sin fichero (`PENDING_UPLOAD`, el valor por defecto) o en un estado avanzado solo se crea: no se encola nada y su estado no se toca. Las dos subidas de ficheros crean siempre en `UPLOADED`. Lo usan el handler de creación, la subida de ficheros de administración y la subida del proveedor en el portal; un canal futuro (buzón de correo) lo reutilizará en lugar de crear su propio camino. Si la creación falla no se encola nada. Si el documento se persistió pero el encolado falla, el servicio borra el documento recién creado y relanza el error original del encolado: la recepción entera falla sin dejar restos y el cliente puede reintentar con el mismo id. Si ese borrado compensatorio también falla, se registra en el log (id del documento y ambos mensajes) y se sigue lanzando el error original del encolado. Las subidas borran el fichero ya escrito ante cualquier error de la recepción. En el caso de doble fallo (encolado y borrado), el documento sobrevive en `UPLOADED` sin job y apuntando a un fichero borrado; el log identifica su id para retirarlo a mano.

### Casos exhaustivos

| # | Resultado de la creación | Resultado del encolado | Efecto                                                                 |
| - | ------------------------ | ---------------------- | ---------------------------------------------------------------------- |
| 1 | ok                       | ok                     | documento persistido y job encolado con `jobId` = id del documento     |
| 2 | falla                    | no se intenta          | se relanza el error original; la subida borra el fichero ya escrito    |
| 3 | ok                       | falla                  | se borra el documento y se relanza el error del encolado; la subida borra el fichero |
| 4 | ok                       | falla, y falla el borrado | se registra el fallo del borrado y se relanza el error del encolado; la subida borra el fichero y el documento queda huérfano (retirada manual) |
| 5 | ok, estado distinto de `UPLOADED` (o sin estado) | no se intenta | documento persistido; no se encola nada; el estado no cambia |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.ts:58` — crea, encola solo desde `UPLOADED` y, si el encolado falla, borra el documento y relanza el error original
- `backend/src/@app/business-partner-portal/supplier-document/application/create/business-partner-portal-create-supplier-document.handler.ts:50` — canal de creación genérico
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.ts:222` — subida de administración (borra el fichero ante cualquier error de la recepción)
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document-tenant.handler.ts:201` — subida del proveedor en el portal (borra el fichero ante cualquier error de la recepción)

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.spec.ts:'persists the document first and then enqueues its extraction job with jobId = document id'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.spec.ts:'enqueues nothing when the document could not be persisted, and rethrows the original error'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.spec.ts:'only creates, enqueuing nothing, a document created %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.spec.ts:'deletes the just-created document and rethrows the original error when the enqueue fails'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.spec.ts:'still throws the original enqueue error, and logs both, when the compensating delete fails'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-reception.service.spec.ts:'deletes nothing when the enqueue succeeds'`
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.spec.ts:'deletes the blob and rethrows the original error when the reception fails on the extraction enqueue'`
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document-tenant.handler.spec.ts:'deletes the blob and rethrows the original error when the reception fails on the extraction enqueue'`
- `backend/src/@app/business-partner-portal/supplier-document/application/create/business-partner-portal-create-supplier-document.handler.spec.ts:'accepts a payload with explicit null tenantId/businessPartnerId when the channel is EMAIL'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-003** — mismo agregado; el handler de creación comprueba el vínculo 1:1 antes de llamar al servicio de recepción.

---

## BR-BPP-SUPPLIER-DOCUMENT-010 — Las lecturas tenant de supplier-document devuelven solo documentos del tenant del llamante; excluyen los de otros tenants y los que no tienen tenant, y solo admiten en la `query` y el `constraint` filtros y ordenaciones sobre columnas propias del documento: rechazan `relations` y cualquier filtro sobre una relación porque las relaciones no se acotan por tenant

| Campo     | Valor |
| --------- | ----- |
| Estado    | `derogated` |
| Severidad | `blocking` |
| Origen    | `openspec/changes/archive/2026-10-05-resolve-scaffold-additional-apis/proposal.md` |

### Enunciado

Las lecturas `tenant/paginate` y `tenant/find-by-id` de `supplier-document` devuelven solo documentos cuyo `tenantId` está en los `dTenants` de quien llama; los documentos de otro tenant y los que no tienen tenant (`tenantId` nulo) nunca aparecen. Como `@TenantConstraint` solo acota la fila raíz, la `query` y el `constraint` solo admiten `where`, `order`, `limit` y `offset` sobre columnas propias del documento; cualquier otra forma (`relations`, `include`, `aggregation`, un filtro sobre una relación dentro de `where`, una ruta con punto en `order`, un valor que no sea un objeto) se rechaza con 400 `businessPartnerPortal.error.tenantReadStatementNotAllowed`. La columna `notes` es interna: no se puede filtrar ni ordenar por ella y nunca sale en la respuesta.

### Casos exhaustivos

| #   | Petición | Resultado |
| --- | -------- | --------- |
| 1   | Documento del tenant de quien llama | Se devuelve, sin `notes` |
| 2   | Documento de otro tenant | `paginate` no lo incluye; `find-by-id` responde not-found |
| 3   | Documento con `tenantId` nulo | Igual que el caso 2 |
| 4   | Cuenta con `dTenants = []` | Página vacía |
| 5   | `constraint` del cliente que nombra otro tenant | Estrecha el resultado y nunca lo amplía (se combina con AND) |
| 6   | `relations` o `include` en `query` o `constraint` | 400 |
| 7   | Filtro sobre una relación dentro de `where`, también anidado en `and`/`or`/`not` | 400 |
| 8   | `order` con ruta de punto, o `aggregation` | 400 |
| 9   | `where` u `order` sobre `notes` | 400 |
| 10  | `query` o `constraint` que no es un objeto | 400 (`null` cuenta como ausente) |

### Implementa

- `backend/src/@api/business-partner-portal/supplier-document/resolvers/business-partner-portal-paginate-supplier-document-tenant.resolver.ts:24` y `.../business-partner-portal-find-by-id-supplier-document-tenant.resolver.ts:24` — `@TenantConstraint` sobre `tenantId` con `nullable: false`.
- `backend/src/@api/business-partner-portal/supplier-document/controllers/business-partner-portal-paginate-supplier-document-tenant.controller.ts:32` y `.../business-partner-portal-find-by-id-supplier-document-tenant.controller.ts:33` — lo mismo en REST.
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-assert-tenant-read-statement.function.ts:8-10,55-61` — lista permitida de columnas propias (sin `notes`) y rechazo con 400.
- `backend/src/@app/business-partner-portal/supplier-document/application/paginate/business-partner-portal-paginate-supplier-document-tenant.handler.ts:29,38` — valida `query` y `constraint` antes del servicio y quita `notes` de las filas.
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.ts:39,54` — valida el `constraint` y quita `notes` del documento.

### Tests

- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts` — bloques «tenant/paginate returns only the documents of the caller tenant» (:194), «tenant/find-by-id resolves only a document of the caller tenant» (:246) y «tenant reads reject relations instead of walking into other tenants» (:356).
- `backend/src/@api/business-partner-portal/supplier-document/resolvers/business-partner-portal-supplier-document-tenant-isolation.spec.ts`.
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-assert-tenant-read-statement.function.spec.ts`.
- Specs de los handlers `business-partner-portal-paginate-supplier-document-tenant.handler.spec.ts` y `business-partner-portal-find-by-id-supplier-document-tenant.handler.spec.ts`.

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-004** — `find-by-id` tenant firma `file.url` antes de devolver el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-011** — los permisos de portal que abren estas lecturas.

---

### Derogación

Derogada el 2026-10-19 a partir del cambio archivado `openspec/changes/archive/2026-10-19-scope-tenant-constraint-relations/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-BPP-SUPPLIER-DOCUMENT-011 — Los endpoints tenant de supplier-document se autorizan con permisos de portal propios (`tenantSupplierDocument.*`), separados de los de administración

| Campo     | Valor |
| --------- | ----- |
| Estado    | `active` |
| Severidad | `blocking` |
| Origen    | `openspec/changes/archive/2026-10-05-resolve-scaffold-additional-apis/proposal.md` |

### Enunciado

Los endpoints tenant de `supplier-document` se autorizan con permisos propios del portal, `businessPartnerPortal.tenantSupplierDocument.get` (lecturas tenant) y `.create` (subida `upload-files` tenant), separados de los de administración (`supplierDocument.*`). Así, un rol de proveedor recibe solo esos permisos y no puede llamar a las lecturas de administración, que no filtran por tenant. Los permisos se siembran con `roleIds: []`; asignarlos a un rol es manual.

### Casos exhaustivos

| #   | Cuenta con | Llama a | Resultado |
| --- | ---------- | ------- | --------- |
| 1   | `tenantSupplierDocument.get` | `tenant/paginate`, `tenant/find-by-id` | Permitido (y acotado por BR-BPP-SUPPLIER-DOCUMENT-010) |
| 2   | solo `tenantSupplierDocument.get` | `paginate` de administración | 403 |
| 3   | `tenantSupplierDocument.create` | `upload-files` tenant | Permitido |
| 4   | solo `supplierDocument.update` | `upload-files` tenant | 403 |

### Implementa

- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts:189,195` — siembra de los dos permisos.
- `backend/src/@api/business-partner-portal/supplier-document/resolvers/business-partner-portal-upload-files-supplier-document-tenant.resolver.ts:32` y `backend/src/@api/business-partner-portal/supplier-document/controllers/business-partner-portal-upload-files-supplier-document-tenant.controller.ts:17` — `@Auth('businessPartnerPortal.tenantSupplierDocument.create')`.

### Tests

- `backend/src/@api/business-partner-portal/supplier-document/resolvers/business-partner-portal-supplier-document-tenant-auth-metadata.spec.ts`.
- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts` — bloque «the tenant permission does not open the admin reads» (:331).

---

## BR-BPP-SUPPLIER-DOCUMENT-015 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-013: la extracción concilia los importes de línea con los totales leídos y convierte a neto los que vienen con el impuesto incluido

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-259 (conciliar en la extracción los importes de línea con impuestos incluidos); sustituye a BR-BPP-SUPPLIER-DOCUMENT-013 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `ocrConfidenceScore`, `processedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header (incluida la dirección del proveedor y `extractedData`), purchase-invoice-position (`positionTotal`), purchase-invoice-position-tax, purchase-invoice-tax-breakdown, purchase-invoice-trace |

### Enunciado

La clasificación es la de BR-BPP-SUPPLIER-DOCUMENT-006 (confianza del OCR frente a los umbrales `discardThreshold` y `doubtThreshold` de key-value, leídos en CADA job): `isInvoice = false` o `confidence < discardThreshold` da `NOT_INVOICE` y `DISCARDED`; `confidence < doubtThreshold` da `DOUBTFUL`; en otro caso `INVOICE`; los dos últimos con estado `PROCESSED`. Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta original completa, `ocrConfidenceScore` por 100 con 2 decimales, `classification`, `status`, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el OCR leyó y nada más, salvo el importe de las líneas, que se concilia con los totales leídos: `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, los importes de cabecera (0 cuando faltan) y la dirección del proveedor (`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, cada una recortada a la longitud de su columna y `NULL` cuando el OCR no la leyó, y `supplierCountryCode` solo cuando el país leído son exactamente dos letras, en mayúsculas; cualquier otro valor lo deja a `NULL` para no inventar nunca un código); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después, BR-BPP-PURCHASE-INVOICE-HEADER-004) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Algunas facturas imprimen el importe de cada línea CON el impuesto incluido y el desglose de base e impuesto al pie. Por eso, antes de escribir, el job prueba las dos lecturas de las líneas, en este orden, con una tolerancia que es `totalAmountTolerance` de la sociedad del documento (un céntimo, `0.01`, si no tiene sociedad) y con las sumas redondeadas a céntimos: (1) si la suma de las líneas coincide con el subtotal leído, las líneas son netas y se guardan tal como se leyeron; (2) si no, y coincide con el total leído, las líneas llevan el impuesto incluido y cada importe se convierte a neto — con el porcentaje de la propia línea cuando lo trae (`importe / (1 + porcentaje / 100)`) y, si no, proporcionalmente (`importe x subtotal / total`) —, con cada resultado redondeado a céntimos y el resto del redondeo sumado a la línea de mayor importe (la primera si hay empate), de modo que la suma de las líneas sea EXACTAMENTE el subtotal; un resto mayor que la tolerancia más medio céntimo por línea convertida no es redondeo (el porcentaje de alguna línea no casa con el pie) y la factura sigue la vía 3; (3) si no coincide con ninguno, si el resto no es redondeo, o si el OCR no leyó el subtotal o el total, los importes se guardan tal como se leyeron y la revisión muestra los avisos de BR-BPP-PURCHASE-INVOICE-HEADER-012 (esta regla no los duplica). El importe convertido se escribe en `positionTotal` y en las posiciones de `extractedData`; `ocrData`, los importes de cabecera y el desglose de impuestos conservan lo leído. Una línea sin importe queda fuera de las sumas. Toda conversión escribe en la misma transacción una traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` con el subtotal, el total, la tolerancia y, por posición, el importe antes y después; sin conversión no se escribe traza. La sociedad se lee antes de abrir la transacción. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-015.

### Casos exhaustivos

| # | Clasificación | Resultado en base de datos |
| - | ------------- | -------------------------- |
| 1 | `NOT_INVOICE` | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`     | Documento + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`    | Igual que `INVOICE`; la factura acabará en `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-015) |
| 4 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea, de la traza o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 5 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |
| 6 | `INVOICE` o `DOUBTFUL`, y el OCR leyó la dirección con país de dos letras (`ES` o `es`) | `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` con lo leído y `supplierCountryCode` = `ES` |
| 7 | `INVOICE` o `DOUBTFUL`, y el país leído no son dos letras (`ESP`, `Spain`) o falta | `supplierCountryCode` a `NULL`; el resto de la dirección se guarda |
| 8 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó dirección | Los seis campos de dirección a `NULL` |
| 9 | `INVOICE` o `DOUBTFUL`, y algún valor de dirección supera su columna | Se recorta a 255 (líneas), 128 (ciudad, provincia) o 64 (código postal) |
| 10 | Las líneas suman el subtotal leído (dentro de la tolerancia) | Vía 1: `positionTotal` tal como se leyó; sin traza |
| 11 | Las líneas suman el subtotal y este es igual al total (factura sin impuesto) | Vía 1: el subtotal se prueba primero, no se convierte nada |
| 12 | Las líneas suman el total y no el subtotal, y todas traen porcentaje (factura NOVOTEL 2026/000001: líneas 261,00, subtotal 237,27, IVA 10 %) | Vía 2: cada `positionTotal` = importe / 1,10 redondeado; el resto del redondeo va a la línea mayor; la suma es exactamente el subtotal; `extractedData` lleva los mismos importes; traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` |
| 13 | Las líneas suman el total y no el subtotal, y ninguna trae porcentaje | Vía 2: cada `positionTotal` = importe x subtotal / total redondeado; el resto del redondeo va a la línea mayor (a la primera si hay empate), sea positivo o negativo; la suma es exactamente el subtotal |
| 14 | Las líneas suman el total y no el subtotal, y unas traen porcentaje y otras no | Vía 2: cada línea se convierte con su método; el resto del redondeo va a la línea mayor |
| 15 | Una línea sin importe en una conversión | Queda sin importe (`positionTotal` 0) y fuera de las sumas; en la traza, `before` y `after` a `null` |
| 16 | Las líneas no suman ni el subtotal ni el total | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) de BR-BPP-PURCHASE-INVOICE-HEADER-012 |
| 17 | El OCR no leyó el subtotal o el total | Vía 3: nunca se convierte |
| 18 | La sociedad del documento tiene `totalAmountTolerance` (por ejemplo 0,05) | Las sumas se comparan con esa tolerancia; la traza la registra |
| 19 | El documento no tiene sociedad | Tolerancia de un céntimo (`0.01`); no se lee ninguna sociedad |
| 20 | Las líneas suman el total, pero el resto de la conversión supera la tolerancia más medio céntimo por línea (líneas 110 y 110 al 21 % con subtotal 200 y total 220: resto 18,18) | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `LINES_VS_SUBTOTAL` |
| 21 | Las líneas suman el total y el resto supera la tolerancia, pero no medio céntimo por línea (cuatro líneas de 4,24 al 21 %, subtotal 14,02, total 16,96, sin sociedad: resto 0,02 ≤ 0,03) | Vía 2: es redondeo; el resto va a la línea mayor y la suma es exactamente el subtotal |

### Asunciones a verificar

- **[ASUNCIÓN]**: el OCR devuelve el porcentaje de la línea (`taxRate`) cuando la línea lo imprime; si no lo imprime, la conversión proporcional supone un único tipo de impuesto repartido por igual entre las líneas sin porcentaje.
- **[ASUNCIÓN]**: `unitPrice` y `subtotal` de la posición (cantidad x precio unitario, o el importe impreso si falta alguno) NO se convierten: la validación de impuestos y la derivación de la revisión solo leen `positionTotal`, y la pantalla de detalle solo muestra el precio unitario como texto informativo. Un seguimiento puede convertirlos si se necesita coherencia en el análisis de costes.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts` — `businessPartnerPortalReconcileInvoiceLineAmounts()`: las tres vías y la conversión a neto con el resto en la línea mayor
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice()`: escribe el importe conciliado en `positionTotal` y en `extractedData`, y devuelve `lineAmountsConversion`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — `main()`: lee la tolerancia de la sociedad y escribe la traza en la transacción única
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `classify()`: regla de descarte y de duda
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `supplierAddress` en la cabecera normalizada del puerto OCR (`NULL` en conjunto si no hay dirección)

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'isInvoice=%s confidence=%s -> classification %s, status %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'stores the net amounts and writes the conversion trace in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'commits no invoice when the trace write fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'writes no trace when the lines are read as printed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'compares the sums with the total tolerance of the legal entity of the document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'uses one cent without a legal entity and reads no entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'writes the address fields and an alpha-2 country code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'cuts over-long values to the column length'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'stores the net amount in positionTotal and in the snapshot positions, with the line percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'converts proportionally when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports the conversion with the amounts before and after, per position'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports a null amount of a line as null before and after'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reads the lines as net when they add up to the subtotal, and reports no conversion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'keeps the amounts as read and reports no conversion when the lines add up to neither'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'matches the totals within the tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'does not touch the OCR result it maps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps them as read within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'prefers the subtotal when it also equals the total (no tax)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts each amount with the percentage of its line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts proportionally by subtotal / total when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts the rounding remainder on the largest line so the sum is exactly the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'takes a negative remainder from the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'mixes both methods: lines with a percentage use it, the others the proportion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts a non-zero rounding remainder of a mixed reading on the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not convert when the rounding remainder exceeds the tolerance (percentage misread)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'accepts the rounding drift of several lines beyond the tolerance'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'leaves a line without amount as null and out of the sums'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'matches the total within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not match the total with a tolerance of one cent when it is two cents off'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'does not convert when %s was not read'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'supplier address' > 'maps VendorAddress field by field'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-013** — derogada por esta regla; misma redacción más la conciliación de los importes de línea.
- **BR-BPP-SUPPLIER-DOCUMENT-006** — clasificación, conservada desde 012.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo de escritura única, dentro de la transacción de la factura, y la conversión no lo toca.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-014** — una clave de configuración ausente hace fallar el job antes de llamar al OCR.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — los avisos de la validación aritmética que la vía 3 deja a la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — flujo que sigue a la confirmación de la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — la identificación que resuelve `businessPartnerId` y copia datos fiscales sin tocar esta dirección.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia del maestro nunca toca los campos de dirección que esta regla escribe.

### Derogación

Derogada el 2026-10-13 por **BR-BPP-SUPPLIER-DOCUMENT-018** (Backlog T-265). Razón: el documento cuya factura crea la extracción termina en `LINKED` con `linkedAt` en la misma transacción, no en `PROCESSED`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-SUPPLIER-DOCUMENT-016 — La extracción deduce el porcentaje del desglose de impuestos que el OCR leyó solo con la cuota, si casa con un único impuesto de compras del catálogo

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-264 (deducir en la extracción el porcentaje del impuesto cuando el OCR no lo lee); extiende BR-BPP-SUPPLIER-DOCUMENT-018 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/purchase-invoice-header (`extractedData`), purchase-invoice-position-tax, purchase-invoice-tax-breakdown, purchase-invoice-trace |

### Enunciado

A veces el OCR devuelve el desglose de impuestos con una sola fila que trae únicamente la cuota (`taxAmount`), sin porcentaje ni base, aunque el PDF los imprime. Sin porcentaje, la factura nace con la fila «Impuesto sin identificar», sin impuestos en las líneas y con el aviso de total calculado distinto del leído (BR-BPP-PURCHASE-INVOICE-HEADER-012), y la cuota que se calcula al asignar el impuesto a mano parte de un estado parcial.

Antes de crear la factura, la extracción deduce el porcentaje si, y solo si, se cumplen las cuatro condiciones a la vez: (1) el desglose leído tiene exactamente UNA fila y esa fila no trae porcentaje ni base, pero sí cuota; (2) el subtotal y el total están leídos, el subtotal no es 0 y `subtotal + cuota` cuadra con el total dentro de la tolerancia (`totalAmountTolerance` de la sociedad del documento, leída antes de la transacción, o un céntimo si el documento no tiene sociedad); (3) EXACTAMENTE un impuesto activo de compras del país de la sociedad (puerto `BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER`; sin sociedad no hay país y no se deduce) da la cuota leída, es decir, `redondear(subtotal x porcentaje / 100)` difiere de la cuota leída como mucho la tolerancia de fila de la sociedad (`rowAmountTolerance`, la misma de BR-BPP-PURCHASE-INVOICE-HEADER-011; la tolerancia total solo se usa en la suma de la condición 2). La comparación es por importe y no por el porcentaje `cuota / subtotal`, porque la cuota está redondeada a céntimos y en un subtotal pequeño ese cociente se aparta del porcentaje real (subtotal 9,09, cuota 0,91: 10,01 %). Solo participan los impuestos que suman al total: se excluyen las retenciones (categorías `WITHHOLDING` y `RENTAL_WITHHOLDING`), porque la suma `subtotal + cuota` no se cumple con ellas. La selección territorial es la de la validación de impuestos (BR-BPP-PURCHASE-INVOICE-HEADER-010): entre los impuestos que casan, los de la región de la sociedad ganan a los nacionales cuando hay alguno. (4) ninguna de las condiciones anteriores falla. Si falla cualquiera, no se deduce nada, no se escribe traza y la factura queda como la dejaría BR-BPP-SUPPLIER-DOCUMENT-018.

El catálogo solo se lee cuando las condiciones (1) y (2) ya se cumplen, para que una factura corriente no pague esa lectura. Al deducir: la fila del desglose recibe `base` = el subtotal leído y `percentage` = el del impuesto del catálogo (no el cociente), y la cuota leída no cambia; si las líneas venían con el impuesto incluido (vía 2 de BR-BPP-SUPPLIER-DOCUMENT-018), cada línea sin porcentaje recibe un impuesto con el porcentaje deducido (los importes de línea ya convertidos no cambian). Los valores deducidos se escriben en las filas de la factura y en `extractedData`, igual que los importes convertidos, y `ocrData` no cambia (BR-BPP-SUPPLIER-DOCUMENT-040). La deducción escribe, en la MISMA transacción que la factura, una traza `TAX_RATE_DEDUCED` con el subtotal, la cuota, el total, la tolerancia y el porcentaje deducido. La deducción solo completa datos de la fila; la coincidencia con el catálogo y las validaciones aritméticas posteriores siguen siendo las de la identificación (BR-BPP-PURCHASE-INVOICE-HEADER-012, BR-BPP-PURCHASE-INVOICE-HEADER-045).

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Una fila con solo cuota 23,73; subtotal 237,27; total 261,00; catálogo con un único 10 % (factura NOVOTEL 2026/000001) | Se deduce 10 %; la fila queda con `base` 237,27, `percentage` 10 y cuota 23,73; traza `TAX_RATE_DEDUCED` |
| 2 | El caso 1 con las líneas con el impuesto incluido (vía 2) | Además, cada línea sin porcentaje recibe un impuesto del 10 %; las que ya traían porcentaje lo conservan |
| 3 | El caso 1 con las líneas leídas como netas (vía 1) | Solo se completa la fila del desglose; las líneas quedan sin impuesto |
| 4 | El desglose tiene dos o más filas, o ninguna | No se deduce nada |
| 5 | La fila ya trae porcentaje, o ya trae base, o no trae cuota | No se deduce nada |
| 6 | El OCR no leyó el subtotal o el total, o el subtotal es 0 | No se deduce nada |
| 7 | `subtotal + cuota` no cuadra con el total fuera de la tolerancia | No se deduce nada |
| 8 | Total a 0,04 de `subtotal + cuota` con tolerancia de la sociedad de 0,05 | Cuadra: se deduce |
| 9 | Factura al 10 % y al 21 % leída en UNA sola fila (base 100 + 100, cuota 31, total 231): porcentaje 14,3 % | Ningún impuesto del catálogo da la cuota 31 sobre 200: no se deduce, sin traza |
| 10 | Dos o más impuestos del catálogo dan la cuota leída dentro de la tolerancia (subtotal 0,10, cuota 0,01: 10 % y 21 %) | No se deduce nada |
| 11 | Ticket pequeño: subtotal 9,09, cuota 0,91, total 10,00 (el cociente da 10,01 %) | 10 %: el impuesto del 10 % da 0,91 sobre 9,09 |
| 12 | Subtotal 12,34, cuota 2,59, total 14,93 | 21 % |
| 13 | Sociedad de Canarias, subtotal 100, cuota 7, total 107; el catálogo tiene IGIC 7 % (regional) y una retención IRPF 7 % | La deducción escribe 7 %: solo el IGIC da la cuota leída una vez excluidas las retenciones. La fila no lleva id de impuesto: la validación de impuestos posterior (BR-BPP-PURCHASE-INVOICE-HEADER-010, su caso 18) sigue viendo IGIC 7 + IRPF 7 y, sin posición fiscal, emite `TAX_AMBIGUOUS`, igual que si el OCR hubiera leído el 7 % directamente |
| 14 | Sociedad peninsular, subtotal 220, cuota 33, total 253 (15 % mezclado) y el único 15 % del catálogo es una retención IRPF | No se deduce: las retenciones no suman al total |
| 15 | Sociedad peninsular, subtotal 100, cuota 3, total 103 y el 3 % del catálogo es IGIC (regional de Canarias) | No se deduce: un impuesto de otra región no es candidato |
| 16 | La cuota y el subtotal no cuadran con el total, o el desglose ya trae porcentaje | No se lee el catálogo del país |
| 17 | El documento no tiene sociedad | No se lee el catálogo ni se deduce nada |
| 18 | Cuota a 4 céntimos del importe del catálogo con `rowAmountTolerance` 0,02 y `totalAmountTolerance` 0,10, y la suma cuadra | No se deduce: la coincidencia usa la tolerancia de fila |
| 19 | Falla la escritura de la traza | No queda nada escrito (misma transacción) y el reintento repite el OCR |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.ts` — `businessPartnerPortalReadDeducibleBreakdown()` (condiciones 1 y 2, sin catálogo) y `businessPartnerPortalDeduceBreakdownTaxRate()` (condición 3: coincidencia por importe, sin retenciones, selección territorial de `businessPartnerPortalSelectTerritorialTaxes()`)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice()`: completa la fila del desglose y los impuestos de las líneas (vía 2) en las filas y en `extractedData`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — `main()`: lee el catálogo de la sociedad, decide la deducción antes de la transacción y escribe la traza en la transacción única

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'deduces 10 % for the NOVOTEL invoice and reports the figures it used'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'returns the percentage of the catalog tax, not the ratio cuota / subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'matches the amount within the row tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'deduces nothing' > 'when the amount is further from the catalog amount than the row tolerance, even if the sum holds'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'accepts figures that add up within the tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'deduces nothing' > 'when no catalog tax gives that amount (10 % and 21 % in one row: 14.3 %)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'deduces nothing' > 'when two catalog taxes give that amount within the tolerance (tiny subtotal)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'returns null' > 'with two breakdown rows'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'returns null' > 'when subtotal plus tax amount does not add up to the total'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'deduced tax rate of the breakdown' > 'completes the breakdown row with the subtotal as base and the deduced percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'deduced tax rate of the breakdown' > 'gives the lines without percentage a tax when the lines were tax inclusive'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'deduced tax rate of the breakdown' > 'leaves the lines without tax when they were read as net'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'breakdown read with only the tax amount' > 'completes the breakdown and the line taxes and writes the trace in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'breakdown read with only the tax amount' > 'commits no invoice when the trace write fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'breakdown read with only the tax amount' > 'deduces nothing and writes no trace when the percentage matches no catalog tax'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'breakdown read with only the tax amount' > 'deduces nothing without a legal entity: there is no country catalog to match'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'matches by amount, not by rounded percentage: %s'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'deduces nothing' > 'when the only match is a withholding: a blended 15 % on a mainland entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'deduces nothing' > 'when the match is a regional tax of another region (mainland 3 % is not IGIC 3)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-deduce-breakdown-tax-rate.function.spec.ts:'prefers the tax of the legal entity region: a Canary entity at 7 % deduces IGIC 7, not IRPF 7'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'deduced tax rate of the breakdown' > 'keeps the percentage a line already read, even when the deduced one differs'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'breakdown read with only the tax amount' > 'does not read the tax catalog when the breakdown already carries its percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'breakdown read with only the tax amount' > 'does not read the catalog when the figures do not add up to the total'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'breakdown read with only the tax amount' > 'scopes the catalog to the region of the legal entity and excludes withholdings'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-018** — conciliación de los importes de línea; la deducción se aplica sobre su resultado sin cambiar los importes.
- **BR-BPP-SUPPLIER-DOCUMENT-040** — `ocrData` sigue siendo de solo lectura en la API y la deducción no lo toca.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — los avisos de la validación aritmética que una fila sin deducir sigue produciendo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-045** — la validación fiscal de `PROCESSING` que casa las filas con el catálogo.

---

## BR-BPP-SUPPLIER-DOCUMENT-017 — Un documento `LINKED` deja la bandeja de documentos por procesar del back office y ya no admite escrituras de `supplier-document`

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-265 (la bandeja de documentos de proveedor mostraba los documentos que ya tienen factura); extiende BR-BPP-SUPPLIER-DOCUMENT-018 |
| Trigger en | business-partner-portal/supplier-document (lecturas y escrituras de back office) |
| Efecto en  | business-partner-portal/supplier-document (`status`, `linkedAt`)                               |

### Enunciado

El estado final del documento con factura (`LINKED` y `linkedAt`, en la misma transacción que la factura) lo fija BR-BPP-SUPPLIER-DOCUMENT-018. Un documento con factura pertenece al módulo de facturas de compra, sea cual sea su estado: `supplier-document` es solo la etapa previa al vínculo. Por eso, una vez `LINKED`, toda operación pasa a la factura y ninguna escritura de `supplier-document` (actualizar, borrar, rechazar, validar, recuperar) acepta un documento `LINKED`; la única lectura que lo devuelve es `find-by-id`, con la que la revisión de la factura lee su fichero. Solo la extracción lleva un documento a `LINKED`: `update-by-id` rechaza también un payload con `status: LINKED`. La bandeja «Documentos de proveedor» del back office es la de documentos por procesar: los handlers de back office `paginate`, `get` y `find` excluyen SIEMPRE los `LINKED`, para cualquier llamante, añadiendo `status ne LINKED` al `constraint` con un `and` (un filtro del cliente solo puede acotar, nunca ampliar; en `paginate` el `constraint` gobierna también el total). `find-by-id` NO se filtra: la revisión de la factura lee por él el fichero de su documento `LINKED` (URL firmada). La lectura tenant tiene su propio handler y no cambia. `DISCARDED`, `REJECTED` y `ERROR` siguen visibles. La lectura del proveedor (`supplier-document/tenant/paginate`, BR-BPP-SUPPLIER-DOCUMENT-010) no filtra por estado: devuelve sus documentos `LINKED` igual que los demás. Una migración de datos pasó a `LINKED` todos los documentos que ya tenían factura, con `linkedAt` = `processedAt` (o, si faltaba, `updatedAt` o `createdAt`).

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | `paginate`, `get` o `find` del back office, con o sin `constraint` y con o sin `where` propio | No devuelven los documentos `LINKED` (ni el total los cuenta); sí `DISCARDED`, `REJECTED`, `ERROR` y los demás. Un filtro del cliente `status eq LINKED` no los recupera |
| 2 | `find-by-id` de un documento `LINKED` | Lo devuelve: la revisión de la factura lee su fichero |
| 3 | Lectura tenant del proveedor | Devuelve todos sus documentos, `LINKED` incluidos |
| 4 | `update-by-id` o `delete-by-id` sobre un documento `LINKED` | `BadRequestException` («cannot be updated/deleted from status: LINKED»); no se llama al servicio de escritura |
| 5 | Documento con factura anterior a esta regla, en cualquier estado | La migración lo pasa a `LINKED` con `linkedAt` = `processedAt` (o su sustituto) |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-exclude-linked-supplier-documents.function.ts` — `businessPartnerPortalExcludeLinkedSupplierDocuments()`: añade `status ne LINKED` al `constraint` con un `and`
- `backend/src/@app/business-partner-portal/supplier-document/application/paginate/business-partner-portal-paginate-supplier-documents.handler.ts` — `main()`: aplica la exclusión al `constraint` (filas y total)
- `backend/src/@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.handler.ts` — `main()`: aplica la exclusión
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.handler.ts` — `main()`: aplica la exclusión
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.ts` — `main()`: rechaza un documento `LINKED` (estado almacenado) antes de persistir
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.handler.ts` — `main()`: rechaza borrar un documento `LINKED`
- `backend/src/database/migrations/drizzle/20261013085856_link-supplier-documents-with-invoice/migration.sql` — migración de datos de los documentos que ya tenían factura

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/application/paginate/business-partner-portal-paginate-supplier-documents.handler.spec.ts:'LINKED exclusion'`
- `backend/src/@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.handler.spec.ts:'LINKED exclusion'`
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.handler.spec.ts:'LINKED exclusion'`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'LINKED document' > 'rejects the update from the STORED status, whatever the payload says — update service NOT called'`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'LINKED document' > 'still updates a document that is not LINKED'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.handler.spec.ts:'rejects deleting a LINKED document — delete service NOT called'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.handler.spec.ts:'deletes a %s document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'moves the document to LINKED with linkedAt in the same write as the link, overriding the PROCESSED outcome'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-018** — fija `LINKED` y `linkedAt` en la transacción de la extracción; esta regla decide qué se hace con ese estado.
- **BR-BPP-SUPPLIER-DOCUMENT-010** — la lectura tenant, que no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-003** — vínculo 1:1 documento↔factura.

---

## BR-BPP-SUPPLIER-DOCUMENT-018 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-015: la extracción concilia los importes de línea con los totales leídos y deja el documento con factura en `LINKED` con `linkedAt`, en la misma transacción

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-265 (sacar de la bandeja los documentos ya enlazados a una factura); sustituye a BR-BPP-SUPPLIER-DOCUMENT-015 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `ocrConfidenceScore`, `processedAt`, `linkedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header (incluida la dirección del proveedor y `extractedData`), purchase-invoice-position (`positionTotal`), purchase-invoice-position-tax, purchase-invoice-tax-breakdown, purchase-invoice-trace |

### Enunciado

La clasificación es la de BR-BPP-SUPPLIER-DOCUMENT-006 (confianza del OCR frente a los umbrales `discardThreshold` y `doubtThreshold` de key-value, leídos en CADA job): `isInvoice = false` o `confidence < discardThreshold` da `NOT_INVOICE` y `DISCARDED`; `confidence < doubtThreshold` da `DOUBTFUL`; en otro caso `INVOICE`; los dos últimos con la clasificación de BR-BPP-SUPPLIER-DOCUMENT-006 (`PROCESSED` solo mientras no haya factura). Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta original completa, `ocrConfidenceScore` por 100 con 2 decimales, `classification`, `status` a `LINKED` —no a `PROCESSED`: el documento ya tiene factura— y `linkedAt` con el instante de la escritura, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el OCR leyó y nada más, salvo el importe de las líneas, que se concilia con los totales leídos: `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, los importes de cabecera (0 cuando faltan) y la dirección del proveedor (`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, cada una recortada a la longitud de su columna y `NULL` cuando el OCR no la leyó, y `supplierCountryCode` solo cuando el país leído son exactamente dos letras, en mayúsculas; cualquier otro valor lo deja a `NULL` para no inventar nunca un código); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después, BR-BPP-PURCHASE-INVOICE-HEADER-059) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Algunas facturas imprimen el importe de cada línea CON el impuesto incluido y el desglose de base e impuesto al pie. Por eso, antes de escribir, el job prueba las dos lecturas de las líneas, en este orden, con una tolerancia que es `totalAmountTolerance` de la sociedad del documento (un céntimo, `0.01`, si no tiene sociedad) y con las sumas redondeadas a céntimos: (1) si la suma de las líneas coincide con el subtotal leído, las líneas son netas y se guardan tal como se leyeron; (2) si no, y coincide con el total leído, las líneas llevan el impuesto incluido y cada importe se convierte a neto — con el porcentaje de la propia línea cuando lo trae (`importe / (1 + porcentaje / 100)`) y, si no, proporcionalmente (`importe x subtotal / total`) —, con cada resultado redondeado a céntimos y el resto del redondeo sumado a la línea de mayor importe (la primera si hay empate), de modo que la suma de las líneas sea EXACTAMENTE el subtotal; un resto mayor que la tolerancia más medio céntimo por línea convertida no es redondeo (el porcentaje de alguna línea no casa con el pie) y la factura sigue la vía 3; (3) si no coincide con ninguno, si el resto no es redondeo, o si el OCR no leyó el subtotal o el total, los importes se guardan tal como se leyeron y la revisión muestra los avisos de BR-BPP-PURCHASE-INVOICE-HEADER-012 (esta regla no los duplica). El importe convertido se escribe en `positionTotal` y en las posiciones de `extractedData`; `ocrData`, los importes de cabecera y el desglose de impuestos conservan lo leído. Una línea sin importe queda fuera de las sumas. Toda conversión escribe en la misma transacción una traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` con el subtotal, el total, la tolerancia y, por posición, el importe antes y después; sin conversión no se escribe traza. La sociedad se lee antes de abrir la transacción. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-044.

### Casos exhaustivos

| # | Clasificación | Resultado en base de datos |
| - | ------------- | -------------------------- |
| 1 | `NOT_INVOICE` | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`     | Documento (en `LINKED`, con `linkedAt`) + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`    | Igual que `INVOICE`; la factura acabará en `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-044) |
| 4 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea, de la traza o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 5 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |
| 6 | `INVOICE` o `DOUBTFUL`, y el OCR leyó la dirección con país de dos letras (`ES` o `es`) | `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` con lo leído y `supplierCountryCode` = `ES` |
| 7 | `INVOICE` o `DOUBTFUL`, y el país leído no son dos letras (`ESP`, `Spain`) o falta | `supplierCountryCode` a `NULL`; el resto de la dirección se guarda |
| 8 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó dirección | Los seis campos de dirección a `NULL` |
| 9 | `INVOICE` o `DOUBTFUL`, y algún valor de dirección supera su columna | Se recorta a 255 (líneas), 128 (ciudad, provincia) o 64 (código postal) |
| 10 | Las líneas suman el subtotal leído (dentro de la tolerancia) | Vía 1: `positionTotal` tal como se leyó; sin traza |
| 11 | Las líneas suman el subtotal y este es igual al total (factura sin impuesto) | Vía 1: el subtotal se prueba primero, no se convierte nada |
| 12 | Las líneas suman el total y no el subtotal, y todas traen porcentaje (factura NOVOTEL 2026/000001: líneas 261,00, subtotal 237,27, IVA 10 %) | Vía 2: cada `positionTotal` = importe / 1,10 redondeado; el resto del redondeo va a la línea mayor; la suma es exactamente el subtotal; `extractedData` lleva los mismos importes; traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` |
| 13 | Las líneas suman el total y no el subtotal, y ninguna trae porcentaje | Vía 2: cada `positionTotal` = importe x subtotal / total redondeado; el resto del redondeo va a la línea mayor (a la primera si hay empate), sea positivo o negativo; la suma es exactamente el subtotal |
| 14 | Las líneas suman el total y no el subtotal, y unas traen porcentaje y otras no | Vía 2: cada línea se convierte con su método; el resto del redondeo va a la línea mayor |
| 15 | Una línea sin importe en una conversión | Queda sin importe (`positionTotal` 0) y fuera de las sumas; en la traza, `before` y `after` a `null` |
| 16 | Las líneas no suman ni el subtotal ni el total | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) de BR-BPP-PURCHASE-INVOICE-HEADER-012 |
| 17 | El OCR no leyó el subtotal o el total | Vía 3: nunca se convierte |
| 18 | La sociedad del documento tiene `totalAmountTolerance` (por ejemplo 0,05) | Las sumas se comparan con esa tolerancia; la traza la registra |
| 19 | El documento no tiene sociedad | Tolerancia de un céntimo (`0.01`); no se lee ninguna sociedad |
| 20 | Las líneas suman el total, pero el resto de la conversión supera la tolerancia más medio céntimo por línea (líneas 110 y 110 al 21 % con subtotal 200 y total 220: resto 18,18) | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `LINES_VS_SUBTOTAL` |
| 21 | Las líneas suman el total y el resto supera la tolerancia, pero no medio céntimo por línea (cuatro líneas de 4,24 al 21 %, subtotal 14,02, total 16,96, sin sociedad: resto 0,02 ≤ 0,03) | Vía 2: es redondeo; el resto va a la línea mayor y la suma es exactamente el subtotal |

### Asunciones a verificar

- **[ASUNCIÓN]**: el OCR devuelve el porcentaje de la línea (`taxRate`) cuando la línea lo imprime; si no lo imprime, la conversión proporcional supone un único tipo de impuesto repartido por igual entre las líneas sin porcentaje.
- **[ASUNCIÓN]**: `unitPrice` y `subtotal` de la posición (cantidad x precio unitario, o el importe impreso si falta alguno) NO se convierten: la validación de impuestos y la derivación de la revisión solo leen `positionTotal`, y la pantalla de detalle solo muestra el precio unitario como texto informativo. Un seguimiento puede convertirlos si se necesita coherencia en el análisis de costes.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts` — `businessPartnerPortalReconcileInvoiceLineAmounts()`: las tres vías y la conversión a neto con el resto en la línea mayor
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice()`: escribe el importe conciliado en `positionTotal` y en `extractedData`, y devuelve `lineAmountsConversion`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — `main()`: lee la tolerancia de la sociedad y escribe la traza en la transacción única
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `classify()`: regla de descarte y de duda
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `supplierAddress` en la cabecera normalizada del puerto OCR (`NULL` en conjunto si no hay dirección)

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'isInvoice=%s confidence=%s -> classification %s, status %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'moves the document to LINKED with linkedAt in the same write as the link, overriding the PROCESSED outcome'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'stores the net amounts and writes the conversion trace in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'commits no invoice when the trace write fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'writes no trace when the lines are read as printed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'compares the sums with the total tolerance of the legal entity of the document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'uses one cent without a legal entity and reads no entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'writes the address fields and an alpha-2 country code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'cuts over-long values to the column length'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'stores the net amount in positionTotal and in the snapshot positions, with the line percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'converts proportionally when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports the conversion with the amounts before and after, per position'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports a null amount of a line as null before and after'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reads the lines as net when they add up to the subtotal, and reports no conversion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'keeps the amounts as read and reports no conversion when the lines add up to neither'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'matches the totals within the tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'does not touch the OCR result it maps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps them as read within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'prefers the subtotal when it also equals the total (no tax)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts each amount with the percentage of its line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts proportionally by subtotal / total when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts the rounding remainder on the largest line so the sum is exactly the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'takes a negative remainder from the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'mixes both methods: lines with a percentage use it, the others the proportion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts a non-zero rounding remainder of a mixed reading on the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not convert when the rounding remainder exceeds the tolerance (percentage misread)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'accepts the rounding drift of several lines beyond the tolerance'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'leaves a line without amount as null and out of the sums'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'matches the total within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not match the total with a tolerance of one cent when it is two cents off'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'does not convert when %s was not read'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'supplier address' > 'maps VendorAddress field by field'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-015** — derogada por esta regla; misma redacción, pero el documento con factura termina en `LINKED` con `linkedAt` y no en `PROCESSED`.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — la bandeja del back office excluye los `LINKED`; la lectura tenant no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-006** — clasificación, conservada desde 012.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo de escritura única, dentro de la transacción de la factura, y la conversión no lo toca.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-014** — una clave de configuración ausente hace fallar el job antes de llamar al OCR.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — los avisos de la validación aritmética que la vía 3 deja a la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-044** — flujo que sigue a la confirmación de la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — la identificación que resuelve `businessPartnerId` y copia datos fiscales sin tocar esta dirección.
- **BR-BPP-PURCHASE-INVOICE-HEADER-039** — la copia del maestro nunca toca los campos de dirección que esta regla escribe.

### Derogación

Derogada el 2026-11-04 por **BR-BPP-SUPPLIER-DOCUMENT-023** (Backlog T-363). Razón: cuando el OCR no devuelve `VendorTaxId`, el id fiscal del proveedor se toma del texto del documento si queda un único candidato; el Enunciado original («se copia lo que el OCR leyó y nada más, salvo el importe de las líneas») ya no lo cubre. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-SUPPLIER-DOCUMENT-012 — El job de extracción clasifica el documento y, si es `INVOICE` o `DOUBTFUL`, escribe en UNA transacción el resultado del documento, la factura de compra con sus líneas y el vínculo 1:1

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-147 (volcado de la extracción a la factura estructurada); sustituye a BR-BPP-SUPPLIER-DOCUMENT-006 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `ocrConfidenceScore`, `processedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header, purchase-invoice-position, purchase-invoice-position-tax, purchase-invoice-tax-breakdown |

### Enunciado

La clasificación es la de BR-BPP-SUPPLIER-DOCUMENT-006 (confianza del OCR frente a los umbrales `discardThreshold` y `doubtThreshold` de key-value, leídos en CADA job): `isInvoice = false` o `confidence < discardThreshold` da `NOT_INVOICE` y `DISCARDED`; `confidence < doubtThreshold` da `DOUBTFUL`; en otro caso `INVOICE`; los dos últimos con estado `PROCESSED`. Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta original completa, `ocrConfidenceScore` por 100 con 2 decimales, `classification`, `status`, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el OCR leyó y nada más: `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode` y los importes (0 cuando faltan); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-002.

### Casos exhaustivos

| # | Clasificación | Resultado en base de datos |
| - | ------------- | -------------------------- |
| 1 | `NOT_INVOICE` | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`     | Documento + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`    | Igual que `INVOICE`; la factura acabará en `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-002) |
| 4 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 5 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:100` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:259` — `classify()`: regla de descarte y de duda
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts:57` — `main()`: la transacción única
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — qué campo del OCR va a qué columna

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'isInvoice=%s confidence=%s -> classification %s, status %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-006** — derogada por esta regla; conserva la clasificación y añade la creación de la factura.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — mismo agregado; `ocrData` sigue siendo de escritura única, ahora dentro de la transacción de la factura.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — mismo agregado; fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-008** — mismo agregado; una clave de configuración ausente hace fallar el job antes de llamar al OCR.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-002** — flujo que sigue a la confirmación de la transacción.

### Derogación

Derogada el 2026-10-06 a partir del cambio archivado `openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-SUPPLIER-DOCUMENT-013 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-012 añadiendo la dirección del proveedor leída a los valores que copia la factura

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                    |
| Severidad  | `blocking`                                                                                     |
| Origen     | openspec/changes/archive/2026-10-06-identify-invoice-supplier-and-legal-entity/specs/business-partner-portal-invoice-ocr/spec.md (Backlog T-142); sustituye a BR-BPP-SUPPLIER-DOCUMENT-012 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `ocrConfidenceScore`, `processedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header (incluida la dirección del proveedor), purchase-invoice-position, purchase-invoice-position-tax, purchase-invoice-tax-breakdown |

### Enunciado

La clasificación es la de BR-BPP-SUPPLIER-DOCUMENT-006 (confianza del OCR frente a los umbrales `discardThreshold` y `doubtThreshold` de key-value, leídos en CADA job): `isInvoice = false` o `confidence < discardThreshold` da `NOT_INVOICE` y `DISCARDED`; `confidence < doubtThreshold` da `DOUBTFUL`; en otro caso `INVOICE`; los dos últimos con estado `PROCESSED`. Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta original completa, `ocrConfidenceScore` por 100 con 2 decimales, `classification`, `status`, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el OCR leyó y nada más: `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, los importes (0 cuando faltan) y la dirección del proveedor (`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, cada una recortada a la longitud de su columna y `NULL` cuando el OCR no la leyó, y `supplierCountryCode` solo cuando el país leído son exactamente dos letras, en mayúsculas; cualquier otro valor lo deja a `NULL` para no inventar nunca un código); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después, BR-BPP-PURCHASE-INVOICE-HEADER-004) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-015.

### Casos exhaustivos

| # | Clasificación | Resultado en base de datos |
| - | ------------- | -------------------------- |
| 1 | `NOT_INVOICE` | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`     | Documento + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`    | Igual que `INVOICE`; la factura acabará en `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-015) |
| 4 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 5 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |
| 6 | `INVOICE` o `DOUBTFUL`, y el OCR leyó la dirección con país de dos letras (`ES` o `es`) | `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` con lo leído y `supplierCountryCode` = `ES` |
| 7 | `INVOICE` o `DOUBTFUL`, y el país leído no son dos letras (`ESP`, `Spain`) o falta | `supplierCountryCode` a `NULL`; el resto de la dirección se guarda |
| 8 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó dirección | Los seis campos de dirección a `NULL` |
| 9 | `INVOICE` o `DOUBTFUL`, y algún valor de dirección supera su columna | Se recorta a 255 (líneas), 128 (ciudad, provincia) o 64 (código postal) |

### Asunciones a verificar

- **[ASUNCIÓN]**: se desconoce qué devuelve Azure en `countryRegion` (alfa-2, alfa-3 o texto): `ocr_data` almacenado no estaba al alcance al diseñar el cambio. La regla es determinista y no inventa códigos, al precio de un `NULL` si Azure devolviera alfa-3 (design.md D8). Un seguimiento puede añadir una correspondencia una vez medido.
- **[ASUNCIÓN]**: el adaptador Azure lee `VendorAddress` campo a campo (`streetAddress`, o `houseNumber` + `road` si falta; `unit`; `city`; `postalCode`; `state`; `countryRegion`); otro proveedor OCR debe rellenar el mismo objeto `supplierAddress`, `NULL` en conjunto si no leyó dirección.

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:100` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:190` — llamada al flujo de BR-BPP-PURCHASE-INVOICE-HEADER-015 tras la transacción
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:259` — `classify()`: regla de descarte y de duda
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts:57` — `main()`: la transacción única
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:44` — `toCountryCode`: solo un código de dos letras, en mayúsculas
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:67` — dirección del proveedor a las seis columnas, recortada
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts:12` — `supplierAddress` en la cabecera normalizada del puerto OCR (`NULL` en conjunto si no hay dirección)

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'isInvoice=%s confidence=%s -> classification %s, status %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'writes the address fields and an alpha-2 country code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'upper-cases a lower-case alpha-2 country'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'leaves the country code null for %j and stores the rest'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'cuts over-long values to the column length'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'supplier address' > 'maps VendorAddress field by field'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'supplier address' > 'builds the first line from house number and road when streetAddress is absent'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'supplier address' > 'is null as a whole when the provider read no VendorAddress'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-012** — derogada por esta regla; misma redacción más los campos de dirección del proveedor.
- **BR-BPP-SUPPLIER-DOCUMENT-006** — clasificación, conservada desde 012.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo de escritura única, dentro de la transacción de la factura.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-014** — una clave de configuración ausente hace fallar el job antes de llamar al OCR.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-015** — flujo que sigue a la confirmación de la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-004** — la identificación que resuelve `businessPartnerId` y copia datos fiscales sin tocar esta dirección.
- **BR-BPP-PURCHASE-INVOICE-HEADER-006** — la copia del maestro nunca toca los campos de dirección que esta regla escribe.

### Derogación

Derogada el 2026-10-12 por **BR-BPP-SUPPLIER-DOCUMENT-015** (Backlog T-259). Razón: la extracción ya no copia siempre los importes de línea tal como se leyeron; convierte a neto los que la factura imprime con el impuesto incluido. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-SUPPLIER-DOCUMENT-014 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-008: una configuración de extracción ausente o inválida hace fallar el job de forma visible, sin reintentos y sin valor por defecto; los campos adicionales salen de las definiciones activas de campos personalizados

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                     |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-165 (campos personalizados en la cabecera y la línea de factura); sustituye a BR-BPP-SUPPLIER-DOCUMENT-008 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`errorCode`, `errorMessage`, `status`)              |

### Enunciado

El job lee en cada ejecución dos claves de key-value: `businessPartnerPortal.documentExtraction.discardThreshold` (número de 0 a 1) y `businessPartnerPortal.documentExtraction.doubtThreshold` (número de 0 a 1). El código no define ningún valor por defecto. Si una clave no tiene valor (ausente, inactiva o `null`) el job falla con `CONFIG_MISSING`; si el valor no tiene la forma esperada, o si leer la clave lanza un error (por ejemplo un valor con JSON malformado), falla con `CONFIG_INVALID` nombrando la clave. Los campos adicionales que se piden al OCR NO son una clave de configuración: son las `key` de las definiciones ACTIVAS de campos personalizados del `entityType` de la cabecera de factura y del de la línea, sin duplicados, leídas en cada ejecución; el núcleo no nombra ningún campo de cliente ni crea definiciones. Sin definiciones la lista es vacía, y es válida (una instalación nueva no tiene ninguna). También es `CONFIG_INVALID` la petición que el adaptador de OCR rechaza como inválida por un límite del proveedor (por ejemplo, más campos extra de los que admite): el núcleo no conoce el límite, solo el error agnóstico `BusinessPartnerPortalInvoiceOcrInvalidRequestError`. En los fallos de clave el `errorMessage` nombra la clave; en el rechazo del adaptador nombra que los campos adicionales salen de las definiciones de campos personalizados de la cabecera y la línea. El fallo es irrecuperable (BullMQ no gasta reintentos) y el documento pasa a `ERROR` (ver BR-007). Cuando falla la lectura de una clave, no se lee el fichero ni se llama al OCR; cuando es el adaptador quien rechaza la petición, el job ya ha leído el fichero y ha intentado la llamada. Si no se pueden LEER las definiciones (por ejemplo, la base de datos no responde), el error se propaga como un fallo ordinario y reintentable, antes de leer el fichero. Un documento sin fichero (`FILE_MISSING`) o que ya no existe (`DOCUMENT_NOT_FOUND`) falla igual de forma irrecuperable.

### Casos exhaustivos

| # | Situación                                                      | `errorCode`       | ¿Llama al OCR? | ¿Se reintenta? |
| - | -------------------------------------------------------------- | ----------------- | -------------- | -------------- |
| 1 | umbral sin valor (`null`, ausente o inactiva)                  | `CONFIG_MISSING`  | no             | no             |
| 2 | umbral fuera de 0..1, no numérico o `NaN`                      | `CONFIG_INVALID`  | no             | no             |
| 3 | sin definiciones activas de cabecera ni de línea               | — (válido, lista vacía) | sí       | —              |
| 4 | definiciones activas de cabecera y de línea                    | — (válido)        | sí, con sus `key` sin duplicados | — |
| 5 | umbral válido entre 0 y 1, ambos incluidos                     | — (válido)        | sí             | —              |
| 6 | la lectura de una clave lanza un error (p. ej. JSON malformado) | `CONFIG_INVALID` | no             | no             |
| 7 | el adaptador de OCR rechaza la petición como inválida (p. ej. demasiados campos extra) | `CONFIG_INVALID` | se intenta | no |
| 8 | no se pueden leer las definiciones                             | — (error ordinario) | no           | sí             |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:348` — `readKey()`: `CONFIG_MISSING` / `CONFIG_INVALID` (también si la lectura lanza) con `UnrecoverableError`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:318` — `readConfig()`: los dos umbrales y la lista de campos adicionales, leídos en cada job
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:340` — `readExtraFieldNames()`: las `key` de las definiciones activas de cabecera y línea, sin duplicados
- `backend/src/@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.port.ts` — `listActiveDefinitions()`: las definiciones activas de un `entityType`, ordenadas por `sort` y `key`
- `backend/src/@api/business-partner-portal/shared/types/business-partner-portal.types.ts` — `BusinessPartnerKeysEnum` con las claves de configuración
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr-invalid-request.error.ts` — error agnóstico del puerto de OCR que el adaptador lanza y el job traduce a `CONFIG_INVALID`

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'a key without value (%s) fails with an unrecoverable CONFIG_MISSING naming the key, before any OCR call or write'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'an invalid value for %s (%j) fails with an unrecoverable CONFIG_INVALID'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'asks the OCR for the keys of the active header and position definitions, header first, without duplicates'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'asks for no extra fields, without failing, when no definition exists (a fresh install)'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'never reads the extra field names from key-value'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed definition read propagate as a retryable error, before any OCR call or write'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'turns an error thrown while reading a key into an unrecoverable CONFIG_INVALID naming the key'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'maps an invalid-request error of the OCR port to an unrecoverable CONFIG_INVALID'`
- `backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.spec.ts:'throws the provider-agnostic invalid-request error for 21 extra fields'`
- `backend/src/@app/tools/custom-field-definition/shared/services/tools-custom-field-definition-resolver.service.spec.ts:'orders by definition sort ascending with NULLs last, then by key'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-008** — derogada por esta regla.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — mismo agregado; fija cómo el fallo irrecuperable queda registrado en el documento.
- **BR-BPP-PURCHASE-INVOICE-HEADER-044** — qué hace el flujo con los campos adicionales que el OCR encontró.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-SUPPLIER-DOCUMENT-026** (Backlog T-391).
Razón: ya no hay umbrales de clasificación que leer: el job no lee claves y el adaptador del paso 1 lee el modelo de `businessPartnerPortal.extractionStepOne.model`. La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-019 — Borrar un documento elimina la fila y después su fichero del almacenamiento privado; un fallo al borrar el fichero se registra y no deshace el borrado

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-263 (la lista de documentos de proveedor no ofrecía borrar y el borrado dejaba el fichero huérfano); extiende BR-BPP-SUPPLIER-DOCUMENT-004 |
| Trigger en | business-partner-portal/supplier-document (borrado por id)                                     |
| Efecto en  | business-partner-portal/supplier-document (fila) y storage-account (fichero)                   |

### Enunciado

Borrar un documento elimina primero su fila y, solo cuando la fila ya se ha borrado, el fichero que describe su columna `file`. El fichero se borra del lado PRIVADO del almacenamiento (BR-BPP-SUPPLIER-DOCUMENT-022): se pasan a `deleteFile` el `filename`, `relativePathSegments`, `containerName` y `visibility` del descriptor guardado; sin la `visibility` privada el borrado apuntaría al almacenamiento público y el fichero quedaría huérfano. Si borrar el fichero falla, el documento sigue borrado: el fallo se escribe en el log (`Logger` de Nest) con el id del documento y el nombre del fichero, y no se lanza. Si borrar la fila falla, no se toca el almacenamiento. Un documento sin fichero (`file` nulo) se borra sin ninguna llamada al almacenamiento. Un documento `LINKED` no se puede borrar (BR-BPP-SUPPLIER-DOCUMENT-017). En la lista del back office la acción «Eliminar» solo se ofrece a quien tiene el permiso `businessPartnerPortal.supplierDocument.delete`, pide confirmación antes de borrar y refresca la lista al terminar.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Documento con fichero, ambos borrados con éxito | Se borra la fila y después el fichero (`visibility` privada) |
| 2 | El borrado del fichero falla | El documento queda borrado; el fallo se registra en el log y no se lanza |
| 3 | Documento sin fichero (`file` nulo) | Se borra la fila; no hay llamada al almacenamiento |
| 4 | El borrado de la fila falla | Se propaga el error; no se toca el almacenamiento |
| 5 | Usuario sin el permiso `businessPartnerPortal.supplierDocument.delete` | La lista no muestra la acción «Eliminar» |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.ts` — `main()`: borra la fila y después el fichero privado; registra el fallo
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list-actions-cell.component.ts` — `canDelete()`: acción «Eliminar» según el permiso
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts` — `onRequestDelete()` / `onConfirmAction()` (rama `delete`): confirmación, borrado y refresco de la lista

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'deletes the row first and then the stored file'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'passes the stored descriptor to deleteFile, targeting the private side'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'keeps the document deleted and logs the failure when the file delete fails'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'does not touch storage when the row delete fails'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'deletes a document without a file without any call to storage'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-022** — los ficheros son siempre privados; esta regla los borra por ese lado.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — un documento `LINKED` no admite borrado.

---

## BR-BPP-SUPPLIER-DOCUMENT-020 — Un documento enlazado se borra junto con su factura: la fila en la transacción de la factura y el fichero solo tras confirmar

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-268; el invariante vive en BR-BPP-PURCHASE-INVOICE-HEADER-021                        |
| Trigger en | business-partner-portal/purchase-invoice-header (borrado de la factura)                        |
| Efecto en  | business-partner-portal/supplier-document (fila) y storage-account (fichero)                   |

### Enunciado

El borrado del documento se parte en dos pasos que se pueden llamar por separado: borrar la fila, que devuelve el descriptor del fichero guardado sin tocar el almacenamiento y respeta las opciones de repositorio (la transacción) del llamante, y borrar el fichero, que lo hace del lado PRIVADO (BR-BPP-SUPPLIER-DOCUMENT-022) y registra el fallo sin lanzarlo. El borrado directo de un documento (BR-BPP-SUPPLIER-DOCUMENT-019) sigue siendo fila y después fichero. El borrado de una factura (BR-BPP-PURCHASE-INVOICE-HEADER-021) reutiliza los dos pasos: la fila dentro de su transacción y el fichero después de confirmarla. El borrado de la factura no pasa por el handler de borrado del documento, así que el guard de BR-BPP-SUPPLIER-DOCUMENT-017 contra borrar un documento `LINKED` se mantiene para el borrado directo.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Se borra la fila de un documento con fichero | Devuelve el descriptor; no hay llamada al almacenamiento |
| 2 | Se borra la fila de un documento sin fichero | No devuelve descriptor |
| 3 | Se borra el fichero con el descriptor guardado | Se borra del lado privado con `filename`, `relativePathSegments`, `containerName` y `visibility` |
| 4 | Borrar el fichero falla | Se registra en el log y no se lanza |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.ts` — `deleteRow()` y `deleteStoredFile()`; `main()` los encadena

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'deleteRow deletes the row inside the given options, returns the stored descriptor and never touches storage'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'deleteRow returns undefined for a document without a file'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'deleteStoredFile targets the private side with the stored descriptor'`
- `backend/src/@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.spec.ts:'deleteStoredFile logs and swallows a storage failure'`

### Reglas relacionadas

- **BR-BPP-PURCHASE-INVOICE-HEADER-021** — el borrado en cascada de la factura.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — la factura es dueña del documento `LINKED`.
- **BR-BPP-SUPPLIER-DOCUMENT-019** — borrado directo del documento.

---

## BR-BPP-SUPPLIER-DOCUMENT-021 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-010: las lecturas tenant devuelven solo documentos del tenant del llamante; el framework rechaza con 400 cualquier relación porque el módulo no declara relaciones atravesables, y la columna interna `notes` no se puede filtrar, ordenar ni agregar y nunca sale en la respuesta

| Campo     | Valor                                                                                |
| --------- | ------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                             |
| Severidad | `blocking`                                                                           |
| Origen    | `openspec/changes/archive/2026-10-19-scope-tenant-constraint-relations/proposal.md`  |

### Enunciado

Las lecturas `tenant/paginate` y `tenant/find-by-id` de `supplier-document` devuelven solo documentos cuyo `tenantId` está en los `dTenants` de quien llama; los documentos de otro tenant y los de `tenantId` nulo nunca aparecen. `@TenantConstraint` rechaza con 400 `Errors.TenantScopeQueryRejected` cualquier relación en la `query` o el `constraint` (el módulo no declara ninguna atravesable) y cualquier forma mal formada; la columna interna `notes` no se puede filtrar, ordenar ni agregar (400 `businessPartnerPortal.error.tenantReadStatementNotAllowed`) y nunca sale en la respuesta. Un filtro, una ordenación o una agregación sobre otra columna propia sí se admiten.

### Casos exhaustivos

| #   | Petición | Resultado |
| --- | -------- | --------- |
| 1   | Documento del tenant de quien llama | Se devuelve, sin `notes`; `find-by-id` devuelve además `file.url` firmada (BR-BPP-SUPPLIER-DOCUMENT-022) |
| 2   | Documento de otro tenant | `paginate` no lo incluye; `find-by-id` responde not-found |
| 3   | Documento con `tenantId` nulo (`nullable: false`) | Igual que el caso 2 |
| 4   | Cuenta con `dTenants = []` | Página vacía |
| 5   | `constraint` del cliente que nombra otro tenant | Estrecha el resultado y nunca lo amplía (se combina con AND) |
| 6   | `where` u `order` sobre una columna propia distinta de `notes` | Se acepta |
| 7   | `aggregation` (`fields`, `groupBy`) sobre una columna propia distinta de `notes` | Se acepta |
| 8   | Cualquier relación en `where` (también bajo `and`/`or`/`not`), en `relations`, en una ruta con punto de `order` o de `aggregation`, en `query` o en `constraint` | 400 `Errors.TenantScopeQueryRejected`; el módulo no declara relaciones atravesables |
| 9   | `notes` en `where`, `order`, `aggregation.fields[].field` o `aggregation.groupBy`, en `query` o en `constraint` | 400 `businessPartnerPortal.error.tenantReadStatementNotAllowed` |
| 10  | `relations` no vacío junto con `aggregation` | Rechazado por `QueryDslValidator` en `$.relations` (en una lectura tenant `@TenantConstraint` ya lo rechaza antes por el caso 8); `relations: {}` vacío se acepta |

### Implementa

- `backend/src/@api/business-partner-portal/supplier-document/resolvers/business-partner-portal-paginate-supplier-document-tenant.resolver.ts:25` y `.../business-partner-portal-find-by-id-supplier-document-tenant.resolver.ts:25` — `@TenantConstraint` sobre `tenantId` con `nullable: false`, `fieldSchema` y sin `allowedRelations` (`queryStatementIndex` 1 / `null`).
- `backend/src/@api/business-partner-portal/supplier-document/controllers/business-partner-portal-paginate-supplier-document-tenant.controller.ts:33` y `.../business-partner-portal-find-by-id-supplier-document-tenant.controller.ts:34` — lo mismo en REST.
- `packages/core-back/src/domain/decorators/tenant-constraint.decorator.ts:99-107,120-134` — clasifica `query` y `constraint` antes del handler y compone el predicado de tenant con AND sobre el `constraint`.
- `packages/core-back/src/domain/decorators/tenant-query-classifier.ts:63-78,117-122,133-140,198` — deny-by-default: rechaza cualquier relación (`where`, `relations`, rutas con punto de `order` y `aggregation`) porque `allowedRelations` está vacío.
- `packages/core-back/src/domain/decorators/tenant-scope.errors.ts:84-95` — `TenantScopeQueryRejectedError`, 400 con `translation: 'Errors.TenantScopeQueryRejected'`.
- `packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts:116-119,132-140` — rechaza `relations` no vacío junto con `aggregation`.
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-assert-tenant-read-statement.function.ts:4-5,10-50,60-68` — única regla del BC: `notes` fuera de `where`, `order`, `aggregation.fields` y `groupBy`; 400 `businessPartnerPortal.error.tenantReadStatementNotAllowed`.
- `backend/src/@app/business-partner-portal/supplier-document/application/paginate/business-partner-portal-paginate-supplier-document-tenant.handler.ts:29,36-39` — valida `query` y `constraint` y quita `notes` de las filas.
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.ts:39,54-60` — valida el `constraint`, firma `file.url` y quita `notes` del documento.

### Tests

- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts:'GraphQL: total/count/rows contain only the tenant A document'` y `:'REST: total/count/rows contain only the tenant A document'` (casos 1, 2, 3; el fixture incluye un documento de otro tenant y uno de tenant nulo).
- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts:'GraphQL: a caller constraint naming tenant B narrows to nothing, never widens'` (caso 5).
- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts:'GraphQL: the tenant B document answers not-found and discloses nothing'` y `:'GraphQL: the NULL-tenant document answers not-found'` (casos 2, 3).
- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts:'GraphQL: an account with dTenants = [] gets an empty page'` y `:'REST: an account with dTenants = [] gets an empty page'` (caso 4).
- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts:'REST: tenant reads never carry the internal notes'` y `:'GraphQL: asking for the notes of the tenant A document returns no value'` (caso 1).
- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts:'REST tenant/paginate: aggregation on an own column is accepted'` (caso 7).
- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts` — bloque «tenant reads reject relations instead of walking into other tenants» (`:'GraphQL tenant/paginate: nested relations in `query` are rejected'`, `:'GraphQL tenant/paginate: a relation filter inside `where` is rejected'`, `:'REST tenant/find-by-id: nested relations in `constraint` answer 400'`) y `:'REST tenant/paginate: order by legalEntity.name in `query` and in `constraint` answers 400'` (caso 8).
- `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts:'REST tenant/paginate: aggregation on notes in `%s` answers 400 with the BC key'`, `:'GraphQL tenant/paginate: aggregation on notes in `query` answers the BC key'` y `:'REST tenant/paginate: where and order on notes still answer the BC key'` (caso 9).
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-assert-tenant-read-statement.function.spec.ts:'accepts %s'` (casos 6, 7) y `:'rejects %s in query and in constraint'` (caso 9).
- `backend/src/@app/business-partner-portal/supplier-document/application/paginate/business-partner-portal-paginate-supplier-document-tenant.handler.spec.ts:'omits the internal notes from every row even when the service returns them'` y `:'accepts an aggregation over an own column and hands it to the service'`.
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.spec.ts:'omits the internal notes from the result even when the service returns them'` y `:'delegates to the standard find-by-id service with the id and the received constraint, and signs file.url'`.
- `packages/core-back/src/domain/decorators/tenant-constraint.decorator.spec.ts` — bloque `(c) a dotted order path` (`:'rejects a dotted aggregation field through an undeclared relation'`, `:'rejects a dotted groupBy entry through an undeclared relation'`) (caso 8).
- `packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.spec.ts:'rejects a non-empty relations block together with aggregation'` y `:'accepts an empty relations block together with aggregation (it shapes nothing)'` (caso 10).

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-010** — derogada, sustituida por esta regla (el rechazo de relaciones y de formas pasa al framework y la agregación sobre columnas propias deja de rechazarse).
- **BR-BPP-SUPPLIER-DOCUMENT-022** — `find-by-id` tenant firma `file.url` antes de devolver el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-011** — los permisos de portal que abren estas lecturas.

---

## BR-BPP-SUPPLIER-DOCUMENT-022 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-004: los archivos de supplier-document se almacenan siempre como privados y llegan al usuario por dos métodos: una URL firmada acuñada por lectura (nunca persistida) o los bytes leídos en cada petición a través de una API autenticada.

| Campo      | Valor                                                                              |
| ---------- | ---------------------------------------------------------------------------------- |
| Estado     | `active`                                                                           |
| Severidad  | `blocking`                                                                         |
| Origen     | Backlog T-280 (descarga del documento de proveedor por id de factura); sustituye a BR-BPP-SUPPLIER-DOCUMENT-004 (`openspec/changes/archive/2026-08-03-add-storage-account-private-files/proposal.md`) |
| Trigger en | business-partner-portal/supplier-document (upload-files admin y tenant; find-by-id); purchase-invoice-header (download-supplier-document) |
| Efecto en  | storage-account (escritura al store privado; firma por lectura y lectura de bytes vía puertos cross-BC) |

### Enunciado

Todo archivo de un `supplier-document` se almacena SIEMPRE como privado — política
fija, sin toggle por archivo ni conmutador en runtime — y su `file.url` se persiste
como la referencia canónica SIN firmar. El archivo llega al usuario por dos métodos.
Los procesos internos del backend (la extracción, el archivado y el reenvío del PDF por
correo) también leen los bytes con `STORAGE_ACCOUNT_FILE_MANAGER`, pero no son lecturas del
usuario y esta regla no los cubre.

**Método 1 — URL firmada.** La URL firmada se acuña POR LECTURA, con
expiración corta (10 minutos), a través del puerto cross-BC
`STORAGE_ACCOUNT_SIGNED_URL`, y nunca se persiste: una firma guardada caducaría y
las lecturas posteriores serían rechazadas. Si la firma falla, el error se propaga
y el documento nunca sale con una URL sin firmar (fail-closed).

**Método 2 — bytes a través de una API autenticada.** La descarga REST del archivo a
partir del id de la factura de compra no usa ninguna URL: lee los bytes del store privado
en cada petición, a través del puerto `STORAGE_ACCOUNT_FILE_MANAGER`, y los devuelve en la
respuesta a una cuenta autenticada con el permiso de descarga. Así, ninguna URL guardada ni
firmada sale del backend por esta vía.

### Casos exhaustivos

| #   | Operación                     | Estado del `file`                     | Resultado                                                                       |
| --- | ----------------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| 1   | upload admin                  | (cualquiera)                          | OK — se escribe al store privado; descriptor con `visibility: 'private'` y url SIN firmar |
| 2   | upload tenant (supplier)      | (cualquiera)                          | OK — misma política fija, idéntica al admin                                     |
| 3   | find-by-id admin              | `visibility: 'private'` con `url`     | OK — devuelve `file.url` firmada con TTL de 10 min; nunca la referencia cruda   |
| 4   | find-by-id admin              | documento sin `file`                  | OK — pasa sin tocar; el puerto de firma NO se invoca                            |
| 5   | find-by-id admin              | `file` público (`visibility` ausente) | OK — pasa sin tocar; el puerto de firma NO se invoca                            |
| 6   | find-by-id admin              | `visibility: 'private'` sin `url`     | OK — pasa sin tocar (el gate exige ambas condiciones)                           |
| 7   | find-by-id admin              | fallo al firmar                       | El error se propaga — no se devuelve url cruda ni sin firmar (fail-closed)      |
| 8   | find-by-id admin              | documento inexistente                 | `NotFoundException` — y nunca se intenta firmar                                 |
| 9   | find-by-id tenant             | `visibility: 'private'` con `url`     | OK — devuelve `file.url` firmada con el mismo gate y TTL que el admin           |
| 10  | detalle en frontend           | url root-relativa (provider local)    | Enlace de descarga con el ORIGEN de la API prefijado (evita resolver contra el origen de la SPA) |
| 11  | detalle en frontend           | url absoluta (p. ej. Azure)           | Enlace de descarga con la url tal cual, sin tocar                               |
| 12  | descarga por id de factura    | documento enlazado con `file`         | OK — devuelve los bytes leídos del store en ese momento, con su mimetype y nombre; la respuesta no lleva ninguna url |
| 13  | descarga por id de factura    | factura inexistente, sin documento enlazado o documento sin `file` | `NotFoundException` — no se lee el store |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.ts:203-205` — subida admin: `uploadFiles([...], { visibility: 'private' })`
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document-tenant.handler.ts:176` — subida tenant: misma política fija
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:13` — `SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS = 10 * 60 * 1000` (TTL corto)
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:27` — gate: solo firma si `visibility === PRIVATE` **y** hay `url`; en otro caso devuelve el documento intacto
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:33` — `signedUrl.signReadUrl(file.url, expirationMs)` vía el puerto cross-BC; el error se propaga (fail-closed)
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.handler.ts:48` — lectura admin: firma antes de devolver
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.ts:54-60` — lectura tenant: firma el resultado antes de devolverlo (`NotFoundException` en `:44-48` sin firmar)
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/download-supplier-document/business-partner-portal-download-supplier-document-purchase-invoice-header.handler.ts` — descarga por id de factura: busca el documento por `purchaseInvoiceHeaderId`, lee los bytes con `readFile` y no devuelve ninguna url; `NotFoundException` sin documento o sin `file`
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-detail-dialog.component.ts` — diálogo de detalle: lee el documento por id al abrirse y construye el enlace de descarga con la url firmada; prefija el origen de la API solo si la url es root-relativa

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.spec.ts` — 4 casos: firma una url privada vía el puerto; pasa sin tocar un documento sin `file` (sin invocar el puerto); pasa sin tocar un `file` público (sin invocar el puerto); propaga el error de firma sin devolver url sin firmar.
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.handler.spec.ts` — 4 casos: devuelve `file.url` firmada y nunca la referencia cruda; propaga el error de firma (fail-closed); no intenta firmar si el documento no tiene `file`; lanza `NotFoundException` sin firmar cuando el documento no existe.
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.spec.ts` — 3 casos: delega en el servicio estándar con el `constraint` recibido y devuelve `file.url` firmada; lanza `NotFoundException` sin firmar cuando el servicio no encuentra nada; propaga el error de firma (fail-closed).
- `backend/src/@app/business-partner-portal/purchase-invoice-header/application/download-supplier-document/business-partner-portal-download-supplier-document-purchase-invoice-header.handler.spec.ts` — 3 casos: lee el archivo privado en la petición y devuelve los bytes con su mimetype y nombre reales; lanza `NotFoundException` sin documento enlazado; lanza `NotFoundException` cuando el documento no tiene `file`.
- `backend/test/acceptance/business-partner-portal/purchase-invoice-download-supplier-document.e2e-spec.ts` — 6 casos e2e: 200 con los bytes y las cabeceras de seguridad; 403 sin el permiso propio; 401 sin token; 404 con factura inexistente; 404 con factura sin documento; 400 con un id que no es UUID.

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-004** — derogada, sustituida por esta regla (añade la lectura de bytes por API autenticada como segundo método).
- **BR-BPP-SUPPLIER-DOCUMENT-001** — mismo agregado; gobierna la transición a `VALIDATED`. Ortogonal: el lifecycle no altera la política de privacidad del archivo.
- **BR-BPP-SUPPLIER-DOCUMENT-002** — mismo agregado; gobierna la recuperación desde `REJECTED`. Ortogonal por el mismo motivo.
- **BR-BPP-SUPPLIER-DOCUMENT-003** — mismo agregado; gobierna el vínculo 1:1 con la factura de compra. Relacionada de refilón: el detalle de la factura muestra el archivo del documento enlazado, y por tanto depende de esta firma por lectura.

---

## BR-BPP-SUPPLIER-DOCUMENT-023 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-018: la extracción concilia los importes de línea con los totales leídos, deja el documento con factura en `LINKED` con `linkedAt` en la misma transacción y, si el OCR no leyó el id fiscal del proveedor, lo toma del texto del documento solo cuando queda un único candidato

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                    |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-363 (tomar el CIF del proveedor del texto del documento cuando Azure no devuelve `VendorTaxId`); sustituye a BR-BPP-SUPPLIER-DOCUMENT-018 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `ocrConfidenceScore`, `processedAt`, `linkedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header (incluida la dirección del proveedor y `extractedData`), purchase-invoice-position (`positionTotal`), purchase-invoice-position-tax, purchase-invoice-tax-breakdown, purchase-invoice-trace |

### Enunciado

La clasificación es la de BR-BPP-SUPPLIER-DOCUMENT-006 (confianza del OCR frente a los umbrales `discardThreshold` y `doubtThreshold` de key-value, leídos en CADA job): `isInvoice = false` o `confidence < discardThreshold` da `NOT_INVOICE` y `DISCARDED`; `confidence < doubtThreshold` da `DOUBTFUL`; en otro caso `INVOICE`; los dos últimos con la clasificación de BR-BPP-SUPPLIER-DOCUMENT-006 (`PROCESSED` solo mientras no haya factura). Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta original completa, `ocrConfidenceScore` por 100 con 2 decimales, `classification`, `status` a `LINKED` —no a `PROCESSED`: el documento ya tiene factura— y `linkedAt` con el instante de la escritura, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el OCR leyó y nada más, salvo el importe de las líneas, que se concilia con los totales leídos, y el id fiscal del proveedor, que cuando el OCR no lo leyó como campo se toma del texto del documento (párrafo final): `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, los importes de cabecera (0 cuando faltan) y la dirección del proveedor (`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, cada una recortada a la longitud de su columna y `NULL` cuando el OCR no la leyó, y `supplierCountryCode` solo cuando el país leído son exactamente dos letras, en mayúsculas; cualquier otro valor lo deja a `NULL` para no inventar nunca un código); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después, BR-BPP-PURCHASE-INVOICE-HEADER-059) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Algunas facturas imprimen el importe de cada línea CON el impuesto incluido y el desglose de base e impuesto al pie. Por eso, antes de escribir, el job prueba las dos lecturas de las líneas, en este orden, con una tolerancia que es `totalAmountTolerance` de la sociedad del documento (un céntimo, `0.01`, si no tiene sociedad) y con las sumas redondeadas a céntimos: (1) si la suma de las líneas coincide con el subtotal leído, las líneas son netas y se guardan tal como se leyeron; (2) si no, y coincide con el total leído, las líneas llevan el impuesto incluido y cada importe se convierte a neto — con el porcentaje de la propia línea cuando lo trae (`importe / (1 + porcentaje / 100)`) y, si no, proporcionalmente (`importe x subtotal / total`) —, con cada resultado redondeado a céntimos y el resto del redondeo sumado a la línea de mayor importe (la primera si hay empate), de modo que la suma de las líneas sea EXACTAMENTE el subtotal; un resto mayor que la tolerancia más medio céntimo por línea convertida no es redondeo (el porcentaje de alguna línea no casa con el pie) y la factura sigue la vía 3; (3) si no coincide con ninguno, si el resto no es redondeo, o si el OCR no leyó el subtotal o el total, los importes se guardan tal como se leyeron y la revisión muestra los avisos de BR-BPP-PURCHASE-INVOICE-HEADER-012 (esta regla no los duplica). El importe convertido se escribe en `positionTotal` y en las posiciones de `extractedData`; `ocrData`, los importes de cabecera y el desglose de impuestos conservan lo leído. Una línea sin importe queda fuera de las sumas. Toda conversión escribe en la misma transacción una traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` con el subtotal, el total, la tolerancia y, por posición, el importe antes y después; sin conversión no se escribe traza. La sociedad se lee antes de abrir la transacción. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-044. El id fiscal del proveedor (`supplierTaxId`) es el campo `VendorTaxId` del OCR; el texto completo del documento (`analyzeResult.content` de Azure) solo se consulta cuando `VendorTaxId` no trae valor. Entonces se buscan en el texto ids con formato de CIF, NIF o NIE, admitiendo separadores internos (`-`, `.`, espacio), un prefijo `ES` y una etiqueta pegada al valor (`C.I.F.B82597345`); un id pegado por la izquierda a otra letra o dígito, o seguido de una letra o dígito más, no es candidato. Se descarta el `customerTaxId` leído, con la misma normalización de la identificación (`businessPartnerPortalTinsMatch`, con o sin `ES`), y el mismo id impreso varias veces cuenta como uno. Solo si queda EXACTAMENTE un candidato se toma como `supplierTaxId`; con ninguno, o con dos o más, `supplierTaxId` queda `null`. Un id tomado del texto lleva confianza `null` (lo calcula el mapeo, no lo leyó el OCR; BR-BPP-PURCHASE-INVOICE-HEADER-023). El id del texto no es más fiable que uno mal leído por el OCR y las consecuencias son las mismas (BR-BPP-PURCHASE-INVOICE-HEADER-059): si casa con un único maestro de proveedor, la identificación asigna ese proveedor, también por el canal PORTAL aunque contradiga el tin del proveedor del canal; si casa con varios, desempata por el nombre leído y sin ganador termina en `SEVERAL`; si no casa con ninguno, termina en `NOT_FOUND` por el canal de correo y, por el canal PORTAL cuando contradice el tin del proveedor del canal, en `TIN_MISMATCH`, que la revisión muestra.

### Casos exhaustivos

| # | Clasificación | Resultado en base de datos |
| - | ------------- | -------------------------- |
| 1 | `NOT_INVOICE` | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`     | Documento (en `LINKED`, con `linkedAt`) + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`    | Igual que `INVOICE`; la factura acabará en `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-044) |
| 4 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea, de la traza o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 5 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |
| 6 | `INVOICE` o `DOUBTFUL`, y el OCR leyó la dirección con país de dos letras (`ES` o `es`) | `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` con lo leído y `supplierCountryCode` = `ES` |
| 7 | `INVOICE` o `DOUBTFUL`, y el país leído no son dos letras (`ESP`, `Spain`) o falta | `supplierCountryCode` a `NULL`; el resto de la dirección se guarda |
| 8 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó dirección | Los seis campos de dirección a `NULL` |
| 9 | `INVOICE` o `DOUBTFUL`, y algún valor de dirección supera su columna | Se recorta a 255 (líneas), 128 (ciudad, provincia) o 64 (código postal) |
| 10 | Las líneas suman el subtotal leído (dentro de la tolerancia) | Vía 1: `positionTotal` tal como se leyó; sin traza |
| 11 | Las líneas suman el subtotal y este es igual al total (factura sin impuesto) | Vía 1: el subtotal se prueba primero, no se convierte nada |
| 12 | Las líneas suman el total y no el subtotal, y todas traen porcentaje (factura NOVOTEL 2026/000001: líneas 261,00, subtotal 237,27, IVA 10 %) | Vía 2: cada `positionTotal` = importe / 1,10 redondeado; el resto del redondeo va a la línea mayor; la suma es exactamente el subtotal; `extractedData` lleva los mismos importes; traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` |
| 13 | Las líneas suman el total y no el subtotal, y ninguna trae porcentaje | Vía 2: cada `positionTotal` = importe x subtotal / total redondeado; el resto del redondeo va a la línea mayor (a la primera si hay empate), sea positivo o negativo; la suma es exactamente el subtotal |
| 14 | Las líneas suman el total y no el subtotal, y unas traen porcentaje y otras no | Vía 2: cada línea se convierte con su método; el resto del redondeo va a la línea mayor |
| 15 | Una línea sin importe en una conversión | Queda sin importe (`positionTotal` 0) y fuera de las sumas; en la traza, `before` y `after` a `null` |
| 16 | Las líneas no suman ni el subtotal ni el total | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) de BR-BPP-PURCHASE-INVOICE-HEADER-012 |
| 17 | El OCR no leyó el subtotal o el total | Vía 3: nunca se convierte |
| 18 | La sociedad del documento tiene `totalAmountTolerance` (por ejemplo 0,05) | Las sumas se comparan con esa tolerancia; la traza la registra |
| 19 | El documento no tiene sociedad | Tolerancia de un céntimo (`0.01`); no se lee ninguna sociedad |
| 20 | Las líneas suman el total, pero el resto de la conversión supera la tolerancia más medio céntimo por línea (líneas 110 y 110 al 21 % con subtotal 200 y total 220: resto 18,18) | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `LINES_VS_SUBTOTAL` |
| 21 | Las líneas suman el total y el resto supera la tolerancia, pero no medio céntimo por línea (cuatro líneas de 4,24 al 21 %, subtotal 14,02, total 16,96, sin sociedad: resto 0,02 ≤ 0,03) | Vía 2: es redondeo; el resto va a la línea mayor y la suma es exactamente el subtotal |
| 22 | El OCR leyó `VendorTaxId` | `supplierTaxId` = lo leído, con su confianza; el texto del documento no se consulta, aunque contenga otro id |
| 23 | El OCR no leyó `VendorTaxId` y el texto tiene un único id distinto del `customerTaxId` leído (pie «C.I.F.B82597345», cliente «CIF: A84523505»; factura 9c049df4) | `supplierTaxId` = `B82597345`, confianza `null` |
| 24 | El OCR no leyó `VendorTaxId` y el texto no contiene ningún id | `supplierTaxId` `null` |
| 25 | El OCR no leyó `VendorTaxId` y, descartado el del cliente, quedan dos o más ids distintos | `supplierTaxId` `null`: no se adivina cuál es el del proveedor |
| 26 | El OCR no leyó `VendorTaxId` y el único id del texto es el del cliente (con o sin `ES`) | `supplierTaxId` `null`: el id del cliente nunca se toma como el del proveedor |

### Asunciones a verificar

- **[ASUNCIÓN]**: el OCR devuelve el porcentaje de la línea (`taxRate`) cuando la línea lo imprime; si no lo imprime, la conversión proporcional supone un único tipo de impuesto repartido por igual entre las líneas sin porcentaje.
- **[ASUNCIÓN]**: `unitPrice` y `subtotal` de la posición (cantidad x precio unitario, o el importe impreso si falta alguno) NO se convierten: la validación de impuestos y la derivación de la revisión solo leen `positionTotal`, y la pantalla de detalle solo muestra el precio unitario como texto informativo. Un seguimiento puede convertirlos si se necesita coherencia en el análisis de costes.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts` — `businessPartnerPortalReconcileInvoiceLineAmounts()`: las tres vías y la conversión a neto con el resto en la línea mayor
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice()`: escribe el importe conciliado en `positionTotal` y en `extractedData`, y devuelve `lineAmountsConversion`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — `main()`: lee la tolerancia de la sociedad y escribe la traza en la transacción única
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `classify()`: regla de descarte y de duda
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `supplierAddress` en la cabecera normalizada del puerto OCR (`NULL` en conjunto si no hay dirección)

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'isInvoice=%s confidence=%s -> classification %s, status %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'moves the document to LINKED with linkedAt in the same write as the link, overriding the PROCESSED outcome'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'stores the net amounts and writes the conversion trace in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'commits no invoice when the trace write fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'writes no trace when the lines are read as printed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'compares the sums with the total tolerance of the legal entity of the document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'uses one cent without a legal entity and reads no entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'writes the address fields and an alpha-2 country code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'cuts over-long values to the column length'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'stores the net amount in positionTotal and in the snapshot positions, with the line percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'converts proportionally when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports the conversion with the amounts before and after, per position'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports a null amount of a line as null before and after'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reads the lines as net when they add up to the subtotal, and reports no conversion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'keeps the amounts as read and reports no conversion when the lines add up to neither'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'matches the totals within the tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'does not touch the OCR result it maps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps them as read within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'prefers the subtotal when it also equals the total (no tax)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts each amount with the percentage of its line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts proportionally by subtotal / total when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts the rounding remainder on the largest line so the sum is exactly the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'takes a negative remainder from the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'mixes both methods: lines with a percentage use it, the others the proportion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts a non-zero rounding remainder of a mixed reading on the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not convert when the rounding remainder exceeds the tolerance (percentage misread)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'accepts the rounding drift of several lines beyond the tolerance'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'leaves a line without amount as null and out of the sums'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'matches the total within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not match the total with a tolerance of one cent when it is two cents off'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'does not convert when %s was not read'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'supplier address' > 'maps VendorAddress field by field'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'takes the only id that is not the customer one, with a null confidence'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'never takes the customer id as the supplier one, with or without the ES prefix'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'stays null when the text has no tax id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'stays null when two ids remain after discarding the customer one'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'ignores the text when VendorTaxId has a value'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'recognizes %s'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'does not absorb the letters of a glued label into the candidate'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'counts the same id printed twice as one candidate'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'discards the customer id, also when it is printed with the ES prefix'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'drops the ES prefix printed before the supplier id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'ignores an id glued on the left to a reference'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'ignores an id followed by one more digit'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null when the text has no tax id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null when two different candidates remain'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null for an empty or missing text'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-018** — derogada por esta regla; misma redacción, más el id fiscal del proveedor tomado del texto del documento cuando el OCR no lo leyó.
- **BR-BPP-SUPPLIER-DOCUMENT-015** — derogada antes por BR-BPP-SUPPLIER-DOCUMENT-018; el documento con factura termina en `LINKED` con `linkedAt` y no en `PROCESSED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — un `supplierTaxId` tomado del texto lleva confianza `null`.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — la bandeja del back office excluye los `LINKED`; la lectura tenant no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-006** — clasificación, conservada desde 012.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo de escritura única, dentro de la transacción de la factura, y la conversión no lo toca.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-014** — una clave de configuración ausente hace fallar el job antes de llamar al OCR.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — los avisos de la validación aritmética que la vía 3 deja a la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-044** — flujo que sigue a la confirmación de la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — la identificación que resuelve `businessPartnerId` y copia datos fiscales sin tocar esta dirección.
- **BR-BPP-PURCHASE-INVOICE-HEADER-039** — la copia del maestro nunca toca los campos de dirección que esta regla escribe.

### Derogación

Derogada el 2026-11-04 por **BR-BPP-SUPPLIER-DOCUMENT-024** (Backlog T-364).
Razón: el caso 3 («la factura acabará en `IN_REVIEW`») ya no es cierto: una factura dudosa con proveedor concluido pasa por el paso 2. La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-024 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-023: la extracción concilia los importes de línea con los totales leídos, deja el documento con factura en `LINKED` con `linkedAt` en la misma transacción y, si el OCR no leyó el id fiscal del proveedor, lo toma del texto del documento solo cuando queda un único candidato

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                    |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-364 (pasar por el modelo la factura dudosa con proveedor concluido); sustituye a BR-BPP-SUPPLIER-DOCUMENT-023 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `ocrConfidenceScore`, `processedAt`, `linkedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header (incluida la dirección del proveedor y `extractedData`), purchase-invoice-position (`positionTotal`), purchase-invoice-position-tax, purchase-invoice-tax-breakdown, purchase-invoice-trace |

### Enunciado

La clasificación es la de BR-BPP-SUPPLIER-DOCUMENT-006 (confianza del OCR frente a los umbrales `discardThreshold` y `doubtThreshold` de key-value, leídos en CADA job): `isInvoice = false` o `confidence < discardThreshold` da `NOT_INVOICE` y `DISCARDED`; `confidence < doubtThreshold` da `DOUBTFUL`; en otro caso `INVOICE`; los dos últimos con la clasificación de BR-BPP-SUPPLIER-DOCUMENT-006 (`PROCESSED` solo mientras no haya factura). La confianza de clasificación del OCR es la más baja de `InvoiceId`, `InvoiceTotal` e `InvoiceDate`, y un valor vacío en cualquiera de los tres da `isInvoice = false`; son las columnas `supplierInvoiceNumber`, `invoiceDate` y `totalAmount` de la factura. `DOUBTFUL` ya no manda la factura a revisión por sí sola: es la marca persistida con la que el flujo reconoce a la factura dudosa, que se enruta por su proveedor y cuyo paso 2 pide siempre los campos de esos tres con confianza bajo `doubtThreshold` (BR-BPP-PURCHASE-INVOICE-HEADER-060 y BR-BPP-PURCHASE-INVOICE-HEADER-061). Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta original completa, `ocrConfidenceScore` por 100 con 2 decimales, `classification`, `status` a `LINKED` —no a `PROCESSED`: el documento ya tiene factura— y `linkedAt` con el instante de la escritura, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el OCR leyó y nada más, salvo el importe de las líneas, que se concilia con los totales leídos, y el id fiscal del proveedor, que cuando el OCR no lo leyó como campo se toma del texto del documento (párrafo final): `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, los importes de cabecera (0 cuando faltan) y la dirección del proveedor (`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, cada una recortada a la longitud de su columna y `NULL` cuando el OCR no la leyó, y `supplierCountryCode` solo cuando el país leído son exactamente dos letras, en mayúsculas; cualquier otro valor lo deja a `NULL` para no inventar nunca un código); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después, BR-BPP-PURCHASE-INVOICE-HEADER-059) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Algunas facturas imprimen el importe de cada línea CON el impuesto incluido y el desglose de base e impuesto al pie. Por eso, antes de escribir, el job prueba las dos lecturas de las líneas, en este orden, con una tolerancia que es `totalAmountTolerance` de la sociedad del documento (un céntimo, `0.01`, si no tiene sociedad) y con las sumas redondeadas a céntimos: (1) si la suma de las líneas coincide con el subtotal leído, las líneas son netas y se guardan tal como se leyeron; (2) si no, y coincide con el total leído, las líneas llevan el impuesto incluido y cada importe se convierte a neto — con el porcentaje de la propia línea cuando lo trae (`importe / (1 + porcentaje / 100)`) y, si no, proporcionalmente (`importe x subtotal / total`) —, con cada resultado redondeado a céntimos y el resto del redondeo sumado a la línea de mayor importe (la primera si hay empate), de modo que la suma de las líneas sea EXACTAMENTE el subtotal; un resto mayor que la tolerancia más medio céntimo por línea convertida no es redondeo (el porcentaje de alguna línea no casa con el pie) y la factura sigue la vía 3; (3) si no coincide con ninguno, si el resto no es redondeo, o si el OCR no leyó el subtotal o el total, los importes se guardan tal como se leyeron y la revisión muestra los avisos de BR-BPP-PURCHASE-INVOICE-HEADER-012 (esta regla no los duplica). El importe convertido se escribe en `positionTotal` y en las posiciones de `extractedData`; `ocrData`, los importes de cabecera y el desglose de impuestos conservan lo leído. Una línea sin importe queda fuera de las sumas. Toda conversión escribe en la misma transacción una traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` con el subtotal, el total, la tolerancia y, por posición, el importe antes y después; sin conversión no se escribe traza. La sociedad se lee antes de abrir la transacción. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-060. El id fiscal del proveedor (`supplierTaxId`) es el campo `VendorTaxId` del OCR; el texto completo del documento (`analyzeResult.content` de Azure) solo se consulta cuando `VendorTaxId` no trae valor. Entonces se buscan en el texto ids con formato de CIF, NIF o NIE, admitiendo separadores internos (`-`, `.`, espacio), un prefijo `ES` y una etiqueta pegada al valor (`C.I.F.B82597345`); un id pegado por la izquierda a otra letra o dígito, o seguido de una letra o dígito más, no es candidato. Se descarta el `customerTaxId` leído, con la misma normalización de la identificación (`businessPartnerPortalTinsMatch`, con o sin `ES`), y el mismo id impreso varias veces cuenta como uno. Solo si queda EXACTAMENTE un candidato se toma como `supplierTaxId`; con ninguno, o con dos o más, `supplierTaxId` queda `null`. Un id tomado del texto lleva confianza `null` (lo calcula el mapeo, no lo leyó el OCR; BR-BPP-PURCHASE-INVOICE-HEADER-023). El id del texto no es más fiable que uno mal leído por el OCR y las consecuencias son las mismas (BR-BPP-PURCHASE-INVOICE-HEADER-059): si casa con un único maestro de proveedor, la identificación asigna ese proveedor, también por el canal PORTAL aunque contradiga el tin del proveedor del canal; si casa con varios, desempata por el nombre leído y sin ganador termina en `SEVERAL`; si no casa con ninguno, termina en `NOT_FOUND` por el canal de correo y, por el canal PORTAL cuando contradice el tin del proveedor del canal, en `TIN_MISMATCH`, que la revisión muestra.

### Casos exhaustivos

| # | Clasificación | Resultado en base de datos |
| - | ------------- | -------------------------- |
| 1 | `NOT_INVOICE` | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`     | Documento (en `LINKED`, con `linkedAt`) + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`    | Igual que `INVOICE`; la factura se enruta por su proveedor y va a `IN_REVIEW` solo si el proveedor no se concluye o el paso 2 no confirma los campos que causaron la duda (BR-BPP-PURCHASE-INVOICE-HEADER-060 y -061) |
| 4 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea, de la traza o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 5 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |
| 6 | `INVOICE` o `DOUBTFUL`, y el OCR leyó la dirección con país de dos letras (`ES` o `es`) | `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` con lo leído y `supplierCountryCode` = `ES` |
| 7 | `INVOICE` o `DOUBTFUL`, y el país leído no son dos letras (`ESP`, `Spain`) o falta | `supplierCountryCode` a `NULL`; el resto de la dirección se guarda |
| 8 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó dirección | Los seis campos de dirección a `NULL` |
| 9 | `INVOICE` o `DOUBTFUL`, y algún valor de dirección supera su columna | Se recorta a 255 (líneas), 128 (ciudad, provincia) o 64 (código postal) |
| 10 | Las líneas suman el subtotal leído (dentro de la tolerancia) | Vía 1: `positionTotal` tal como se leyó; sin traza |
| 11 | Las líneas suman el subtotal y este es igual al total (factura sin impuesto) | Vía 1: el subtotal se prueba primero, no se convierte nada |
| 12 | Las líneas suman el total y no el subtotal, y todas traen porcentaje (factura NOVOTEL 2026/000001: líneas 261,00, subtotal 237,27, IVA 10 %) | Vía 2: cada `positionTotal` = importe / 1,10 redondeado; el resto del redondeo va a la línea mayor; la suma es exactamente el subtotal; `extractedData` lleva los mismos importes; traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` |
| 13 | Las líneas suman el total y no el subtotal, y ninguna trae porcentaje | Vía 2: cada `positionTotal` = importe x subtotal / total redondeado; el resto del redondeo va a la línea mayor (a la primera si hay empate), sea positivo o negativo; la suma es exactamente el subtotal |
| 14 | Las líneas suman el total y no el subtotal, y unas traen porcentaje y otras no | Vía 2: cada línea se convierte con su método; el resto del redondeo va a la línea mayor |
| 15 | Una línea sin importe en una conversión | Queda sin importe (`positionTotal` 0) y fuera de las sumas; en la traza, `before` y `after` a `null` |
| 16 | Las líneas no suman ni el subtotal ni el total | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) de BR-BPP-PURCHASE-INVOICE-HEADER-012 |
| 17 | El OCR no leyó el subtotal o el total | Vía 3: nunca se convierte |
| 18 | La sociedad del documento tiene `totalAmountTolerance` (por ejemplo 0,05) | Las sumas se comparan con esa tolerancia; la traza la registra |
| 19 | El documento no tiene sociedad | Tolerancia de un céntimo (`0.01`); no se lee ninguna sociedad |
| 20 | Las líneas suman el total, pero el resto de la conversión supera la tolerancia más medio céntimo por línea (líneas 110 y 110 al 21 % con subtotal 200 y total 220: resto 18,18) | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `LINES_VS_SUBTOTAL` |
| 21 | Las líneas suman el total y el resto supera la tolerancia, pero no medio céntimo por línea (cuatro líneas de 4,24 al 21 %, subtotal 14,02, total 16,96, sin sociedad: resto 0,02 ≤ 0,03) | Vía 2: es redondeo; el resto va a la línea mayor y la suma es exactamente el subtotal |
| 22 | El OCR leyó `VendorTaxId` | `supplierTaxId` = lo leído, con su confianza; el texto del documento no se consulta, aunque contenga otro id |
| 23 | El OCR no leyó `VendorTaxId` y el texto tiene un único id distinto del `customerTaxId` leído (pie «C.I.F.B82597345», cliente «CIF: A84523505»; factura 9c049df4) | `supplierTaxId` = `B82597345`, confianza `null` |
| 24 | El OCR no leyó `VendorTaxId` y el texto no contiene ningún id | `supplierTaxId` `null` |
| 25 | El OCR no leyó `VendorTaxId` y, descartado el del cliente, quedan dos o más ids distintos | `supplierTaxId` `null`: no se adivina cuál es el del proveedor |
| 26 | El OCR no leyó `VendorTaxId` y el único id del texto es el del cliente (con o sin `ES`) | `supplierTaxId` `null`: el id del cliente nunca se toma como el del proveedor |

### Asunciones a verificar

- **[ASUNCIÓN]**: el OCR devuelve el porcentaje de la línea (`taxRate`) cuando la línea lo imprime; si no lo imprime, la conversión proporcional supone un único tipo de impuesto repartido por igual entre las líneas sin porcentaje.
- **[ASUNCIÓN]**: `unitPrice` y `subtotal` de la posición (cantidad x precio unitario, o el importe impreso si falta alguno) NO se convierten: la validación de impuestos y la derivación de la revisión solo leen `positionTotal`, y la pantalla de detalle solo muestra el precio unitario como texto informativo. Un seguimiento puede convertirlos si se necesita coherencia en el análisis de costes.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts` — `businessPartnerPortalReconcileInvoiceLineAmounts()`: las tres vías y la conversión a neto con el resto en la línea mayor
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice()`: escribe el importe conciliado en `positionTotal` y en `extractedData`, y devuelve `lineAmountsConversion`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — `main()`: lee la tolerancia de la sociedad y escribe la traza en la transacción única
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `classify()`: regla de descarte y de duda
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `supplierAddress` en la cabecera normalizada del puerto OCR (`NULL` en conjunto si no hay dirección)

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'isInvoice=%s confidence=%s -> classification %s, status %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'moves the document to LINKED with linkedAt in the same write as the link, overriding the PROCESSED outcome'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'stores the net amounts and writes the conversion trace in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'commits no invoice when the trace write fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'writes no trace when the lines are read as printed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'compares the sums with the total tolerance of the legal entity of the document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'uses one cent without a legal entity and reads no entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'writes the address fields and an alpha-2 country code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'cuts over-long values to the column length'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'stores the net amount in positionTotal and in the snapshot positions, with the line percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'converts proportionally when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports the conversion with the amounts before and after, per position'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports a null amount of a line as null before and after'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reads the lines as net when they add up to the subtotal, and reports no conversion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'keeps the amounts as read and reports no conversion when the lines add up to neither'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'matches the totals within the tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'does not touch the OCR result it maps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps them as read within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'prefers the subtotal when it also equals the total (no tax)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts each amount with the percentage of its line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts proportionally by subtotal / total when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts the rounding remainder on the largest line so the sum is exactly the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'takes a negative remainder from the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'mixes both methods: lines with a percentage use it, the others the proportion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts a non-zero rounding remainder of a mixed reading on the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not convert when the rounding remainder exceeds the tolerance (percentage misread)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'accepts the rounding drift of several lines beyond the tolerance'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'leaves a line without amount as null and out of the sums'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'matches the total within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not match the total with a tolerance of one cent when it is two cents off'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'does not convert when %s was not read'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'supplier address' > 'maps VendorAddress field by field'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'takes the only id that is not the customer one, with a null confidence'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'never takes the customer id as the supplier one, with or without the ES prefix'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'stays null when the text has no tax id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'stays null when two ids remain after discarding the customer one'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'ignores the text when VendorTaxId has a value'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'recognizes %s'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'does not absorb the letters of a glued label into the candidate'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'counts the same id printed twice as one candidate'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'discards the customer id, also when it is printed with the ES prefix'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'drops the ES prefix printed before the supplier id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'ignores an id glued on the left to a reference'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'ignores an id followed by one more digit'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null when the text has no tax id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null when two different candidates remain'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null for an empty or missing text'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-025** — la deroga: el id fiscal del proveedor tomado del texto también descarta el `tin` de la sociedad del documento.
- **BR-BPP-SUPPLIER-DOCUMENT-018** — derogada por esta regla; misma redacción, más el id fiscal del proveedor tomado del texto del documento cuando el OCR no lo leyó.
- **BR-BPP-SUPPLIER-DOCUMENT-015** — derogada antes por BR-BPP-SUPPLIER-DOCUMENT-018; el documento con factura termina en `LINKED` con `linkedAt` y no en `PROCESSED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — un `supplierTaxId` tomado del texto lleva confianza `null`.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — la bandeja del back office excluye los `LINKED`; la lectura tenant no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-006** — clasificación, conservada desde 012.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo de escritura única, dentro de la transacción de la factura, y la conversión no lo toca.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-014** — una clave de configuración ausente hace fallar el job antes de llamar al OCR.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — los avisos de la validación aritmética que la vía 3 deja a la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-062** — flujo que sigue a la confirmación de la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — la identificación que resuelve `businessPartnerId` y copia los datos fiscales del maestro; la dirección la sustituye BR-BPP-PURCHASE-INVOICE-HEADER-063, descrita a continuación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-063** — la copia del maestro sustituye la dirección que esta regla escribe por la dirección de facturación activa del proveedor asignado, si la tiene.

### Derogación

Derogada el 2026-11-11 por **BR-BPP-SUPPLIER-DOCUMENT-025** (Backlog T-390).
Razón: el caso 25 («descartado el del cliente, quedan dos o más ids distintos → `null`») dejaba sin proveedor a la factura cuyo texto trae también el id de la sociedad del documento (factura 2026/000312): ahora se descarta además el `tin` de la sociedad. La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-025 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-024: la extracción concilia los importes de línea con los totales leídos, deja el documento con factura en `LINKED` con `linkedAt` en la misma transacción y, si el OCR no leyó el id fiscal del proveedor, lo toma del texto del documento solo cuando queda un único candidato tras descartar el id del cliente y el de la sociedad del documento

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                     |
| Severidad  | `blocking`                                                                                     |
| Origen     | Backlog T-390 (descartar el id fiscal de la sociedad del documento al tomar el del proveedor del texto; factura 2026/000312); sustituye a BR-BPP-SUPPLIER-DOCUMENT-024 |
| Trigger en | business-partner-portal/supplier-document (job de extracción)                                  |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `ocrConfidenceScore`, `processedAt`, `linkedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header (incluida la dirección del proveedor y `extractedData`), purchase-invoice-position (`positionTotal`), purchase-invoice-position-tax, purchase-invoice-tax-breakdown, purchase-invoice-trace |

### Enunciado

La clasificación es la de BR-BPP-SUPPLIER-DOCUMENT-006 (confianza del OCR frente a los umbrales `discardThreshold` y `doubtThreshold` de key-value, leídos en CADA job): `isInvoice = false` o `confidence < discardThreshold` da `NOT_INVOICE` y `DISCARDED`; `confidence < doubtThreshold` da `DOUBTFUL`; en otro caso `INVOICE`; los dos últimos con la clasificación de BR-BPP-SUPPLIER-DOCUMENT-006 (`PROCESSED` solo mientras no haya factura). La confianza de clasificación del OCR es la más baja de `InvoiceId`, `InvoiceTotal` e `InvoiceDate`, y un valor vacío en cualquiera de los tres da `isInvoice = false`; son las columnas `supplierInvoiceNumber`, `invoiceDate` y `totalAmount` de la factura. `DOUBTFUL` ya no manda la factura a revisión por sí sola: es la marca persistida con la que el flujo reconoce a la factura dudosa, que se enruta por su proveedor y cuyo paso 2 pide siempre los campos de esos tres con confianza bajo `doubtThreshold` (BR-BPP-PURCHASE-INVOICE-HEADER-060 y BR-BPP-PURCHASE-INVOICE-HEADER-061). Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta original completa, `ocrConfidenceScore` por 100 con 2 decimales, `classification`, `status` a `LINKED` —no a `PROCESSED`: el documento ya tiene factura— y `linkedAt` con el instante de la escritura, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el OCR leyó y nada más, salvo el importe de las líneas, que se concilia con los totales leídos, y el id fiscal del proveedor, que cuando el OCR no lo leyó como campo se toma del texto del documento (párrafo final): `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, los importes de cabecera (0 cuando faltan) y la dirección del proveedor (`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, cada una recortada a la longitud de su columna y `NULL` cuando el OCR no la leyó, y `supplierCountryCode` solo cuando el país leído son exactamente dos letras, en mayúsculas; cualquier otro valor lo deja a `NULL` para no inventar nunca un código); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después, BR-BPP-PURCHASE-INVOICE-HEADER-059) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Algunas facturas imprimen el importe de cada línea CON el impuesto incluido y el desglose de base e impuesto al pie. Por eso, antes de escribir, el job prueba las dos lecturas de las líneas, en este orden, con una tolerancia que es `totalAmountTolerance` de la sociedad del documento (un céntimo, `0.01`, si no tiene sociedad) y con las sumas redondeadas a céntimos: (1) si la suma de las líneas coincide con el subtotal leído, las líneas son netas y se guardan tal como se leyeron; (2) si no, y coincide con el total leído, las líneas llevan el impuesto incluido y cada importe se convierte a neto — con el porcentaje de la propia línea cuando lo trae (`importe / (1 + porcentaje / 100)`) y, si no, proporcionalmente (`importe x subtotal / total`) —, con cada resultado redondeado a céntimos y el resto del redondeo sumado a la línea de mayor importe (la primera si hay empate), de modo que la suma de las líneas sea EXACTAMENTE el subtotal; un resto mayor que la tolerancia más medio céntimo por línea convertida no es redondeo (el porcentaje de alguna línea no casa con el pie) y la factura sigue la vía 3; (3) si no coincide con ninguno, si el resto no es redondeo, o si el OCR no leyó el subtotal o el total, los importes se guardan tal como se leyeron y la revisión muestra los avisos de BR-BPP-PURCHASE-INVOICE-HEADER-012 (esta regla no los duplica). El importe convertido se escribe en `positionTotal` y en las posiciones de `extractedData`; `ocrData`, los importes de cabecera y el desglose de impuestos conservan lo leído. Una línea sin importe queda fuera de las sumas. Toda conversión escribe en la misma transacción una traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` con el subtotal, el total, la tolerancia y, por posición, el importe antes y después; sin conversión no se escribe traza. La sociedad se lee antes de abrir la transacción. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-060. El id fiscal del proveedor (`supplierTaxId`) es el campo `VendorTaxId` del OCR; el texto completo del documento (`analyzeResult.content` de Azure) solo se consulta cuando `VendorTaxId` no trae valor. Entonces se buscan en el texto ids con formato de CIF, NIF o NIE, admitiendo separadores internos (`-`, `.`, espacio), un prefijo `ES` y una etiqueta pegada al valor (`C.I.F.B82597345`); un id pegado por la izquierda a otra letra o dígito, o seguido de una letra o dígito más, no es candidato. Se descartan el `customerTaxId` leído y el `tin` de la sociedad del documento (`legalEntityId`, que el job lee antes de llamar al OCR y entrega al puerto como `legalEntityTin`: es el id de NUESTRA sociedad, nunca el del proveedor), con la misma normalización de la identificación (`businessPartnerPortalTinsMatch`, con o sin `ES`); si el documento no tiene sociedad o esta ya no existe, `legalEntityTin` es `null`, el OCR se ejecuta igualmente y solo se descarta el `customerTaxId`. El mismo id impreso varias veces cuenta como uno. Solo si queda EXACTAMENTE un candidato se toma como `supplierTaxId`; con ninguno, o con dos o más, `supplierTaxId` queda `null`. Un id tomado del texto lleva confianza `null` (lo calcula el mapeo, no lo leyó el OCR; BR-BPP-PURCHASE-INVOICE-HEADER-023). El id del texto no es más fiable que uno mal leído por el OCR y las consecuencias son las mismas (BR-BPP-PURCHASE-INVOICE-HEADER-059): si casa con un único maestro de proveedor, la identificación asigna ese proveedor, también por el canal PORTAL aunque contradiga el tin del proveedor del canal; si casa con varios, desempata por el nombre leído y sin ganador termina en `SEVERAL`; si no casa con ninguno, termina en `NOT_FOUND` por el canal de correo y, por el canal PORTAL cuando contradice el tin del proveedor del canal, en `TIN_MISMATCH`, que la revisión muestra.

### Casos exhaustivos

| # | Clasificación | Resultado en base de datos |
| - | ------------- | -------------------------- |
| 1 | `NOT_INVOICE` | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`     | Documento (en `LINKED`, con `linkedAt`) + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`    | Igual que `INVOICE`; la factura se enruta por su proveedor y va a `IN_REVIEW` solo si el proveedor no se concluye o el paso 2 no confirma los campos que causaron la duda (BR-BPP-PURCHASE-INVOICE-HEADER-060 y -061) |
| 4 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea, de la traza o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 5 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |
| 6 | `INVOICE` o `DOUBTFUL`, y el OCR leyó la dirección con país de dos letras (`ES` o `es`) | `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` con lo leído y `supplierCountryCode` = `ES` |
| 7 | `INVOICE` o `DOUBTFUL`, y el país leído no son dos letras (`ESP`, `Spain`) o falta | `supplierCountryCode` a `NULL`; el resto de la dirección se guarda |
| 8 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó dirección | Los seis campos de dirección a `NULL` |
| 9 | `INVOICE` o `DOUBTFUL`, y algún valor de dirección supera su columna | Se recorta a 255 (líneas), 128 (ciudad, provincia) o 64 (código postal) |
| 10 | Las líneas suman el subtotal leído (dentro de la tolerancia) | Vía 1: `positionTotal` tal como se leyó; sin traza |
| 11 | Las líneas suman el subtotal y este es igual al total (factura sin impuesto) | Vía 1: el subtotal se prueba primero, no se convierte nada |
| 12 | Las líneas suman el total y no el subtotal, y todas traen porcentaje (factura NOVOTEL 2026/000001: líneas 261,00, subtotal 237,27, IVA 10 %) | Vía 2: cada `positionTotal` = importe / 1,10 redondeado; el resto del redondeo va a la línea mayor; la suma es exactamente el subtotal; `extractedData` lleva los mismos importes; traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` |
| 13 | Las líneas suman el total y no el subtotal, y ninguna trae porcentaje | Vía 2: cada `positionTotal` = importe x subtotal / total redondeado; el resto del redondeo va a la línea mayor (a la primera si hay empate), sea positivo o negativo; la suma es exactamente el subtotal |
| 14 | Las líneas suman el total y no el subtotal, y unas traen porcentaje y otras no | Vía 2: cada línea se convierte con su método; el resto del redondeo va a la línea mayor |
| 15 | Una línea sin importe en una conversión | Queda sin importe (`positionTotal` 0) y fuera de las sumas; en la traza, `before` y `after` a `null` |
| 16 | Las líneas no suman ni el subtotal ni el total | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) de BR-BPP-PURCHASE-INVOICE-HEADER-012 |
| 17 | El OCR no leyó el subtotal o el total | Vía 3: nunca se convierte |
| 18 | La sociedad del documento tiene `totalAmountTolerance` (por ejemplo 0,05) | Las sumas se comparan con esa tolerancia; la traza la registra |
| 19 | El documento no tiene sociedad | Tolerancia de un céntimo (`0.01`); no se lee ninguna sociedad |
| 20 | Las líneas suman el total, pero el resto de la conversión supera la tolerancia más medio céntimo por línea (líneas 110 y 110 al 21 % con subtotal 200 y total 220: resto 18,18) | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `LINES_VS_SUBTOTAL` |
| 21 | Las líneas suman el total y el resto supera la tolerancia, pero no medio céntimo por línea (cuatro líneas de 4,24 al 21 %, subtotal 14,02, total 16,96, sin sociedad: resto 0,02 ≤ 0,03) | Vía 2: es redondeo; el resto va a la línea mayor y la suma es exactamente el subtotal |
| 22 | El OCR leyó `VendorTaxId` | `supplierTaxId` = lo leído, con su confianza; el texto del documento no se consulta, aunque contenga otro id |
| 23 | El OCR no leyó `VendorTaxId` y el texto tiene un único id distinto del `customerTaxId` leído (pie «C.I.F.B82597345», cliente «CIF: A84523505»; factura 9c049df4) | `supplierTaxId` = `B82597345`, confianza `null` |
| 24 | El OCR no leyó `VendorTaxId` y el texto no contiene ningún id | `supplierTaxId` `null` |
| 25 | El OCR no leyó `VendorTaxId` y, descartados el del cliente y el de la sociedad del documento, quedan dos o más ids distintos | `supplierTaxId` `null`: no se adivina cuál es el del proveedor |
| 26 | El OCR no leyó `VendorTaxId` y el único id del texto es el del cliente o el de la sociedad del documento (con o sin `ES`) | `supplierTaxId` `null`: el id del cliente o de la sociedad nunca se toma como el del proveedor |
| 27 | El OCR no leyó `VendorTaxId` ni `CustomerTaxId`, y el texto contiene el id de la sociedad del documento y otro distinto (factura 2026/000312: «Español S.A.», `A84523505`, `ESA28047884`; `A84523505` es el `tin` de la sociedad del documento) | `supplierTaxId` = `A28047884` (sin el prefijo `ES`), confianza `null` |
| 28 | El OCR no leyó `VendorTaxId`, y el documento no tiene sociedad o esta ya no existe | El OCR se ejecuta con `legalEntityTin` `null`: solo se descarta el `customerTaxId` leído, y con dos ids restantes `supplierTaxId` queda `null` |

### Asunciones a verificar

- **[ASUNCIÓN]**: el OCR devuelve el porcentaje de la línea (`taxRate`) cuando la línea lo imprime; si no lo imprime, la conversión proporcional supone un único tipo de impuesto repartido por igual entre las líneas sin porcentaje.
- **[ASUNCIÓN]**: `unitPrice` y `subtotal` de la posición (cantidad x precio unitario, o el importe impreso si falta alguno) NO se convierten: la validación de impuestos y la derivación de la revisión solo leen `positionTotal`, y la pantalla de detalle solo muestra el precio unitario como texto informativo. Un seguimiento puede convertirlos si se necesita coherencia en el análisis de costes.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts` — `businessPartnerPortalReconcileInvoiceLineAmounts()`: las tres vías y la conversión a neto con el resto en la línea mayor
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice()`: escribe el importe conciliado en `positionTotal` y en `extractedData`, y devuelve `lineAmountsConversion`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — `main()`: lee la tolerancia de la sociedad y escribe la traza en la transacción única
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `classify()`: regla de descarte y de duda
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `readLegalEntityTin()`: lee el `tin` de la sociedad del documento antes de llamar al OCR; `null` si el documento no tiene sociedad o esta no existe
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `supplierAddress` en la cabecera normalizada del puerto OCR (`NULL` en conjunto si no hay dirección) y `legalEntityTin` en su entrada

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'isInvoice=%s confidence=%s -> classification %s, status %s'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'moves the document to LINKED with linkedAt in the same write as the link, overriding the PROCESSED outcome'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'stores the net amounts and writes the conversion trace in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'commits no invoice when the trace write fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'writes no trace when the lines are read as printed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'compares the sums with the total tolerance of the legal entity of the document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'uses one cent without a legal entity and reads no entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'writes the address fields and an alpha-2 country code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'cuts over-long values to the column length'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'stores the net amount in positionTotal and in the snapshot positions, with the line percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'converts proportionally when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports the conversion with the amounts before and after, per position'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports a null amount of a line as null before and after'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reads the lines as net when they add up to the subtotal, and reports no conversion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'keeps the amounts as read and reports no conversion when the lines add up to neither'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'matches the totals within the tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'does not touch the OCR result it maps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps them as read within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'prefers the subtotal when it also equals the total (no tax)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts each amount with the percentage of its line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts proportionally by subtotal / total when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts the rounding remainder on the largest line so the sum is exactly the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'takes a negative remainder from the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'mixes both methods: lines with a percentage use it, the others the proportion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts a non-zero rounding remainder of a mixed reading on the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not convert when the rounding remainder exceeds the tolerance (percentage misread)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'accepts the rounding drift of several lines beyond the tolerance'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'leaves a line without amount as null and out of the sums'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'matches the total within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not match the total with a tolerance of one cent when it is two cents off'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'does not convert when %s was not read'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'supplier address' > 'maps VendorAddress field by field'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'takes the only id that is not the customer one, with a null confidence'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'never takes the customer id as the supplier one, with or without the ES prefix'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'stays null when the text has no tax id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'stays null when two ids remain after discarding the customer one'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'ignores the text when VendorTaxId has a value'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'recognizes %s'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'does not absorb the letters of a glued label into the candidate'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'counts the same id printed twice as one candidate'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'discards the customer id, also when it is printed with the ES prefix'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'drops the ES prefix printed before the supplier id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'ignores an id glued on the left to a reference'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'ignores an id followed by one more digit'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null when the text has no tax id'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null when two different candidates remain'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'returns null for an empty or missing text'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-025)' > 'passes the tin of the document legal entity'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-025)' > 'passes null, without reading any legal entity, when the document has none'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-025)' > 'passes null and still runs the OCR when the legal entity no longer exists'`
- `backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.spec.ts:'legal entity tin' > 'is discarded from the text, so the supplier id is the one left'`
- `backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.spec.ts:'legal entity tin' > 'leaves the supplier id unresolved when the document has no legal entity tin'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'discards the legal entity tin and takes the supplier id, with a null confidence'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'stays null when the legal entity tin is unknown and two ids remain'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.spec.ts:'businessPartnerPortalAzureMapInvoiceResult' > 'header' > 'supplier tax id taken from the document text' > 'does not consult the text when VendorTaxId was read, whatever the legal entity tin'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'discarded ids' > 'discards the legal entity tin so the supplier is the only candidate left'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'discarded ids' > 'discards a %s id regardless of the prefix printed in the text'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'discarded ids' > 'discards both the customer id and the legal entity tin'`
- `backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.spec.ts:'businessPartnerPortalAzureTaxIdFromContent' > 'discarded ids' > 'returns null when nothing is discarded and two candidates remain'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-024** — derogada por esta regla; misma redacción, más el `tin` de la sociedad del documento entre los ids que se descartan al tomar el del proveedor del texto.
- **BR-BPP-SUPPLIER-DOCUMENT-023** — derogada antes por BR-BPP-SUPPLIER-DOCUMENT-024; introdujo el id fiscal del proveedor tomado del texto del documento.
- **BR-BPP-SUPPLIER-DOCUMENT-018** — derogada antes por BR-BPP-SUPPLIER-DOCUMENT-023; el documento con factura termina en `LINKED` con `linkedAt` y se concilian los importes de línea.
- **BR-BPP-SUPPLIER-DOCUMENT-015** — derogada antes por BR-BPP-SUPPLIER-DOCUMENT-018; el documento con factura termina en `LINKED` con `linkedAt` y no en `PROCESSED`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-023** — un `supplierTaxId` tomado del texto lleva confianza `null`.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — la bandeja del back office excluye los `LINKED`; la lectura tenant no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-006** — clasificación, conservada desde 012.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo de escritura única, dentro de la transacción de la factura, y la conversión no lo toca.
- **BR-BPP-SUPPLIER-DOCUMENT-007** — fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-014** — una clave de configuración ausente hace fallar el job antes de llamar al OCR.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-012** — los avisos de la validación aritmética que la vía 3 deja a la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-062** — flujo que sigue a la confirmación de la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — la identificación que resuelve `businessPartnerId` y copia los datos fiscales del maestro; la dirección la sustituye BR-BPP-PURCHASE-INVOICE-HEADER-063, descrita a continuación.
- **BR-BPP-PURCHASE-INVOICE-HEADER-063** — la copia del maestro sustituye la dirección que esta regla escribe por la dirección de facturación activa del proveedor asignado, si la tiene.

### Derogación

Derogada el 2026-11-12 por **BR-BPP-SUPPLIER-DOCUMENT-027** (Backlog T-391).
Razón: la clasificación ya no usa la confianza del OCR ni los umbrales de key-value, y el id fiscal del proveedor ya no se toma del texto del documento: lo lee el modelo del paso 1. La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-026 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-014: el job de extracción no lee umbrales; el adaptador del paso 1 lee el modelo de `businessPartnerPortal.extractionStepOne.model` en cada llamada y, sin valor, el job falla con `CONFIG_INVALID` sin reintentos; los campos adicionales salen de las definiciones activas de campos personalizados

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (extracción con Claude en dos pasos, sin Azure ni confianza); sustituye a BR-BPP-SUPPLIER-DOCUMENT-014 |
| Trigger en | business-partner-portal/supplier-document (job de extracción) |
| Efecto en  | business-partner-portal/supplier-document (`errorCode`, `errorMessage`, `status`) |

### Enunciado

El job de extracción no lee ninguna clave de key-value ni ningún umbral: la clasificación no depende de configuración (BR-BPP-SUPPLIER-DOCUMENT-027). El modelo que lee la factura en el paso 1 es la clave `businessPartnerPortal.extractionStepOne.model` (sembrada con `claude-haiku-5-5`), que el adaptador del paso 1 lee en CADA llamada, de modo que el cambio de un operador se aplica al documento siguiente. El código no define ningún valor por defecto. Si la clave no tiene valor (ausente, inactiva o `null`), o su valor no es un texto con contenido, el adaptador rechaza la petición con el error agnóstico `BusinessPartnerPortalInvoiceOcrInvalidRequestError`, cuyo mensaje nombra la clave, y el job falla con `CONFIG_INVALID`. También es `CONFIG_INVALID` toda petición que el adaptador rechaza por una causa que repetir no arregla: una negativa del modelo (`stop_reason = refusal`), una respuesta cortada por el límite de tokens (`max_tokens`) o un documento cuyo tipo no es PDF, PNG, JPEG, WebP ni GIF. El fallo es irrecuperable (BullMQ no gasta reintentos) y el documento pasa a `ERROR` (BR-BPP-SUPPLIER-DOCUMENT-028). Si leer la clave lanza un error (por ejemplo, la base de datos no responde), el error se propaga sin tocar y el job se reintenta. El job ya ha marcado el documento en `PROCESSING` y ha leído su fichero cuando el adaptador rechaza la petición; el modelo no llega a llamarse salvo en la negativa y en la respuesta cortada. Sin la variable de entorno `ANTHROPIC_API_KEY` la aplicación no arranca mientras el adaptador del paso 1 esté enlazado: el constructor del adaptador lanza. Los campos adicionales que se piden al modelo NO son una clave de configuración: son las `key` de las definiciones ACTIVAS de campos personalizados del `entityType` de la cabecera de factura y del de la línea, sin duplicados, leídas en cada ejecución antes de leer el fichero; el núcleo no nombra ningún campo de cliente ni crea definiciones. Sin definiciones la lista es vacía, y es válida (una instalación nueva no tiene ninguna). Si no se pueden LEER las definiciones (por ejemplo, la base de datos no responde), el error se propaga como un fallo ordinario y reintentable, antes de leer el fichero. Un documento sin fichero (`FILE_MISSING`) o que ya no existe (`DOCUMENT_NOT_FOUND`) falla igual de forma irrecuperable.

### Casos exhaustivos

| # | Situación | `errorCode` | ¿Llama al modelo? | ¿Se reintenta? |
| - | --------- | ----------- | ----------------- | -------------- |
| 1 | La clave del modelo no tiene valor (`null`, ausente o inactiva) | `CONFIG_INVALID` | no | no |
| 2 | El valor de la clave no es un texto o es un texto en blanco | `CONFIG_INVALID` | no | no |
| 3 | La clave tiene un texto con contenido | — (válido) | sí, con ese modelo | — |
| 4 | Leer la clave lanza un error | — (error ordinario) | no | sí |
| 5 | El modelo se niega (`refusal`) o la respuesta se corta (`max_tokens`) | `CONFIG_INVALID` | se intenta | no |
| 6 | El documento no es PDF, PNG, JPEG, WebP ni GIF | `CONFIG_INVALID` | no | no |
| 7 | Sin definiciones activas de cabecera ni de línea | — (válido, lista vacía) | sí | — |
| 8 | Definiciones activas de cabecera y de línea | — (válido) | sí, con sus `key` sin duplicados | — |
| 9 | No se pueden leer las definiciones | — (error ordinario) | no | sí |
| 10 | El documento no tiene fichero o ya no existe | `FILE_MISSING` o `DOCUMENT_NOT_FOUND` | no | no |
| 11 | Falta `ANTHROPIC_API_KEY` | la aplicación no arranca | — | — |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-invoice-ocr.service.ts` — `readModel()`: lee la clave en cada llamada y rechaza sin valor o sin texto; `analyze()`: negativa y respuesta cortada; el constructor falla sin la clave de API
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-resolve-anthropic-api-key.function.ts` — `businessPartnerPortalResolveAnthropicApiKey()`: lanza sin `ANTHROPIC_API_KEY`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — rechaza un tipo de documento no admitido
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: traduce el error agnóstico a `CONFIG_INVALID` irrecuperable; `readExtraFieldNames()`: las `key` de las definiciones activas de cabecera y línea, sin duplicados
- `backend/src/@bridges/tools/custom-field/ports/tools-custom-field-definition-reader.port.ts` — `listActiveDefinitions()`: las definiciones activas de un `entityType`
- `backend/src/@api/business-partner-portal/shared/types/business-partner-portal.types.ts` — `BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_ONE_MODEL`
- `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts` — siembra la clave del modelo del paso 1 con `claude-haiku-5-5`
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr-invalid-request.error.ts` — error agnóstico del puerto de OCR que el adaptador lanza y el job traduce a `CONFIG_INVALID`

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'model configuration (BR-BPP-SUPPLIER-DOCUMENT-026)' > 'reads no key-value itself: the OCR adapter reads the step 1 model on every call'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'model configuration (BR-BPP-SUPPLIER-DOCUMENT-026)' > 'maps an invalid-request error of the OCR port (no model, a refusal, a cut answer) to an unrecoverable CONFIG_INVALID'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'configuration' > 'asks the OCR for the keys of the active header and position definitions, header first, without duplicates'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'configuration' > 'asks for no extra fields, without failing, when no definition exists (a fresh install)'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'configuration' > 'lets a failed definition read propagate as a retryable error, before any OCR call or write'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-invoice-ocr.service.spec.ts:'analyze' > 'reads the model key on every call so a change applies to the next document'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-invoice-ocr.service.spec.ts:'analyze' > 'lets a failure to read the key propagate untouched'`
- `backend/src/@app/business-partner-portal/anthropic/infrastructure/business-partner-portal-anthropic-invoice-ocr.service.spec.ts:'construction' > 'fails closed without ANTHROPIC_API_KEY'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-014** — derogada por esta regla: ya no hay umbrales de clasificación que leer, y el modelo del paso 1 sustituye a la lectura de claves en el job.
- **BR-BPP-SUPPLIER-DOCUMENT-008** — derogada antes por BR-BPP-SUPPLIER-DOCUMENT-014.
- **BR-BPP-SUPPLIER-DOCUMENT-028** — fija cómo el fallo irrecuperable queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — la clasificación que el modelo hace sin umbrales.
- **BR-BPP-PURCHASE-INVOICE-HEADER-072** — qué hace el flujo con los campos adicionales que el modelo encontró.

---

## BR-BPP-SUPPLIER-DOCUMENT-027 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-025: el modelo del paso 1 clasifica el documento sin confianza ni umbrales (`NOT_INVOICE` solo si responde `isInvoice = false`, `DOUBTFUL` solo si salta la comprobación de duda), concilia los importes de línea con los totales leídos y deja el documento con factura en `LINKED` con `linkedAt` en la misma transacción

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (extracción con Claude en dos pasos, sin Azure ni confianza); sustituye a BR-BPP-SUPPLIER-DOCUMENT-025 |
| Trigger en | business-partner-portal/supplier-document (job de extracción) |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `processedAt`, `linkedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header (incluida la dirección del proveedor y `extractedData`), purchase-invoice-position (`positionTotal`), purchase-invoice-position-tax, purchase-invoice-tax-breakdown, purchase-invoice-trace |

### Enunciado

La clasificación la hace el modelo del paso 1 (BR-BPP-SUPPLIER-DOCUMENT-026) y no usa ninguna confianza ni ningún umbral: el documento es `NOT_INVOICE` y `DISCARDED` solo si el modelo responde `isInvoice = false`, sea cual sea el resto de su respuesta; si no, es `DOUBTFUL` solo cuando salta la comprobación de duda y `INVOICE` en otro caso, los dos con estado `PROCESSED` mientras no haya factura. La comprobación de duda (`businessPartnerPortalAssessExtractionDoubt`) salta, con un motivo por cada causa, cuando: el modelo pide revisión (`classification.needsReview`, motivo `MODEL_NEEDS_REVIEW` con su `reviewReason`); falta el número de factura (vacío o en blanco), la fecha o el total (motivo `KEY_FIELD_MISSING` con el campo: `supplierInvoiceNumber`, `invoiceDate` o `totalAmount`); o, con total leído, |base + cuota − total| supera 0,01 (motivo `TOTALS_MISMATCH` con la base, la cuota y el total), donde la base es la suma de los `taxableAmount` de las filas del desglose leído de tipo `TAX` (IVA, IGIC o IPSI, también al 0 %, exentas y no sujetas), o el subtotal leído si ninguna de esas filas trae base, y la cuota es el `totalTax` leído; el modelo marca cada fila del resumen de impuestos como `TAX`, `WITHHOLDING` (una retención, como el IRPF) o `EQUIVALENCE_SURCHARGE` (recargo de equivalencia), porque las dos últimas repiten la base de la fila de impuesto a la que se aplican y no se suman a la base; una base, una cuota o un subtotal sin leer cuentan como 0, y una diferencia de exactamente 0,01 no es duda. Lo que el modelo lee se estrecha en la frontera antes de escribirse en columnas tipadas: una fecha (`invoiceDate`, `dueDate`) que no es un día real `AAAA-MM-DD` se lee como ausente, una moneda que no son tres letras se lee como ausente, y los textos se cortan a la longitud de su columna (nombre y CIF del proveedor, CIF de la sociedad y número de factura); una fecha de factura ausente da el motivo `KEY_FIELD_MISSING`. Los motivos se guardan en `extractedData.doubt.reasons` (BR-BPP-PURCHASE-INVOICE-HEADER-069). `DOUBTFUL` es la marca persistida con la que el flujo reconoce a la factura dudosa, que pasa siempre por el paso 2 y termina en revisión (BR-BPP-PURCHASE-INVOICE-HEADER-070 y BR-BPP-PURCHASE-INVOICE-HEADER-072). Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta del modelo (el JSON que devolvió, ya interpretado), `classification`, `status` a `LINKED` —no a `PROCESSED`: el documento ya tiene factura— y `linkedAt` con el instante de la escritura, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el modelo leyó y nada más, salvo el importe de las líneas, que se concilia con los totales leídos: `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, los importes de cabecera (0 cuando faltan) y la dirección del proveedor (`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, cada una recortada a la longitud de su columna y `NULL` cuando el OCR no la leyó, y `supplierCountryCode` solo cuando el país leído son exactamente dos letras, en mayúsculas; cualquier otro valor lo deja a `NULL` para no inventar nunca un código); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después, BR-BPP-PURCHASE-INVOICE-HEADER-059) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Algunas facturas imprimen el importe de cada línea CON el impuesto incluido y el desglose de base e impuesto al pie. Por eso, antes de escribir, el job prueba las dos lecturas de las líneas, en este orden, con una tolerancia que es `totalAmountTolerance` de la sociedad del documento (un céntimo, `0.01`, si no tiene sociedad) y con las sumas redondeadas a céntimos: (1) si la suma de las líneas coincide con el subtotal leído, las líneas son netas y se guardan tal como se leyeron; (2) si no, y coincide con el total leído, las líneas llevan el impuesto incluido y cada importe se convierte a neto — con el porcentaje de la propia línea cuando lo trae (`importe / (1 + porcentaje / 100)`) y, si no, proporcionalmente (`importe x subtotal / total`) —, con cada resultado redondeado a céntimos y el resto del redondeo sumado a la línea de mayor importe (la primera si hay empate), de modo que la suma de las líneas sea EXACTAMENTE el subtotal; un resto mayor que la tolerancia más medio céntimo por línea convertida no es redondeo (el porcentaje de alguna línea no casa con el pie) y la factura sigue la vía 3; (3) si no coincide con ninguno, si el resto no es redondeo, o si el OCR no leyó el subtotal o el total, los importes se guardan tal como se leyeron y la revisión muestra los avisos de BR-BPP-PURCHASE-INVOICE-HEADER-074 (esta regla no los duplica). El importe convertido se escribe en `positionTotal` y en las posiciones de `extractedData`; `ocrData`, los importes de cabecera y el desglose de impuestos conservan lo leído. Una línea sin importe queda fuera de las sumas. Toda conversión escribe en la misma transacción una traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` con el subtotal, el total, la tolerancia y, por posición, el importe antes y después; sin conversión no se escribe traza. La sociedad se lee antes de abrir la transacción. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-072. El id fiscal del proveedor (`supplierTaxId`) es el que el modelo lee tal como lo imprime la factura: no se toma del texto del documento ni el código lo filtra. El `tin` de la sociedad del documento (`legalEntityId`) lo lee el job antes de llamar al modelo y lo entrega como `legalEntityTin` —`null` si el documento no tiene sociedad o esta ya no existe, y el modelo se llama igualmente—; la petición le dice que ese id es el de NUESTRA empresa, el cliente, y nunca el del proveedor. Un id que el modelo no leyó queda `null` y la identificación (BR-BPP-PURCHASE-INVOICE-HEADER-059) lo trata como cualquier CIF ausente.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | `NOT_INVOICE`: el modelo respondió `isInvoice = false` (con cualquier cifra, y aunque pidiera revisión) | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`: `isInvoice = true`, sin `needsReview`, con número, fecha y total, y la diferencia entre base más cuota y total no pasa de 0,01 | Documento (en `LINKED`, con `linkedAt`) + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`: `isInvoice = true` y salta la comprobación de duda | Igual que `INVOICE`, con `extractedData.doubt.reasons`; la factura va siempre a `EXTENDING` y su paso 2 la deja en `IN_REVIEW` con `DOUBTFUL_DOCUMENT` (BR-BPP-PURCHASE-INVOICE-HEADER-072 y BR-BPP-PURCHASE-INVOICE-HEADER-070) |
| 4 | `DOUBTFUL`: el modelo respondió `needsReview = true` | Motivo `MODEL_NEEDS_REVIEW` con su `reviewReason` |
| 5 | `DOUBTFUL`: falta el número (vacío o en blanco), la fecha o el total | Un motivo `KEY_FIELD_MISSING` por cada campo; sin total no se compara |
| 6 | `DOUBTFUL`: base más cuota difiere del total en 0,011 | Motivo `TOTALS_MISMATCH` con base, cuota y total |
| 7 | `INVOICE`: base más cuota difiere del total en 0,01 exacto | No es duda: el ruido binario no cuenta |
| 8a | El modelo devuelve una fecha como `N/A` o `2024-02-30`, o una moneda como `EURO` | Se lee como ausente; la factura se crea y, sin fecha de factura, hay motivo `KEY_FIELD_MISSING` |
| 8 | El desglose leído trae bases | La base es la suma de los `taxableAmount` de sus filas `TAX`; las filas `WITHHOLDING` y `EQUIVALENCE_SURCHARGE` no suman |
| 9 | Ninguna fila `TAX` del desglose trae base, o no hay desglose | La base es el subtotal leído (0 si no se leyó) |
| 10a | `INVOICE`: base 1000, IVA 210, IRPF −150 (fila `WITHHOLDING` con la base repetida), total 1060 | No es duda: la base es 1000 |
| 10b | `INVOICE`: base 1000, IVA 210 y recargo de equivalencia 52 (fila `EQUIVALENCE_SURCHARGE` con la base repetida), total 1262 | No es duda |
| 10c | `DOUBTFUL`: el mismo caso de IRPF con un total de 1100 | Motivo `TOTALS_MISMATCH` con base 1000 |
| 10 | `DOUBTFUL`: factura con comisión global cuyo resumen de impuestos impreso la ignora (Europcar) | Motivo `TOTALS_MISMATCH`; el paso 2 la revisa |
| 11 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea, de la traza o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 12 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |
| 13 | `INVOICE` o `DOUBTFUL`, y el OCR leyó la dirección con país de dos letras (`ES` o `es`) | `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` con lo leído y `supplierCountryCode` = `ES` |
| 14 | `INVOICE` o `DOUBTFUL`, y el país leído no son dos letras (`ESP`, `Spain`) o falta | `supplierCountryCode` a `NULL`; el resto de la dirección se guarda |
| 15 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó dirección | Los seis campos de dirección a `NULL` |
| 16 | `INVOICE` o `DOUBTFUL`, y algún valor de dirección supera su columna | Se recorta a 255 (líneas), 128 (ciudad, provincia) o 64 (código postal) |
| 17 | Las líneas suman el subtotal leído (dentro de la tolerancia) | Vía 1: `positionTotal` tal como se leyó; sin traza |
| 18 | Las líneas suman el subtotal y este es igual al total (factura sin impuesto) | Vía 1: el subtotal se prueba primero, no se convierte nada |
| 19 | Las líneas suman el total y no el subtotal, y todas traen porcentaje (factura NOVOTEL 2026/000001: líneas 261,00, subtotal 237,27, IVA 10 %) | Vía 2: cada `positionTotal` = importe / 1,10 redondeado; el resto del redondeo va a la línea mayor; la suma es exactamente el subtotal; `extractedData` lleva los mismos importes; traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` |
| 20 | Las líneas suman el total y no el subtotal, y ninguna trae porcentaje | Vía 2: cada `positionTotal` = importe x subtotal / total redondeado; el resto del redondeo va a la línea mayor (a la primera si hay empate), sea positivo o negativo; la suma es exactamente el subtotal |
| 21 | Las líneas suman el total y no el subtotal, y unas traen porcentaje y otras no | Vía 2: cada línea se convierte con su método; el resto del redondeo va a la línea mayor |
| 22 | Una línea sin importe en una conversión | Queda sin importe (`positionTotal` 0) y fuera de las sumas; en la traza, `before` y `after` a `null` |
| 23 | Las líneas no suman ni el subtotal ni el total | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) de BR-BPP-PURCHASE-INVOICE-HEADER-074 |
| 24 | El OCR no leyó el subtotal o el total | Vía 3: nunca se convierte |
| 25 | La sociedad del documento tiene `totalAmountTolerance` (por ejemplo 0,05) | Las sumas se comparan con esa tolerancia; la traza la registra |
| 26 | El documento no tiene sociedad | Tolerancia de un céntimo (`0.01`); no se lee ninguna sociedad |
| 27 | Las líneas suman el total, pero el resto de la conversión supera la tolerancia más medio céntimo por línea (líneas 110 y 110 al 21 % con subtotal 200 y total 220: resto 18,18) | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `LINES_VS_SUBTOTAL` |
| 28 | Las líneas suman el total y el resto supera la tolerancia, pero no medio céntimo por línea (cuatro líneas de 4,24 al 21 %, subtotal 14,02, total 16,96, sin sociedad: resto 0,02 ≤ 0,03) | Vía 2: es redondeo; el resto va a la línea mayor y la suma es exactamente el subtotal |
| 29 | El modelo leyó el id fiscal del proveedor | `supplierTaxId` = lo leído; el código no lo cambia |
| 30 | El modelo no leyó el id fiscal del proveedor | `supplierTaxId` `null`; no se busca en el texto del documento |
| 31 | El documento tiene sociedad, o no la tiene o ya no existe | El modelo recibe su `tin` como id del cliente, o ninguno (`legalEntityTin` `null`); se llama igualmente |

### Asunciones a verificar

- **[ASUNCIÓN]**: el OCR devuelve el porcentaje de la línea (`taxRate`) cuando la línea lo imprime; si no lo imprime, la conversión proporcional supone un único tipo de impuesto repartido por igual entre las líneas sin porcentaje.
- **[ASUNCIÓN]**: `unitPrice` y `subtotal` de la posición (cantidad x precio unitario, o el importe impreso si falta alguno) NO se convierten: la validación de impuestos y la derivación de la revisión solo leen `positionTotal`, y la pantalla de detalle solo muestra el precio unitario como texto informativo. Un seguimiento puede convertirlos si se necesita coherencia en el análisis de costes.

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts` — `businessPartnerPortalReconcileInvoiceLineAmounts()`: las tres vías y la conversión a neto con el resto en la línea mayor
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice()`: escribe el importe conciliado en `positionTotal` y en `extractedData`, y devuelve `lineAmountsConversion`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — `main()`: lee la tolerancia de la sociedad y escribe la traza en la transacción única
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `supplierAddress` en la cabecera normalizada del puerto OCR (`NULL` en conjunto si no hay dirección) y `legalEntityTin` en su entrada
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: clasifica con `isInvoice` del modelo y la comprobación de duda, entrega los motivos al creador de la factura y encadena el flujo tras confirmar; `classify()`: `NOT_INVOICE` solo con `isInvoice = false`; `readLegalEntityTin()`: lee el `tin` de la sociedad del documento antes de llamar al modelo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.ts` — `businessPartnerPortalAssessExtractionDoubt()`: la comprobación de duda y sus motivos
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — `classification { isInvoice, needsReview, reviewReason }` de la respuesta del modelo
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — la petición dice al modelo cuál es el `tin` de nuestra sociedad

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'values that would fail the header insert (HR-ACL-001: narrowed at the boundary)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'does not count the base repeated by an IRPF withholding row: base 1000, VAT 210, IRPF -150, total 1060'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'does not count the base repeated by an equivalence surcharge row'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'is still doubtful on a real mismatch next to a withholding row, with the tax base only'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'rejects a tax row of an unknown kind'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'moves the document to LINKED with linkedAt in the same write as the link, overriding the PROCESSED outcome'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'stores the net amounts and writes the conversion trace in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'commits no invoice when the trace write fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'writes no trace when the lines are read as printed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'compares the sums with the total tolerance of the legal entity of the document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'uses one cent without a legal entity and reads no entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'writes the address fields and an alpha-2 country code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'cuts over-long values to the column length'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'stores the net amount in positionTotal and in the snapshot positions, with the line percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'converts proportionally when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports the conversion with the amounts before and after, per position'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports a null amount of a line as null before and after'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reads the lines as net when they add up to the subtotal, and reports no conversion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'keeps the amounts as read and reports no conversion when the lines add up to neither'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'matches the totals within the tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'does not touch the OCR result it maps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps them as read within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'prefers the subtotal when it also equals the total (no tax)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts each amount with the percentage of its line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts proportionally by subtotal / total when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts the rounding remainder on the largest line so the sum is exactly the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'takes a negative remainder from the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'mixes both methods: lines with a percentage use it, the others the proportion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts a non-zero rounding remainder of a mixed reading on the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not convert when the rounding remainder exceeds the tolerance (percentage misread)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'accepts the rounding drift of several lines beyond the tolerance'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'leaves a line without amount as null and out of the sums'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'matches the total within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not match the total with a tolerance of one cent when it is two cents off'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'does not convert when %s was not read'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-025)' > 'passes the tin of the document legal entity'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-025)' > 'passes null, without reading any legal entity, when the document has none'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-025)' > 'passes null and still runs the OCR when the legal entity no longer exists'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'is doubtful with a difference of 0.011'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'is not doubtful with a difference of exactly 0.01, whatever the binary noise'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'falls back to the read subtotal when no breakdown row has a base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'is doubtful when the printed tax summary ignores a commission (Europcar)'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'classification (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'is NOT_INVOICE only because the model said isInvoice = false, whatever the figures'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'classification (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'is INVOICE, not DOUBTFUL, with a difference of exactly one cent'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'classification (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'stores no confidence score of any kind (BR-BPP-SUPPLIER-DOCUMENT-028)'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'passes the tin of the document legal entity'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-025** — derogada por esta regla: la clasificación ya no usa la confianza del OCR ni los umbrales de key-value, y el id fiscal del proveedor ya no se toma del texto del documento.
- **BR-BPP-SUPPLIER-DOCUMENT-024**, **BR-BPP-SUPPLIER-DOCUMENT-023**, **BR-BPP-SUPPLIER-DOCUMENT-018** y **BR-BPP-SUPPLIER-DOCUMENT-015** — derogadas antes, en cadena; el documento con factura termina en `LINKED` con `linkedAt` y se concilian los importes de línea.
- **BR-BPP-SUPPLIER-DOCUMENT-026** — el modelo del paso 1 y la configuración que su adaptador lee.
- **BR-BPP-SUPPLIER-DOCUMENT-028** — fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-029** — un descuento o comisión global es una línea negativa, que entra en la conciliación como cualquier otra.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — la bandeja del back office excluye los `LINKED`; la lectura tenant no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-005** — `ocrData` sigue siendo de escritura única, dentro de la transacción de la factura, y la conversión no lo toca.
- **BR-BPP-SUPPLIER-DOCUMENT-016** — la deducción del porcentaje del desglose leído solo con la cuota.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — los avisos de la validación aritmética que la vía 3 deja a la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-068** y **BR-BPP-PURCHASE-INVOICE-HEADER-069** — la instantánea `extractedData` sin confianza y con los motivos de duda.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** y **BR-BPP-PURCHASE-INVOICE-HEADER-072** — el paso 2 de la factura dudosa y el flujo que sigue a la confirmación de la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — la identificación que resuelve `businessPartnerId` y copia los datos fiscales del maestro; la dirección la sustituye BR-BPP-PURCHASE-INVOICE-HEADER-063.
- **BR-BPP-PURCHASE-INVOICE-HEADER-063** — la copia del maestro sustituye la dirección que esta regla escribe por la dirección de facturación activa del proveedor asignado, si la tiene.

### Derogación

Derogada el 2026-11-17 por **BR-BPP-SUPPLIER-DOCUMENT-033** (Backlog T-418).
Razón: la factura Malpensa Gestioni (d1a0c566) imprime las líneas con el IVA incluido y trae líneas exentas sin porcentaje; la conversión proporcional las rebajaba (464,00 → 424,74) y el resto no era redondeo, así que no se convertía nada. Ahora esas líneas se prueban primero como exentas, y las líneas convertidas guardan también `unitPrice` y `subtotal` en neto. La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-033 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-027: el modelo del paso 1 clasifica el documento sin confianza ni umbrales (`NOT_INVOICE` solo si responde `isInvoice = false`, `DOUBTFUL` solo si salta la comprobación de duda), concilia los importes de línea con los totales leídos —las líneas sin porcentaje se prueban primero como exentas— y deja el documento con factura en `LINKED` con `linkedAt` en la misma transacción

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-418 (factura Malpensa Gestioni: líneas exentas sin porcentaje y precio unitario bruto tras la conversión); sustituye a BR-BPP-SUPPLIER-DOCUMENT-027 |
| Trigger en | business-partner-portal/supplier-document (job de extracción) |
| Efecto en  | business-partner-portal/supplier-document (`classification`, `status`, `ocrData`, `processedAt`, `linkedAt`, `purchaseInvoiceHeaderId`); business-partner-portal/purchase-invoice-header (incluida la dirección del proveedor y `extractedData`), purchase-invoice-position (`unitPrice`, `subtotal`, `positionTotal`), purchase-invoice-position-tax, purchase-invoice-tax-breakdown, purchase-invoice-trace |

### Enunciado

La clasificación la hace el modelo del paso 1 (BR-BPP-SUPPLIER-DOCUMENT-026) y no usa ninguna confianza ni ningún umbral: el documento es `NOT_INVOICE` y `DISCARDED` solo si el modelo responde `isInvoice = false`, sea cual sea el resto de su respuesta; si no, es `DOUBTFUL` solo cuando salta la comprobación de duda y `INVOICE` en otro caso, los dos con estado `PROCESSED` mientras no haya factura. La comprobación de duda (`businessPartnerPortalAssessExtractionDoubt`) salta, con un motivo por cada causa, cuando: el modelo pide revisión (`classification.needsReview`, motivo `MODEL_NEEDS_REVIEW` con su `reviewReason`); falta el número de factura (vacío o en blanco), la fecha o el total (motivo `KEY_FIELD_MISSING` con el campo: `supplierInvoiceNumber`, `invoiceDate` o `totalAmount`); o, con total leído, |base + cuota − total| supera 0,01 (motivo `TOTALS_MISMATCH` con la base, la cuota y el total), donde la base es la suma de los `taxableAmount` de las filas del desglose leído de tipo `TAX` (IVA, IGIC o IPSI, también al 0 %, exentas y no sujetas), o el subtotal leído si ninguna de esas filas trae base, y la cuota es el `totalTax` leído; el modelo marca cada fila del resumen de impuestos como `TAX`, `WITHHOLDING` (una retención, como el IRPF) o `EQUIVALENCE_SURCHARGE` (recargo de equivalencia), porque las dos últimas repiten la base de la fila de impuesto a la que se aplican y no se suman a la base; una base, una cuota o un subtotal sin leer cuentan como 0, y una diferencia de exactamente 0,01 no es duda. Lo que el modelo lee se estrecha en la frontera antes de escribirse en columnas tipadas: una fecha (`invoiceDate`, `dueDate`) que no es un día real `AAAA-MM-DD` se lee como ausente, una moneda que no son tres letras se lee como ausente, y los textos se cortan a la longitud de su columna (nombre y CIF del proveedor, CIF de la sociedad y número de factura); una fecha de factura ausente da el motivo `KEY_FIELD_MISSING`. Los motivos se guardan en `extractedData.doubt.reasons` (BR-BPP-PURCHASE-INVOICE-HEADER-069). `DOUBTFUL` es la marca persistida con la que el flujo reconoce a la factura dudosa, que pasa siempre por el paso 2 y termina en revisión (BR-BPP-PURCHASE-INVOICE-HEADER-070 y BR-BPP-PURCHASE-INVOICE-HEADER-072). Un documento `NOT_INVOICE` recibe su resultado en una sola escritura y no genera factura. Un documento `INVOICE` o `DOUBTFUL` escribe en UNA sola transacción de base de datos: el resultado del documento (`ocrData` con la respuesta del modelo (el JSON que devolvió, ya interpretado), `classification`, `status` a `LINKED` —no a `PROCESSED`: el documento ya tiene factura— y `linkedAt` con el instante de la escritura, `processedAt`, `errorCode` y `errorMessage` a `null`), la cabecera de la factura, sus líneas con los impuestos leídos, el desglose de impuestos y `purchaseInvoiceHeaderId` en el documento (vínculo 1:1). La factura nace en el estado inicial de su máquina de estados (`RECEIVED`) y su número interno lo genera la base de datos (BR-BPP-PURCHASE-INVOICE-HEADER-001). Se copia lo que el modelo leyó y nada más, salvo el importe de las líneas, que se concilia con los totales leídos: `supplierName`, `supplierTaxId`, `customerTaxId`, `invoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, los importes de cabecera (0 cuando faltan) y la dirección del proveedor (`supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, cada una recortada a la longitud de su columna y `NULL` cuando el OCR no la leyó, y `supplierCountryCode` solo cuando el país leído son exactamente dos letras, en mayúsculas; cualquier otro valor lo deja a `NULL` para no inventar nunca un código); `legalEntityId` se copia del documento si lo tiene; `businessPartnerId`, `fiscalPositionId` y `paymentMethodId` quedan a `null` (la identificación los resuelve después, BR-BPP-PURCHASE-INVOICE-HEADER-059) y ningún impuesto se casa con el catálogo fiscal. Si cualquier escritura falla no se conserva ninguna, el error llega al job y el reintento repite el OCR. Algunas facturas imprimen el importe de cada línea CON el impuesto incluido y el desglose de base e impuesto al pie. Por eso, antes de escribir, el job prueba las dos lecturas de las líneas, en este orden, con una tolerancia que es `totalAmountTolerance` de la sociedad del documento (un céntimo, `0.01`, si no tiene sociedad) y con las sumas redondeadas a céntimos: (1) si la suma de las líneas coincide con el subtotal leído, las líneas son netas y se guardan tal como se leyeron; (2) si no, y coincide con el total leído, las líneas llevan el impuesto incluido y las líneas con porcentaje se convierten a neto (`importe / (1 + porcentaje / 100)`) y las que no lo traen se prueban en este orden: (2a) como exentas, tal como se leyeron, y (2b) si con ellas no cuadra, convertidas proporcionalmente (`importe x subtotal / total`); cada resultado convertido se redondea a céntimos y el resto del redondeo se suma a la línea CONVERTIDA de mayor importe (la primera si hay empate; nunca a una línea exenta), de modo que la suma de las líneas sea EXACTAMENTE el subtotal; un resto mayor que la tolerancia más medio céntimo por línea convertida no es redondeo (el porcentaje de alguna línea no casa con el pie) y esa prueba no vale; si no vale ni la 2a ni la 2b, la factura sigue la vía 3; sin ninguna línea con porcentaje, la 2a deja un resto igual a subtotal − total y pasa a la 2b; (3) si no coincide con ninguno, si el resto no es redondeo, o si el OCR no leyó el subtotal o el total, los importes se guardan tal como se leyeron y la revisión muestra los avisos de BR-BPP-PURCHASE-INVOICE-HEADER-074 (esta regla no los duplica). El importe convertido de cada línea convertida se escribe como neto en `positionTotal` y en `subtotal`, y su `unitPrice` es ese neto dividido por la cantidad (1 si no hay) redondeado a céntimos; una línea no convertida (exenta, de una lectura neta o sin coincidencia) conserva sus valores. Las posiciones de `extractedData` llevan los mismos valores; `ocrData`, los importes de cabecera y el desglose de impuestos conservan lo leído. Una línea sin importe queda fuera de las sumas. Toda conversión escribe en la misma transacción una traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` con el subtotal, el total, la tolerancia y, por posición, el importe antes y después; sin conversión no se escribe traza. La sociedad se lee antes de abrir la transacción. Tras confirmar la transacción se ejecuta el flujo de BR-BPP-PURCHASE-INVOICE-HEADER-072. El id fiscal del proveedor (`supplierTaxId`) es el que el modelo lee tal como lo imprime la factura: no se toma del texto del documento ni el código lo filtra. El `tin` de la sociedad del documento (`legalEntityId`) lo lee el job antes de llamar al modelo y lo entrega como `legalEntityTin` —`null` si el documento no tiene sociedad o esta ya no existe, y el modelo se llama igualmente—; la petición le dice que ese id es el de NUESTRA empresa, el cliente, y nunca el del proveedor. Un id que el modelo no leyó queda `null` y la identificación (BR-BPP-PURCHASE-INVOICE-HEADER-059) lo trata como cualquier CIF ausente.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | `NOT_INVOICE`: el modelo respondió `isInvoice = false` (con cualquier cifra, y aunque pidiera revisión) | Resultado del documento en una escritura; sin factura |
| 2 | `INVOICE`: `isInvoice = true`, sin `needsReview`, con número, fecha y total, y la diferencia entre base más cuota y total no pasa de 0,01 | Documento (en `LINKED`, con `linkedAt`) + factura + líneas + impuestos + vínculo, confirmados juntos |
| 3 | `DOUBTFUL`: `isInvoice = true` y salta la comprobación de duda | Igual que `INVOICE`, con `extractedData.doubt.reasons`; la factura va siempre a `EXTENDING` y su paso 2 la deja en `IN_REVIEW` con `DOUBTFUL_DOCUMENT` (BR-BPP-PURCHASE-INVOICE-HEADER-072 y BR-BPP-PURCHASE-INVOICE-HEADER-070) |
| 4 | `DOUBTFUL`: el modelo respondió `needsReview = true` | Motivo `MODEL_NEEDS_REVIEW` con su `reviewReason` |
| 5 | `DOUBTFUL`: falta el número (vacío o en blanco), la fecha o el total | Un motivo `KEY_FIELD_MISSING` por cada campo; sin total no se compara |
| 6 | `DOUBTFUL`: base más cuota difiere del total en 0,011 | Motivo `TOTALS_MISMATCH` con base, cuota y total |
| 7 | `INVOICE`: base más cuota difiere del total en 0,01 exacto | No es duda: el ruido binario no cuenta |
| 8a | El modelo devuelve una fecha como `N/A` o `2024-02-30`, o una moneda como `EURO` | Se lee como ausente; la factura se crea y, sin fecha de factura, hay motivo `KEY_FIELD_MISSING` |
| 8 | El desglose leído trae bases | La base es la suma de los `taxableAmount` de sus filas `TAX`; las filas `WITHHOLDING` y `EQUIVALENCE_SURCHARGE` no suman |
| 9 | Ninguna fila `TAX` del desglose trae base, o no hay desglose | La base es el subtotal leído (0 si no se leyó) |
| 10a | `INVOICE`: base 1000, IVA 210, IRPF −150 (fila `WITHHOLDING` con la base repetida), total 1060 | No es duda: la base es 1000 |
| 10b | `INVOICE`: base 1000, IVA 210 y recargo de equivalencia 52 (fila `EQUIVALENCE_SURCHARGE` con la base repetida), total 1262 | No es duda |
| 10c | `DOUBTFUL`: el mismo caso de IRPF con un total de 1100 | Motivo `TOTALS_MISMATCH` con base 1000 |
| 10 | `DOUBTFUL`: factura con comisión global cuyo resumen de impuestos impreso la ignora (Europcar) | Motivo `TOTALS_MISMATCH`; el paso 2 la revisa |
| 11 | `INVOICE` o `DOUBTFUL`, y falla la escritura de una línea, de la traza o del documento | No queda nada escrito; el documento sigue en `PROCESSING` y el reintento repite el OCR |
| 12 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó fecha, moneda o importes | La factura nace con `invoiceDate` o `currencyCode` a `null` y los importes a 0; un revisor los completa |
| 13 | `INVOICE` o `DOUBTFUL`, y el OCR leyó la dirección con país de dos letras (`ES` o `es`) | `supplierAddressLine1/2`, `supplierCity`, `supplierPostalCode`, `supplierProvince` con lo leído y `supplierCountryCode` = `ES` |
| 14 | `INVOICE` o `DOUBTFUL`, y el país leído no son dos letras (`ESP`, `Spain`) o falta | `supplierCountryCode` a `NULL`; el resto de la dirección se guarda |
| 15 | `INVOICE` o `DOUBTFUL`, y el OCR no leyó dirección | Los seis campos de dirección a `NULL` |
| 16 | `INVOICE` o `DOUBTFUL`, y algún valor de dirección supera su columna | Se recorta a 255 (líneas), 128 (ciudad, provincia) o 64 (código postal) |
| 17 | Las líneas suman el subtotal leído (dentro de la tolerancia) | Vía 1: `positionTotal` tal como se leyó; sin traza |
| 18 | Las líneas suman el subtotal y este es igual al total (factura sin impuesto) | Vía 1: el subtotal se prueba primero, no se convierte nada |
| 19 | Las líneas suman el total y no el subtotal, y todas traen porcentaje (factura NOVOTEL 2026/000001: líneas 261,00, subtotal 237,27, IVA 10 %) | Vía 2: cada `positionTotal` = importe / 1,10 redondeado; el resto del redondeo va a la línea mayor; la suma es exactamente el subtotal; `extractedData` lleva los mismos importes; traza `LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED` |
| 20 | Las líneas suman el total y no el subtotal, y ninguna trae porcentaje | Vía 2b (la 2a deja un resto igual a subtotal − total): cada `positionTotal` = importe x subtotal / total redondeado; el resto del redondeo va a la línea mayor (a la primera si hay empate), sea positivo o negativo; la suma es exactamente el subtotal |
| 21 | Las líneas suman el total y no el subtotal, y unas traen porcentaje y otras no | Vía 2a: las líneas con porcentaje se convierten con él y las demás se dejan tal como se leyeron (exentas); si la suma da el subtotal, vale; el resto del redondeo va a la línea CONVERTIDA mayor, nunca a una exenta |
| 21a | Como el caso 21, pero con las líneas sin porcentaje exentas el resto supera la tolerancia más medio céntimo por línea convertida (líneas 110 con 10 % y 110 sin porcentaje, subtotal 200, total 220) | Vía 2b: las líneas sin porcentaje se convierten proporcionalmente y el resto va a la línea mayor |
| 21b | Factura Malpensa Gestioni (d1a0c566): líneas al 10 % por 6180,00, líneas sin porcentaje (exentas) por 464,00, subtotal 6082,32, total 6644,00 | Vía 2a: las líneas al 10 % pasan a 5618,32 (cada una `importe / 1,10` redondeado), las exentas quedan en 464,00 y la suma es 6082,32, el subtotal, sin resto; la proporcional habría dejado las exentas en 424,74 y un resto de 39,26 que no es redondeo |
| 21c | Línea convertida de cantidad 3 e importe impreso 330,00 al 10 %; o de cantidad 1 con precio unitario 87,00 | `positionTotal` y `subtotal` = neto (300,00; 79,09) y `unitPrice` = neto / cantidad (100,00; 79,09); una línea exenta o de una lectura neta conserva `unitPrice` y `subtotal` |
| 22 | Una línea sin importe en una conversión | Queda sin importe (`positionTotal` 0) y fuera de las sumas; en la traza, `before` y `after` a `null` |
| 23 | Las líneas no suman ni el subtotal ni el total | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `TOTAL_AMOUNT_MISMATCH` (`LINES_VS_SUBTOTAL`) de BR-BPP-PURCHASE-INVOICE-HEADER-074 |
| 24 | El OCR no leyó el subtotal o el total | Vía 3: nunca se convierte |
| 25 | La sociedad del documento tiene `totalAmountTolerance` (por ejemplo 0,05) | Las sumas se comparan con esa tolerancia; la traza la registra |
| 26 | El documento no tiene sociedad | Tolerancia de un céntimo (`0.01`); no se lee ninguna sociedad |
| 27 | Las líneas suman el total, pero el resto de la conversión supera la tolerancia más medio céntimo por línea (líneas 110 y 110 al 21 % con subtotal 200 y total 220: resto 18,18) | Vía 3: `positionTotal` tal como se leyó, sin traza; la revisión muestra el aviso `LINES_VS_SUBTOTAL` |
| 28 | Las líneas suman el total y el resto supera la tolerancia, pero no medio céntimo por línea (cuatro líneas de 4,24 al 21 %, subtotal 14,02, total 16,96, sin sociedad: resto 0,02 ≤ 0,03) | Vía 2a: es redondeo; el resto va a la línea mayor y la suma es exactamente el subtotal |
| 29 | El modelo leyó el id fiscal del proveedor | `supplierTaxId` = lo leído; el código no lo cambia |
| 30 | El modelo no leyó el id fiscal del proveedor | `supplierTaxId` `null`; no se busca en el texto del documento |
| 31 | El documento tiene sociedad, o no la tiene o ya no existe | El modelo recibe su `tin` como id del cliente, o ninguno (`legalEntityTin` `null`); se llama igualmente |

### Asunciones a verificar

- **[ASUNCIÓN]**: el OCR devuelve el porcentaje de la línea (`taxRate`) cuando la línea lo imprime; si no lo imprime, la conversión proporcional supone un único tipo de impuesto repartido por igual entre las líneas sin porcentaje.
- **[ASUNCIÓN]**: una línea sin porcentaje en una factura con el impuesto incluido es una línea exenta o no sujeta cuyo importe impreso ya es neto; la conversión proporcional solo se usa cuando esa lectura no cuadra con el subtotal.
- **[ASUNCIÓN]**: el `unitPrice` de una línea convertida es el neto dividido por la cantidad y redondeado a céntimos, de modo que `cantidad x unitPrice` puede diferir del `subtotal` en el redondeo (el `subtotal` y `positionTotal` llevan el neto exacto, con el resto del redondeo).

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts` — `businessPartnerPortalReconcileInvoiceLineAmounts()`: las tres vías, la prueba de las líneas sin porcentaje como exentas antes que proporcionales, la conversión a neto con el resto en la línea convertida mayor y `converted` por línea
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice()`: escribe el neto de cada línea convertida en `positionTotal`, `subtotal` y `unitPrice` (y en `extractedData`), y devuelve `lineAmountsConversion`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts` — `main()`: lee la tolerancia de la sociedad y escribe la traza en la transacción única
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: resultado del documento, rama `NOT_INVOICE` y entrega al creador de la factura
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `supplierAddress` en la cabecera normalizada del puerto OCR (`NULL` en conjunto si no hay dirección) y `legalEntityTin` en su entrada
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — `extract()`: clasifica con `isInvoice` del modelo y la comprobación de duda, entrega los motivos al creador de la factura y encadena el flujo tras confirmar; `classify()`: `NOT_INVOICE` solo con `isInvoice = false`; `readLegalEntityTin()`: lee el `tin` de la sociedad del documento antes de llamar al modelo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.ts` — `businessPartnerPortalAssessExtractionDoubt()`: la comprobación de duda y sus motivos
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — `classification { isInvoice, needsReview, reviewReason }` de la respuesta del modelo
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — la petición dice al modelo cuál es el `tin` de nuestra sociedad

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'values that would fail the header insert (HR-ACL-001: narrowed at the boundary)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'does not count the base repeated by an IRPF withholding row: base 1000, VAT 210, IRPF -150, total 1060'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'does not count the base repeated by an equivalence surcharge row'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'is still doubtful on a real mismatch next to a withholding row, with the tax base only'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'rejects a tax row of an unknown kind'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'stores a NOT_INVOICE outcome in ONE plain write and creates no invoice'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'lets a failed creation propagate as a retryable error: no completion, no further write'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'writes the invoice entry, header, positions, taxes, breakdown and the document outcome in ONE committed transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'moves the document to LINKED with linkedAt in the same write as the link, overriding the PROCESSED outcome'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'commits nothing and propagates the error when a write fails mid-way, so the job retries the OCR'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'stores the net amounts and writes the conversion trace in the same transaction'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'commits no invoice when the trace write fails'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'writes no trace when the lines are read as printed'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'compares the sums with the total tolerance of the legal entity of the document'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts:'line amounts printed with the tax included' > 'uses one cent without a legal entity and reads no entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the missing read data as null and defaults the amounts to 0'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'writes the address fields and an alpha-2 country code'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'header' > 'supplier address' > 'cuts over-long values to the column length'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'stores the net amount in positionTotal and in the snapshot positions, with the line percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'converts proportionally when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports the conversion with the amounts before and after, per position'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reports a null amount of a line as null before and after'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'reads the lines as net when they add up to the subtotal, and reports no conversion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'keeps the amounts as read and reports no conversion when the lines add up to neither'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'matches the totals within the tolerance it receives'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'does not touch the OCR result it maps'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'unit price and subtotal of the lines' > 'stores the net amount as subtotal and unitPrice on a converted line of quantity 1'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'unit price and subtotal of the lines' > 'divides the net amount by the quantity for the unit price'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'unit price and subtotal of the lines' > 'uses quantity 1 when the line has none'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'unit price and subtotal of the lines' > 'includes the rounding remainder in the subtotal of the line that took it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'unit price and subtotal of the lines' > 'keeps an exempt line as printed when the converted lines and it match the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'unit price and subtotal of the lines' > 'keeps unitPrice and subtotal as read when the lines are net'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'line amounts printed with the tax included' > 'unit price and subtotal of the lines' > 'keeps them as read when the lines match neither total'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'keeps them as read within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the subtotal' > 'prefers the subtotal when it also equals the total (no tax)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts each amount with the percentage of its line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'converts proportionally by subtotal / total when the lines carry no percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts the rounding remainder on the largest line so the sum is exactly the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'takes a negative remainder from the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'mixes both methods: lines with a percentage use it, the others the proportion'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'puts a non-zero rounding remainder of a mixed reading on the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not convert when the rounding remainder exceeds the tolerance (percentage misread)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'accepts the rounding drift of several lines beyond the tolerance'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'leaves a line without amount as null and out of the sums'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'matches the total within the tolerance of the legal entity'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to the total and not to the subtotal' > 'does not match the total with a tolerance of one cent when it is two cents off'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'keeps the amounts as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the lines add up to neither' > 'does not convert when %s was not read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'lines without percentage in a tax-inclusive reading' > 'leaves them as read when that makes the converted lines add up to the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'lines without percentage in a tax-inclusive reading' > 'tries leaving them as read first: when both attempts fit, the exempt result wins'`

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'lines without percentage in a tax-inclusive reading' > 'puts the rounding remainder on a converted line, never on the exempt one'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'lines without percentage in a tax-inclusive reading' > 'falls back to the proportional conversion when leaving them as read does not fit'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'lines without percentage in a tax-inclusive reading' > 'converts proportionally when no line has a percentage'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'lines without percentage in a tax-inclusive reading' > 'is unmatched when neither way fits'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'lines without percentage in a tax-inclusive reading' > 'reproduces the Malpensa Gestioni invoice: 10 % lines converted, exempt lines as printed'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'passes the tin of the document legal entity'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'passes null, without reading any legal entity, when the document has none'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'legal entity tin handed to the OCR (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'passes null and still runs the OCR when the legal entity no longer exists'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'is doubtful with a difference of 0.011'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'is not doubtful with a difference of exactly 0.01, whatever the binary noise'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'falls back to the read subtotal when no breakdown row has a base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-assess-extraction-doubt.function.spec.ts:'businessPartnerPortalAssessExtractionDoubt' > 'is doubtful when the printed tax summary ignores a commission (Europcar)'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'classification (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'is NOT_INVOICE only because the model said isInvoice = false, whatever the figures'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'classification (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'is INVOICE, not DOUBTFUL, with a difference of exactly one cent'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'classification (BR-BPP-SUPPLIER-DOCUMENT-027)' > 'stores no confidence score of any kind (BR-BPP-SUPPLIER-DOCUMENT-028)'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-043** — extiende esta regla: los netos de la conversión van a 4 decimales, o a céntimos en el tipo cuya base impresa en el desglose prueba que el proveedor redondea cada línea a céntimos, y el resto del redondeo ya no se mueve a la línea mayor (casos 19 a 21, 21b y 28).
- **BR-BPP-SUPPLIER-DOCUMENT-027** — derogada por esta regla: misma redacción, más la prueba de las líneas sin porcentaje como exentas antes que proporcionales y la conversión de `unitPrice` y `subtotal` de las líneas convertidas.
- **BR-BPP-SUPPLIER-DOCUMENT-025** — derogada antes por BR-BPP-SUPPLIER-DOCUMENT-027: la clasificación ya no usa la confianza del OCR ni los umbrales de key-value, y el id fiscal del proveedor ya no se toma del texto del documento.
- **BR-BPP-SUPPLIER-DOCUMENT-024**, **BR-BPP-SUPPLIER-DOCUMENT-023**, **BR-BPP-SUPPLIER-DOCUMENT-018** y **BR-BPP-SUPPLIER-DOCUMENT-015** — derogadas antes, en cadena; el documento con factura termina en `LINKED` con `linkedAt` y se concilian los importes de línea.
- **BR-BPP-SUPPLIER-DOCUMENT-026** — el modelo del paso 1 y la configuración que su adaptador lee.
- **BR-BPP-SUPPLIER-DOCUMENT-028** — fija cómo el fallo del job queda registrado en el documento.
- **BR-BPP-SUPPLIER-DOCUMENT-029** — un descuento o comisión global es una línea negativa, que entra en la conciliación como cualquier otra.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — la bandeja del back office excluye los `LINKED`; la lectura tenant no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-040** — `ocrData` sigue siendo de solo lectura en la API, dentro de la transacción de la factura, y la conversión no lo toca.
- **BR-BPP-SUPPLIER-DOCUMENT-016** — la deducción del porcentaje del desglose leído solo con la cuota.
- **BR-BPP-PURCHASE-INVOICE-HEADER-001** — número interno de la factura creada.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — los avisos de la validación aritmética que la vía 3 deja a la revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-068** y **BR-BPP-PURCHASE-INVOICE-HEADER-069** — la instantánea `extractedData` sin confianza y con los motivos de duda.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** y **BR-BPP-PURCHASE-INVOICE-HEADER-072** — el paso 2 de la factura dudosa y el flujo que sigue a la confirmación de la transacción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — la identificación que resuelve `businessPartnerId` y copia los datos fiscales del maestro; la dirección la sustituye BR-BPP-PURCHASE-INVOICE-HEADER-063.
- **BR-BPP-PURCHASE-INVOICE-HEADER-063** — la copia del maestro sustituye la dirección que esta regla escribe por la dirección de facturación activa del proveedor asignado, si la tiene.

---

## BR-BPP-SUPPLIER-DOCUMENT-028 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-007: el fallo de extracción deja rastro en el documento, se reintenta con backoff exponencial y solo pasa a `ERROR` al agotar los intentos

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (el documento ya no tiene `ocrConfidenceScore`); sustituye a BR-BPP-SUPPLIER-DOCUMENT-007 |
| Trigger en | business-partner-portal/supplier-document (fallo del job de extracción) |
| Efecto en  | business-partner-portal/supplier-document (`errorCode`, `errorMessage`, `retryCount`, `lastRetryAt`, `status`, `processedAt`) |

### Enunciado

La cola de extracción reintenta un job fallido con backoff exponencial; los intentos máximos y el retardo base salen de las variables de entorno `BPP_DOCUMENT_EXTRACTION_MAX_ATTEMPTS` (5 por defecto) y `BPP_DOCUMENT_EXTRACTION_BACKOFF_MS` (2000 por defecto). En cada intento fallido el documento recibe `errorCode` (`OCR_FAILED` salvo que el error lleve su propio código), `errorMessage`, `retryCount` igual a los intentos realizados y `lastRetryAt`. El estado pasa a `ERROR` (con `processedAt`) solo cuando se agotan los intentos o el error es irrecuperable; mientras queden intentos el estado no se toca. El fallo nunca modifica `ocrData`. Antes de escribir el rastro se vuelve a leer el documento: si su estado ya no es `UPLOADED` ni `PROCESSING` (un operador lo rechazó o validó mientras el job reintentaba) no se escribe nada y se registra en el log. Un fallo al escribir este rastro se registra en el log y no se propaga, porque se ejecuta dentro de un listener de eventos del worker. Al recoger el job el documento pasa a `PROCESSING` con `sentForProcessingAt`; en el éxito el job limpia `errorCode` y `errorMessage`.

### Casos exhaustivos

| # | Fallo                                         | Intentos realizados frente al máximo | Escritura en el documento                                                                 |
| - | --------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1 | error del modelo o del almacenamiento        | `< máximo`                            | `errorCode = OCR_FAILED`, `errorMessage`, `retryCount`, `lastRetryAt`; el estado no cambia |
| 2 | error del modelo o del almacenamiento        | `>= máximo`                           | lo anterior más `status = ERROR` y `processedAt`                                          |
| 3 | error irrecuperable (BR-BPP-SUPPLIER-DOCUMENT-026, documento o fichero ausente, petición inválida al modelo) | cualquiera                | lo anterior con el `errorCode` del propio error, más `status = ERROR` y `processedAt`     |
| 4 | el propio fallo de escritura del rastro       | cualquiera                            | se registra en el log; no se relanza                                                      |
| 5 | cualquier fallo con el documento ya fuera de `UPLOADED`/`PROCESSING` | cualquiera     | no se escribe nada; se registra en el log                                                 |

### Implementa

- `backend/src/@config/bullmq/business-partner-portal-queue.module.ts:116` — intentos y backoff exponencial desde el entorno
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts:178` — `onWorkerFailed()`: rastro del fallo y transición a `ERROR`, solo si el documento sigue en `UPLOADED`/`PROCESSING`
- `backend/src/@config/bullmq/business-partner-portal-queue.module.ts:57` — `businessPartnerPortalQueueDeclarations`: la cola se declara con su retención y figura en el registro y en Bull Board

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'records errorCode, message, retryCount and lastRetryAt but leaves the status alone while retries remain'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'sets ERROR and processedAt when the attempts are exhausted'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'sets ERROR immediately for an unrecoverable error, with its own errorCode'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'never writes ocrData, whatever the failure'`
- `backend/src/@config/bullmq/business-partner-portal-queue.module.spec.ts:'reads attempts and the exponential backoff delay from the environment'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'onWorkerFailed' > 'writes nothing when the document is already in %s'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-007** — derogada por esta regla: misma redacción, sin `ocrConfidenceScore`, que ya no existe.
- **BR-BPP-SUPPLIER-DOCUMENT-040** — mismo agregado; el rastro del fallo nunca toca `ocrData`.
- **BR-BPP-SUPPLIER-DOCUMENT-026** — la configuración ausente o inválida es un fallo irrecuperable.

---

## BR-BPP-SUPPLIER-DOCUMENT-029 — Un descuento o comisión global impreso en la factura se lee como una línea más, con importe negativo, su descripción tal como se imprime y su impuesto; una línea negativa no recibe trato especial

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | Backlog T-391 (Azure no detectaba los descuentos: 0 de 5 en la medición de doc-15); derogada por BR-BPP-SUPPLIER-DOCUMENT-030 |
| Trigger en | business-partner-portal/supplier-document (job de extracción) |
| Efecto en  | business-partner-portal/purchase-invoice-position (`description`, `quantity`, `unitPrice`, `subtotal`, `positionTotal`), purchase-invoice-position-tax, purchase-invoice-header (`extractedData`) |

### Enunciado

La petición del paso 1 ordena al modelo leer un descuento o una comisión global que la factura deduce como UNA entrada más de `lines`: su descripción tal como se imprime, importe y precio unitario NEGATIVOS, cantidad 1 y el porcentaje del impuesto que le corresponde; nunca como un campo aparte. La respuesta del modelo no tiene ningún campo de descuento de cabecera, y la cabecera de la factura de compra no tiene `discountAmount`. El mapeo conserva esa línea como cualquier otra: una posición con `positionTotal` negativo y su impuesto, que entra en la conciliación de importes de línea (BR-BPP-SUPPLIER-DOCUMENT-027) y en las sumas de la validación y de la revisión (BR-BPP-PURCHASE-INVOICE-HEADER-074 y BR-BPP-PURCHASE-INVOICE-HEADER-018) sin ningún caso especial; una línea negativa no es por sí sola un descuento (un abono tiene líneas negativas). Un descuento de una línea queda en su importe neto (`positionTotal`); `discountPercent` y `discountAmount` de la posición valen siempre 0. Un anticipo o depósito ya facturado y deducido en la factura NO es un descuento: el modelo lo deja fuera de `lines`. El `subtotal` que lee el modelo es la base imponible tras el descuento o la comisión, y el `total` lo que la factura cobra. Una factura con una comisión cuyo resumen de impuestos impreso la ignora no cuadra con sus líneas: salta la comprobación de duda (BR-BPP-SUPPLIER-DOCUMENT-027) y va al paso 2.

### Casos exhaustivos

| # | Factura | Resultado |
| - | ------- | --------- |
| 1 | Comisión global «Agency commission» de −29 con IVA 10 % | Una posición con la descripción impresa, `quantity` 1, `unitPrice` −29, `subtotal` −29 y un impuesto del 10 %; la cabecera no tiene descuento |
| 2 | Líneas con el impuesto incluido, 290 y −29 (total 261, subtotal 237,27) | La conversión a neto incluye la línea negativa: `positionTotal` 263,63 y −26,36, que suman el subtotal |
| 3 | La línea negativa y las demás posiciones | `discountPercent` y `discountAmount` a 0 en todas: no hay trato especial |
| 4 | Una línea con descuento propio | Su importe neto va en `positionTotal`; `discountPercent` y `discountAmount` a 0 |
| 5 | Un anticipo ya facturado y deducido | No es una línea ni un descuento |
| 6 | Un abono con líneas negativas | Líneas normales; ninguna se trata como descuento |
| 7 | Comisión cuyo resumen de impuestos impreso la ignora | `TOTALS_MISMATCH`: documento `DOUBTFUL`, con el paso 2 como revisión |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — el prompt del paso 1: la comisión es una línea negativa con su impuesto; un anticipo no es un descuento
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts` — el esquema de la respuesta: `lines` con importe negativo, sin campo de descuento
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — conserva la línea negativa como línea
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — la posición y su impuesto; `discountPercent` y `discountAmount` a 0; la cabecera sin descuento

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)' > 'keeps the commission as a negative line, with its description as printed and its tax'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)' > 'passes the tax-inclusive conversion with the negative line: the net amounts add up to the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)' > 'gives the commission no special treatment: no discount on the header or on the position'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-027** — la conciliación de líneas y la comprobación de duda que recorren la línea negativa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — las sumas de la validación de impuestos no tienen término de descuento de cabecera.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión suma las líneas tal como están.

### Derogación

Derogada el 2026-11-16 por **BR-BPP-SUPPLIER-DOCUMENT-030** (Backlog T-411).
Razón: el anticipo o depósito ya facturado y deducido no se deja fuera de `lines`, porque entonces las líneas no cuadran con la base impresa (factura 105/26 de Euroforum). La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-030 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-029: un descuento, una comisión global o un anticipo ya facturado y deducido en la factura se lee como una línea más, con importe y precio unitario negativos, su descripción tal como se imprime y su impuesto; una línea negativa no recibe trato especial

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | Backlog T-411 (factura 105/26 de Euroforum: el anticipo «PAGO FACTURA DEPOSITO D24/26», al 10 %, −16.625 €, se dejaba fuera de las líneas y la factura daba `TAX_ERROR`); sustituye a BR-BPP-SUPPLIER-DOCUMENT-029; derogada por BR-BPP-SUPPLIER-DOCUMENT-039 |
| Trigger en | business-partner-portal/supplier-document (job de extracción) |
| Efecto en  | business-partner-portal/purchase-invoice-position (`description`, `quantity`, `unitPrice`, `subtotal`, `positionTotal`), purchase-invoice-position-tax, purchase-invoice-header (`extractedData`) |

### Enunciado

La petición del paso 1 ordena al modelo leer un descuento o una comisión global que la factura deduce, y también un anticipo o depósito ya facturado y deducido en esa factura, como UNA entrada más de `lines`: su descripción tal como se imprime, importe y precio unitario NEGATIVOS, cantidad 1 y el porcentaje del impuesto que le corresponde; nunca como un campo aparte ni dejándolo fuera. La respuesta del modelo no tiene ningún campo de descuento de cabecera, y la cabecera de la factura de compra no tiene `discountAmount`. El mapeo conserva esa línea como cualquier otra: una posición con `positionTotal` negativo y su impuesto, que entra en la conciliación de importes de línea (BR-BPP-SUPPLIER-DOCUMENT-027) y en las sumas de la validación y de la revisión (BR-BPP-PURCHASE-INVOICE-HEADER-074 y BR-BPP-PURCHASE-INVOICE-HEADER-018) sin ningún caso especial; una línea negativa no es por sí sola un descuento (un abono tiene líneas negativas). Un descuento de una línea queda en su importe neto (`positionTotal`); `discountPercent` y `discountAmount` de la posición valen siempre 0. El `subtotal` que lee el modelo es la base imponible tras el descuento, la comisión o el anticipo, y el `total` lo que la factura cobra. Una factura con una comisión cuyo resumen de impuestos impreso la ignora no cuadra con sus líneas: salta la comprobación de duda (BR-BPP-SUPPLIER-DOCUMENT-027) y va al paso 2.

### Casos exhaustivos

| # | Factura | Resultado |
| - | ------- | --------- |
| 1 | Comisión global «Agency commission» de −29 con IVA 10 % | Una posición con la descripción impresa, `quantity` 1, `unitPrice` −29, `subtotal` −29 y un impuesto del 10 %; la cabecera no tiene descuento |
| 2 | Líneas con el impuesto incluido, 290 y −29 (total 261, subtotal 237,27) | La conversión a neto incluye la línea negativa: `positionTotal` 263,63 y −26,36, que suman el subtotal |
| 3 | La línea negativa y las demás posiciones | `discountPercent` y `discountAmount` a 0 en todas: no hay trato especial |
| 4 | Una línea con descuento propio | Su importe neto va en `positionTotal`; `discountPercent` y `discountAmount` a 0 |
| 5 | Un anticipo o depósito ya facturado y deducido (Euroforum 105/26: «PAGO FACTURA DEPOSITO D24/26», 10 %, −16.625 €) | Una posición con la descripción impresa, `quantity` 1, `unitPrice` y `positionTotal` negativos y su impuesto; entra en la conciliación de líneas como cualquier otra, de modo que las líneas cuadran con la base impresa |
| 6 | Un abono con líneas negativas | Líneas normales; ninguna se trata como descuento |
| 7 | Comisión cuyo resumen de impuestos impreso la ignora | `TOTALS_MISMATCH`: documento `DOUBTFUL`, con el paso 2 como revisión |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — el prompt del paso 1 (desde `step-one-v6`): la comisión y el anticipo deducido son una línea negativa con su impuesto
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts` — el esquema de la respuesta: `lines` con importe negativo, sin campo de descuento
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — conserva la línea negativa como línea
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — la posición y su impuesto; `discountPercent` y `discountAmount` a 0; la cabecera sin descuento

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks for an advance, deposit or payment that the printed tax base reflects as one more negative line (BR-BPP-SUPPLIER-DOCUMENT-030)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks for a global commission or discount as a negative line with its own tax'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'pins the prompt version recorded in every reading'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)' > 'keeps the commission as a negative line, with its description as printed and its tax'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)' > 'passes the tax-inclusive conversion with the negative line: the net amounts add up to the subtotal'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)' > 'gives the commission no special treatment: no discount on the header or on the position'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-029** — derogada por esta regla: misma redacción, salvo que el anticipo ya facturado y deducido se dejaba fuera de `lines`.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — la conciliación de líneas y la comprobación de duda que recorren la línea negativa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — las sumas de la validación de impuestos no tienen término de descuento de cabecera.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión suma las líneas tal como están.

### Derogación

Derogada el 2026-11-20 por **BR-BPP-SUPPLIER-DOCUMENT-039** (Backlog T-430).
Razón: el descuento o la comisión impresos en una línea ya no se pierden dentro de su importe neto: `unitPrice` y `subtotal` guardan el importe bruto, `discountAmount` el descuento (y `discountPercent` el porcentaje cuando la factura lo imprime) y `positionTotal` el neto, como declara el YAML de la posición. El descuento o la comisión global y el anticipo deducido no cambian. La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-031 — La petición del paso 2 lleva el id fiscal de NUESTRA empresa, leído del maestro de la sociedad del documento, y le dice al modelo que es el cliente y nunca el proveedor; sin sociedad no hay frase

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-411 (factura 105/26 de Euroforum: el paso 2 cambió el id fiscal del emisor A78914223 por el de nuestra empresa ESA84523505, y la factura pasó a `SEVERAL_SUPPLIERS` en vez de `WITHOUT_SUPPLIER`) |
| Trigger en | business-partner-portal/supplier-document (paso 2 de la extracción) |
| Efecto en  | business-partner-portal/purchase-invoice-header (`supplierTaxId` y los campos que el paso 2 relee) |

### Enunciado

El contexto del paso 2 lee el documento original de la factura y, con el `legalEntityId` de ese documento, lee el maestro de la sociedad: su `tin` viaja en la petición como `legalEntityTin`. Nunca se usa el `legalEntityTin` guardado en la cabecera de la factura, que es el valor leído por el OCR y puede ser el equivocado. El texto de usuario de la petición (no el prompt de sistema, que es el prefijo cacheable) añade, tras los campos pedidos, la frase «The tax id of our company is <tin>: it is the customer, never the supplier.»; así el modelo no confunde nuestro id fiscal con el del proveedor al releer un campo. Sin `legalEntityId`, o con una sociedad que ya no existe, `legalEntityTin` es `null` y la frase no se escribe; el modelo se llama igualmente. Cuando no hay nada que pedir y no se lee el documento, tampoco se lee la sociedad y `legalEntityTin` es `null`.

### Casos exhaustivos

| # | Documento de la factura | Resultado |
| - | ----------------------- | --------- |
| 1 | Con `legalEntityId` y la sociedad existe | `legalEntityTin` es el `tin` del maestro; el texto de usuario lleva la frase con ese id tras los campos pedidos |
| 2 | Con `legalEntityId` y el `tin` de la cabecera difiere del maestro | Se usa el del maestro |
| 3 | Sin `legalEntityId` | `legalEntityTin` es `null`, no se lee ninguna sociedad y no hay frase |
| 4 | Con `legalEntityId` y la sociedad ya no existe | `legalEntityTin` es `null` y no hay frase |
| 5 | Sin campos que pedir ni revisión de duda | No se lee el documento ni la sociedad; `legalEntityTin` es `null` |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.types.ts` — `legalEntityTin` en la petición del paso 2
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.ts` — lee el maestro de la sociedad del documento y rellena `legalEntityTin`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts` — la frase en el texto de usuario y la versión `step-two-v5`

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'tax id of our company (BR-BPP-SUPPLIER-DOCUMENT-031)' > 'hands the tin of the legal entity master of the document, not the one stored on the header'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'tax id of our company (BR-BPP-SUPPLIER-DOCUMENT-031)' > 'hands null when the document has no legal entity, without reading any master'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'tax id of our company (BR-BPP-SUPPLIER-DOCUMENT-031)' > 'hands null when the legal entity no longer exists'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-context.service.spec.ts:'tax id of our company (BR-BPP-SUPPLIER-DOCUMENT-031)' > 'hands null when there is nothing to ask, without reading the document'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'gives the tax id of our own company in the user text so it is never read as the supplier'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'writes no sentence about our company without a tax id'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.spec.ts:'doubt review' > 'bumps the prompt version when the request carries the tax id of our company'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-027** — el paso 1 recibe el mismo id fiscal de la sociedad con la misma frase; el paso 2 lo hace igual.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — cada cambio del prompt del paso 2 sube su versión, que la lectura registra.
- **BR-BPP-PURCHASE-INVOICE-HEADER-070** — decide cuándo se hace la llamada del paso 2 y qué campos lee.
- **BR-BPP-PURCHASE-INVOICE-HEADER-071** — el contrato de la revisión de la duda que comparte la misma petición. Derogada: la vigente es **BR-BPP-PURCHASE-INVOICE-HEADER-081**.

---

## BR-BPP-SUPPLIER-DOCUMENT-032 — Extiende BR-BPP-SUPPLIER-DOCUMENT-027: la petición del paso 1, cuando lleva el id fiscal de NUESTRA empresa, le dice al modelo que un id fiscal del cliente distinto del nuestro no es motivo de `needsReview`, porque esa comparación la hace el código

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-417 (desarrollo de IAG7: el modelo del paso 1 leyó el id fiscal del cliente `ESA84523505`, lo comparó con el de nuestra sociedad `A84523505` y devolvió `needsReview = true`; el documento quedó `DOUBTFUL` por `MODEL_NEEDS_REVIEW` y la factura fue siempre a `IN_REVIEW`; el modelo no es determinista: el mismo PDF en local no levantó la duda) |
| Trigger en | business-partner-portal/supplier-document (paso 1 de la extracción) |
| Efecto en  | business-partner-portal/supplier-document (`needsReview` del paso 1 y la comprobación de duda), purchase-invoice-header (sociedad asignada) |

### Enunciado

La comparación del id fiscal del cliente con los de nuestras sociedades la hace el código, no el modelo: las claves de comparación descartan un prefijo de país de dos letras (BR-BPP-PURCHASE-INVOICE-HEADER-003), el resolutor asigna la sociedad por el id fiscal del cliente (BR-BPP-PURCHASE-INVOICE-HEADER-059) y un id fiscal del cliente que no coincide con ninguna sociedad manda la factura a revisión (BR-BPP-PURCHASE-INVOICE-HEADER-005). Por eso, cuando la petición del paso 1 lleva el id fiscal de NUESTRA empresa (`legalEntityTin`), su texto de usuario (no el prompt de sistema, que es el prefijo cacheable) añade, tras la frase de BR-BPP-SUPPLIER-DOCUMENT-027, la instrucción «If the customer tax id you read differs from ours, that is not a reason for classification.needsReview: the code compares it with ours.». Al modelo no se le enseña la regla del prefijo de país. El código no filtra `reviewReason`: la instrucción es lo único que cambia. Un `needsReview` por otro motivo (importes que no cuadran, un valor sin confianza) sigue levantando la duda de BR-BPP-SUPPLIER-DOCUMENT-027. Cada cambio del prompt sube la versión (BR-BPP-PURCHASE-INVOICE-HEADER-069): `step-one-v7`.

### Casos exhaustivos

| # | Petición del paso 1 | Resultado |
| - | ------------------- | --------- |
| 1 | Id fiscal del cliente leído `ESA84523505`, el de la sociedad que el canal ya asignó `A84523505` | La diferencia no es por sí sola motivo de `needsReview`; el código las considera la misma clave (BR-BPP-PURCHASE-INVOICE-HEADER-003) y conserva la sociedad asignada (`KEPT`), sin reasignarla ni copiar sus datos maestros |
| 2 | Id fiscal del cliente que coincide con UNA sola de nuestras otras sociedades | Tampoco es motivo de duda del modelo; el código asigna esa sociedad y copia sus datos maestros (BR-BPP-PURCHASE-INVOICE-HEADER-059), sin pasar a revisión |
| 3 | Id fiscal del cliente que coincide con DOS o más sociedades, o con ninguna | Tampoco es motivo de duda del modelo; la sociedad asignada se mantiene y el código manda la factura a revisión como `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` (BR-BPP-PURCHASE-INVOICE-HEADER-005) |
| 4 | Sin id fiscal de nuestra empresa en la petición (`legalEntityTin` nulo) | La instrucción no se envía |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — la instrucción en el texto de usuario, dentro del bloque de `legalEntityTin` (desde `step-one-v7`)

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'tells the model a customer tax id different from ours is no reason for needsReview (BR-BPP-SUPPLIER-DOCUMENT-032)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'does not send the needsReview instruction without the tax id of our company (BR-BPP-SUPPLIER-DOCUMENT-032)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'does not teach the model the country prefix rule (BR-BPP-SUPPLIER-DOCUMENT-032)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'pins the prompt version recorded in every reading'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-027** — extendida por esta regla: define la duda `MODEL_NEEDS_REVIEW` (caso 4) que esta instrucción evita para la diferencia de id fiscal.
- **BR-BPP-SUPPLIER-DOCUMENT-031** — el paso 2 recibe el mismo id fiscal de la sociedad.
- **BR-BPP-PURCHASE-INVOICE-HEADER-003** — las claves de comparación descartan el prefijo de país.
- **BR-BPP-PURCHASE-INVOICE-HEADER-059** — el resolutor asigna la sociedad por el id fiscal del cliente.
- **BR-BPP-PURCHASE-INVOICE-HEADER-005** — un id fiscal del cliente sin sociedad va a revisión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — cada cambio del prompt sube su versión.

---

## BR-BPP-SUPPLIER-DOCUMENT-034 — Extiende BR-BPP-SUPPLIER-DOCUMENT-033: el prompt de sistema del paso 1 le dice al modelo que una diferencia de redondeo en la cuota o en las sumas, y unas líneas con el impuesto incluido que suman el total con base + cuota = total, no son por sí solas motivo de `needsReview`, porque esa aritmética la comprueba o la convierte el código

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-419 (factura Malpensa Gestioni 2026/000010: el modelo del paso 1 devolvió `needsReview = true` porque la cuota impresa 561,68 difiere de base 5618,32 × 10 % = 561,83, una diferencia que sale de redondear cada línea a céntimos; el paso 2 la concilió. Banco de 815 facturas reales con `step-one-v7`: 32 de 46 lecturas con `needsReview` eran falsas alarmas por redondeo o por líneas con el impuesto incluido) |
| Trigger en | business-partner-portal/supplier-document (paso 1 de la extracción) |
| Efecto en  | business-partner-portal/supplier-document (`needsReview` del paso 1 y la comprobación de duda), purchase-invoice-header (la factura deja de llegar `DOUBTFUL` por estas dos causas) |

### Enunciado

La aritmética de las cifras impresas la comprueba el código: la conversión de las líneas con el impuesto incluido a neto cuando el resto es redondeo (BR-BPP-SUPPLIER-DOCUMENT-033, vía 2), la duda `TOTALS_MISMATCH` cuando base + cuota difiere del total en más de 0,01, un valor fijo y no la tolerancia de la sociedad (BR-BPP-SUPPLIER-DOCUMENT-033), la cuota de cada fila frente a base × porcentaje con `rowAmountTolerance` (BR-BPP-PURCHASE-INVOICE-HEADER-011) y las sumas con `totalAmountTolerance` (BR-BPP-PURCHASE-INVOICE-HEADER-074). Por eso el prompt de sistema del paso 1 conserva la instrucción de pedir `needsReview` cuando las cifras impresas no cuadran o un valor no se puede determinar con confianza, y añade dos excepciones: «A difference that only comes from rounding each line or each amount to cents is not a reason for classification.needsReview, even when the rounding of many lines adds up to more than one cent: the code checks the arithmetic with its own tolerances.» y «Lines printed with the tax included that add up to the total, when the taxable base plus the tax equals the total, are not a reason for classification.needsReview: the code converts them to net amounts.». Van en el prompt de sistema, no en el texto de usuario, porque no dependen de ningún dato de la petición. Al modelo no se le da ningún importe de tolerancia. El código no filtra `reviewReason`: las instrucciones son lo único que cambia. Una diferencia que no es redondeo sigue siendo motivo de `needsReview` y levanta la duda `MODEL_NEEDS_REVIEW` de BR-BPP-SUPPLIER-DOCUMENT-033. Que el paso 1 no dude no exime a la factura de la validación de impuestos: una diferencia de redondeo mayor que `rowAmountTolerance` la sigue mandando a revisión con `TAX_AMOUNT_MISMATCH` (BR-BPP-PURCHASE-INVOICE-HEADER-011). Cada cambio del prompt sube la versión (BR-BPP-PURCHASE-INVOICE-HEADER-069): `step-one-v8`.

### Casos exhaustivos

| # | Lo que imprime la factura | Resultado del paso 1 |
| - | ------------------------- | -------------------- |
| 1 | Cuota de una fila que difiere de base × porcentaje solo por redondear cada línea a céntimos (Malpensa: 561,68 frente a 561,83) | La diferencia no es por sí sola motivo de `needsReview`; la validación compara la cuota con `rowAmountTolerance` (BR-BPP-PURCHASE-INVOICE-HEADER-011) |
| 2 | Suma de las líneas o del total que difiere en céntimos solo por redondeo | Tampoco es motivo de `needsReview`. El código del paso 1 compara base + cuota con el total con 0,01 fijo: si la diferencia pasa de 0,01, el documento sigue siendo `DOUBTFUL` por `TOTALS_MISMATCH` (BR-BPP-SUPPLIER-DOCUMENT-033). La validación compara las sumas con `totalAmountTolerance` (BR-BPP-PURCHASE-INVOICE-HEADER-074) |
| 3 | Líneas con el impuesto incluido que suman el total, con base + cuota = total | Tampoco es motivo de `needsReview`. Si el resto de la conversión es redondeo, el código convierte las líneas a neto (BR-BPP-SUPPLIER-DOCUMENT-033, vía 2); si no, las guarda tal como se leyeron y la validación manda la factura a revisión con `TOTAL_AMOUNT_MISMATCH` (BR-BPP-SUPPLIER-DOCUMENT-033 caso 27, BR-BPP-PURCHASE-INVOICE-HEADER-074) |
| 4 | Una cuota o un total que no cuadran y no por redondeo | Sigue siendo motivo de `needsReview` y de la duda `MODEL_NEEDS_REVIEW` |
| 5 | Un valor que el modelo no puede determinar con confianza | Sigue siendo motivo de `needsReview` |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — las dos excepciones en el prompt de sistema y la versión `step-one-v8`

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'still asks for needsReview when the printed figures do not reconcile (BR-BPP-SUPPLIER-DOCUMENT-034)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'tells the model a rounding difference in a tax or a sum is no reason for needsReview (BR-BPP-SUPPLIER-DOCUMENT-034)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'tells the model tax-inclusive lines that add up to the total are no reason for needsReview (BR-BPP-SUPPLIER-DOCUMENT-034)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'pins the prompt version recorded in every reading'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-033** — extendida por esta regla: define la duda `MODEL_NEEDS_REVIEW`, la duda `TOTALS_MISMATCH` y la conversión de las líneas con el impuesto incluido.
- **BR-BPP-SUPPLIER-DOCUMENT-032** — el mismo patrón para el id fiscal del cliente.
- **BR-BPP-PURCHASE-INVOICE-HEADER-011** — la cuota de cada fila frente a base × porcentaje, con `rowAmountTolerance`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — las sumas de líneas, subtotal y total, con `totalAmountTolerance`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — cada cambio del prompt sube su versión.

---

## BR-BPP-SUPPLIER-DOCUMENT-035 — Extiende BR-BPP-SUPPLIER-DOCUMENT-034: cuando las líneas no imprimen porcentaje y el resumen imprime una base exenta o excluida, el prompt de sistema del paso 1 le dice al modelo que asigne el `taxRate` de cada línea por la naturaleza del cargo (penalización, cancelación, no presentación o tasa turística), no por el IVA del alojamiento

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-420 (factura Malpensa Gestioni 2026/000012: cuatro «Cancellation Chg» de 87 € en la base «Escluso art.15» de 348,00 salían al 10 % y el IVA de línea quedaba mal) |
| Trigger en | business-partner-portal/supplier-document (paso 1 de la extracción) |
| Efecto en  | business-partner-portal/supplier-document (`taxRate` de cada línea de la lectura y su conversión a neto), purchase-invoice-header (porcentaje de las filas de impuesto de línea) |

### Enunciado

Cuando las líneas del documento no imprimen ningún porcentaje de impuesto y el resumen de impuestos imprime una base exenta o excluida (por ejemplo «Escluso art.15» o «Esente»), el prompt de sistema del paso 1 le dice al modelo que asigne el `taxRate` de cada línea por la naturaleza del cargo: una penalización, un cargo de cancelación, una no presentación o una tasa turística pertenece a la base exenta o excluida y su línea lleva `taxRate` nulo (o el porcentaje exento que imprime el resumen), nunca el porcentaje del alojamiento; solo las líneas que venden el servicio en sí, como el alojamiento, toman el porcentaje de la fila gravada del resumen. La instrucción va en el prompt de sistema, no en el texto de usuario, porque no depende de ningún dato de la petición. El código no corrige la lectura del modelo en este paso: las líneas sin porcentaje siguen la conversión de BR-BPP-SUPPLIER-DOCUMENT-033 (las líneas sin porcentaje se prueban primero como exentas, vía 2a: solo se convierten a neto las que llevan porcentaje y el resto del redondeo va a la línea convertida mayor). Si el modelo aun así asigna un porcentaje equivocado, la duda y la corrección del IVA de línea las trata el paso 2 (BR-BPP-PURCHASE-INVOICE-HEADER-080). Cada cambio del prompt sube la versión (BR-BPP-PURCHASE-INVOICE-HEADER-069): `step-one-v9`.

### Casos exhaustivos

| # | Lo que imprime la factura | Resultado del paso 1 |
| - | ------------------------- | -------------------- |
| 1 | Malpensa Gestioni 2026/000012: cuatro «Cancellation Chg» de 87 € (348,00) y el alojamiento sin porcentaje impreso en las líneas; el resumen imprime la base «Escluso art.15» de 348,00 y una fila gravada al 10 % | Las cuatro cancelaciones llevan `taxRate` nulo; el alojamiento toma el 10 %. Sin porcentaje en las cancelaciones, la conversión toma la vía 2a (solo se convierte el alojamiento) y su importe en neto es 79,09 € |
| 2 | Líneas sin porcentaje y un resumen con una base «Esente» por una tasa turística | La línea de la tasa turística lleva `taxRate` nulo o el porcentaje exento del resumen; nunca el del alojamiento |
| 3 | Una penalización o una no presentación en una factura cuyo resumen tiene base exenta o excluida y las líneas no imprimen porcentaje | La línea lleva `taxRate` nulo: pertenece a la base exenta o excluida |
| 4 | Líneas que sí imprimen su porcentaje | Se respeta el impreso; la instrucción solo rige cuando las líneas no lo imprimen |
| 5 | Resumen sin base exenta ni excluida | La instrucción no aplica: las líneas toman el porcentaje de la fila gravada |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — la instrucción en el prompt de sistema y la versión `step-one-v9`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts` — la conversión de BR-BPP-SUPPLIER-DOCUMENT-033: con las cancelaciones sin porcentaje solo se convierte el alojamiento (vía 2a)

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'assigns the tax of a line that prints none by the nature of the charge (BR-BPP-SUPPLIER-DOCUMENT-035)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'charges the summary prints as exempt (Malpensa Gestioni 2026/000012, reduced)' > 'converts only the accommodation when the cancellations carry no percentage (path 2a)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'charges the summary prints as exempt (Malpensa Gestioni 2026/000012, reduced)' > 'does not reach the exempt reading when the cancellations are read at 10 %'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-043** — extiende esta regla: en la vía 2a el resto del redondeo ya no va a la línea convertida mayor; el neto de cada línea convertida es el del método que prueba la base impresa de su tipo.
- **BR-BPP-SUPPLIER-DOCUMENT-034** — extendida por esta regla: el resto de las instrucciones del prompt de sistema del paso 1 (`needsReview`).
- **BR-BPP-SUPPLIER-DOCUMENT-033** — la conversión a neto de las líneas con el impuesto incluido y las líneas sin porcentaje.
- **BR-BPP-PURCHASE-INVOICE-HEADER-080** — el paso 2 que corrige el IVA de línea cuando el modelo lo asignó mal.

---

## BR-BPP-SUPPLIER-DOCUMENT-036 — El paso 1 de la extracción pide una entrada por línea impresa distinta con su `printedCount`, y el mapeador la expande a tantas líneas iguales como veces se imprime

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-425 (factura ASTORIA HOSTAL nº 450349, 2026/000024: 23 parejas «City Tax» + «Standard Desayuno Grupo» impresas; el paso 1 leía 42–45 líneas) |
| Trigger en | business-partner-portal/supplier-document (paso 1 de la extracción) |
| Efecto en  | business-partner-portal/supplier-document (las líneas de la lectura), purchase-invoice-header (posiciones y comprobación de las líneas contra el subtotal) |

### Enunciado

Cuando una factura imprime muchas líneas idénticas (misma descripción, cantidad, `unitPrice`, `amount` y `taxRate`), el modelo se salta o duplica líneas al listarlas una a una. Por eso el prompt de sistema del paso 1 le pide una sola entrada por línea impresa distinta, con `printedCount` igual al número de veces que esa línea se imprime en todo el documento; una línea impresa una vez lleva `printedCount` 1, y una entrada de descuento, comisión, anticipo o depósito lleva siempre `printedCount` 1. El esquema de respuesta exige `printedCount` (entero) en cada línea. El mapeador de la respuesta expande cada entrada en `printedCount` líneas iguales, en el mismo orden, de modo que el resto del flujo (posiciones, comprobación `LINES_VS_SUBTOTAL`, paso 2) sigue viendo una línea por cada línea impresa y no cambia; la línea mapeada no lleva el campo `printedCount` y `rawResponse`, y con él `supplier_document.ocrData`, conserva la respuesta agrupada tal como la devolvió el modelo (es el registro de lo que dijo). El lector del paso 2 de las cifras impresas (`businessPartnerPortalReadPrintedInvoiceFigures`) expande `printedCount` con la misma regla, de modo que el paso 2 sigue viendo una línea impresa por cada posición y no rechaza la corrección del IVA de línea por `NO_PRINTED_FIGURES`; las lecturas guardadas antes de `step-one-v10` no llevan `printedCount` y se leen igual que antes. Un `printedCount` ausente, nulo o menor que 1 cuenta como 1. Como el documento procede de un proveedor externo y un PDF manipulado podría pedir cualquier `printedCount`, el mapeador rechaza una respuesta cuyas líneas expandidas sumen más de 2.000 (error de forma, calculado antes de reservar memoria; exactamente 2.000 se acepta): el máximo medido en facturas reales es 171 líneas. Un `printedCount` que no es un número entero (una fracción o un texto) es una respuesta que no cumple la forma esperada y falla igual que cualquier otro campo mal formado. Cada cambio del prompt o del esquema sube la versión (BR-BPP-PURCHASE-INVOICE-HEADER-069): `step-one-v10`.

### Casos exhaustivos

| # | Lo que imprime la factura / devuelve el modelo | Resultado |
| - | ---------------------------------------------- | --------- |
| 1 | ASTORIA HOSTAL 2026/000024: 23 líneas «City Tax» idénticas y 23 «Standard Desayuno Grupo» idénticas | Dos entradas con `printedCount` 23; el mapeador devuelve 46 líneas y se crean 46 posiciones |
| 2 | Una entrada con `printedCount` 3 | Tres líneas iguales, en orden, sin campo `printedCount` |
| 3 | Una línea impresa una sola vez | `printedCount` 1: una línea |
| 4 | Un descuento, comisión, anticipo o depósito (importe negativo) | `printedCount` 1: una línea negativa, sin cambios |
| 5 | `printedCount` ausente, nulo, 0 o negativo | Cuenta como 1: una línea |
| 6 | `printedCount` fraccionario (2,5) o texto («3») | Error de forma de la respuesta (`The Anthropic answer does not match the expected shape`) |
| 8 | Una respuesta cuyas líneas expandidas suman más de 2.000 (una entrada con `printedCount` 2001, o varias que sumen 2001) | Error de forma de la respuesta; no se guarda nada en `ocrData` |
| 9 | Una respuesta que expande a exactamente 2.000 líneas | Se acepta: 2.000 líneas |
| 7 | Corrección del IVA de línea de una factura agrupada: `ocrData` con una entrada de `printedCount` 3 y tres posiciones | El lector del paso 2 devuelve tres líneas impresas, una por posición; la corrección no se rechaza por `NO_PRINTED_FIGURES` |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — la instrucción en el prompt de sistema y la versión `step-one-v10`
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts` — `printedCount` (entero) obligatorio en cada línea del esquema
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — la expansión de cada entrada en `printedCount` líneas
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.ts` — la misma expansión al leer `ocrData` en el paso 2

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks for one entry per distinct printed line with its printedCount (BR-BPP-SUPPLIER-DOCUMENT-036)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'requires printedCount as an integer on every line of the schema (BR-BPP-SUPPLIER-DOCUMENT-036)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'pins the prompt version recorded in every reading'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'expands each distinct line into printedCount equal lines (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'turns one entry with printedCount 3 into three equal lines, in order, without a printedCount field'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'expands each distinct line into printedCount equal lines (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'keeps a negative entry (discount, advance or deposit) with printedCount 1 as one line'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'expands each distinct line into printedCount equal lines (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'counts a printedCount that is %s as 1'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'expands each distinct line into printedCount equal lines (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'rejects a printedCount that is %s'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'expands each distinct line into printedCount equal lines (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'rejects one entry whose printedCount alone passes 2000 lines (a crafted document)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'expands each distinct line into printedCount equal lines (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'rejects entries that together expand to 2001 lines'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'expands each distinct line into printedCount equal lines (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'accepts exactly 2000 expanded lines'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'expands a grouped step 1 answer into one printed line per printed line (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'turns an entry with printedCount 3 into three equal printed lines, in order'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'expands a grouped step 1 answer into one printed line per printed line (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'counts a printedCount that is %s as 1 (readings stored before v10)'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'expands a grouped step 1 answer into one printed line per printed line (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'returns null for a printedCount that is %s'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-030** — el descuento, la comisión y el anticipo deducido son una línea negativa más, que lleva `printedCount` 1.
- **BR-BPP-SUPPLIER-DOCUMENT-035** — el resto de las instrucciones del prompt de sistema del paso 1 que la versión `step-one-v10` conserva.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — cada cambio del prompt o del esquema sube su versión.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — las sumas de líneas, subtotal y total, que la expansión permite que cuadren.

## BR-BPP-SUPPLIER-DOCUMENT-037 — Extiende -036: el lector del paso 2 de las cifras impresas aplica el mismo tope de 2.000 líneas expandidas y, por encima, devuelve que no hay cifras impresas, sin expandir nada

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Revisión de seguridad tras T-425: `ocrData` también se escribe por la API (create y primera escritura del update del documento de proveedor), y el lector expandía cualquier `printedCount` sin tope; un `printedCount` de 1.000.000.000 agotaba la memoria del backend (medido en el test) |
| Trigger en | business-partner-portal/purchase-invoice-header (paso 2 de la extracción, lectura de `supplier_document.ocrData`) |
| Efecto en  | business-partner-portal/purchase-invoice-header (las cifras impresas que usa la corrección del IVA de línea) |

### Enunciado

El lector del paso 2 de las cifras impresas (`businessPartnerPortalReadPrintedInvoiceFigures`) suma los `printedCount` de todas las líneas de `ocrData` (cada uno ausente, nulo o menor que 1 cuenta como 1) antes de expandir ninguna. Si la suma pasa del tope de BR-BPP-SUPPLIER-DOCUMENT-036 (2.000; exactamente 2.000 se acepta), devuelve `null`, igual que con un `ocrData` que no tiene la forma esperada: no hay cifras impresas en las que apoyarse. El mapeador del paso 1 y el lector usan la misma constante (`BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES`). La regla protege la lectura de un `ocrData` que no escribió el paso 1: el que escribe el paso 1 ya pasó el tope del mapeador.

### Casos exhaustivos

| # | `ocrData.lines` | Resultado del lector |
| - | --------------- | -------------------- |
| 1 | Una entrada con `printedCount` 2.000 | 2.000 líneas impresas |
| 2 | Una entrada con `printedCount` 2.001 | `null`, sin expandir |
| 3 | Varias entradas que suman 2.001 | `null`, sin expandir |
| 4 | Una entrada con `printedCount` 1.000.000.000 | `null`, sin reservar memoria para las líneas |
| 5 | Entradas que suman 2.000 o menos | La expansión de BR-BPP-SUPPLIER-DOCUMENT-036, sin cambios |

### Implementa

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.ts` — la suma antes de expandir y la constante `BUSINESS_PARTNER_PORTAL_MAX_EXPANDED_LINES`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — usa la misma constante

### Tests

- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'expands a grouped step 1 answer into one printed line per printed line (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'expands up to the cap of the step 1 mapper'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'expands a grouped step 1 answer into one printed line per printed line (BR-BPP-SUPPLIER-DOCUMENT-036)' > 'returns null when %s expands over the cap, without expanding it'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-036** — la expansión de `printedCount` y el tope del mapeador que esta regla extiende al lector.
- **BR-BPP-SUPPLIER-DOCUMENT-040** — `ocrData` ya no llega por la API: solo lo escribe el pipeline de extracción (antes la primera escritura podía llegar por la API).

---

## BR-BPP-SUPPLIER-DOCUMENT-038 — Extiende BR-BPP-SUPPLIER-DOCUMENT-030: el prompt de sistema del paso 1 le dice al modelo que un anticipo, un depósito o un pago es una línea de la factura solo si forma parte de la base imponible impresa sobre la que se calcula el impuesto; si esa base lo refleja es una línea negativa, y si no lo refleja (solo reduce el importe a pagar) es informativo y no es una línea; un descuento o una comisión global siguen siendo siempre una línea

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-428 (factura ASTORIA HOSTAL nº 450349: el paso 1 leía «Depósito Recibo» −1.632 como línea, aunque su base imponible no lo deduce) |
| Trigger en | business-partner-portal/supplier-document (paso 1 de la extracción) |
| Efecto en  | business-partner-portal/supplier-document (las líneas de la lectura), purchase-invoice-header (comprobación de las líneas contra el subtotal) |

### Enunciado

El proveedor usa la factura como una hoja en blanco y añade entradas informativas que juegan con los importes para que cuadren subtotal, impuesto y total. La regla BR-BPP-SUPPLIER-DOCUMENT-030 pedía leer como línea negativa todo anticipo o depósito deducido, y el modelo la aplicaba a cualquier entrada negativa. Por eso el prompt de sistema del paso 1 fija un criterio para las entradas de anticipo, depósito o pago: son una línea de la factura solo si forman parte de la base imponible impresa sobre la que se calcula el impuesto, es decir, si una fila de base impresa del resumen de impuestos ya las refleja, lleven las líneas el impuesto incluido o no; el total impreso no decide. Cualquier fila de base del resumen de impuestos cuenta, también las de 0 %, exentas o no sujetas. Si la base impresa las refleja, son una línea negativa (descripción tal como se imprime, `amount` y `unitPrice` negativos, cantidad 1 y su tipo de impuesto, como en BR-BPP-SUPPLIER-DOCUMENT-030). Si no las refleja y solo reducen el importe a pagar, son informativas (un pago recibido, un depósito cobrado, un saldo todavía pendiente) y no son una línea. Un «SUBTOTAL» impreso antes de la deducción no es la base imponible: la base es la del resumen de impuestos, y el `subtotal` de la lectura es la base tras el descuento, la comisión y el anticipo o depósito que la base impresa deduce. Un descuento o una comisión global no entran en este criterio: siguen siendo siempre una línea negativa, como en BR-BPP-SUPPLIER-DOCUMENT-030, incluido su caso 7 (una comisión que el resumen de impuestos impreso ignora sigue siendo una línea y el descuadre acaba en revisión). Los descuentos por línea no cambian. La regla 030 no cambia; esta la acota. Cada cambio del prompt sube la versión (BR-BPP-PURCHASE-INVOICE-HEADER-069): `step-one-v11`.

### Casos exhaustivos

| # | Lo que imprime la factura | Resultado |
| - | ------------------------- | --------- |
| 1 | Euroforum 105/26: «PAGO FACTURA DEPOSITO D24/26» −16.625 al 10 %; base impresa al 10 % = 30.670 + 1.320 − 16.625 = 15.365 | La base descuenta la deducción: es una línea negativa de −16.625 al 10 % (BR-BPP-SUPPLIER-DOCUMENT-030) |
| 2 | ASTORIA 450349: «Depósito Recibo» −1.632; base 1.978 al 10 %, total 2.175,80, que no lo deducen; solo aparece en «TOTAL PAGOS 1.632 → A PAGAR 543,80» | La base no lo deduce: es informativo y no es una línea |
| 3 | ASTORIA 450349: «Credito» 543,80 (el saldo todavía pendiente) | Informativo: no es una línea |
| 4 | Euroforum 105/26: «SUBTOTAL» 32.340 impreso antes de la deducción | No es la base imponible: la base del 10 % es 15.365, la del resumen de impuestos |
| 5 | Factura con las líneas con el impuesto incluido (ASTORIA 450349: líneas 2.175,80 con IVA, base 1.978) y un «Depósito Recibo» −1.632 que la base no deduce | Informativo: no es una línea; decide la fila de base impresa (1.978 al 10 %), que no lo refleja; el «A PAGAR 543,80» no es una base ni lo hace línea |
| 6 | Líneas con el impuesto incluido y un anticipo cuya deducción refleja la base impresa del resumen de impuestos | La base lo refleja: es una línea negativa, igual que con líneas sin impuesto |
| 7 | Una comisión o un descuento global, también si el resumen de impuestos impreso lo ignora (caso 7 de BR-BPP-SUPPLIER-DOCUMENT-030) | Sigue siendo una línea negativa, como en la regla 030; el descuadre acaba en `TOTALS_MISMATCH` y revisión |
| 8 | Un anticipo deducido en una fila de base del 0 % (IGIC 0 %) o exenta | Es una línea negativa con `taxRate` 0 (o nulo si la fila es exenta, como en BR-BPP-SUPPLIER-DOCUMENT-035): cualquier fila de base cuenta |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — la instrucción del criterio de la base imponible en el prompt de sistema y la versión `step-one-v11`
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts` — las descripciones de `subtotal` y de `amount` del esquema, que también se envían al modelo

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks for an advance, deposit or payment that the printed tax base reflects as one more negative line (BR-BPP-SUPPLIER-DOCUMENT-030)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'an advance, deposit or payment is a line only when the printed tax base reflects it (BR-BPP-SUPPLIER-DOCUMENT-038)' > 'makes the last printed base the criterion'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'an advance, deposit or payment is a line only when the printed tax base reflects it (BR-BPP-SUPPLIER-DOCUMENT-038)' > 'leaves out an entry that only reduces the amount to pay'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'an advance, deposit or payment is a line only when the printed tax base reflects it (BR-BPP-SUPPLIER-DOCUMENT-038)' > 'counts any base row of the tax summary, exempt rows included'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'an advance, deposit or payment is a line only when the printed tax base reflects it (BR-BPP-SUPPLIER-DOCUMENT-038)' > 'keeps a global discount or commission as a line, whatever the tax base shows'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'an advance, deposit or payment is a line only when the printed tax base reflects it (BR-BPP-SUPPLIER-DOCUMENT-038)' > 'says that a SUBTOTAL printed before the deduction is not the tax base'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'an advance, deposit or payment is a line only when the printed tax base reflects it (BR-BPP-SUPPLIER-DOCUMENT-038)' > 'defines the subtotal after the advance or deposit that the tax base deducts'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'tells the model in the schema that the subtotal and the amount follow the advance or deposit the tax base deducts (BR-BPP-SUPPLIER-DOCUMENT-038)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks for one entry per distinct printed line with its printedCount (BR-BPP-SUPPLIER-DOCUMENT-036)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'pins the prompt version recorded in every reading'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-030** — la deducción que la base imponible descuenta es una línea negativa; esta regla acota cuándo una entrada negativa es esa deducción.
- **BR-BPP-SUPPLIER-DOCUMENT-036** — el resto de las instrucciones del prompt de sistema del paso 1 que la versión `step-one-v11` conserva (una entrada de anticipo o depósito lleva `printedCount` 1).
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — cada cambio del prompt sube su versión.
- **BR-BPP-SUPPLIER-DOCUMENT-044** — extiende esta regla: con varias bases impresas decide la última, y el importe a pagar nunca es el total final.

---

## BR-BPP-SUPPLIER-DOCUMENT-039 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-030 y extiende BR-BPP-SUPPLIER-DOCUMENT-033: el descuento o la comisión impresos en una línea se guardan en `discountAmount` y `discountPercent` de la posición, con `unitPrice` y `subtotal` brutos y `positionTotal` neto; un descuento o una comisión global, un anticipo deducido y una línea negativa siguen como en la regla 030

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `derogated` |
| Severidad  | `blocking` |
| Origen     | Backlog T-430 (factura LIN-405152/26: la comisión impresa en cada línea se perdía dentro de `positionTotal`); sustituye a BR-BPP-SUPPLIER-DOCUMENT-030 (que sustituyó a BR-BPP-SUPPLIER-DOCUMENT-029) y extiende BR-BPP-SUPPLIER-DOCUMENT-033; derogada por BR-BPP-SUPPLIER-DOCUMENT-041 |
| Trigger en | business-partner-portal/supplier-document (job de extracción) |
| Efecto en  | business-partner-portal/purchase-invoice-position (`description`, `quantity`, `unitPrice`, `discountPercent`, `discountAmount`, `subtotal`, `positionTotal`), purchase-invoice-position-tax, purchase-invoice-header (`extractedData`) |

### Enunciado

La petición del paso 1 ordena al modelo leer un descuento o una comisión global que la factura deduce, y también un anticipo o depósito ya facturado y deducido en esa factura, como UNA entrada más de `lines`: su descripción tal como se imprime, importe y precio unitario NEGATIVOS, cantidad 1 y el porcentaje del impuesto que le corresponde; nunca como un campo aparte ni dejándolo fuera. La respuesta del modelo no tiene ningún campo de descuento de cabecera, y la cabecera de la factura de compra no tiene `discountAmount`. El mapeo conserva esa línea como cualquier otra: una posición con `positionTotal` negativo y su impuesto, que entra en la conciliación de importes de línea (BR-BPP-SUPPLIER-DOCUMENT-027) y en las sumas de la validación y de la revisión (BR-BPP-PURCHASE-INVOICE-HEADER-074 y BR-BPP-PURCHASE-INVOICE-HEADER-018) sin ningún caso especial; una línea negativa no es por sí sola un descuento (un abono tiene líneas negativas). Cada factura imprime el descuento de una línea a su manera, así que el prompt no nombra las columnas de ningún proveedor ni lleva cifras de una factura real: ordena al modelo cuadrar primero UNA línea con sus columnas (precio unitario x cantidad − descuento = importe de la línea) para deducir qué columna es el precio, cuál es el descuento o la comisión y cuál es solo una base de cálculo que no entra en el importe (el prompt lo ilustra con un ejemplo genérico: una columna que solo imprime la base sobre la que se calcula una comisión), y a leer las demás líneas igual. Cada línea de la respuesta lleva `discountAmount` (el descuento o la comisión impresos en esa línea, positivo) y `discountPercent` (el porcentaje impreso; 0 cuando no se imprime ninguno). Cuando una línea imprime un porcentaje de descuento, el modelo rellena `discountPercent` con él Y `discountAmount`: si la línea no imprime el importe del descuento, lo calcula como lo que ese porcentaje quita a la línea (bruto − neto, es decir, precio unitario x cantidad − importe de la línea). Ambos son números no anulables que valen 0 cuando no hay descuento: así no consumen ninguno de los 16 parámetros con unión que admite la API. `unitPrice` es el precio antes del descuento de la línea y `amount` su importe NETO, después de ese descuento, porque la conciliación (BR-BPP-SUPPLIER-DOCUMENT-027 y BR-BPP-SUPPLIER-DOCUMENT-033) suma `amount` contra el subtotal. La definición de línea idéntica de `printedCount` (BR-BPP-SUPPLIER-DOCUMENT-036) incluye los dos campos nuevos. La posición guarda `unitPrice` y `subtotal` brutos (antes del descuento de la línea y sin impuesto), `discountAmount` con el descuento impreso, `discountPercent` con el porcentaje impreso (si no se imprime ninguno, 0) y `positionTotal` neto, con el mismo significado de siempre. Una línea con el impuesto incluido que se convierte a neto (BR-BPP-SUPPLIER-DOCUMENT-033) escala su importe bruto con el mismo factor que su neto (neto convertido / importe impreso): `subtotal` = bruto impreso x ese factor, `discountAmount` = `subtotal` − `positionTotal` y `unitPrice` = `subtotal` / cantidad, de modo que `subtotal` − `discountAmount` = `positionTotal`; sin descuento da exactamente lo de la regla 033. Un `ocrData` guardado con `step-one-v11` no trae los campos nuevos: se leen como 0 en el paso 2. El descuento o la comisión global (una línea negativa) y el anticipo deducido no cambian: `discountAmount` y `discountPercent` valen 0 en su posición. Versión del prompt: `step-one-v12` (BR-BPP-PURCHASE-INVOICE-HEADER-069). El `subtotal` que lee el modelo es la base imponible tras el descuento, la comisión o el anticipo, y el `total` lo que la factura cobra. Una factura con una comisión cuyo resumen de impuestos impreso la ignora no cuadra con sus líneas: salta la comprobación de duda (BR-BPP-SUPPLIER-DOCUMENT-027) y va al paso 2.

### Casos exhaustivos

| # | Factura | Resultado |
| - | ------- | --------- |
| 1 | Comisión global «Agency commission» de −29 con IVA 10 % | Una posición con la descripción impresa, `quantity` 1, `unitPrice` −29, `subtotal` −29 y un impuesto del 10 %; la cabecera no tiene descuento |
| 2 | Líneas con el impuesto incluido, 290 y −29 (total 261, subtotal 237,27) | La conversión a neto incluye la línea negativa: `positionTotal` 263,63 y −26,36, que suman el subtotal |
| 3 | La línea negativa y las demás posiciones | `discountPercent` y `discountAmount` a 0 en todas: no hay trato especial |
| 4 | LIN-405152/26, columnas «Importe \| Base C. \| Desc./Comisión \| Total»: 82,24 \| 150,02 \| 15,00 \| 67,24 | `quantity` 1, `unitPrice` 82,24, `subtotal` 82,24, `discountAmount` 15,00, `discountPercent` 0 y `positionTotal` 67,24; «Base C.» es la base de la comisión y no es el precio |
| 4a | La misma factura, una línea 525,40 sin comisión | `unitPrice` y `subtotal` 525,40, `discountAmount` 0, `discountPercent` 0, `positionTotal` 525,40 |
| 4b | Una línea de cantidad 2 a 50,00 con un 10 % de descuento impreso y sin importe de descuento (importe 90,00) | El modelo rellena `discountPercent` 10 y calcula `discountAmount` 10,00 (100,00 − 90,00); la posición guarda `subtotal` 100,00, `discountAmount` 10,00, `discountPercent` 10, `positionTotal` 90,00. Sin porcentaje impreso, `discountPercent` es 0 |
| 4c | Una línea con el impuesto incluido: 2 x 55,00 = 110,00, descuento 22,00, importe 88,00 al 10 %, neto convertido 80,00 | `positionTotal` 80,00, `subtotal` 100,00, `discountAmount` 20,00 y `unitPrice` 50,00; `subtotal` − `discountAmount` = `positionTotal` |
| 4d | Una línea con descuento, no convertida, cuya cantidad o precio unitario faltan (la convertida sigue el caso 4c) | `subtotal` = importe + descuento (el bruto); `quantity` 1 si falta la cantidad; `unitPrice` conserva el precio impreso (0 solo si es el precio el que falta) |
| 4e | `ocrData` guardado con `step-one-v11` (líneas sin `discountAmount` ni `discountPercent`) en la revisión de dudas | Se leen como 0: la ausencia no anula las cifras impresas, y la conversión repetida no pierde ni inventa descuento |
| 4f | La revisión de dudas repite la conversión de una línea con descuento | La posición conserva el `unitPrice` y el `subtotal` brutos y el `discountAmount`: no se reinician al neto |
| 5 | Un anticipo o depósito ya facturado y deducido (Euroforum 105/26: «PAGO FACTURA DEPOSITO D24/26», 10 %, −16.625 €) | Una posición con la descripción impresa, `quantity` 1, `unitPrice` y `positionTotal` negativos y su impuesto; entra en la conciliación de líneas como cualquier otra, de modo que las líneas cuadran con la base impresa |
| 6 | Un abono con líneas negativas | Líneas normales; ninguna se trata como descuento |
| 7 | Comisión cuyo resumen de impuestos impreso la ignora | `TOTALS_MISMATCH`: documento `DOUBTFUL`, con el paso 2 como revisión |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — el prompt del paso 1 (`step-one-v12`): cuadrar una línea con sus columnas, `discountAmount`, `discountPercent`, `amount` neto y la línea idéntica con los dos campos; la comisión y el anticipo deducido siguen siendo una línea negativa
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts` — el esquema de la respuesta: `discountAmount` y `discountPercent` no anulables en cada línea
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — pasa los dos campos (ausente o nulo = 0) y los repite al expandir `printedCount`
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `BusinessPartnerPortalInvoiceOcrLine` con los dos campos
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.ts` — `unitPrice` y `subtotal` brutos, `discountAmount`, `discountPercent` y `positionTotal` neto; la línea convertida escala el bruto con el factor del neto
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — la posición guarda `discountAmount` y `discountPercent` de las columnas
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.ts` — lee los campos (ausentes = 0) de un `ocrData` guardado
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.ts` — la conversión repetida devuelve y escribe `discountAmount` y `discountPercent`

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks every line for a non-nullable discountAmount and discountPercent (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'teaches the model to reconcile one line with its columns to find price, discount and calculation base (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'includes both discount fields in the identical-line definition (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'names no vendor column and carries no figure of a real invoice (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'rounds the discount amount and percentage the model computed to the scale of their columns'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'tells the model to fill discountPercent and compute discountAmount from a printed percentage (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks for a global commission or discount as a negative line with its own tax'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'pins the prompt version recorded in every reading'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'keeps the union-typed parameters of the schema within the limit of the API'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'passes discountAmount and discountPercent to the OCR line'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'reads an absent or null discount as 0'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'expands a printed line with its discount into equal lines that all keep it'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'rejects a discount that is not a number'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'keeps the gross price and the printed commission on a line left as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'keeps the printed percentage beside the discount amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'adds the discount back to the printed amount when the line has no quantity or unit price'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'scales the gross of a converted line with the same factor as its net (option A)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'stores the net everywhere and no discount when a converted line prints a 0 amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'reads a line without discount fields (stored step-one-v11 answer) as having none'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'stores the net amount in all three columns of a converted line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'positions' > 'stores the gross price, the printed commission and the net total of a discounted line (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'positions' > 'stores the printed percentage of a discounted line (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)' > 'gives the commission no special treatment: no discount on the header or on the position'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'carries discountAmount and discountPercent of each line'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'reads a stored step-one-v11 answer, which has no such fields, as a 0 discount and not as null'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'returns null when a discount is not a number'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'the set holds' > 'repeats the conversion of a discounted line without resetting its gross price and discount'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-030** — derogada por esta regla: misma redacción, salvo el descuento de una línea, que ya no queda dentro de `positionTotal`.
- **BR-BPP-SUPPLIER-DOCUMENT-033** — extendida: las columnas de una línea convertida a neto con descuento (caso 4c); sin descuento, la regla 033 no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-036** — la línea idéntica de `printedCount` incluye `discountAmount` y `discountPercent`.
- **BR-BPP-SUPPLIER-DOCUMENT-038** — el anticipo deducido o informativo no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — la conciliación de líneas suma el importe neto de cada línea.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — las sumas de la validación de impuestos no tienen término de descuento de cabecera.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión suma las líneas tal como están.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — el cambio del prompt sube su versión a `step-one-v12`.

### Derogación

Derogada el 2026-11-22 por **BR-BPP-SUPPLIER-DOCUMENT-041** (Backlog T-432).
Razón: una línea no convertida sin precio unitario impreso guardaba `unitPrice` 0, y la revisión, que ahora edita el precio y recalcula la línea desde él (BR-BPP-PURCHASE-INVOICE-HEADER-084), mostraba 0 y al editarla perdía su importe; ahora ese precio es el bruto dividido por la cantidad. Lo demás no cambia. La regla se conserva para las citas históricas.

---

## BR-BPP-SUPPLIER-DOCUMENT-040 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-005: `ocrData` es de solo lectura en la API; solo el pipeline de extracción lo escribe, por los servicios de aplicación y solo cuando estaba a `null`

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-429 (`ocrData` es la respuesta cruda del modelo y la API aceptaba escribirla); sustituye a BR-BPP-SUPPLIER-DOCUMENT-005 |
| Trigger en | business-partner-portal/supplier-document (create y update por id de la API; job de extracción) |
| Efecto en  | business-partner-portal/supplier-document (columna `ocrData`) |

### Enunciado

`ocrData` es de solo lectura en la API: ningún create ni update por id de la API lo acepta (por GraphQL, los inputs de create y update por id ya no declaran `ocrData` y la validación de GraphQL rechaza la petición antes de llegar al handler; por REST, el `@ApplySchema` del handler rechaza la clave con 400 `BadRequestException`); solo el pipeline de extracción lo escribe, por los servicios de aplicación, y solo cuando estaba a `null`; una vez escrito no cambia. El YAML lo declara con `readOnly: true`, así que los DTO REST y los inputs GraphQL de escritura no lo traen y los manejadores generados de create y update lo rechazan antes de ejecutar su cuerpo, sea cual sea el valor (nuevo, distinto, eco idéntico o `null`). Los servicios de aplicación no llevan ese decorador y sus tipos de payload sí aceptan `ocrData`: es la vía del pipeline. El job de extracción no escribe nada si el documento ya tiene `ocrData`.

### Casos exhaustivos

| # | Escritor | `ocrData` del payload | Resultado |
| - | -------- | --------------------- | --------- |
| 1 | Create de la API | cualquier valor | GraphQL: la validación del input lo rechaza antes del handler; REST: 400 `BadRequestException` del handler. El servicio de recepción NO se llama |
| 2 | Update por id de la API | valor sobre `null`, valor distinto, eco idéntico o `null` explícito | GraphQL: la validación del input lo rechaza antes del handler; REST: 400 `BadRequestException` del handler. El servicio de update NO se llama |
| 3 | Update por id de la API | ausente | OK — el cuerpo nunca reenvía `ocrData` |
| 4 | Pipeline de extracción, por el servicio de update por id, con `ocrData` persistido a `null` | respuesta cruda del modelo | OK — se persiste |
| 5 | Pipeline de extracción con `ocrData` ya persistido | — | El job termina sin llamar al OCR ni escribir nada |

### Implementa

- `blueprint/business-partner-portal/supplier-document.module.yaml` — `ocrData` con `readOnly: true`
- `backend/src/@app/business-partner-portal/supplier-document/domain/business-partner-portal-supplier-document.field-schema.ts` — la entrada `ocrData` con `readOnly: true`, que `@ApplySchema` rechaza con 400
- `backend/src/@app/business-partner-portal/supplier-document/application/business-partner-portal-supplier-document.payload-types.ts` — los tipos de payload de los servicios, que sí aceptan `ocrData`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts` — omite el job si `ocrData` ya tiene valor y escribe `ocrData` por el servicio de update por id

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/application/create/business-partner-portal-create-supplier-document.handler.spec.ts:'rejects a payload carrying ocrData with 400 — reception service NOT called'`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'ocrData is read-only' > 'rejects %s with 400 — update service NOT called'`
- `backend/src/@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.handler.spec.ts:'ocrData is read-only' > 'an update without ocrData still persists the changed field'`
- `backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.spec.ts:'ocrData is written only by the pipeline, once (BR-BPP-SUPPLIER-DOCUMENT-040)' > 'does not call the OCR, read the file or write anything when ocrData is already set'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-005** — derogada por esta regla: misma garantía de que el valor no cambia, pero la regla 005 la imponía con un guard de 409 en el handler de update por id y dejaba que la primera escritura llegara por la API.
- **BR-BPP-SUPPLIER-DOCUMENT-017** — mismo agregado; un documento `LINKED` no se actualiza por la API, ortogonal a `ocrData`.

---

## BR-BPP-SUPPLIER-DOCUMENT-041 — Sustituye a BR-BPP-SUPPLIER-DOCUMENT-039: el descuento o la comisión impresos en una línea se guardan en `discountAmount` y `discountPercent` de la posición, con `unitPrice` y `subtotal` brutos y `positionTotal` neto; un descuento o una comisión global, un anticipo deducido y una línea negativa siguen como en la regla 030; una línea no convertida sin precio unitario impreso guarda como `unitPrice` su bruto dividido por la cantidad en lugar de 0

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-432 (la revisión edita el precio unitario y recalcula la línea desde él: una línea sin precio impreso guardaba `unitPrice` 0 y al editarla perdía su importe); sustituye a BR-BPP-SUPPLIER-DOCUMENT-039 (que sustituyó a BR-BPP-SUPPLIER-DOCUMENT-030 y extendió BR-BPP-SUPPLIER-DOCUMENT-033) |
| Trigger en | business-partner-portal/supplier-document (job de extracción) |
| Efecto en  | business-partner-portal/purchase-invoice-position (`description`, `quantity`, `unitPrice`, `discountPercent`, `discountAmount`, `subtotal`, `positionTotal`), purchase-invoice-position-tax, purchase-invoice-header (`extractedData`) |

### Enunciado

La petición del paso 1 ordena al modelo leer un descuento o una comisión global que la factura deduce, y también un anticipo o depósito ya facturado y deducido en esa factura, como UNA entrada más de `lines`: su descripción tal como se imprime, importe y precio unitario NEGATIVOS, cantidad 1 y el porcentaje del impuesto que le corresponde; nunca como un campo aparte ni dejándolo fuera. La respuesta del modelo no tiene ningún campo de descuento de cabecera, y la cabecera de la factura de compra no tiene `discountAmount`. El mapeo conserva esa línea como cualquier otra: una posición con `positionTotal` negativo y su impuesto, que entra en la conciliación de importes de línea (BR-BPP-SUPPLIER-DOCUMENT-027) y en las sumas de la validación y de la revisión (BR-BPP-PURCHASE-INVOICE-HEADER-074 y BR-BPP-PURCHASE-INVOICE-HEADER-018) sin ningún caso especial; una línea negativa no es por sí sola un descuento (un abono tiene líneas negativas). Cada factura imprime el descuento de una línea a su manera, así que el prompt no nombra las columnas de ningún proveedor ni lleva cifras de una factura real: ordena al modelo cuadrar primero UNA línea con sus columnas (precio unitario x cantidad − descuento = importe de la línea) para deducir qué columna es el precio, cuál es el descuento o la comisión y cuál es solo una base de cálculo que no entra en el importe (el prompt lo ilustra con un ejemplo genérico: una columna que solo imprime la base sobre la que se calcula una comisión), y a leer las demás líneas igual. Cada línea de la respuesta lleva `discountAmount` (el descuento o la comisión impresos en esa línea, positivo) y `discountPercent` (el porcentaje impreso; 0 cuando no se imprime ninguno). Cuando una línea imprime un porcentaje de descuento, el modelo rellena `discountPercent` con él Y `discountAmount`: si la línea no imprime el importe del descuento, lo calcula como lo que ese porcentaje quita a la línea (bruto − neto, es decir, precio unitario x cantidad − importe de la línea). Ambos son números no anulables que valen 0 cuando no hay descuento: así no consumen ninguno de los 16 parámetros con unión que admite la API. `unitPrice` es el precio antes del descuento de la línea y `amount` su importe NETO, después de ese descuento, porque la conciliación (BR-BPP-SUPPLIER-DOCUMENT-027 y BR-BPP-SUPPLIER-DOCUMENT-033) suma `amount` contra el subtotal. La definición de línea idéntica de `printedCount` (BR-BPP-SUPPLIER-DOCUMENT-036) incluye los dos campos nuevos. La posición guarda `unitPrice` y `subtotal` brutos (antes del descuento de la línea y sin impuesto), `discountAmount` con el descuento impreso, `discountPercent` con el porcentaje impreso (si no se imprime ninguno, 0) y `positionTotal` neto, con el mismo significado de siempre. Cuando la factura no imprime el precio unitario de una línea que no se convierte, `unitPrice` es su bruto (`subtotal`) dividido por la cantidad (1 si falta), redondeado a céntimos, en lugar de 0: la revisión edita el precio y recalcula la línea desde él (BR-BPP-PURCHASE-INVOICE-HEADER-084), así que `cantidad x unitPrice` puede diferir del `subtotal` en el redondeo; un precio impreso, también 0, se conserva. Una línea con el impuesto incluido que se convierte a neto (BR-BPP-SUPPLIER-DOCUMENT-033) escala su importe bruto con el mismo factor que su neto (neto convertido / importe impreso): `subtotal` = bruto impreso x ese factor, `discountAmount` = `subtotal` − `positionTotal` y `unitPrice` = `subtotal` / cantidad, de modo que `subtotal` − `discountAmount` = `positionTotal`; sin descuento da exactamente lo de la regla 033. Un `ocrData` guardado con `step-one-v11` no trae los campos nuevos: se leen como 0 en el paso 2. El descuento o la comisión global (una línea negativa) y el anticipo deducido no cambian: `discountAmount` y `discountPercent` valen 0 en su posición. Versión del prompt: `step-one-v12` (BR-BPP-PURCHASE-INVOICE-HEADER-069). El `subtotal` que lee el modelo es la base imponible tras el descuento, la comisión o el anticipo, y el `total` lo que la factura cobra. Una factura con una comisión cuyo resumen de impuestos impreso la ignora no cuadra con sus líneas: salta la comprobación de duda (BR-BPP-SUPPLIER-DOCUMENT-027) y va al paso 2.

### Casos exhaustivos

| # | Factura | Resultado |
| - | ------- | --------- |
| 1 | Comisión global «Agency commission» de −29 con IVA 10 % | Una posición con la descripción impresa, `quantity` 1, `unitPrice` −29, `subtotal` −29 y un impuesto del 10 %; la cabecera no tiene descuento |
| 2 | Líneas con el impuesto incluido, 290 y −29 (total 261, subtotal 237,27) | La conversión a neto incluye la línea negativa: `positionTotal` 263,63 y −26,36, que suman el subtotal |
| 3 | La línea negativa y las demás posiciones | `discountPercent` y `discountAmount` a 0 en todas: no hay trato especial |
| 4 | LIN-405152/26, columnas «Importe \| Base C. \| Desc./Comisión \| Total»: 82,24 \| 150,02 \| 15,00 \| 67,24 | `quantity` 1, `unitPrice` 82,24, `subtotal` 82,24, `discountAmount` 15,00, `discountPercent` 0 y `positionTotal` 67,24; «Base C.» es la base de la comisión y no es el precio |
| 4a | La misma factura, una línea 525,40 sin comisión | `unitPrice` y `subtotal` 525,40, `discountAmount` 0, `discountPercent` 0, `positionTotal` 525,40 |
| 4b | Una línea de cantidad 2 a 50,00 con un 10 % de descuento impreso y sin importe de descuento (importe 90,00) | El modelo rellena `discountPercent` 10 y calcula `discountAmount` 10,00 (100,00 − 90,00); la posición guarda `subtotal` 100,00, `discountAmount` 10,00, `discountPercent` 10, `positionTotal` 90,00. Sin porcentaje impreso, `discountPercent` es 0 |
| 4c | Una línea con el impuesto incluido: 2 x 55,00 = 110,00, descuento 22,00, importe 88,00 al 10 %, neto convertido 80,00 | `positionTotal` 80,00, `subtotal` 100,00, `discountAmount` 20,00 y `unitPrice` 50,00; `subtotal` − `discountAmount` = `positionTotal` |
| 4d | Una línea con descuento, no convertida, cuya cantidad o precio unitario faltan (la convertida sigue el caso 4c) | `subtotal` = importe + descuento (el bruto); `quantity` 1 si falta la cantidad; `unitPrice` conserva el precio impreso; si es el precio el que falta, es `subtotal` / cantidad (caso 4g) |
| 4g | Una línea no convertida sin precio unitario impreso: cantidad 3 e importe 10,00; o sin cantidad ni precio e importe 87,00 | `unitPrice` 3,33 con `subtotal` 10,00; `quantity` 1 y `unitPrice` 87,00. Un precio impreso de 0 se conserva, y una línea sin importe guarda `unitPrice` 0 |
| 4e | `ocrData` guardado con `step-one-v11` (líneas sin `discountAmount` ni `discountPercent`) en la revisión de dudas | Se leen como 0: la ausencia no anula las cifras impresas, y la conversión repetida no pierde ni inventa descuento |
| 4f | La revisión de dudas repite la conversión de una línea con descuento | La posición conserva el `unitPrice` y el `subtotal` brutos y el `discountAmount`: no se reinician al neto |
| 5 | Un anticipo o depósito ya facturado y deducido (Euroforum 105/26: «PAGO FACTURA DEPOSITO D24/26», 10 %, −16.625 €) | Una posición con la descripción impresa, `quantity` 1, `unitPrice` y `positionTotal` negativos y su impuesto; entra en la conciliación de líneas como cualquier otra, de modo que las líneas cuadran con la base impresa |
| 6 | Un abono con líneas negativas | Líneas normales; ninguna se trata como descuento |
| 7 | Comisión cuyo resumen de impuestos impreso la ignora | `TOTALS_MISMATCH`: documento `DOUBTFUL`, con el paso 2 como revisión |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — el prompt del paso 1 (`step-one-v12`): cuadrar una línea con sus columnas, `discountAmount`, `discountPercent`, `amount` neto y la línea idéntica con los dos campos; la comisión y el anticipo deducido siguen siendo una línea negativa
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts` — el esquema de la respuesta: `discountAmount` y `discountPercent` no anulables en cada línea
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.ts` — pasa los dos campos (ausente o nulo = 0) y los repite al expandir `printedCount`
- `backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts` — `BusinessPartnerPortalInvoiceOcrLine` con los dos campos
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.ts` — `unitPrice` y `subtotal` brutos, `discountAmount`, `discountPercent` y `positionTotal` neto; el precio unitario que falta en una línea no convertida es el bruto / cantidad; la línea convertida escala el bruto con el factor del neto
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — la posición guarda `discountAmount` y `discountPercent` de las columnas
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.ts` — lee los campos (ausentes = 0) de un `ocrData` guardado
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.ts` — la conversión repetida devuelve y escribe `discountAmount` y `discountPercent`

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks every line for a non-nullable discountAmount and discountPercent (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'teaches the model to reconcile one line with its columns to find price, discount and calculation base (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'includes both discount fields in the identical-line definition (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'names no vendor column and carries no figure of a real invoice (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'rounds the discount amount and percentage the model computed to the scale of their columns'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'tells the model to fill discountPercent and compute discountAmount from a printed percentage (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'asks for a global commission or discount as a negative line with its own tax'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'pins the prompt version recorded in every reading'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'keeps the union-typed parameters of the schema within the limit of the API'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'passes discountAmount and discountPercent to the OCR line'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'reads an absent or null discount as 0'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'expands a printed line with its discount into equal lines that all keep it'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-map-step-one-answer.function.spec.ts:'carries the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'rejects a discount that is not a number'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'keeps the gross price and the printed commission on a line left as read'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'keeps the printed percentage beside the discount amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'adds the discount back to the printed amount when the line has no quantity or unit price'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'scales the gross of a converted line with the same factor as its net (option A)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'stores the net everywhere and no discount when a converted line prints a 0 amount'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'a line with a printed discount (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'reads a line without discount fields (stored step-one-v11 answer) as having none'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'stores the net amount in all three columns of a converted line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'positions' > 'stores the gross price, the printed commission and the net total of a discounted line (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'positions' > 'stores the printed percentage of a discounted line (BR-BPP-SUPPLIER-DOCUMENT-039)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'a global commission or discount (BR-BPP-SUPPLIER-DOCUMENT-030)' > 'gives the commission no special treatment: no discount on the header or on the position'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'carries discountAmount and discountPercent of each line'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'reads a stored step-one-v11 answer, which has no such fields, as a 0 discount and not as null'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-read-printed-invoice-figures.function.spec.ts:'the discount printed on a line (BR-BPP-SUPPLIER-DOCUMENT-039)' > 'returns null when a discount is not a number'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'the set holds' > 'repeats the conversion of a discounted line without resetting its gross price and discount'`

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'falls back to the printed amount and derives the unit price from it when the line has no quantity or unit price (BR-BPP-SUPPLIER-DOCUMENT-041)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'divides the printed amount by the printed quantity when only the unit price is missing, at 4 decimals (BR-BPP-SUPPLIER-DOCUMENT-041)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'keeps a printed unit price of 0 as read (BR-BPP-SUPPLIER-DOCUMENT-041)'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-043** — extiende esta regla: `unitPrice` y las columnas de la línea se guardan a 4 decimales y no a céntimos (casos 2 y 4g).
- **BR-BPP-SUPPLIER-DOCUMENT-039** — derogada por esta regla: misma redacción, salvo el precio unitario de una línea no convertida que no lo imprime, que ya no queda a 0 (casos 4d y 4g).
- **BR-BPP-PURCHASE-INVOICE-HEADER-084** — la revisión recalcula la línea desde cantidad, precio unitario y descuento; por eso el precio no puede quedar a 0.
- **BR-BPP-SUPPLIER-DOCUMENT-033** — extendida: las columnas de una línea convertida a neto con descuento (caso 4c); sin descuento, la regla 033 no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-036** — la línea idéntica de `printedCount` incluye `discountAmount` y `discountPercent`.
- **BR-BPP-SUPPLIER-DOCUMENT-038** — el anticipo deducido o informativo no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-027** — la conciliación de líneas suma el importe neto de cada línea.
- **BR-BPP-PURCHASE-INVOICE-HEADER-074** — las sumas de la validación de impuestos no tienen término de descuento de cabecera.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión suma las líneas tal como están.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — el cambio del prompt sube su versión a `step-one-v12`.


## BR-BPP-SUPPLIER-DOCUMENT-042 — Extiende BR-BPP-SUPPLIER-DOCUMENT-033 y BR-BPP-PURCHASE-INVOICE-HEADER-080: cada impuesto de línea con porcentaje se guarda con su cuota (`positionTotal` × porcentaje / 100, a céntimos), también cuando el paso 2 cambia el porcentaje o el importe de la línea; una fila del desglose que el OCR lee sin porcentaje ni cuota no se guarda

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-442 (el paso 1 guardaba el impuesto de línea solo con porcentaje, y el envío al BTP convertía la cuota nula en 0, de modo que el total de línea igualaba el neto; la fila «Non Hotel Sup -626,80» de la factura Barceló 4000079792 se guardaba en el desglose pese a no sumar al total: 3.859,20 + 2.838,00 = 6.697,20); extiende BR-BPP-SUPPLIER-DOCUMENT-033 y BR-BPP-PURCHASE-INVOICE-HEADER-080 |
| Trigger en | business-partner-portal/supplier-document (job de extracción, pasos 1 y 2) |
| Efecto en  | business-partner-portal/purchase-invoice-position-tax (`amount`), purchase-invoice-tax-breakdown (filas), purchase-invoice-header (`extractedData.positions[].taxes`, `extractedData.taxBreakdowns`) |

### Enunciado

(1) El paso 1 y el paso 2 escriben en cada impuesto de línea que tiene porcentaje su cuota: `positionTotal` neto de la línea × porcentaje / 100, con el porcentaje redondeado antes a céntimos y la cuota redondeada a céntimos, la misma fórmula que la derivación de la revisión (BR-BPP-PURCHASE-INVOICE-HEADER-018). El paso 1 la calcula con el `positionTotal` ya conciliado y con descuento aplicado (BR-BPP-SUPPLIER-DOCUMENT-033 y BR-BPP-SUPPLIER-DOCUMENT-041), tanto con el porcentaje leído de la línea como con el deducido (BR-BPP-SUPPLIER-DOCUMENT-016); una línea negativa (descuento o anticipo) da una cuota negativa. El paso 2 deja la fila con la cuota calculada con el `positionTotal` y el porcentaje resultantes: si cambia el porcentaje (fila nueva o existente), si cambia el importe de la línea aunque el porcentaje no cambie (la fila existente se actualiza, no queda con una cuota vieja) o si cambian los dos; lo mismo vale cuando el `positionTotal` lo reemplaza la lectura genérica de campos (sin corrección de impuestos, o junto a una corrección solo de porcentaje): el importe final es el de la corrección de impuestos, si la hay, y si no el de la lectura; una línea sin fila de impuesto no recibe fila; si el porcentaje pasa a `null`, la fila se borra como antes. `extractedData.positions[].taxes` lleva la misma cuota que la fila, en los dos pasos. (2) Una fila del desglose de impuestos que el OCR lee sin porcentaje ni cuota, con o sin base, no se guarda en `purchase_invoice_tax_breakdown` ni en `extractedData.taxBreakdowns`; la decisión se toma después de la deducción del porcentaje (BR-BPP-SUPPLIER-DOCUMENT-016), así que una fila que la deducción completa se conserva. Una fila con porcentaje y sin cuota, o con cuota y sin porcentaje, se conserva. El `ocrData` (OCR crudo) conserva todas las filas leídas.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Paso 1, línea neta de 20,00 al 21 % | Impuesto de línea con porcentaje 21 y cuota 4,20; la misma en `extractedData` |
| 2 | Paso 1, línea con el impuesto incluido convertida a neto (110 → 100,00 al 10 %) | Cuota 10,00, calculada con el `positionTotal` convertido |
| 3 | Paso 1, línea negativa (comisión −26,36 al 10 %) | Cuota −2,64 |
| 4 | Paso 1, línea sin porcentaje leído y porcentaje deducido del desglose (016) | La fila lleva el porcentaje deducido y su cuota |
| 5 | Paso 1, línea de 5,00 al 0 % | Fila con porcentaje 0 y cuota 0,00 |
| 6 | Paso 1, línea sin porcentaje y sin deducción | Sin impuesto de línea, como antes |
| 7 | Paso 2 cambia el porcentaje y el importe de la línea no cambia (10 % → 21 % sobre 100,00) | La fila queda con porcentaje 21 y cuota 21,00; `extractedData` igual |
| 8 | Paso 2 cambia el importe de la línea y el porcentaje no (27,27 al 10 %) | La fila existente conserva el porcentaje y su cuota pasa a 2,73; no queda la cuota vieja |
| 9 | Paso 2 cambia los dos (10 % → 22 % y 100,00) | Cuota 22,00 |
| 10 | Paso 2 crea la fila de una línea que no tenía impuesto | Fila nueva con porcentaje y cuota |
| 11 | Paso 2 quita el impuesto de la línea (`to` nulo) | Las filas se borran; `extractedData` queda sin impuestos en esa línea |
| 12 | Fila del desglose sin porcentaje ni cuota y con base («Non Hotel Sup −626,80», Barceló 4000079792) | No se guarda en el desglose ni en `extractedData.taxBreakdowns`; el `ocrData` la conserva |
| 13 | Fila del desglose sin porcentaje, sin cuota y sin base | No se guarda |
| 14 | Fila con porcentaje y sin cuota, o con cuota y sin porcentaje | Se guarda |
| 15 | Fila sin porcentaje y con cuota cuyo porcentaje deduce la regla 016 | Se guarda con el porcentaje deducido |
| 16 | Paso 2: la lectura de campos reemplaza el `positionTotal` de una línea con impuesto del 10 % (a 27,27) y no hay corrección de impuestos | La fila existente conserva el porcentaje y su cuota pasa a 2,73; `extractedData.positions[].taxes` igual |
| 17 | Paso 2: la lectura de campos reemplaza el `positionTotal` (a 200,00) y una corrección de solo porcentaje lo pasa del 10 % al 22 % | Cuota 44,00, calculada con el importe reemplazado y no con el guardado |
| 18 | Paso 2: la lectura de campos reemplaza el `positionTotal` de una línea sin impuesto | No se crea fila |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.ts` — la fórmula de la cuota, compartida por el paso 1 y el paso 2
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts` — paso 1: la cuota de cada impuesto de línea (filas y `extractedData`) y el descarte de las filas del desglose sin porcentaje ni cuota
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.ts` — paso 2: calcula `taxAmount` con el `positionTotal` y el porcentaje resultantes de cada posición cambiada
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-line-tax.types.ts` — `taxAmount` en la escritura de la línea
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts` — pasa `taxAmount` al escritor
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-settle-line-tax-amounts.function.ts` — paso 2: ajusta la cuota de las líneas cuyo `positionTotal` reemplazó la lectura de campos
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.ts` — escribe la cuota al crear o actualizar la fila, y la actualiza cuando solo cambia el importe de la línea
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.ts` — la instantánea del paso 2 lleva la misma cuota
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-values.types.ts` — `amount` en los impuestos de línea de la instantánea

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.spec.ts:'computes the position total x percentage / 100, rounded to cents'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'positions' > 'writes the tax amount of a line with a rate: net total x rate / 100, rounded to cents (BR-BPP-SUPPLIER-DOCUMENT-042)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'positions' > 'writes a negative tax amount for a negative line (discount or advance)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'tax breakdown' > 'drops a row read with neither rate nor tax amount, with or without a base, from the rows and the snapshot'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'tax breakdown' > 'keeps a row with a rate and no tax amount, and a row with a tax amount and no rate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'tax breakdown' > 'does not touch the raw OCR result: the dropped row stays in it'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'carries the amount of the tax row when only the percentage changes: the stored total x the new rate'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-writer.service.spec.ts:'updates the amount of the existing tax row when only the line amount changes, leaving its percentage and taxId alone'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'updates the amount of the snapshot tax when only the line amount changed, keeping its percentage'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-record-extraction-step-two.function.spec.ts:'updates the amount of the snapshot tax of a position whose total the field read replaced, with no line tax change'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-settle-line-tax-amounts.function.spec.ts:'computes the amount of a tax-only correction from the replaced total, not the stored one'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts:'updates the tax amount of the row and of the snapshot when the field read replaces the line total and no correction applies (BR-BPP-SUPPLIER-DOCUMENT-042)'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-043** — extiende esta regla: la cuota de línea se calcula a 4 decimales y no a céntimos.
- **BR-BPP-SUPPLIER-DOCUMENT-033** — extendida: la línea con el impuesto incluido convertida a neto alimenta la cuota con su `positionTotal` neto.
- **BR-BPP-PURCHASE-INVOICE-HEADER-080** — extendida: la corrección de impuestos de línea del paso 2 deja la cuota de la fila calculada.
- **BR-BPP-SUPPLIER-DOCUMENT-016** — el porcentaje deducido también lleva cuota, y el descarte de filas vacías del desglose se decide tras la deducción.
- **BR-BPP-PURCHASE-INVOICE-HEADER-018** — la derivación de la revisión usa la misma fórmula de cuota.
- **BR-BPP-PURCHASE-INVOICE-HEADER-078** — relacionada: el desglose que se guarda alimenta las comprobaciones del total.

---

## BR-BPP-SUPPLIER-DOCUMENT-043 — Extiende BR-BPP-SUPPLIER-DOCUMENT-033, BR-BPP-SUPPLIER-DOCUMENT-035, BR-BPP-SUPPLIER-DOCUMENT-041 y BR-BPP-SUPPLIER-DOCUMENT-042: los valores de línea (`unitPrice`, `subtotal`, `discountAmount`, `positionTotal` y la cuota del impuesto de línea) son datos de cálculo a 4 decimales; el neto de una línea con impuesto incluido es importe / (1 + porcentaje / 100) a 4 decimales, o a céntimos solo en el tipo cuya base impresa en el desglose prueba que el proveedor redondea cada línea a céntimos, y la conversión proporcional importe × subtotal / total va a 4 decimales; ningún resto de redondeo se mueve a la línea mayor; la cuota de línea es `positionTotal` × porcentaje / 100 a 4 decimales; el redondeo a céntimos de la suma ocurre una sola vez

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-444 (en la factura Barceló 4000079792, id 77c5e7e0-5e40-4bfa-a7e6-a790b91caed8, la suma de las cuotas de línea de cada tipo difería en céntimos de la cuota del desglose: 10 % sumaba 350,85 frente a 350,84 y 21 % 492,56 frente a 492,55, porque cada línea se redondeaba a céntimos por separado y el resto del redondeo se añadía a la línea mayor); extiende BR-BPP-SUPPLIER-DOCUMENT-033, BR-BPP-SUPPLIER-DOCUMENT-035, BR-BPP-SUPPLIER-DOCUMENT-041 y BR-BPP-SUPPLIER-DOCUMENT-042 |
| Trigger en | business-partner-portal/supplier-document (job de extracción, pasos 1 y 2) |
| Efecto en  | business-partner-portal/purchase-invoice-position (`unitPrice`, `subtotal`, `discountAmount`, `positionTotal`), purchase-invoice-position-tax (`amount`), purchase-invoice-header (`extractedData.positions`); las cifras de la cabecera y del desglose no cambian de escala |

### Enunciado

(1) Los valores de una línea de factura son datos de cálculo y se guardan con 4 decimales (columnas `numeric(12,4)`): `unitPrice`, `subtotal`, `discountAmount`, `positionTotal` y la `amount` de cada impuesto de línea; `discountPercent` sigue a 2 decimales y `quantity` a 4. Las cifras de la cabecera (`subtotal`, `taxAmount`, `totalAmount`) y las filas del desglose (`base`, `amount`) siguen tal como se leen, a 2 decimales: el redondeo a céntimos ocurre una sola vez, cuando se suman las líneas. Esto sustituye el redondeo a céntimos de cada línea que describían BR-BPP-SUPPLIER-DOCUMENT-033 y BR-BPP-SUPPLIER-DOCUMENT-042.

(2) Paso 1, conciliación de las líneas con los totales leídos (la de BR-BPP-SUPPLIER-DOCUMENT-033): el neto de una línea con porcentaje y el impuesto incluido es `importe / (1 + porcentaje / 100)`, redondeado a 4 decimales por defecto y a céntimos solo en el tipo cuya base impresa prueba ese método ((2 bis)); el de una conversión proporcional es `importe × subtotal / total`, siempre a 4 decimales. Ya no se mueve ningún resto de redondeo a la línea convertida mayor: la suma de las líneas queda como salga y quien la lee la redondea a céntimos una vez. La decisión entre la vía 2 y la vía 3 no cambia: el resto entre el subtotal leído y la suma de las líneas, redondeado a céntimos, debe quedar dentro de la tolerancia más medio céntimo por línea convertida; si no, nada se convierte (vía 3). La vía 2a (las líneas sin porcentaje se prueban primero como exentas) y la 2b (proporcional) se eligen como antes.

(2 bis) Método de redondeo por tipo. Los proveedores redondean de dos maneras: unos calculan con toda la precisión y redondean por tipo (Barceló), otros redondean el neto de cada línea a céntimos y suman esos céntimos (Malpensa Gestioni). Para las líneas convertidas con un porcentaje, la base imponible que imprime el desglose para ese porcentaje (suma de las filas `TAX` con ese porcentaje y base leída) prueba cuál es: se calcula la suma de los netos a 4 decimales y la de los netos redondeados a céntimos, cada una redondeada una vez a céntimos. Si solo la de céntimos iguala exactamente la base impresa, cada línea de ese porcentaje guarda su neto redondeado a céntimos (como valor de 4 decimales, por ejemplo 79,0900); en cualquier otro caso (solo coincide la de 4 decimales, coinciden las dos, no coincide ninguna, o el desglose no imprime base para ese porcentaje) los netos van a 4 decimales. Cada porcentaje elige por su cuenta. La conversión proporcional (líneas sin porcentaje) va siempre a 4 decimales. La decisión entre la vía 2 y la vía 3 se toma con las sumas del método elegido y no cambia.

(3) Las columnas de la línea (`businessPartnerPortalLineAmountColumns`) guardan a 4 decimales: una línea leída tal cual conserva lo impreso (cantidad × precio unitario, o el importe más su descuento) y un precio unitario ausente es el bruto dividido por la cantidad; una línea convertida guarda el neto en `positionTotal`, el bruto escalado con el mismo factor de la conversión (`neto convertido / importe impreso`) en `subtotal` y `discountAmount = subtotal − positionTotal`, todo a 4 decimales.

(4) La cuota de un impuesto de línea es `positionTotal × redondear(porcentaje, 2) / 100`, redondeada a 4 decimales: la misma fórmula que la derivación de la revisión (BR-BPP-PURCHASE-INVOICE-HEADER-085). Sustituye al «a céntimos» de BR-BPP-SUPPLIER-DOCUMENT-042; el resto de aquella regla no cambia: el paso 1 y el paso 2 escriben y recalculan la cuota en los mismos casos.

(5) Paso 2: las comparaciones de importes de línea se hacen a 4 decimales: una línea cuyo neto guardado ya es el de la conversión repetida no cambia, y el cambio de `positionTotal`, o su corrección por una persona, se detecta a 4 decimales. La base que se compara con el total impreso (condición 5 de BR-BPP-PURCHASE-INVOICE-HEADER-080) es la suma de los valores de línea a 4 decimales redondeada a céntimos una vez.

(6) Extiende BR-BPP-SUPPLIER-DOCUMENT-035: en la vía 2a (líneas sin porcentaje probadas como exentas) el resto del redondeo ya no va a la línea convertida mayor; el neto de cada línea convertida con porcentaje (el alojamiento) es el del método que prueba la base impresa de su tipo ((2 bis)) y las líneas exentas quedan como se leyeron. Extiende BR-BPP-SUPPLIER-DOCUMENT-041: `unitPrice` y las columnas de la línea se guardan a 4 decimales y no a céntimos; el invariante `subtotal − discountAmount = positionTotal` se conserva.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Paso 1, línea 990,00 con el 21 % incluido (Barceló 4000079792) | `positionTotal`, `subtotal` y `unitPrice` 818,1818 (no 818,18); cuota de línea 171,8182 |
| 2 | Paso 1, línea negativa −198,00 con el 21 % incluido | `positionTotal` −163,6364; cuota −34,3636 |
| 3 | Barceló, las líneas al 21 % | Suman 2345,4546, que redondeado una vez es 2345,45, la base del desglose; las dos líneas iguales de 990 valen lo mismo y ninguna recibe un resto |
| 4 | Barceló, las cuotas de las líneas al 21 % | Suman 492,5455, que redondeado una vez es 492,55, la cuota del desglose (antes sumaban 492,56) |
| 5 | Barceló, las líneas y las cuotas al 10 % | Bases que suman 3508,36 y cuotas que suman 350,84, las del desglose (antes sumaban 350,85) |
| 6 | Paso 1, ninguna línea con porcentaje y las líneas suman el total (vía 2b) | `positionTotal` = importe × subtotal / total a 4 decimales; no se mueve ningún resto, ni positivo ni negativo, a la línea mayor |
| 7 | Paso 1, unas líneas con porcentaje y otras sin él (vía 2a) | Las que tienen porcentaje se convierten (a 4 decimales, o a céntimos si su base impresa lo prueba) y las demás quedan como se leyeron; el resto entre su suma y el subtotal no se reparte |
| 8 | Malpensa Gestioni (d1a0c566): 58 líneas de 87,00 y 42 de 27,00 al 10 % (base impresa 5618,32), 58 líneas exentas de 2,00, 4 de 87,00 y una de 0, subtotal 6082,32, total 6644,00 | Vía 2a con el método de céntimos (solo la suma de netos en céntimos iguala la base impresa): las líneas al 10 % valen 79,09 y 24,55, las exentas quedan como se leyeron y las líneas suman 6082,32, el subtotal impreso, sin `LINES_VS_SUBTOTAL` y con la condición 5 del paso 2 cumplida |
| 9 | Las líneas suman el total, pero el resto supera la tolerancia más medio céntimo por línea convertida (líneas 110 y 110 al 21 % con subtotal 200 y total 220: resto 18,18) | Vía 3, como en BR-BPP-SUPPLIER-DOCUMENT-033: `positionTotal` tal como se leyó, sin traza; la revisión avisa con `LINES_VS_SUBTOTAL` |
| 10 | Línea convertida con descuento impreso | `subtotal` = bruto impreso × neto / importe impreso, `discountAmount` = `subtotal` − `positionTotal`, los dos a 4 decimales; `discountPercent` a 2 |
| 11 | Línea sin conversión con descuento impreso en importe | `discountAmount` a 4 decimales y `discountPercent` a 2 |
| 12 | Línea sin precio unitario impreso | `unitPrice` = bruto / cantidad a 4 decimales |
| 13 | Impuesto de línea con porcentaje 10,006 sobre 1000,00 | El porcentaje se redondea a 2 decimales antes (10,01): cuota 100,10 |
| 14 | Línea con el 21 % sobre 10,05 | Cuota 2,1105, no 2,11 |
| 15 | Paso 2 repite la conversión de una línea cuyo neto guardado ya es el de la conversión a 4 decimales | La línea no cambia: no se propone ni se escribe nada por una diferencia de céntimos de redondeo |
| 16 | Paso 2, condición 5 con la base de las líneas a 4 decimales | La base es la suma de las líneas redondeada a céntimos una vez y se compara con el total impreso como en BR-BPP-PURCHASE-INVOICE-HEADER-080 |
| 17 | Cabecera y desglose leídos del documento (subtotal 5853,81, base 2345,45) | Se guardan tal como se leyeron, a 2 decimales; no se recalculan desde las líneas |
| 18 | Barceló con la base impresa del 21 % (2345,45) | La suma a 4 decimales redondeada da 2345,45 y la de céntimos 2345,44: solo coincide la de 4 decimales y los netos quedan a 4 decimales (818,1818) |
| 19 | Las mismas líneas de Malpensa sin fila de desglose con base para el 10 % | Sin base impresa no hay prueba: los netos van a 4 decimales (79,0909 y 24,5455) y las líneas suman 6082,18 |
| 20 | Las dos sumas redondeadas coinciden con la base impresa (líneas de 110 y 220 al 10 %, base 300) | Los netos van a 4 decimales |
| 21 | Ninguna de las dos sumas coincide con la base impresa | Los netos van a 4 decimales |
| 22 | Un tipo prueba céntimos y otro prueba 4 decimales en la misma factura | Cada tipo guarda sus netos con su método |
| 23 | Una fila `WITHHOLDING` repite la base de su tipo | Solo cuentan las filas `TAX` para elegir el método |
| 24 | Líneas sin porcentaje convertidas por proporción | 4 decimales, aunque otro tipo de la factura use céntimos |
| 25 | Caso 2 de BR-BPP-SUPPLIER-DOCUMENT-041: líneas de 290 y −29 con el impuesto incluido, sin base impresa que pruebe céntimos | `positionTotal` 263,6364 y −26,3636 (no 263,63 y −26,36) |
| 26 | Caso 4g de BR-BPP-SUPPLIER-DOCUMENT-041: línea no convertida de cantidad 3 e importe 10,00 sin precio unitario | `unitPrice` 3,3333 (no 3,33) con `subtotal` 10,00 |

### Implementa

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-round-amount.function.ts:5` — `BUSINESS_PARTNER_PORTAL_LINE_AMOUNT_SCALE = 4`, la escala de los valores de línea
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.ts:61` — vías 2a y 2b: netos a 4 decimales (o a céntimos en el tipo que su base impresa prueba, `netScaleOfRates`) y ningún resto movido a la línea mayor; la decisión por la tolerancia más medio céntimo por línea convertida no cambia (el resto se compara en la línea 94)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-choose-converted-net-scale.function.ts:27` — método de redondeo por tipo: céntimos solo si únicamente la suma de netos en céntimos iguala la base impresa del tipo
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.ts:54` — columnas de la línea a 4 decimales, leída tal cual o convertida (`convertedColumns` en la línea 92)
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.ts:15` — cuota de línea a 4 decimales, compartida por el paso 1, el paso 2 y la derivación de la revisión
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:198` — paso 1: escribe en las filas y en `extractedData` los valores de línea a 4 decimales y su cuota
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.ts:96` — paso 2: base de las líneas sumada y redondeada una vez (línea 164) y detección de cambios a 4 decimales (líneas 200-201 y 276-279)
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-settle-line-tax-amounts.function.ts:23` — paso 2: la cuota de las líneas cuyo `positionTotal` reemplazó la lectura de campos, con la fórmula a 4 decimales

### Tests

- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'Barcelo 2026/000031: line values keep 4 decimals and round once per rate (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'stores the net of a line at 4 decimals instead of rounding it to cents'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'Barcelo 2026/000031: line values keep 4 decimals and round once per rate (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'adds the lines of each rate up to the printed base once rounded to cents'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'Barcelo 2026/000031: line values keep 4 decimals and round once per rate (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'adds the line taxes of each rate up to the printed tax once rounded to cents'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'Barcelo 2026/000031: line values keep 4 decimals and round once per rate (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'moves no rounding remainder onto the largest line'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'keeps the net of a converted line at 4 decimals and adds no rounding remainder to it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'converts each amount with the percentage of its line, keeping 4 decimals (BR-BPP-SUPPLIER-DOCUMENT-043)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'moves no rounding remainder onto the largest line: the sum is rounded once by its reader'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'keeps a negative rounding remainder out of the largest line too'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'leaves the remainder of a mixed reading where the roundings put it'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'accepts the footer rounding of several lines beyond the tolerance'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'keeps 4 decimals for a rate whose printed breakdown row has no base: Malpensa lines sum 6082.18'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the rounding method each rate proves (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'rounds each net to cents when only that method adds up to the printed base: sum 6082.32'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the rounding method each rate proves (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'keeps 4 decimals for Barcelo, whose printed bases the 4-decimal nets add up to'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the rounding method each rate proves (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'keeps 4 decimals when both methods add up to the printed base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the rounding method each rate proves (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'chooses the method of each rate on its own'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-reconcile-invoice-line-amounts.function.spec.ts:'the rounding method each rate proves (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'ignores the rows that are not a tax (a withholding repeats the base of its tax)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-choose-converted-net-scale.function.spec.ts:'businessPartnerPortalChooseConvertedNetScale (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'chooses cents when only the per-line cent nets add up to the printed base (Malpensa Gestioni)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-choose-converted-net-scale.function.spec.ts:'businessPartnerPortalChooseConvertedNetScale (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'chooses 4 decimals when only the 4-decimal nets add up to the printed base (Barcelo)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-choose-converted-net-scale.function.spec.ts:'businessPartnerPortalChooseConvertedNetScale (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'keeps 4 decimals when both methods add up to the printed base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-choose-converted-net-scale.function.spec.ts:'businessPartnerPortalChooseConvertedNetScale (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'keeps 4 decimals when neither method adds up to the printed base'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-choose-converted-net-scale.function.spec.ts:'businessPartnerPortalChooseConvertedNetScale (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'keeps 4 decimals when the printed breakdown has no base for the rate'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'Malpensa Gestioni: the supplier rounds each line net to cents (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'stores each net rounded to cents because the printed base proves that method'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts:'Malpensa Gestioni: the supplier rounds each line net to cents (BR-BPP-SUPPLIER-DOCUMENT-043)' > 'adds the lines up to the printed subtotal exactly'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'accepts the cent nets of a supplier that rounds each line: the base sums to the printed 6082.32 (BR-BPP-SUPPLIER-DOCUMENT-043)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.spec.ts:'computes the position total x percentage / 100 at 4 decimals, not in cents'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-line-tax-amount.function.spec.ts:'rounds the percentage to two decimals before applying it, like the review derivation'`
- `backend/src/@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-validate-line-tax-corrections.function.spec.ts:'leaves a line alone when its stored 4-decimal net already equals the repeated conversion (BR-BPP-SUPPLIER-DOCUMENT-043)'`
- `backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-line-amount-columns.function.spec.ts:'divides the printed amount by the printed quantity when only the unit price is missing, at 4 decimals (BR-BPP-SUPPLIER-DOCUMENT-041)'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-035** — extendida: en la vía 2a el resto del redondeo ya no va a la línea convertida mayor; el neto es el del método que prueba la base impresa de su tipo.
- **BR-BPP-SUPPLIER-DOCUMENT-041** — extendida: `unitPrice` y las columnas de la línea van a 4 decimales y no a céntimos (casos 2 y 4g).
- **BR-BPP-SUPPLIER-DOCUMENT-033** — extendida: los casos 19 a 21, 21b y 28 reparten el resto del redondeo a la línea mayor; esa parte ya no rige, los netos van a 4 decimales y no se mueve ningún resto. La decisión entre vías no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-042** — extendida: la cuota de línea deja de redondearse a céntimos y se calcula a 4 decimales.
- **BR-BPP-PURCHASE-INVOICE-HEADER-085** — la revisión aplica la misma escala a los valores de línea y suma el subtotal y el desglose con un solo redondeo a céntimos.

---

## BR-BPP-SUPPLIER-DOCUMENT-044 — Extiende BR-BPP-SUPPLIER-DOCUMENT-038: cuando la factura imprime varias bases, el prompt de sistema del paso 1 hace decidir a la última, la de los totales tras todas las operaciones; una deducción que solo esa base refleja es un anticipo ya facturado, y por tanto una línea, si un total impreso anterior menos los importes deducidos da el total final, comparando importes con impuesto con importes con impuesto y sin impuesto con sin impuesto; el importe a pagar o saldo pendiente no es el total final de la factura

| Campo      | Valor |
| ---------- | ----- |
| Estado     | `active` |
| Severidad  | `blocking` |
| Origen     | Backlog T-471 (factura 6000022451 de Barceló, B07548696: el resumen de impuestos imprime una base de 2.700 que no deduce los depósitos y los totales una base de 702 que sí; el paso 1 tomaba 2.700, dejaba los depósitos fuera y la factura iba a revisión) |
| Trigger en | business-partner-portal/supplier-document (paso 1 de la extracción) |
| Efecto en  | business-partner-portal/supplier-document (las líneas de la lectura), purchase-invoice-header (comprobación de las líneas contra el subtotal) |

### Enunciado

La regla BR-BPP-SUPPLIER-DOCUMENT-038 decide si un anticipo, un depósito o un pago es una línea mirando la base imponible impresa. Una factura puede imprimir dos bases: la del resumen de impuestos, que no descuenta los depósitos, y más abajo la de los totales, que sí los descuenta. Con la regla 038 sola el modelo tomaba la primera, dejaba los depósitos fuera y la factura acababa en revisión. Por eso el prompt de sistema del paso 1 fija dos criterios. Primero: cuando la factura imprime varias bases, la ÚLTIMA pesa más, la de los totales tras todas las operaciones, y no un resumen de impuestos o un «SUBTOTAL» anteriores que no la deducen. Segundo: los importes deducidos son anticipos ya facturados, y por tanto líneas, si un total impreso anterior menos esos importes da el total final, comparando importes con impuesto con importes con impuesto e importes sin impuesto con importes sin impuesto, nunca unos con otros. El importe a pagar o saldo pendiente no es el total final de la factura: una entrada que solo aparece en un bloque de pagos o que solo resta el importe a pagar no es una línea, aunque el total impreso menos esa entrada dé el importe a pagar. Un descuento o una comisión global siguen siendo siempre una línea. La regla 038 sigue vigente y esta la extiende: con una sola base impresa nada cambia. Cada cambio del prompt sube la versión (BR-BPP-PURCHASE-INVOICE-HEADER-069): `step-one-v14`.

### Casos exhaustivos

| # | Lo que imprime la factura | Resultado |
| - | ------------------------- | --------- |
| 1 | Barceló 6000022451: resumen de impuestos con base 2.700 que no deduce los depósitos; más abajo «Total amounts» con base 702 que sí; depósitos de 594 y 1.603,80 (con impuesto incluido; −1.998 sin impuesto, −2.197,80 con impuesto); total impreso anterior 2.970 con impuesto y total final 772,20 | Son líneas negativas: la última base los refleja y 2.970 − 2.197,80 = 772,20, comparando con impuesto con importes con impuesto |
| 2 | ASTORIA 450349: «Depósito Recibo» −1.632; base 1.978 al 10 %, total 2.175,80; solo aparece en «TOTAL PAGOS 1.632 → A PAGAR 543,80» | No es una línea: el importe a pagar no es el total final, así que 2.175,80 − 1.632 = 543,80 no lo convierte en línea |
| 3 | Euroforum 105/26: «PAGO FACTURA DEPOSITO D24/26» −16.625 al 10 %; la base impresa 15.365 lo descuenta; «SUBTOTAL» 32.340 impreso antes de la deducción | Es una línea negativa: la base 15.365 lo refleja y el «SUBTOTAL» no es la base |
| 4 | Factura con una sola base impresa que refleja el anticipo, o que no lo refleja | Sin cambio respecto a BR-BPP-SUPPLIER-DOCUMENT-038: línea negativa si la base lo refleja, informativo si no |
| 5 | Un total anterior con impuesto al que se le restan importes sin impuesto (o al revés) para llegar al total final | La comparación no es válida: no prueba que sean anticipos ya facturados, y no son una línea por esa vía |
| 6 | Una comisión o un descuento global, sea cual sea la base impresa | Sigue siendo una línea negativa, como en BR-BPP-SUPPLIER-DOCUMENT-038 |

### Implementa

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts` — la instrucción de la última base impresa, de la comprobación con el total anterior y del importe a pagar en el prompt de sistema, y la versión `step-one-v14`
- `backend/src/@app/business-partner-portal/anthropic/shared/types/business-partner-portal-anthropic-step-one-answer.types.ts` — las descripciones de `subtotal` y de `amount` del esquema (la última base impresa), que también se envían al modelo

### Tests

- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'the last printed base and the amount to pay decide an advance or deposit (BR-BPP-SUPPLIER-DOCUMENT-044)' > 'gives the last printed base the most weight when the invoice prints several'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'the last printed base and the amount to pay decide an advance or deposit (BR-BPP-SUPPLIER-DOCUMENT-044)' > 'makes a deducted entry a line when an earlier printed total minus it gives the final total, tax-included with tax-included'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'the last printed base and the amount to pay decide an advance or deposit (BR-BPP-SUPPLIER-DOCUMENT-044)' > 'says the amount to pay or balance due is not the final total'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'the last printed base and the amount to pay decide an advance or deposit (BR-BPP-SUPPLIER-DOCUMENT-044)' > 'leaves out an entry that only the amount to pay subtracts, even when the total minus it equals the amount to pay'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'the last printed base and the amount to pay decide an advance or deposit (BR-BPP-SUPPLIER-DOCUMENT-044)' > 'no longer reads any printed base row as the criterion'`
- `backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts:'pins the prompt version recorded in every reading'`

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-038** — extendida: la base que decide es la última impresa y el importe a pagar no es el total final; el resto de la regla 038 no cambia.
- **BR-BPP-SUPPLIER-DOCUMENT-030** — la deducción que la base imponible descuenta es una línea negativa.
- **BR-BPP-PURCHASE-INVOICE-HEADER-069** — cada cambio del prompt sube su versión.
