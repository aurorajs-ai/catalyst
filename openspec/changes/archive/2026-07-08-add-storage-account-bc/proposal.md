## Why

Aurora Catalyst no tiene capacidad de almacenamiento de ficheros: cualquier BC
que necesite subir, servir o firmar un fichero (el primero,
`business-partner-portal/supplier-document`) está bloqueado. El proyecto legacy
(`/Users/carlos/Projects/aurora/aurora/backend`) sí lo tiene, pero con deuda:
provider Local cableado a mano sin selector (el código Azure existía sin
registrar), un SAS local que era un no-op, credenciales Azure divergentes entre
dos servicios, y varios bugs latentes (rama "library/crop" que siempre lanza
`TypeError`, firma que degradaba a URL sin firmar, `fs` síncrono). Este change
migra esa capacidad a catalyst como un bounded context propio, modernizado y
endurecido, y la expone cross-BC por un port.

## What Changes

- **Nuevo BC hand-written `storage-account`** (stateless, sin tabla ni agregado
  ni `*.aurora.yaml`): `backend/src/@app/storage-account/` +
  `backend/src/@api/storage-account/`. Sigue la forma de módulo hand-written que
  ya usa `@aurora/modules/authentication` (contratos como clases abstractas /
  ports con tokens `Symbol`).
- **Contratos de servicio migrados desde legacy**:
  - `StorageAccountFileManagerService` con `copy`, `deleteFile`,
    `getBase64File`, `getBase64Files`, `getStreamFile`, `uploadFile`,
    `uploadFiles`. Se **eliminan** `getNextAvailableFilename` /
    `getNextAvailableFoldername` (código muerto).
  - `StorageAccountSharedAccessSignatureService` con
    `generateReadSharedAccessSignature(url, expiration)` y el enum
    `SharedAccessSignatureExpiration` (10s / 30s / 10min / 3días, valores en ms).
- **Dos implementaciones por contrato, seleccionadas por configuración** — el
  selector que el legacy nunca tuvo. Variable de entorno
  `STORAGE_ACCOUNT_PROVIDER=local|azure` (default `local`) resuelta por un
  *module factory*.
  - **Local**: filesystem, con firma HMAC real (ver protección `/private` abajo).
  - **Azure**: migrada **operativa** (no dormida). Se añade la dependencia
    `@azure/storage-blob` y se migran `StorageAccountAzureFileManagerService` +
    `StorageAccountAzureSharedAccessSignatureService`. Se **unifica** la
    configuración de credenciales Azure en UNA forma coherente (el legacy tenía
    drift: file-manager usaba `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` +
    `AZURE_STORAGE_ACCOUNT_CONTAINER_NAME`; el SAS usaba
    `AZURE_STORAGE_ACCOUNT_NAME` + `AZURE_STORAGE_ACCOUNT_KEY`).
- **Transportes**:
  - **GraphQL** para las operaciones (upload file/files, get base64 file/files,
    copy) usando el escalar `Upload` (ya cableado en catalyst: middleware
    `graphqlUploadExpress` en `main.ts` + `UploadScalar`; el schema es
    schema-first con `typePaths ./**/*.graphql`, así que un `graphql/` con
    `.graphql` se recoge solo). **Sin** Multer ni endpoints REST POST del legacy.
  - **REST GET** hand-written para servir ficheros privados vía URL firmada
    (necesario para `<img src>`).
- **Modelo de protección local de dos raíces** — la mejora que el legacy nunca
  tuvo:
  - `/public` permanece abierto vía el `server-static` existente
    (`@aurora/modules/server-static`).
  - NUEVA raíz `/private` NO servida estáticamente; sus ficheros solo se
    alcanzan por el controller REST GET, que valida una URL firmada por HMAC
    (`?exp=<epoch>&sig=<hmac>`), hace *stream* del fichero si es válida, y
    responde `403` si es inválida o ha expirado — stateless, espejo mental del
    SAS de Azure. El SAS local genera estas URLs firmadas (el SAS local del
    legacy era un no-op que devolvía la URL cruda).
- **Fail-closed**: el helper legacy
  `storageAccountApplySharedAccessSignatureFunction` tragaba errores de firma y
  devolvía la URL cruda. La versión migrada **propaga / falla**, nunca degrada a
  URL sin firmar.
- **Bugs que NO se migran** (se corrigen por omisión o rediseño):
  - Se **elimina** la funcionalidad "library/cropable" de `uploadFile` (rama que
    siempre lanza `TypeError` al leer `meta.fileMeta.width` justo tras
    `meta:{}`), en ambas implementaciones. Los campos `isCropable` /
    `hasCreateLibrary` / `library` desaparecen de los tipos GraphQL.
  - `copy` devuelve el descriptor del fichero destino (el legacy declaraba la
    mutation `storageAccountCopyFileManager` devolviendo `File` mientras la
    cadena devolvía `void`; se corrige el contrato de forma coherente).
  - `deleteFile` / `copy` locales usan `fs` **asíncrono** (el legacy usaba
    llamadas síncronas).
- **Exposición cross-BC**: port `IStorageAccountFileManager` + token en
  `@bridges/storage-account/file-manager/` (variante *zero-leak*: adapter
  registrado en el módulo supplier, solo se exporta la clase adapter). Primer
  consumidor: `business-partner-portal/supplier-document`.
- **Seeding IAM**: seeder hand-written contra los ports `@bridges/iam`
  (`IAM_BOUNDED_CONTEXT_SEEDER` / `IAM_PERMISSION_SEEDER`), copiando la forma de
  `business-partner-portal.seeder.ts`. Bounded context raíz `storage-account`,
  permisos `storageAccount.fileManager.upload|get|copy` (alineados con los
  decoradores `@Auth` de resolvers y controller).
- **Relación con el change `add-bpp-supplier-document-flow`** (0/20 tareas, sin
  implementar): aquel planificaba un `storage-account` MÍNIMO (solo local, port
  `uploadFiles`/`deleteFile`, sin Azure ni SAS) como dependencia. Este change
  **supersede** su alcance de storage: `add-bpp-supplier-document-flow` deberá
  **consumir el port de este change** en vez de crear su propio storage. La tarea
  de recorte de aquel change se incluye en `tasks.md`.

## Capabilities

### New Capabilities

- `storage-account-file-management`: contrato abstracto de gestión de ficheros
  (upload/delete/copy/base64/stream), sus operaciones expuestas por GraphQL con
  el escalar `Upload`, y la forma del descriptor de fichero.
- `storage-account-provider-selection`: selector de provider `local|azure` por
  `STORAGE_ACCOUNT_PROVIDER` vía module factory, con las dos implementaciones de
  cada contrato y la configuración unificada de credenciales Azure.
- `storage-account-signed-url`: contrato de firma
  (`generateReadSharedAccessSignature` + enum de expiración), la firma HMAC local
  fail-closed, el SAS de Azure, y el endpoint REST GET que sirve ficheros
  privados validando la URL firmada (con defensa de *path traversal*).
- `storage-account-cross-bc-port`: port `IStorageAccountFileManager` + token en
  `@bridges/` (zero-leak) para que otros BC consuman el storage sin acoplarse al
  servicio.
- `storage-account-iam-seeding`: seeder del bounded context `storage-account` y
  sus permisos `storageAccount.fileManager.{upload,get,copy}` contra los ports
  `@bridges/iam`.

### Modified Capabilities

Ninguna. No existe ninguna spec archivada en `openspec/specs/` cuyos requisitos
cambien. La relación con `add-bpp-supplier-document-flow` es change-a-change (aún
sin archivar): se materializa como una tarea de recorte en `tasks.md`, no como
delta de una capability existente.

## Business rules affected

None. El BC `storage-account` es infraestructura stateless sin invariantes de
dominio; su índice de reglas de negocio está vacío. Las garantías de firma
(fail-closed, expiración, anti-traversal) son invariantes técnicos/de seguridad
recogidos en las specs, no reglas de negocio de un agregado.

## Harness rules applicable

- `HR-MODULES-001` (blocking) — **COMPLY**. `storage-account.module.ts` vive en
  `@api/storage-account/`, único composition root del BC; el endpoint REST GET y
  los resolvers se registran por barrel-and-spread, sin módulo paralelo (sin
  shadow module).
- `HR-BRIDGES-001` (blocking) — **COMPLY**. La exposición cross-BC va por
  `@bridges/storage-account/file-manager/` (port + token + adapter, zero-leak);
  ningún `@app/<otro-bc>` importa `@app/storage-account`.
- `HR-FLOWS-001` (blocking) — **COMPLY**. El endpoint REST GET privado y los
  resolvers GraphQL son un flujo hand-written con la forma canónica
  (`controllers/` + `resolvers/` + `graphql/` + barrel), delegando en handlers;
  sin dispatch duplicado entre transportes.
- `HR-ACL-001` (blocking) — **COMPLY**. Los tipos GraphQL vienen de `@api/graphql`
  (codegen); el adapter no usa doble cast `as unknown as`.
- `HR-BARRELS-002` (blocking) — **COMPLY**. El port se expone por su barrel; el
  adapter por sub-barrel; los consumidores importan por el barrel público.
- `HR-BARRELS-001` (informational) — **COMPLY**. Barrels completos y ordenados en
  cada carpeta nueva.
- `HR-CODEGEN-001` (blocking) — **COMPLY**. El BC `storage-account` es
  hand-written net-new (no lleva cabecera `@aurora-catalyst-generated`), por lo
  que esta regla no lo gobierna; el único fichero generado que se toca es el
  `<bc>.module.ts` consumidor donde se registra el bridge, que se edita
  directamente dejando que `.origin` reconcilie.
- `HR-MODES-001` (informational) — **COMPLY**. Framework/solution: se consume la
  infraestructura existente (`Fs` de core-back, `server-static`, `UploadScalar`);
  no se proponen cambios a core-back ni al CLI (ver design.md si algo resultara
  inevitable).

## Impact

- **Backend**
  - `backend/src/@app/storage-account/` — servicio abstracto file-manager + impl
    local + impl Azure; SAS abstracto + impl local (HMAC) + impl Azure; helpers
    `shared` (mapeo de `Upload`→stream, aplicación de firma fail-closed); config
    de provider y de credenciales Azure.
  - `backend/src/@api/storage-account/` — `storage-account.module.ts`, resolvers
    GraphQL de las operaciones, el flujo REST GET de ficheros privados
    (`controllers/` + `graphql/` + barrels), seed + seeder IAM.
  - `backend/src/@bridges/storage-account/file-manager/` — port + token + adapter
    (zero-leak) + bridge; registro en `BridgesModule`.
  - `backend/src/app.module.ts` — registro de `StorageAccountModule`.
  - `backend/.env` — nuevas `STORAGE_ACCOUNT_PROVIDER`,
    `STORAGE_ACCOUNT_PRIVATE_PATH`, `STORAGE_ACCOUNT_SIGNING_SECRET` (o secret vía
    tools key-value; ver design.md), y la forma unificada de credenciales Azure.
  - `backend/package.json` — nueva dependencia `@azure/storage-blob`.
- **Dependencias / sistemas**
  - Consume `@bridges/iam/{bounded-context,permission}` (seeder) — ya existentes.
  - Reutiliza el helper `Fs` de `aurora-core-back` (ya linkado) y el módulo
    `server-static` para `/public`.
  - Superficie de seguridad: nuevo endpoint público GET, firma/verificación HMAC,
    subida de ficheros → exige `/security-review` antes del gate `judgment-day`.
- **Otros changes**
  - `add-bpp-supplier-document-flow` — se recorta su alcance de storage para
    consumir el port de este change (tarea en `tasks.md`).
</content>
</invoke>
