---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/supplier-document
last_updated: 2026-09-22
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
  - ocrData de escritura única
  - unidentified document
  - documento sin identificar
paths:
  - backend/src/@app/business-partner-portal/supplier-document/**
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
>   todavía y la deja en `null`. En `PORTAL` queda
>   `null` hasta identificar la sociedad receptora a partir del NIF del
>   cliente en la factura.
> - **Status**: estado actual del documento en el lifecycle.
>   Valores: `PENDING_UPLOAD`, `UPLOADED`, `VALIDATED`, `SENT_FOR_PROCESSING`,
>   `PROCESSING`, `PROCESSED`, `LINKED`, `ERROR`, `REJECTED`.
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
| Estado     | `active`                                                                           |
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
| 9   | find-by-id tenant             | `visibility: 'private'` con `url`     | Firma cableada pero INERTE — ver asunción abajo                                 |
| 10  | detalle en frontend           | url root-relativa (provider local)    | Enlace de descarga con el ORIGEN de la API prefijado (evita resolver contra el origen de la SPA) |
| 11  | detalle en frontend           | url absoluta (p. ej. Azure)           | Enlace de descarga con la url tal cual, sin tocar                               |

### Asunciones a verificar

- **[ASUNCIÓN]**: el handler de lectura tenant
  (`business-partner-portal-find-by-id-supplier-document-tenant.handler.ts:31`) sigue
  siendo un scaffold con `TODO: implement business logic` que devuelve siempre `[]`.
  La firma está inyectada y mapeada sobre el resultado, así que se activa sola en
  cuanto se implemente la query — pero HOY el caso 9 no se ejerce en ejecución. No es
  un hueco de esta regla, sino del módulo tenant.

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.ts:190` — subida admin: `uploadFiles([...], { visibility: 'private' })`
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document-tenant.handler.ts:139` — subida tenant: misma política fija
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:13` — `SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS = 10 * 60 * 1000` (TTL corto)
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:27` — gate: solo firma si `visibility === PRIVATE` **y** hay `url`; en otro caso devuelve el documento intacto
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts:33` — `signedUrl.signReadUrl(file.url, expirationMs)` vía el puerto cross-BC; el error se propaga (fail-closed)
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.handler.ts:48` — lectura admin: firma antes de devolver
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.ts:39-45` — lectura tenant: firma cableada sobre el resultado (inerte, ver asunción)
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-detail.component.ts` — `fileUrl` computed: enlace de descarga; prefija el origen de la API solo si la url es root-relativa

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.spec.ts` — 4 casos: firma una url privada vía el puerto; pasa sin tocar un documento sin `file` (sin invocar el puerto); pasa sin tocar un `file` público (sin invocar el puerto); propaga el error de firma sin devolver url sin firmar.
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.handler.spec.ts` — 4 casos: devuelve `file.url` firmada y nunca la referencia cruda; propaga el error de firma (fail-closed); no intenta firmar si el documento no tiene `file`; lanza `NotFoundException` sin firmar cuando el documento no existe.
- `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.spec.ts` — 1 caso: resuelve con `STORAGE_ACCOUNT_SIGNED_URL` inyectado, preservando el comportamiento del scaffold (array vacío).

### Reglas relacionadas

- **BR-BPP-SUPPLIER-DOCUMENT-001** — mismo agregado; gobierna la transición a `VALIDATED`. Ortogonal: el lifecycle no altera la política de privacidad del archivo.
- **BR-BPP-SUPPLIER-DOCUMENT-002** — mismo agregado; gobierna la recuperación desde `REJECTED`. Ortogonal por el mismo motivo.
- **BR-BPP-SUPPLIER-DOCUMENT-003** — mismo agregado; gobierna el vínculo 1:1 con la factura de compra. Relacionada de refilón: el detalle de la factura muestra el archivo del documento enlazado, y por tanto depende de esta firma por lectura.

---

## BR-BPP-SUPPLIER-DOCUMENT-005 — `ocrData` es la extracción original y es de escritura única

| Campo      | Valor                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                        |
| Severidad  | `blocking`                                                                                      |
| Origen     | retro-documentada                                                                               |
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

