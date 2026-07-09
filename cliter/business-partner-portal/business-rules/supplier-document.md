---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/supplier-document
last_updated: 2026-05-13
keywords:
  - supplier document
  - documento de proveedor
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
paths:
  - backend/src/@app/business-partner-portal/supplier-document/**
  - backend/src/@api/business-partner-portal/supplier-document/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/**
---

# Reglas de Supplier Document

> **Glosario**:
>
> - **Supplier Document**: documento subido por un proveedor (factura, nota,
>   etc.) para procesamiento OCR y registro automático como factura de compra.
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

- `backend/src/@app/business-partner-portal/supplier-document/application/validate/business-partner-portal-validate-supplier-document.handler.ts:14` — constante `VALIDATABLE_STATUSES = [UPLOADED]`
- `backend/src/@app/business-partner-portal/supplier-document/application/validate/business-partner-portal-validate-supplier-document.handler.ts:34-38` — guard `if (!VALIDATABLE_STATUSES.includes(document.status)) throw new BadRequestException(...)`
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts:57` — constante frontend `VALIDATABLE_STATUSES = [UPLOADED]`
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts:109` — condición de visibilidad de la acción `validate` en el grid (`!isTenant() && VALIDATABLE_STATUSES.includes(row.status)`)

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

- `backend/src/@app/business-partner-portal/supplier-document/application/recover/business-partner-portal-recover-supplier-document.handler.ts:14` — constante `RECOVERABLE_STATUSES = [REJECTED]`
- `backend/src/@app/business-partner-portal/supplier-document/application/recover/business-partner-portal-recover-supplier-document.handler.ts:34-38` — guard `if (!RECOVERABLE_STATUSES.includes(document.status)) throw new BadRequestException(...)`
- `backend/src/@app/business-partner-portal/supplier-document/application/recover/business-partner-portal-recover-supplier-document.handler.ts:40-55` — `UpdateSupplierDocumentByIdCommand({ id, status: UPLOADED, rejectionNotes: null })` atómico (un único UPDATE SQL)
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts:59` — constante frontend `RECOVERABLE_STATUSES = [REJECTED]`
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-list.component.ts:125` — condición de visibilidad de la acción `recover` en el grid (`!isTenant() && RECOVERABLE_STATUSES.includes(row.status)`)

### Tests

No existen tests de escenarios para esta regla. Specs scaffolded por Aurora minimalistas (`expect(handler).toBeDefined()`). Verificación del guard hecha por e2e manual durante el ciclo OpenSpec (apply → archive).

---

## BR-BPP-SUPPLIER-DOCUMENT-003 — Los archivos de supplier-document se almacenan siempre como privados y se leen mediante una URL firmada de expiración corta acuñada por lectura (nunca persistida).

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-09-add-storage-account-private-files/proposal.md`                |

### Enunciado

Todo archivo de un `supplier-document` se almacena **siempre como privado** — es
una política **fija** del módulo, sin toggle por-fichero ni configurable en
runtime: ambos handlers de upload (admin y tenant) invocan el port de storage
con `visibility: 'private'`. Lo persistido en la columna `file` (jsonb) es la
referencia **canónica SIN firmar** (`/api/storage-account/file-manager/private/<segmentos>/<filename>`);
**nunca** se guarda una URL firmada. En cada lectura por id, el handler firma
`file.url` mediante el port cross-BC `IStorageAccountSignedUrl` con un TTL corto
(10 minutos), acuñando la firma en el momento de servir. La firma es
**fail-closed**: si el firmado lanza, el error propaga y el documento nunca se
devuelve con la URL sin firmar.

### Casos exhaustivos

| #   | Operación                                     | Resultado                                                                                                   |
| --- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1   | `upload-files` (admin o tenant)               | El archivo se persiste con `visibility: 'private'` y `file.url` = referencia canónica SIN firmar             |
| 2   | `find-by-id` admin, file privado con `url`    | Devuelve el documento con `file.url` firmada (`?exp=&sig=`, TTL 10 min)                                      |
| 3   | `find-by-id`, file público / ausente / sin `url` | Passthrough: el documento se devuelve intacto, sin llamar al port (guard `visibility === 'private'`)       |
| 4   | Error de firma durante la lectura             | Propaga (fail-closed); nunca se devuelve una `url` cruda sin firmar                                          |
| 5   | `find-by-id` **tenant**                       | La firma está cableada pero **inerte** hoy: el `main()` es un scaffold generado (`TODO`, devuelve `[]`); se activará al implementarlo con aislamiento por `@CurrentAccount` (seguimiento fuera de este cambio) |

### Implementa

- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.ts` — `uploadFiles([...], { visibility: 'private' })` (política fija, variante admin)
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document-tenant.handler.ts` — idem, variante tenant
- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.ts` — helper de firma per-read: firma solo si `visibility === 'private'` && `url`, fail-closed, `SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS = 10 min`
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.handler.ts` — firma `file.url` en la lectura admin
- `backend/src/@bridges/storage-account/signed-url/ports/storage-account-signed-url.port.ts` — port `IStorageAccountSignedUrl` (token `STORAGE_ACCOUNT_SIGNED_URL`), productor de la firma
- `frontend/src/app/domains/admin/apps/business-partner-portal/supplier-document/features/supplier-document-detail.component.ts` — enlace de descarga que resuelve la URL firmada contra el origen del API

### Tests

- `backend/src/@app/business-partner-portal/supplier-document/shared/functions/business-partner-portal-sign-supplier-document-file-url.function.spec.ts` — firma privado / passthrough público / passthrough sin file / propagación fail-closed
- `backend/src/@app/business-partner-portal/supplier-document/application/upload-files/business-partner-portal-upload-files-supplier-document.handler.spec.ts` (+ variante `-tenant`) — aserción de que el port recibe `{ visibility: 'private' }`
- `backend/src/@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.handler.spec.ts` — firma en lectura + fail-closed

