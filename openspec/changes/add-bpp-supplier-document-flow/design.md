## Context

Los scaffolds de `supplier-document` (`validate`/`reject`/`recover`/`upload-files`
+ variantes tenant) existen en catalyst como stubs `return true`. La lógica quedó
diferida a este follow-up. `upload-files` depende de capacidad de almacenamiento
de ficheros, ahora provista por el change paralelo `add-storage-account-bc`.

Grounding (verificado):

- **`add-storage-account-bc`** migra el BC `storage-account` (hand-written,
  stateless) y expone el port cross-BC zero-leak
  `IStorageAccountFileManager`/`STORAGE_ACCOUNT_FILE_MANAGER` en
  `@bridges/storage-account/file-manager/`, con superficie mínima
  `uploadFiles`/`deleteFile`. Los DTOs del port son los descriptores del
  dominio de storage (`StorageAccountFileManagerFileUploadedInput`,
  `StorageAccountFileManagerFile`, `StorageAccountFileManagerFileInput`),
  reutilizados verbatim — no hay mapping en el adapter.
- **Catalyst frontend** ya tiene `UploadHttpLink` (uploads GraphQL); NO tiene
  Multer/`FilesInterceptor` en backend, ni las primitivas de UI de subida
  (`ProgressUploaderService`, módulo `file-upload`).
- **Legacy solo implementó** create→UPLOADED (upload), UPLOADED→VALIDATED,
  rechazables→REJECTED, REJECTED→UPLOADED. El pipeline OCR nunca existió.
- `supplier-document.field-schema` ya modela `file` (jsonb), `fileHash`,
  `rejectionNotes`, `purchaseInvoiceHeaderId` (relación a purchase-invoice-header,
  presente) y los campos OCR (inertes).

## Goals / Non-Goals

**Goals:**

- Implementar las 3 transiciones manuales (validate/reject/recover) con sus guards.
- Habilitar `upload-files` por GraphQL `Upload` + el port de storage YA
  existente (`STORAGE_ACCOUNT_FILE_MANAGER`), con su UI.

**Non-Goals:**

- Migrar `storage-account` (servicio, SAS, seeder, port en sí): cubierto por
  `add-storage-account-bc`. Este change solo lo CONSUME.
- Pipeline OCR (`SENT_FOR_PROCESSING → … → LINKED`) y creación de purchase-invoice:
  producto nuevo, change futuro. Campos OCR quedan inertes.
- Multer/REST multipart: el upload va por GraphQL.

## Decisions

### D1 — `supplier-document` consume el port de storage por token (HR-BRIDGES-001)

El handler de `upload-files` inyecta `@Inject(STORAGE_ACCOUNT_FILE_MANAGER)`
tipado `IStorageAccountFileManager` (de `@bridges/storage-account/file-manager/`)
y llama `uploadFiles`/`deleteFile`. NUNCA importa `@app/storage-account`
directamente. El resolver GraphQL resuelve el `Upload` a un stream (mismo
patrón que `storageAccountMapResolverFilesWithStream` en el BC storage) ANTES
de invocar el handler, porque el port espera el shape ya resuelto
(`StorageAccountFileManagerFileUploadedInput`), no el escalar `Upload` sin
resolver. _Alternativa descartada:_ importar `@app/storage-account/*`
directamente — viola HR-BRIDGES-001 (cross-`@app` sin port).

### D2 — Dependencia dura con `add-storage-account-bc`

Este change **no puede aplicarse** antes de que `add-storage-account-bc` esté
mergeado: el token `STORAGE_ACCOUNT_FILE_MANAGER` y el barrel
`@bridges/storage-account/file-manager` deben existir en el árbol. No hay
alternativa — es la dependencia explícita que motivó separar ambos changes.

### D3 — Upload por GraphQL `Upload` (sin Multer)

El resolver de `upload-files` recibe el escalar `Upload` (transporte ya cableado
en el frontend con `UploadHttpLink`), lo resuelve a un stream, y persiste vía el
port. No se añade Multer/`FilesInterceptor`. _Alternativa descartada:_ REST
multipart como el legacy — añade infra (Multer) sin necesidad, ya que el frontend
sube por GraphQL.

### D4 — Frontend: migrar las primitivas de subida

Se traen `ProgressUploaderService` y el módulo `file-upload` (`getFilesUploaded`)
desde `@aurora/components` del legacy, y el `supplier-document-upload-dialog`. Los
botones validate/reject/recover se añaden al listado gateados por permiso.

### D5 — Transiciones: rellenar scaffolds en `#region customizations`; nueva BR-003 para reject

`validate` (BR-001), `recover` (BR-002 atómico) y `reject` se implementan en los
handlers generados, dentro de `#region customizations` (HR-CODEGEN-001). El guard
de `reject` (`REJECTABLE_STATUSES = UPLOADED|VALIDATED|SENT_FOR_PROCESSING|PROCESSING|PROCESSED|ERROR`;
`LINKED`/`PENDING_UPLOAD` no rechazables) se documenta como
**BR-BPP-SUPPLIER-DOCUMENT-003** (hoy sin regla). Tras el archive se refrescan las
citas `### Implementa`/`### Tests` de BR-001/002 a los paths catalyst.

### D6 — Estrategia de test (TDD, tier Complex)

Runner `pnpm --filter aurora-back test`, scope al paquete/fichero. Unit test de
los guards de transición (validate/reject/recover) sobre la lógica del handler
(los handlers `@Auth` no se unit-testean directos por la limitación ts-jest/ESM ya
documentada → guard testeado en el handler + e2e). El handler de `upload-files`
se testea mockeando el PORT directamente (`{ provide: STORAGE_ACCOUNT_FILE_MANAGER,
useValue: { uploadFiles: jest.fn(), deleteFile: jest.fn() } }`), no el servicio
interno de storage. e2e en `backend/test/acceptance/business-partner-portal/`
para las transiciones y el upload por GraphQL. Frontend por build + smoke.
Test-first en la lógica hand-written.

## Risks / Trade-offs

- **Forma del fichero guardado** (`StorageAccountFileManagerFile`) debe encajar en
  la columna `file` (jsonb) de `supplier-document`. _Mitigación:_ es el mismo
  descriptor que expone el port de `add-storage-account-bc`, sin transformación.
- **Scaffolds de upload REST**: el controller REST de `upload-files` no puede
  recibir binarios sin Multer. _Mitigación:_ el transporte soportado es GraphQL;
  el controller REST se deja como stub documentado (o se excluye) — ver Open
  Questions.
- **Regeneración CLI** de los handlers de supplier-document pisaría la lógica →
  `.origin` reconcilia; lógica en `#region customizations`.
- **Superficie de seguridad** (subida de ficheros + guards) → `/security-review`
  antes de `judgment-day`.
- **Orden de merge**: si `add-storage-account-bc` cambia la superficie del port
  antes de mergear, este change debe releerla al aplicar (D9 de ese change deja
  el port abierto a extender).

## Migration Plan

1. Verificar que `add-storage-account-bc` está aplicado/mergeado (el token
   `STORAGE_ACCOUNT_FILE_MANAGER` y su barrel deben existir).
2. Transiciones `validate`/`reject`/`recover` (guards) en los handlers generados.
3. `upload-files` por resolver GraphQL usando el port de storage (inyectado por
   token).
4. Frontend: primitivas de subida + diálogo + botones de transición.
5. e2e + tests.
6. Post-archive: `/business-rules:promote` (BR-003 nueva; refrescar citas de
   BR-001/002).

_Rollback:_ aditivo; revertir los commits o dejar que `catalyst generate`
reconcilie los handlers generados.

## Open Questions

- **REST `upload-files` controller**: ¿dejarlo como stub documentado (no
  soportado, GraphQL-only) o excluirlo vía `excludedFiles`? A decidir en apply;
  no bloquea (el path soportado es GraphQL).
- **Variantes tenant CRUD** (`tenant/paginate`, `tenant/find-by-id`,
  `tenant/create`, `tenant/delete-by-id`): fuera del alcance nombrado
  (validate/reject/recover + upload). `tenant/upload-files` SÍ entra (subida del
  propio proveedor). El resto se implementa solo si es trivial para que el portal
  del proveedor sea usable; si no, se deja como está y se difiere. A confirmar en
  apply.
