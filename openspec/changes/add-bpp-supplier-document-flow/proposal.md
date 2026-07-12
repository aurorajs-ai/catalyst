## Why

El BC `business-partner-portal` tiene los scaffolds de las acciones de
`supplier-document` (`validate`/`reject`/`recover`/`upload-files`) como stubs
vacíos (`return true`), y su lógica quedó fuera del change base
(`add-business-partner-portal-bc`). Además, `upload-files` depende de
capacidad de almacenamiento de ficheros. El change **`add-storage-account-bc`**
(paralelo, independiente) migra el BC `storage-account` y expone el port
cross-BC `STORAGE_ACCOUNT_FILE_MANAGER` en
`@bridges/storage-account/file-manager/`. Este change **consume ese port** —
NO migra `storage-account` de nuevo — e implementa el flujo documental manual
(las tres transiciones de estado) más la subida de ficheros de proveedor.

## What Changes

- **Consumo del port `STORAGE_ACCOUNT_FILE_MANAGER`** (provisto por
  `add-storage-account-bc`): el handler de `upload-files` inyecta el token
  `STORAGE_ACCOUNT_FILE_MANAGER` (interfaz `IStorageAccountFileManager`,
  `@bridges/storage-account/file-manager/`) y llama `uploadFiles`/`deleteFile`;
  NUNCA importa `@app/storage-account` directamente (per HR-BRIDGES-001). El BC
  `storage-account`, su seeder y el port en sí **no se crean aquí** — ya
  existen tras `add-storage-account-bc`. Los nombres de token/interfaz ya
  coinciden, así que el cableado es directo.
- **`upload-files` por transporte GraphQL** (`Upload`, ya cableado en el frontend
  vía `UploadHttpLink`): el resolver de `supplier-document` recibe el `Upload`,
  resuelve el stream (mismo patrón que
  `storageAccountMapResolverFilesWithStream`), persiste vía el port de
  storage, y crea el `supplier-document` con `status: UPLOADED`. **No** se
  añade Multer/`FilesInterceptor` al backend.
- **Transiciones manuales de `supplier-document`** (rellenando los scaffolds
  generados, en `#region customizations`):
  - `validate`: `UPLOADED → VALIDATED` con guard (BR-BPP-SUPPLIER-DOCUMENT-001).
  - `reject`: estados rechazables `→ REJECTED` fijando `rejectionNotes`
    (nueva BR-BPP-SUPPLIER-DOCUMENT-003).
  - `recover`: `REJECTED → UPLOADED` atómico limpiando `rejectionNotes`
    (BR-BPP-SUPPLIER-DOCUMENT-002).
- **Frontend de subida**: se migran/rehacen las primitivas de UI
  (`ProgressUploaderService`, módulo `file-upload`, el `supplier-document-upload-dialog`)
  y se cablean los botones validate/reject/recover del listado con sus permisos.
- **Fuera de alcance (explícito):** el pipeline OCR
  (`SENT_FOR_PROCESSING → PROCESSING → PROCESSED → LINKED` + creación de
  purchase-invoice) — nunca existió ni en legacy; es producto nuevo, su propio
  change futuro. Los campos OCR permanecen inertes. La migración del BC
  `storage-account` en sí (servicio, SAS, seeder, port) también queda fuera —
  la cubre `add-storage-account-bc`.

## Capabilities

### New Capabilities

- `business-partner-portal-supplier-document-flow`: las transiciones manuales de
  estado de `supplier-document` (validate/reject/recover) y la subida de ficheros
  de proveedor (upload-files) con su UI, consumiendo el port de storage de
  `add-storage-account-bc`.

### Modified Capabilities

<!-- La capability base `business-partner-portal-modules` declara los scaffolds
     de supplier-document con la lógica explícitamente diferida a este follow-up;
     sus requisitos no cambian (los scaffolds siguen existiendo). La lógica llega
     como capability nueva compuesta sobre ellos. -->

Ninguna. La capability base ya difería esta lógica a este follow-up.

## Business rules affected

- `BR-BPP-SUPPLIER-DOCUMENT-001` — **mantiene**. Guard de validación
  (`UPLOADED → VALIDATED`); este change lo IMPLEMENTA en catalyst. Sus secciones
  `### Implementa`/`### Tests` (hoy apuntando a legacy, con nota de migración) se
  refrescan a los paths catalyst tras el archive.
- `BR-BPP-SUPPLIER-DOCUMENT-002` — **mantiene**. Guard de recuperación
  (`REJECTED → UPLOADED` atómico + limpieza de `rejectionNotes`); se implementa en
  catalyst y se refrescan sus citas.

### Nuevas

- BR-BPP en `business-partner-portal/supplier-document` — Transición de rechazo
  restringida a estados rechazables, fijando `rejectionNotes` (documenta el guard
  `REJECTABLE_STATUSES`, hoy en código legacy pero sin regla)

## Harness rules applicable

- `HR-BRIDGES-001` (blocking) — **COMPLY**. `supplier-document` (BC
  `business-partner-portal`) consume `storage-account` por el port/adapter que
  YA existe en `@bridges/storage-account/file-manager/` (provisto por
  `add-storage-account-bc`); inyecta el token, nunca `@app`→`@app`.
- `HR-CODEGEN-001` (blocking) — **COMPLY**. Los handlers generados de
  `supplier-document` (validate/reject/recover/upload-files) se editan
  directamente, envolviendo la lógica en `#region customizations`; `.origin`
  reconcilia.
- `HR-FLOWS-001` (informational) — **COMPLY**. Las acciones adicionales ya tienen
  la estructura generada (controllers/resolvers/handler); se rellena la lógica del
  handler y ambos transportes (REST + GraphQL) delegan en el mismo handler, sin
  dispatch duplicado.
- `HR-ACL-001` (blocking) — **COMPLY**. Tipos canónicos de `@api/graphql` /
  `@app/storage-account/file-manager` (el mismo que expone el port); sin doble
  cast.
- `HR-BARRELS-001/002` — **COMPLY**. El port de storage se consume por su
  barrel de módulo (`@bridges/storage-account/file-manager`), nunca por
  deep-path ni por su sub-barrel de `adapters/`.

## Impact

- **Backend**
  - `backend/src/@app/business-partner-portal/supplier-document/application/{validate,reject,recover,upload-files}/` — lógica rellenada (guards + storage).
  - `backend/src/@api/business-partner-portal/supplier-document/` — el resolver de
    upload recibe `Upload` GraphQL y resuelve el stream antes de llamar al port.
- **Frontend**
  - `frontend/src/@aurora/components/{progress-uploader,file-upload}/` — primitivas
    de subida migradas.
  - `supplier-document` list/detail: diálogo de subida + botones validate/reject/recover gateados por permiso.
- **Dependencias / sistemas**
  - Consume `STORAGE_ACCOUNT_FILE_MANAGER` de `@bridges/storage-account/file-manager/`
    (provisto por `add-storage-account-bc` — dependencia dura: este change no
    puede aplicarse antes de que ese change esté mergeado).
  - Superficie de seguridad: subida de ficheros + guards de transición → exige
    `/security-review` antes del gate final `judgment-day`.
