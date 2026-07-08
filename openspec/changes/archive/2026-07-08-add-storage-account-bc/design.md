## Context

El legacy (`/Users/carlos/Projects/aurora/aurora/backend`) tiene un BC
`storage-account` hand-written, stateless, sin tabla ni agregado:
`StorageAccountFileManagerService` (abstracto) + impl Local + impl Azure (esta
última nunca registrada), `StorageAccountSharedAccessSignatureService` (abstracto
+ impl Local no-op + impl Azure), helpers de stream, y un seeder (bounded context
+ 3 permisos). Se migra a catalyst modernizado.

Grounding (verificado en catalyst):

- El escalar `Upload` GraphQL YA está cableado: middleware `graphqlUploadExpress`
  en `main.ts` y `UploadScalar` en
  `@aurora/modules/graphql/graphql-config.module.ts`; schema-first con
  `typePaths ./**/*.graphql` (un `graphql/*.graphql` nuevo se recoge solo).
- `server-static` (`@aurora/modules/server-static`) ya sirve la raíz `/public`.
- El helper `Fs` de `aurora-core-back` (linkado) ofrece
  `storagePublicBasePath` / `storagePublicAbsoluteURL` / `storageStream`.
- El patrón de seeder hand-written contra `@bridges/iam/{bounded-context,permission}`
  ya existe en `business-partner-portal.seeder.ts` (catalyst no tiene command bus).
- El patrón de módulo hand-written (contratos abstractos + ports con `Symbol`)
  ya existe en `@aurora/modules/authentication`.
- El patrón cross-BC zero-leak (adapter registrado en el módulo supplier, solo se
  exporta el adapter) es el vigente en el repo desde 2026-05-24.

Constraint de modo: **solution mode** — se consume la infraestructura existente
(core-back `Fs`, `server-static`, `UploadScalar`, ports `@bridges/iam`); no se
proponen cambios a `aurora-core-back` ni al CLI salvo que resulten inevitables
(ver Open Questions).

## Goals / Non-Goals

**Goals:**

- Migrar `storage-account` como BC hand-written con contratos abstractos y DOS
  implementaciones por contrato (local, azure), seleccionadas por configuración.
- Firma real fail-closed para ficheros privados (HMAC local + SAS Azure) con un
  endpoint REST GET que sirve `/private` validando la URL firmada.
- Exponer el file-manager cross-BC por un port `@bridges/` zero-leak.
- Sembrar el bounded context IAM `storage-account` y sus permisos.
- Corregir por omisión/rediseño los bugs latentes del legacy.

**Non-Goals:**

- Funcionalidad "library/cropable" (rediseño: se elimina; siempre lanzaba
  `TypeError`).
- Multer / endpoints REST POST multipart (el upload va por GraphQL `Upload`).
- Multi-instancia con FS local compartido (limitación aceptada; usar provider
  `azure` en ese despliegue).
- Cambios a `aurora-core-back` o al CLI.

## Decisions

### D1 — BC hand-written `storage-account` (@app + @api), forma authentication

Se migra como BC real `@app/@api/storage-account` (contratos abstractos + impls,
SAS, helpers, module, seed, seeder), NO como primitiva en `@aurora`. Tiene
identidad propia (bounded context IAM + 3 permisos) aunque sea stateless. Los
contratos son **clases abstractas** inyectables por token, igual que
`@aurora/modules/authentication`. _Alternativa descartada:_ meterlo en `@aurora`
como servicio suelto — pierde el BC/permisos y obligaría a un import
`@aurora → @app/iam` (inversión prohibida por HR-PORTS-001).

### D2 — Selector de provider por `STORAGE_ACCOUNT_PROVIDER` (module factory)

El módulo registra AMBAS implementaciones de cada contrato y las liga al token
abstracto con un provider factory que lee `STORAGE_ACCOUNT_PROVIDER`
(`local` por defecto, `azure` si `=azure`):

```ts
{
  provide: StorageAccountFileManagerService,
  useClass:
    process.env.STORAGE_ACCOUNT_PROVIDER === 'azure'
      ? StorageAccountAzureFileManagerService
      : StorageAccountLocalFileManagerService,
}
// idéntico para StorageAccountSharedAccessSignatureService
```

Es el selector que el legacy nunca tuvo (cableaba Local a mano; el código Azure
existía sin registrar). _Alternativa descartada:_ `useFactory` con
inyección condicional — `useClass` condicional es más simple y ambas impls se
resuelven por DI. La selección es a boot-time (una env estable por despliegue),
no por request.

### D3 — Azure operativa + credenciales unificadas a UNA forma

Se añade `@azure/storage-blob` y se migran las dos impls Azure **operativas**. Se
resuelve el drift de credenciales del legacy (file-manager usaba
`AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` + `AZURE_STORAGE_ACCOUNT_CONTAINER_NAME`;
SAS usaba `AZURE_STORAGE_ACCOUNT_NAME` + `AZURE_STORAGE_ACCOUNT_KEY`) fijando UNA
forma coherente:

- **Única fuente**: `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` +
  `AZURE_STORAGE_ACCOUNT_CONTAINER_NAME` (las que `.env` ya lleva sin usar).
- El file-manager crea el `BlobServiceClient` con
  `BlobServiceClient.fromConnectionString(connStr)`.
- El SAS deriva el `StorageSharedKeyCredential` de la MISMA connection string (el
  connection string ya contiene `AccountName` + `AccountKey`), en vez de leer dos
  variables separadas. Se **eliminan** `AZURE_STORAGE_ACCOUNT_NAME` /
  `AZURE_STORAGE_ACCOUNT_KEY`.

_Alternativa descartada:_ mantener los dos juegos de variables — perpetúa el
drift y arriesga que file-manager y SAS apunten a cuentas distintas.

### D4 — Firma local HMAC fail-closed + endpoint REST GET de `/private`

Dos raíces de filesystem:

- `/public` (`STORAGE_ACCOUNT_PUBLIC_PATH`, ya existente): servida por
  `server-static`, abierta.
- `/private` (**nueva** `STORAGE_ACCOUNT_PRIVATE_PATH`): NO servida
  estáticamente; solo alcanzable por el controller REST GET.

El SAS **local** genera una URL firmada
`GET /api/storage-account/file-manager/private/<relativePath>?exp=<epochSeconds>&sig=<hexHmac>`:

- `sig = HMAC_SHA256(secret, canonicalString)` donde
  `canonicalString = "<relativePathCanonico>\n<exp>"`.
- El controller recomputa el HMAC, compara en **tiempo constante**
  (`crypto.timingSafeEqual`), y exige `exp > now`. Si algo falla → `403`.
- **Fail-closed**: si falta el secret o la firma no puede generarse, el generador
  **lanza**; NUNCA devuelve una URL sin firmar (a diferencia del helper legacy
  `storageAccountApplySharedAccessSignatureFunction`, que tragaba el error y
  devolvía la URL cruda).

Es el espejo mental del SAS de Azure (URL firmada con expiración, stateless).
_Alternativa descartada:_ tokens con estado en DB — introduce persistencia en un
BC deliberadamente stateless y un coste por request.

### D5 — Secret de firma por env var, NO por tools key-value

El secret que firma las URLs privadas se lee de la env var
`STORAGE_ACCOUNT_SIGNING_SECRET` (gestionada por SOPS como el resto de secretos),
NO del `tools` key-value (tipo `SECRET`). Razón: servir imágenes privadas es un
**hot-path** y el skill `catalyst-tools` avisa explícitamente de que los `SECRET`
de key-value **nunca se cachean** (invariante de seguridad); leerlo de DB en cada
`GET` de imagen sería un coste por request innecesario. El secret de firma es un
secreto de despliegue estable (rotarlo invalida las URLs vivas, todas de vida
corta), así que env var + boot es la elección correcta. _Alternativa descartada:_
`tools` key-value `SECRET` — encriptado y runtime-mutable, pero sin caché y en un
hot-path; el beneficio (cambio sin redeploy) no compensa el coste por request.

### D6 — Defensa de path traversal en el controller REST GET

El `<relativePath>` se resuelve contra la raíz privada con `path.resolve`, y se
exige que el absoluto resultante empiece por la raíz privada absoluta + separador;
se rechazan `..`, bytes nulos y rutas absolutas embebidas → `403`/`404`. Además la
firma cubre el path canónico, así que un path manipulado también rompe la firma
(defensa en profundidad). El path que se firma y el que se sirve se canonicalizan
con la MISMA función para evitar discrepancias de normalización.

### D7 — Contratos coherentes: `copy` devuelve el descriptor destino

Se corrige el contrato incoherente del legacy (mutation
`storageAccountCopyFileManager` declaraba devolver `File` mientras la cadena
devolvía `void`; la impl Azure además asignaba `library.url` desde `copy()` que
devolvía `void`). En la versión migrada `copy` devuelve el descriptor
(`StorageAccountFileManagerFile`) del fichero destino, coherente entre contrato,
resolver y GraphQL. `deleteFile` y `copy` locales usan `fs` **asíncrono**
(`fs/promises`), no las llamadas síncronas del legacy.

### D8 — Eliminación de la funcionalidad "library/cropable"

Se elimina de ambas impls la rama library/crop de `uploadFile` (leía
`meta.fileMeta.width` justo tras `meta = {}` → `TypeError` seguro) y los campos
`isCropable` / `hasCreateLibrary` / `library` de los tipos GraphQL. Se prefiere la
eliminación a mantenerlos inertes (no aportan valor y el bug demuestra que nunca
funcionaron). También se eliminan `getNextAvailableFilename` /
`getNextAvailableFoldername` (código muerto).

### D9 — Port cross-BC zero-leak `@bridges/storage-account/file-manager`

Se expone el file-manager por `IStorageAccountFileManager` + token
`STORAGE_ACCOUNT_FILE_MANAGER`, adapter en
`@bridges/storage-account/file-manager/adapters/`, registrado en
`StorageAccountModule` (variante zero-leak: solo se exporta el adapter; el
servicio interno no sale del módulo), y bridge (`useExisting`) + token en `exports`
de `BridgesModule`. La superficie del port es la que los consumidores necesitan
(`uploadFiles`, `deleteFile`, y las lecturas base64/stream/copy según consumo). Se
mantiene el nombre de token/interfaz `STORAGE_ACCOUNT_FILE_MANAGER` /
`IStorageAccountFileManager` que `add-bpp-supplier-document-flow` ya preveía, para
que su recorte sea directo. El DTO del port se define en territorio del consumidor
si proyecta forma propia; como aquí el consumidor relaya datos que el storage
posee, se reutiliza la forma del descriptor de storage.

### D10 — Seeder IAM hand-written contra `@bridges/iam`

Seeder `OnApplicationBootstrap` que siembra el bounded context `storage-account` y
los permisos `storageAccount.fileManager.{upload,get,copy}` vía
`IAM_BOUNDED_CONTEXT_SEEDER` / `IAM_PERMISSION_SEEDER`, copiando la forma de
`business-partner-portal.seeder.ts` (sin la cabecera de codegen). Los permisos
casan 1:1 con los decoradores `@Auth` de los **resolvers GraphQL**
(upload/get/copy). El endpoint REST GET de ficheros privados NO lleva `@Auth`
(es público, autorizado SOLO por la firma HMAC — un `<img src>` no puede mandar
bearer token, espejo del modelo SAS de Azure), así que no consume ninguno de
estos permisos. La asignación permiso↔rol es manual vía panel IAM
(`roleIds: []` a propósito, convención del proyecto).

### D11 — Estrategia de test (TDD, tier Complex)

Runner `pnpm --filter aurora-back test`, con scope al paquete/fichero. Unidad
crítica **test-first**: el round-trip firmar/verificar de la URL local
(válida / expirada / firma manipulada / intentos de path traversal). También:
impl local del file-manager (upload/delete/copy sobre un dir temporal), el helper
de firma fail-closed, y el adapter del port. Los resolvers/controller `@Auth` NO
se unit-testean directos (limitación ts-jest/ESM ya documentada: el módulo auth
arrastra ESM sin transformar) → se testea el handler/servicio directo + e2e. e2e
en `backend/test/acceptance/storage-account/` para upload GraphQL y el GET privado
(200 con firma válida, 403 con firma inválida/expirada). Test-first en toda la
lógica hand-written.

## Risks / Trade-offs

- **FS local en despliegue multi-instancia** → ficheros en disco no compartidos.
  → _Mitigación:_ usar provider `azure` en ese despliegue (ya operativo); documentar.
- **Rotación del secret de firma invalida URLs vivas** → todas son de vida corta
  (≤ 3 días); aceptable. → _Mitigación:_ documentar en el runbook de secretos.
- **Path traversal / firma** — superficie de seguridad crítica. → _Mitigación:_
  canonicalización compartida firma/servicio + comparación en tiempo constante +
  `/security-review` obligatorio antes de `judgment-day`.
- **Forma del descriptor `StorageAccountFileManagerFile`** debe encajar donde los
  consumidores la persistan (p. ej. columna `file` jsonb de `supplier-document`).
  → _Mitigación:_ reutilizar la forma legacy verbatim menos los campos library.
- **Dependencia nueva `@azure/storage-blob`** — peso y superficie. → _Mitigación:_
  solo se carga la impl Azure si `STORAGE_ACCOUNT_PROVIDER=azure`; la dependencia
  se importa igualmente (no es lazy), coste aceptado.
- **`copy` cambia de contrato (void → descriptor)** respecto al legacy → ningún
  consumidor catalyst existe aún, no rompe nada. → _Mitigación:_ nace correcto.

## Migration Plan

1. Contratos abstractos + impls Local (file-manager + SAS HMAC) + helpers shared
   (mapeo `Upload`→stream, aplicación de firma fail-closed). Env
   `STORAGE_ACCOUNT_PRIVATE_PATH`, `STORAGE_ACCOUNT_SIGNING_SECRET`,
   `STORAGE_ACCOUNT_PROVIDER`.
2. Impls Azure (file-manager + SAS) + `@azure/storage-blob` + credenciales
   unificadas.
3. `storage-account.module` con el selector de provider; resolvers GraphQL +
   `graphql/*.graphql`; flujo REST GET privado (controller + barrel); registro en
   `app.module`.
4. Port `@bridges/storage-account/file-manager` (zero-leak) + adapter + bridge +
   registro en `BridgesModule`.
5. Seed + seeder IAM contra `@bridges/iam`.
6. Recorte de `add-bpp-supplier-document-flow` para consumir el port.
7. e2e + tests. Gates: `/security-review` → `judgment-day`.

_Rollback:_ aditivo; revertir commits. El BC es hand-written net-new; no hay
reconciliación `.origin` salvo en el `<bc>.module.ts` consumidor donde se registra
el bridge.

## Open Questions

- **Superficie exacta del port** (`IStorageAccountFileManager`): ¿incluir solo
  `uploadFiles`/`deleteFile` (lo que `add-bpp-supplier-document-flow` preveía) o
  también las lecturas (`getBase64File(s)`, `getStreamFile`, `copy`)? Se decide en
  apply según lo que el primer consumidor use; el port es ampliable sin romper.
- **¿Excluir vía `excludedFiles` los scaffolds REST POST** que el CLI no genera
  aquí (el BC es hand-written, no hay CLI)? No aplica: net-new hand-written; se
  crean solo los ficheros necesarios.
- **Nombre canónico del secret**: `STORAGE_ACCOUNT_SIGNING_SECRET` propuesto; se
  confirma al integrarlo con SOPS en apply. No bloquea el diseño.
</content>
