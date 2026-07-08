# Tasks — add-storage-account-bc

TDD activo (tier **Complex**). Runner: `pnpm --filter aurora-back test`, con scope
al paquete/fichero bajo prueba (no la suite entera). Todo el código es
**hand-written net-new** (no hay ficheros `@aurora-catalyst-generated`, salvo el
`<bc>.module.ts` consumidor donde se registra el bridge): cada tarea de lógica no
trivial va precedida de su test en rojo (RED → GREEN → refactor). Los
resolvers/controller `@Auth` no se unit-testean directos (limitación ts-jest/ESM);
se testea el handler/servicio directo + e2e. Cambio grande: vigilar el tamaño y
considerar PRs encadenados (contratos+local → azure → module+transportes → port →
seeder) si supera ~400 líneas.

## 1. Contratos + implementación Local (file-manager)

- [x] 1.1 (RED) Spec de `StorageAccountLocalFileManagerService`: `uploadFile`/`uploadFiles` persisten en un dir temporal y devuelven un `StorageAccountFileManagerFile` con `isUploaded=true`; `getBase64File(s)` leen; `getStreamFile` devuelve un stream; `deleteFile` borra; `copy` devuelve el descriptor destino. Verificar que `deleteFile`/`copy` usan `fs/promises` (async), NO llamadas síncronas.
- [x] 1.2 (GREEN) Migrar el contrato abstracto `StorageAccountFileManagerService` (solo `copy`, `deleteFile`, `getBase64File`, `getBase64Files`, `getStreamFile`, `uploadFile`, `uploadFiles`; SIN `getNextAvailableFilename`/`getNextAvailableFoldername`) y la impl `StorageAccountLocalFileManagerService` a `@app/storage-account/file-manager/`. Reutilizar el helper `Fs` de core-back para la raíz pública. `copy` devuelve el descriptor destino; `deleteFile`/`copy` con `fs/promises`. Eliminar la rama library/crop. Barrels.

## 2. Contratos + firma Local (shared-access-signature) — unidad crítica de seguridad

- [x] 2.1 (RED) Spec del round-trip firmar/verificar HMAC local: firma válida verifica OK; firma manipulada falla; `exp` en el pasado falla; comparación en tiempo constante. Incluir casos de path traversal (`..`, ruta absoluta embebida, byte nulo) que deben romper canonicalización y/o firma.
- [x] 2.2 (GREEN) Migrar el contrato abstracto `StorageAccountSharedAccessSignatureService` + el enum `SharedAccessSignatureExpiration` (valores ms) a `@app/storage-account/shared-access-signature/`. Implementar `StorageAccountLocalSharedAccessSignatureService` con HMAC-SHA256 real sobre `<pathCanonico>\n<exp>`, secret de `STORAGE_ACCOUNT_SIGNING_SECRET`; **fail-closed** (lanza si falta el secret, nunca devuelve URL cruda). Helper de canonicalización compartido firma/servicio. Helper privado de filesystem local en el BC (no tocar core-back).
- [x] 2.3 (RED) Spec del helper de aplicación de firma (reemplazo fail-closed de `storageAccountApplySharedAccessSignatureFunction`): propaga el error de firma, NUNCA degrada a URL sin firmar.
- [x] 2.4 (GREEN) Implementar el helper de aplicación de firma fail-closed en `@app/storage-account/shared-access-signature/functions/`.

## 3. Implementaciones Azure (operativas)

- [x] 3.1 Añadir `@azure/storage-blob` a `backend/package.json`.
- [x] 3.2 (RED) Spec de la unificación de credenciales Azure: file-manager y SAS usan `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` (+ `AZURE_STORAGE_ACCOUNT_CONTAINER_NAME`); el SAS deriva el `StorageSharedKeyCredential` del connection string; ninguno lee `AZURE_STORAGE_ACCOUNT_NAME`/`AZURE_STORAGE_ACCOUNT_KEY`; falta de connection string → error.
- [x] 3.3 (GREEN) Migrar `StorageAccountAzureFileManagerService` (blob client vía `fromConnectionString`; `copy` devuelve el descriptor destino; SIN rama library/crop; SIN `getNextAvailable*`) y `StorageAccountAzureSharedAccessSignatureService` (SAS read real, credencial derivada del connection string) a `@app/storage-account/`.

## 4. Módulo, transportes GraphQL y flujo REST GET privado

- [x] 4.1 (GREEN) `storage-account.module.ts` en `@api/storage-account/`: provider factory que liga los tokens abstractos (file-manager + SAS) a Local o Azure según `STORAGE_ACCOUNT_PROVIDER` (default `local`). Registrar en `app.module`.
- [x] 4.2 (GREEN) GraphQL: `graphql/storage-account-file-manager.graphql` (tipos SIN `isCropable`/`libraryId`/`libraryFilename`/`library`/`StorageAccountFileManagerLibraryFile`/`hasCreateLibrary`; `storageAccountCopyFileManager` devuelve el descriptor). Resolvers `@Auth` de upload/get-base64/copy delegando en handlers; helpers `mapResolverFile(s)WithStream` (`Upload`→stream). Barrels + barrel-and-spread en el module.
- [x] 4.3 (RED) Spec del controller REST GET privado: firma válida → 200 + stream; firma manipulada → 403; `exp` pasado → 403; path traversal → rechazo. Endpoint **público** (sin `@Auth`), autorizado solo por la firma.
- [x] 4.4 (GREEN) Flujo REST GET privado con forma canónica (`controllers/` + barrel) bajo `@api/storage-account/`: valida HMAC (tiempo constante) + `exp`, canonicaliza el path (defensa traversal), hace stream del fichero privado; 403 en fallo. Registrar por barrel-and-spread en el module.

## 5. Port cross-BC (zero-leak)

- [x] 5.1 (RED) Spec del adapter `@bridges/storage-account/file-manager`: `uploadFiles`/`deleteFile` (y lecturas si el consumidor las usa) delegan en el servicio interno; tipos canónicos de `@api/graphql`, sin doble cast.
- [x] 5.2 (GREEN) `@bridges/storage-account/file-manager/`: port `IStorageAccountFileManager` + token `STORAGE_ACCOUNT_FILE_MANAGER` + barrels; adapter en `adapters/`; registrar el adapter como provider de `StorageAccountModule` y exportar SOLO el adapter (zero-leak); bridge (`useExisting`) en `@bridges/providers/`; registro en `BridgesModule` (token en `exports`).

## 6. Seeding IAM

- [x] 6.1 (GREEN) `storage-account.seed.ts` (bounded context raíz `storage-account` + permisos `storageAccount.fileManager.{upload,get,copy}`, `roleIds: []`) y `storage-account.seeder.ts` (`OnApplicationBootstrap`) contra `IAM_BOUNDED_CONTEXT_SEEDER` / `IAM_PERMISSION_SEEDER`, copiando la forma de `business-partner-portal.seeder.ts` SIN la cabecera de codegen. Registrar el seeder en el module.

## 7. Recorte del change dependiente

- [x] 7.1 Actualizar `add-bpp-supplier-document-flow` para que **consuma** el port `STORAGE_ACCOUNT_FILE_MANAGER` de este change en vez de crear su propio `storage-account`: eliminar de su proposal/design/tasks la migración del BC storage (servicio local, SAS, seeder, port) y dejar solo el consumo del port. Alinear tokens/interfaz (ya nombrados igual). No implementar aquel flujo aquí; solo recortar sus artefactos.

## 8. Verificación de integración (e2e)

- [x] 8.1 e2e en `backend/test/acceptance/storage-account/`: upload por GraphQL (crea fichero, devuelve descriptor con `isUploaded`), get-base64 por GraphQL (con seed `dPermissions.all`), y el GET privado (200 con firma válida, 403 con firma inválida/expirada, rechazo en traversal). Ejecutado y en verde (9/9): 2 ficheros, `storage-account-file-manager-graphql.e2e-spec.ts` (upload/get-base64/permiso-denegado/no-auth, `Upload` scalar sustituido por un test double JSON-safe — el paquete `graphql-upload` es ESM-only y este repo no habilita `--experimental-vm-modules` en Jest; documentado en la cabecera del fichero) y `storage-account-private-file-signature.e2e-spec.ts` (200/403 tamper/403 exp/403 traversal, contra las funciones de firma reales).
- [x] 8.2 Suite del BC + bridge en verde: `npx jest src/@app/storage-account src/@api/storage-account src/@bridges/storage-account` → 55/55 GREEN. e2e incluido (9/9 en `test/acceptance/storage-account/`). `npx tsc --noEmit -p tsconfig.json` → 0 errores (confirmado con `--listFiles` que compila los specs nuevos, no es el false-green de `files:[]`).

## 9. Gates de calidad (contexto FRESCO, no el implementador)

- [x] 9.1 `/security-review` sobre el diff. Superficie: nuevo endpoint público GET, firma/verificación HMAC (tiempo constante, fail-closed), path traversal en el streaming de `/private`, subida de ficheros, manejo del secret de firma, credenciales Azure. Corregir hallazgos confirmados ANTES del gate final. **Hallazgo HIGH corregido**: path traversal en las operaciones GraphQL del file-manager (relativePathSegments/filename sin sanear vía Fs.join) — cerrado con guard de validación + contención; leak de path absoluto en errores también corregido.
- [x] 9.2 `judgment-day` (revisión dual ciega → fix → re-juicio) sobre el diff completo. Debe juzgar la CALIDAD de los tests (¿fallaría el test si rompo la verificación de firma, el fail-closed o la defensa de traversal?), no solo su presencia. **Resultado**: sin CRITICAL; núcleo cripto/traversal sólido y tests de calidad confirmados por ambos jueces. R1: 4 WARNING reales corregidos (export zero-leak SAS, mismatch de encoding firma/servir, verify() muerto, .gitignore). R2: detectada regresión del fix de encoding (decodeURIComponent abortaba con `%` literal como `50% off.pdf`) → corregida con decode best-effort solo en rama URL. Notas documentadas (no defectos): subsistema de firma SAS aún sin consumidor cableado (el consumidor es el flujo bpp, fuera de alcance); assert e2e de traversal no aísla el guard (cubierto por el unit test). 75/75 tests, tsc 0 errores.
</content>
