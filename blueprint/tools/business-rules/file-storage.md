---
bounded_contexts:
  - tools
  - business-partner-portal
aggregates:
  - tools/file-storage
last_updated: 2026-11-10
keywords:
  - almacenamiento de ficheros
  - file storage
  - catálogo de almacenamientos
  - file storage catalog
  - secreto cifrado
  - encrypted secret
  - SFTP
  - CONFIGURED
  - VERIFIED
  - CONNECTION_ERROR
  - prueba de conexión
  - connection test
  - archivo de facturas
  - invoice archive
paths:
  - blueprint/tools/file-storage.module.yaml
  - backend/src/@app/tools/file-storage/**
  - backend/src/@api/tools/file-storage/**
  - backend/src/@bridges/tools/file-storage/**
  - backend/src/@aurora/modules/file-storage/**
  - frontend/src/app/domains/admin/apps/tools/file-storage/**
---

# Reglas de File Storage

> **Glosario**:
>
> - **Almacenamiento de ficheros (`tools/file-storage`)**: destino externo donde la plataforma escribe ficheros, solo de escritura. Otros bounded contexts lo referencian por id (por ejemplo `archiveFileStorageId` en la sociedad) y escriben a través del puerto `TOOLS_FILE_STORAGE_WRITER` de `@bridges/tools/file-storage`; nunca guardan una conexión propia.
> - **Proveedor**: el adaptador que escribe en el destino. Hoy solo `SFTP`; cada proveedor nuevo entra en el enum en el mismo cambio que su adaptador.
> - **Secreto**: JSON que la plataforma presenta al proveedor (ubicación y credenciales). Su formato lo define el descriptor del proveedor (`FileStorageCatalogProviders`). Tipo `encrypted`: se guarda cifrado y ninguna lectura de la API lo devuelve.
> - **Estado**: `status`, de solo lectura para el cliente: `CONFIGURED` (secreto válido guardado, sin probar), `VERIFIED` (la última prueba funcionó), `CONNECTION_ERROR` (la última prueba falló).

---

## BR-TOOLS-FILE-STORAGE-001 — El secreto de un almacenamiento de ficheros se valida con el parser del adaptador de su proveedor, se guarda cifrado y ninguna lectura lo devuelve

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | `openspec/changes/archive/2026-11-09-add-tools-file-storage/proposal.md`                    |

Severidad `blocking`: un secreto mal formado guardado, o uno devuelto por una lectura, deja el almacenamiento inservible o filtra credenciales del destino externo.

### Enunciado

Al crear o actualizar un almacenamiento de ficheros, todo secreto nuevo se valida con el parser del descriptor del proveedor resultante (el del propio adaptador) antes de escribir nada, y se persiste cifrado. Ninguna lectura de la API devuelve el secreto, ningún error ni respuesta de prueba lo cita, no se puede filtrar ni ordenar por él, y solo el servidor lo descifra, dentro de `tools`, para entregárselo al descriptor.

### Casos exhaustivos

| #  | Situación                                                                                              | Resultado                                                                                                                                  |
| -- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Crear con proveedor `SFTP` y secreto válido                                                            | El secreto se descifra solo para parsearlo con el descriptor del proveedor, se guarda cifrado (el texto cifrado descifra al valor enviado) y el estado queda `CONFIGURED` |
| 2  | Crear o actualizar con un secreto que el parser rechaza                                                | `400` `tools.error.fileStorageSecretInvalid`, con el mensaje del parser (nombra el campo, nunca un valor); no se escribe nada               |
| 3  | Secreto enviado sin proveedor en el registro resultante                                                | `400` `tools.error.fileStorageSecretWithoutProvider`; no se escribe nada                                                                   |
| 4  | Crear sin secreto                                                                                      | `400`: un almacenamiento nuevo siempre necesita secreto                                                                                    |
| 5  | Actualizar con proveedor distinto del almacenado y sin secreto nuevo                                   | `400` `tools.error.fileStorageProviderChangeRequiresSecret`; no se escribe nada                                                            |
| 6  | Actualizar con proveedor distinto y secreto nuevo                                                      | El secreto se parsea con el descriptor del proveedor NUEVO                                                                                 |
| 7  | Actualizar sin enviar el secreto (p. ej. solo el nombre)                                               | Se conserva el secreto almacenado sin reescribirlo ni volver a parsearlo                                                                   |
| 8  | Proveedor sin adaptador (p. ej. `AZURE_BLOB`)                                                          | `400` que nombra `provider`; no se almacena nada (el enum de `provider` solo admite `SFTP`)                                                |
| 9  | Cualquier lectura de la API (find, get, paginate) y la respuesta de create                             | `secret` no se devuelve: el campo es de tipo `encrypted` y el handler lo enmascara al formatear la lectura; tampoco aparece el texto cifrado |
| 10 | Un error de validación del secreto con un valor sensible en el secreto (puerto, ruta base, huella, contraseña) | El mensaje nombra el campo, nunca el valor                                                                                         |
| 11 | `where` u `order` sobre `secret` en una consulta                                                       | Rechazado `403` `Errors.MaskedPropertyNotQueryable`, con respuesta idéntica sea cual sea el patrón (sin oráculo); el agregado está registrado en el guardia de propiedades enmascaradas |
| 12 | El servidor no puede descifrar el secreto almacenado (otro par de claves, valor corrupto)              | La escritura falla con `INVALID_CREDENTIALS` (`CONFIGURATION`); no se llama al proveedor y el error no cita el secreto                     |
| 13 | El secreto almacenado ya no pasa el parser actual                                                      | La escritura falla con `INVALID_SECRET` cuyo mensaje nombra el campo sin valores                                                           |
| 14 | El parser lanza un error que no es `FileStorageError`                                                  | El error sube sin traducir: no se presenta como secreto inválido                                                                           |
| 15 | La respuesta o el registro de una prueba de conexión, con éxito o con fallo                            | Solo `success` y `errorCode`; el estado escrito no lleva el secreto, ni en claro ni cifrado                                                |

### Asunciones a verificar

- **[ASUNCIÓN]** caso 4: `secret` es `nullable: false` y `toolsFileStorageResolveSecret` lo rechaza con `fileStorageProviderChangeRequiresSecret` solo si hay proveedor distinto del almacenado; el rechazo de «create sin secreto» lo prueba `'requires a secret on create'` a nivel de la función, pero ningún test de handler ni e2e lo afirma con la validación de `@ApplySchema` delante.
- **[ASUNCIÓN]** caso 11 (parte relacional): `BusinessPartnerPortalLegalEntity` está registrado en `auroraFieldSchemas` sin propiedad enmascarada propia para que el guardia siga la relación `archiveFileStorage` hasta `ToolsFileStorage`, pero ningún test consulta `where: { archiveFileStorage: { secret } }` desde la sociedad; el test estructural solo afirma el registro y el destino de la relación.

### Implementa

- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.ts:26-76` — `toolsFileStorageResolveSecret`: aplica las reglas de secreto de create y update-by-id sobre un payload ya pasado por `@ApplySchema` (secreto cifrado, sin estado); descifra, parsea con el descriptor y marca `CONFIGURED` (casos 1-7, 14).
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.ts:37-47` — secreto omitido: cambio de proveedor `400`; si no, conserva el secreto y el estado (casos 5, 7).
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.ts:49-55` — secreto sin proveedor, `400` (caso 3).
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.ts:58-71` — descifra el secreto nuevo y lo parsea con `providers.descriptor(provider)`; el único texto del secreto que llega al error es el mensaje del parser; lo que no es `FileStorageError` se relanza (casos 2, 6, 10, 14).
- `backend/src/@app/tools/file-storage/domain/tools-file-storage.field-schema.ts:31-36` — `provider` enum solo `SFTP` (caso 8).
- `backend/src/@app/tools/file-storage/domain/tools-file-storage.field-schema.ts:37-43` — `secret` de tipo `encrypted`, no nulo, `minLength: 1` (casos 1, 4, 9).
- `backend/src/@app/tools/file-storage/application/create/tools-create-file-storage.handler.ts:34` — aplica la resolución tras `@ApplySchema` en la creación (casos 1-4).
- `backend/src/@app/tools/file-storage/application/update/tools-update-file-storage-by-id.handler.ts:46` — la aplica sobre el registro persistido leído por el servicio (ciphertext crudo, no enmascarado) (casos 2-7).
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-writer.service.ts:63-80` — descifra el secreto y lo entrega solo al descriptor; sin descifrar: `FileStorageError` `INVALID_CREDENTIALS` sin llamar al proveedor (casos 12, 13).
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.ts:43-61` — descifra para la prueba; secreto indescifrable no llama al proveedor (caso 12); la salida solo lleva `success`/`errorCode` (caso 15).
- `backend/src/@config/drizzle/aurora-field-schemas.ts:137` — registra `ToolsFileStorage` en el guardia de propiedades enmascaradas (caso 11).

### Tests

- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > parses the DECRYPTED secret with the descriptor of the provider and sets CONFIGURED'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > rejects a malformed secret naming the field and never carrying a value of it'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > keeps the stored secret when an update omits it'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > requires a new secret when the provider changes'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > accepts a provider change that comes with a new secret, parsed by the NEW provider'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > requires a secret on create'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > rejects a secret that arrives without any provider'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > lets an unexpected parser error surface instead of reporting it as a bad secret'`
- `backend/src/@app/tools/file-storage/application/tools-file-storage-write-handlers.spec.ts:'tools/file-storage create and update handlers > create > stores the secret encrypted and the status CONFIGURED'`
- `backend/src/@app/tools/file-storage/application/tools-file-storage-write-handlers.spec.ts:'tools/file-storage create and update handlers > create > rejects a malformed secret and writes nothing'`
- `backend/src/@app/tools/file-storage/application/tools-file-storage-write-handlers.spec.ts:'tools/file-storage create and update handlers > update > rejects a malformed secret and writes nothing'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-writer.service.spec.ts:'ToolsFileStorageWriterService > write > answers CONFIGURATION / INVALID_CREDENTIALS for a secret it cannot decrypt, without a provider call or the secret'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-writer.service.spec.ts:'ToolsFileStorageWriterService > write > lets the INVALID_SECRET of a secret that no longer parses through, with no secret value'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.spec.ts:'ToolsFileStorageConnectionTestService > carries no secret, plain or encrypted, in its result or in what it records'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > A valid secret is stored encrypted, the status is CONFIGURED and no read returns the secret'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > The creating response carries no secret either'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > A provider with no adapter (AZURE_BLOB) is rejected naming the provider and nothing is stored'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > A malformed secret names the field and echoes no value: 400 and nothing is stored'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > A secret without hostKeyFingerprint is rejected naming the field and nothing is stored'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > An update with a malformed secret is rejected and the stored secret and status are untouched'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > Filtering by the secret is refused > a where on the secret is rejected whatever the prefix'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > Filtering by the secret is refused > an order by the secret is rejected'`
- `backend/src/@config/drizzle/aurora-field-schemas.spec.ts:'auroraFieldSchemas > exactly ten aggregates declare a masked property of their own'`
- `backend/src/@config/drizzle/aurora-field-schemas.spec.ts:'auroraFieldSchemas > registers BusinessPartnerPortalLegalEntity with no masked property: the secrets live on the related ToolsMailbox and ToolsFileStorage'`

### Reglas relacionadas

- **BR-TOOLS-FILE-STORAGE-002** — el estado `CONFIGURED` que deja un secreto nuevo y válido.
- **BR-TOOLS-MAILBOX-001** — mismo patrón (proveedor, secreto JSON cifrado, parser del adaptador) en el catálogo de buzones.

---

## BR-TOOLS-FILE-STORAGE-002 — El estado del almacenamiento de ficheros lo mantiene el servidor: un secreto nuevo lo deja en CONFIGURED y una prueba de conexión en VERIFIED o CONNECTION_ERROR; una escritura fallida no lo cambia

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | `openspec/changes/archive/2026-11-09-add-tools-file-storage/proposal.md`                    |
| Trigger en | tools/file-storage (create, update-by-id, test-connection) y quien use `TOOLS_FILE_STORAGE_WRITER.testConnection` (p. ej. la prueba de archivo de la sociedad en business-partner-portal) |
| Efecto en  | tools/file-storage — `status`, `secret`                                                     |

Severidad `blocking`: `status` es un dato que el cliente no puede escribir y que muestra la pantalla del catálogo; si lo cambiara una escritura aislada o un cliente, dejaría de reflejar la última prueba real.

### Enunciado

`status` lo escribe solo el servidor (`readOnly` para el cliente: se rechaza en los inputs). Guardar un secreto nuevo y válido deja el almacenamiento en `CONFIGURED`; una prueba de conexión correcta, en `VERIFIED`; una prueba fallida, o con un secreto indescifrable, en `CONNECTION_ERROR`. Solo una prueba de conexión cambia el estado: una escritura de fichero fallida no lo toca, y una actualización que omite el secreto conserva secreto y estado.

### Diagrama de cascada

```
create / update con secreto nuevo válido ──▶ CONFIGURED
prueba de conexión correcta ───────────────▶ VERIFIED
prueba fallida / secreto indescifrable ────▶ CONNECTION_ERROR
update sin secreto (p. ej. solo el nombre) ─▶ sin cambio
escritura de fichero (write) ───────────────▶ sin cambio (nunca llega al servicio de prueba)
```

### Casos exhaustivos

| #  | Situación                                                                                               | Resultado                                                                                                                         |
| -- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Crear con secreto válido                                                                                | Estado `CONFIGURED`                                                                                                               |
| 2  | Actualizar con secreto nuevo válido, desde cualquier estado (también `VERIFIED` o `CONNECTION_ERROR`)   | Estado `CONFIGURED`                                                                                                               |
| 3  | Actualizar sin enviar secreto y con el mismo proveedor                                                  | Se conserva el secreto y el estado (p. ej. `VERIFIED` tras renombrar)                                                             |
| 4  | Actualizar con secreto que el parser rechaza                                                            | `400`; secreto y estado almacenados no cambian                                                                                    |
| 5  | Cambiar el proveedor sin secreto nuevo                                                                  | `400`; nada cambia                                                                                                                |
| 6  | El cliente envía `status` en un create o update                                                         | Rechazado: GraphQL lo rechaza en el input (`GRAPHQL_VALIDATION_FAILED`, nombra `status`) y `@ApplySchema` (`status: property is readonly`) en la capa REST/handler; no se escribe nada |
| 7  | Prueba de conexión correcta                                                                             | `VERIFIED`; respuesta `{ success: true }`                                                                                         |
| 8  | Prueba de conexión fallida (el descriptor responde `success: false` con `errorCode`)                    | `CONNECTION_ERROR`; respuesta con `success: false` y el `errorCode` (incluido si estaba `VERIFIED`)                               |
| 9  | Prueba de un almacenamiento en `CONNECTION_ERROR` que ahora funciona                                    | Vuelve a `VERIFIED`                                                                                                               |
| 10 | Prueba cuando el estado resultante ya es el almacenado                                                  | No se escribe nada (solo el delta, `Obj.diffAtomic`)                                                                              |
| 11 | Prueba con un secreto almacenado que el servidor no puede descifrar                                     | `CONNECTION_ERROR` con `INVALID_CREDENTIALS`, sin llamar al proveedor                                                             |
| 12 | Prueba con un id inexistente                                                                            | `404` `tools.error.fileStorageNotFound`; ni se prueba ni se escribe                                                               |
| 13 | El proveedor lanza un error que no es `FileStorageError` durante la prueba                              | El error sube; el estado no se escribe                                                                                            |
| 14 | La prueba se lanza desde el puerto `TOOLS_FILE_STORAGE_WRITER.testConnection` (consumidor)              | Pasa por el mismo servicio que la pantalla de `tools`: mismo resultado y mismo estado                                             |
| 15 | Escritura de fichero fallida (`write`): conexión, credenciales indescifrables, secreto que ya no parsea | El error sube al llamante; el estado no se escribe ni se lanza ninguna prueba                                                     |
| 16 | La prueba de conexión del adaptador SFTP                                                                | Escribe un sondeo `.aurora-file-storage-probe-<ms>-<hex>` en la raíz del secreto por la ruta de sobrescritura y nunca lo borra; el nombre cambia en cada prueba |

### Asunciones a verificar

- **[ASUNCIÓN]** caso 6, parte `@ApplySchema`: lo prueba `'rejects a client payload that carries a status'` a nivel de handler; el rechazo de GraphQL lo prueba el e2e. Ningún test afirma el rechazo por REST con HTTP real.
- **[ASUNCIÓN]** caso 15: el test solo afirma que `write` no invoca al servicio de prueba (`connectionTest.main`); que `write` no escriba el estado por otra vía se deduce de que el servicio de escritura no depende del servicio de actualización.

### Implementa

- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.ts:73` — un secreto nuevo válido marca `CONFIGURED` (casos 1, 2).
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.ts:37-47` — sin secreto no se toca ni secreto ni estado; cambio de proveedor `400` (casos 3, 5).
- `backend/src/@app/tools/file-storage/domain/tools-file-storage.field-schema.ts:44-50` — `status` `readOnly: true` (caso 6).
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.ts:33-61` — `main`: lee el registro persistido, decide el resultado (`INVALID_CREDENTIALS` sin llamar al proveedor si no descifra), registra el estado y devuelve el resultado (casos 7-9, 11-13).
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.ts:64-79` — `record`: `VERIFIED` o `CONNECTION_ERROR` por el servicio de actualización, que un payload de cliente no alcanza; solo escribe el delta (casos 7-10).
- `backend/src/@app/tools/file-storage/application/test-connection/tools-test-connection-file-storage.handler.ts:22-31` — el handler delega en el servicio; sin `@ApplySchema` a propósito, porque solo lee `payload.id` y el estado se escribe por el servicio (caso 7, 8).
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-writer.service.ts:82-84` — `testConnection` del puerto delega en el mismo servicio de prueba (caso 14).
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-writer.service.ts:53-80` — `write` nunca llama al servicio de prueba ni escribe estado (caso 15).
- `backend/src/@aurora/modules/file-storage/sftp/sftp-descriptor.ts:35-48` — `testConnection` del adaptador SFTP: sondeo con `PROBE_PREFIX` (`:23`), sin borrarlo (caso 16).

### Tests

- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.spec.ts:'ToolsFileStorageConnectionTestService > tests with the DECRYPTED secret and records VERIFIED'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.spec.ts:'ToolsFileStorageConnectionTestService > records CONNECTION_ERROR and answers the code when the test fails'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.spec.ts:'ToolsFileStorageConnectionTestService > moves a failing file storage back to VERIFIED when the test succeeds'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.spec.ts:'ToolsFileStorageConnectionTestService > writes only the delta: nothing when the status does not change'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.spec.ts:'ToolsFileStorageConnectionTestService > records a secret this server cannot decrypt as CONNECTION_ERROR / INVALID_CREDENTIALS and never calls the provider'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.spec.ts:'ToolsFileStorageConnectionTestService > rejects an unknown file storage without testing or writing'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.spec.ts:'ToolsFileStorageConnectionTestService > lets an unexpected provider error surface and leaves the status alone'`
- `backend/src/@app/tools/file-storage/application/test-connection/tools-test-connection-file-storage.handler.spec.ts:'ToolsTestConnectionFileStorageHandler > delegates to the connection-test service with the id and returns its answer'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-writer.service.spec.ts:'ToolsFileStorageWriterService > write > never touches the status: a failed write is not a connection test'`
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-writer.service.spec.ts:'ToolsFileStorageWriterService > testConnection > delegates to the connection-test service, the one that records the status'`
- `backend/src/@bridges/tools/file-storage/adapters/tools-file-storage-writer.adapter.spec.ts:'ToolsFileStorageWriterAdapter > delegates the connection test to the writer service'`
- `backend/src/@aurora/modules/file-storage/sftp/sftp-descriptor.spec.ts:'sftpDescriptor > testConnection > writes a probe at the root through the overwrite path and succeeds'`
- `backend/src/@aurora/modules/file-storage/sftp/sftp-descriptor.spec.ts:'sftpDescriptor > testConnection > never deletes the probe'`
- `backend/src/@aurora/modules/file-storage/sftp/sftp-descriptor.spec.ts:'sftpDescriptor > testConnection > uses a different probe name on every test'`
- `backend/src/@app/tools/file-storage/application/tools-file-storage-write-handlers.spec.ts:'tools/file-storage create and update handlers > create > stores the secret encrypted and the status CONFIGURED'`
- `backend/src/@app/tools/file-storage/application/tools-file-storage-write-handlers.spec.ts:'tools/file-storage create and update handlers > create > rejects a client payload that carries a status'`
- `backend/src/@app/tools/file-storage/application/tools-file-storage-write-handlers.spec.ts:'tools/file-storage create and update handlers > update > leaves the stored secret and status alone when the name changes and no secret is sent'`
- `backend/src/@app/tools/file-storage/application/tools-file-storage-write-handlers.spec.ts:'tools/file-storage create and update handlers > update > sets CONFIGURED when a new valid secret arrives'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-resolve-secret.function.spec.ts:'toolsFileStorageResolveSecret > resets a failing file storage to CONFIGURED when a new valid secret arrives'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > Editing the name keeps the secret and the status'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > A new secret resets a failing file storage to CONFIGURED'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > An update with a malformed secret is rejected and the stored secret and status are untouched'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > The client cannot set the status: GraphQL rejects it in the inputs > create input rejects status and nothing is stored'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > secret and status > The client cannot set the status: GraphQL rejects it in the inputs > update input rejects status and the stored status is unchanged'`

### Reglas relacionadas

- **BR-TOOLS-FILE-STORAGE-001** — el secreto que, al validarse y guardarse, deja el estado en `CONFIGURED`.
- **BR-TOOLS-MAILBOX-002** — mismo patrón de estado mantenido por el servidor en el catálogo de buzones.
- **BR-BPP-PURCHASE-INVOICE-HEADER-058** — el archivado de la factura y su reencolado tras una prueba de conexión correcta de la sociedad (consumidor del puerto `testConnection`). Su enunciado aún habla del «FTP de la sociedad»: confirmar si debe actualizarse (regla nueva, no editar el enunciado de una activa).

---

## BR-TOOLS-FILE-STORAGE-003 — Un almacenamiento de ficheros que otro contexto referencia no se puede borrar

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | `openspec/changes/archive/2026-11-09-add-tools-file-storage/proposal.md`                    |
| Trigger en | tools/file-storage — `toolsDeleteFileStorageById`, `toolsDeleteFileStorages` (y sus rutas REST) |

Severidad `blocking`: borrar un almacenamiento referenciado dejaría al consumidor (el archivo de facturas de la sociedad) apuntando a un destino inexistente, sin forma de escribir.

### Enunciado

Un consumidor referencia un almacenamiento con una clave foránea real a `tools_file_storage` (`ON DELETE RESTRICT`); al borrar uno referenciado, Postgres rechaza el borrado y el handler lo traduce a `409` `tools.error.fileStorageInUse` con un mensaje fijo que no nombra al consumidor, porque `tools` no conoce a sus consumidores. Cualquier otro error del borrado se devuelve sin cambios.

### Casos exhaustivos

| #  | Situación                                                                                               | Resultado                                                                                                                  |
| -- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1  | Borrado por id de un almacenamiento sin referencias                                                     | Se borra y se devuelve el almacenamiento                                                                                   |
| 2  | Borrado por id de un almacenamiento que una sociedad usa (`archive_file_storage_id`, `ON DELETE RESTRICT`) | `409` `tools.error.fileStorageInUse`, «The file storage is in use and cannot be deleted»; el almacenamiento y la sociedad no cambian |
| 3  | Postgres responde `23503` foreign_key_violation (FK `NO ACTION`)                                        | Igual que el caso 2                                                                                                        |
| 4  | Postgres responde `23001` restrict_violation (FK `RESTRICT`)                                            | Igual que el caso 2                                                                                                        |
| 5  | Borrado masivo cuya consulta incluye algún almacenamiento referenciado                                  | `409` `tools.error.fileStorageInUse`; no se borra ninguno de los de la petición                                            |
| 6  | Borrado masivo sin ningún almacenamiento referenciado                                                   | Se borran los de la consulta                                                                                               |
| 7  | La respuesta de error del caso 2, 3, 4 o 5                                                              | No nombra la tabla, el contexto ni el registro que referencia (ni siquiera el detalle del driver)                          |
| 8  | El borrado falla por otra causa (otro SQLSTATE, un error sin `cause`, un valor que no es `Error`)       | El error original se propaga sin traducir                                                                                  |
| 9  | El almacenamiento no existe (borrado por id)                                                            | `404`, antes de intentar el borrado                                                                                        |
| 10 | Un consumidor guarda un id de almacenamiento sin declarar la FK                                         | Nada impide el borrado: la protección la declara el consumidor, no la infiere `tools`                                      |

### Asunciones a verificar

- **[ASUNCIÓN]** caso 9: el handler por id lanza `NotFoundException` antes del borrado (`:31-33`), pero `tools-delete-file-storage.handlers.spec.ts` no tiene un test del id desconocido.
- **[ASUNCIÓN]** caso 10: se deduce de que el handler no consulta consumidores y solo traduce el error de Postgres; ningún test lo afirma.
- **[ASUNCIÓN]** caso 6: el borrado masivo sin referenciados solo lo prueba el e2e `'An unused file storage is deleted'` para el borrado por id; el masivo feliz no tiene test propio.

### Implementa

- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-errors.function.ts:23-46` — `toolsFileStorageTranslateDeleteError`: `23503` y `23001` del `cause` de Drizzle (`FILE_STORAGE_IN_USE_CODES`, `:26`) a `ConflictException` 409 sin nombrar al consumidor; el resto, sin cambios (casos 2-4, 7, 8).
- `backend/src/@app/tools/file-storage/application/delete/tools-delete-file-storage-by-id.handler.ts:29-40` — 404 si no existe y traducción del error del borrado (casos 1, 2, 9).
- `backend/src/@app/tools/file-storage/application/delete/tools-delete-file-storages.handler.ts:29-37` — misma traducción en el borrado masivo (casos 5, 6).
- `backend/src/@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.ts:40-43` — consumidor de referencia: `archive_file_storage_id` con `onDelete: 'restrict'` (casos 2, 10).
- `backend/src/database/migrations/drizzle/20261108212533_add-tools-file-storage/migration.sql` — `ADD CONSTRAINT ... FOREIGN KEY ("archive_file_storage_id") REFERENCES "tools_file_storage"("id") ON DELETE RESTRICT` (casos 2, 4).

### Tests

- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-errors.function.spec.ts:'toolsFileStorageTranslateDeleteError > translates SQLSTATE %s (%s) into the 409 fileStorageInUse'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-errors.function.spec.ts:'toolsFileStorageTranslateDeleteError > never names the referencing table that the driver detail carries'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-errors.function.spec.ts:'toolsFileStorageTranslateDeleteError > returns any other error unchanged'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-errors.function.spec.ts:'toolsFileStorageTranslateDeleteError > returns a value that is not an Error unchanged'`
- `backend/src/@app/tools/file-storage/application/delete/tools-delete-file-storage.handlers.spec.ts:'tools/file-storage delete handlers > delete by id > deletes an unreferenced file storage and returns it'`
- `backend/src/@app/tools/file-storage/application/delete/tools-delete-file-storage.handlers.spec.ts:'tools/file-storage delete handlers > delete by id > turns a 23503 violation into the translated 409 without naming the consumer'`
- `backend/src/@app/tools/file-storage/application/delete/tools-delete-file-storage.handlers.spec.ts:'tools/file-storage delete handlers > delete by id > lets any other error through unchanged'`
- `backend/src/@app/tools/file-storage/application/delete/tools-delete-file-storage.handlers.spec.ts:'tools/file-storage delete handlers > bulk delete > turns a 23503 violation into the translated 409'`
- `backend/src/@app/tools/file-storage/application/delete/tools-delete-file-storage.handlers.spec.ts:'tools/file-storage delete handlers > bulk delete > lets any other error through unchanged'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > deletion > A file storage a legal entity uses cannot be deleted: 409 tools.error.fileStorageInUse, nothing changes'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > deletion > A bulk delete that includes a file storage a legal entity uses is refused: 409 and both remain'`
- `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts:'tools/file-storage catalog (e2e) > deletion > An unused file storage is deleted'`

### Reglas relacionadas

- **BR-TOOLS-FILE-STORAGE-001** — el catálogo que referencian los consumidores por id (`archiveFileStorageId`).
- **BR-TOOLS-MAILBOX-005** — misma regla para el catálogo de buzones.
- **BR-BPP-PURCHASE-INVOICE-HEADER-058** — el archivado de facturas que depende de que el almacenamiento de la sociedad siga existiendo (confirmar vigencia de su texto, que habla de «FTP»).

---

## BR-TOOLS-FILE-STORAGE-004 — Probar un secreto sin guardar no escribe nada (ni registro ni estado) y ninguna respuesta ni error cita el secreto

| Campo     | Valor                                                                                      |
| --------- | ------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                   |
| Severidad | `blocking`                                                                                 |
| Origen    | `openspec/changes/archive/2026-11-10-add-tools-unsaved-secret-connection-test/proposal.md` |

Severidad `blocking`: la prueba recibe credenciales en claro; si escribiera un registro o un estado pisaría un almacenamiento que funciona, y si las citara en una respuesta, un error o un log las filtraría.

### Enunciado

La prueba de un secreto sin guardar (`toolsTestUnsavedConnectionFileStorage`, `POST tools/file-storage/test-unsaved-connection`) recibe `provider` y `secret` en claro, valida el secreto con el mismo parser del descriptor que usa el guardado (BR-TOOLS-FILE-STORAGE-001) y solo entonces lo prueba contra el destino con el descriptor; no lee, crea ni modifica ningún almacenamiento y no cambia ningún estado (`VERIFIED` y `CONNECTION_ERROR` siguen saliendo solo de la prueba del secreto almacenado, BR-TOOLS-FILE-STORAGE-002). Ni la respuesta ni un error citan el secreto, y quien puede crear o actualizar almacenamientos puede probar.

### Casos exhaustivos

| #  | Situación                                                                                                   | Resultado                                                                                                                                                                      |
| -- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Secreto válido y el destino lo acepta                                                                       | `{ success: true }`; el descriptor recibe el secreto en claro (sin cifrar) y no se escribe nada                                                                               |
| 2  | El destino rechaza las credenciales o no responde                                                           | `{ success: false, errorCode }` tal como lo da el puerto de escritura (p. ej. `INVALID_CREDENTIALS`); la respuesta lleva solo `success` y `errorCode`; ningún estado cambia   |
| 3  | Secreto que el parser rechaza (p. ej. SFTP sin `hostKeyFingerprint`)                                        | `400` `tools.error.fileStorageSecretInvalid` que nombra el campo y nunca un valor; no se contacta al destino                                                                  |
| 4  | Proveedor fuera del catálogo (incluido un nombre como `toString`)                                           | `400` `tools.error.fileStorageProviderNotSupported` que nombra `provider`; no se busca descriptor ni se contacta al destino                                                   |
| 5  | El parser o el descriptor lanzan un error que no es `FileStorageError` (un fallo, no una respuesta)         | El error sube sin traducir: no se presenta como secreto inválido ni como resultado de la prueba                                                                               |
| 6  | Probar un secreto sin guardar mientras hay un almacenamiento guardado como `VERIFIED` con el mismo destino  | Ese almacenamiento conserva su secreto y su estado `VERIFIED`, responda lo que responda la prueba (incluso un fallo); no se crea ninguna fila                                 |
| 7  | Estructura del handler                                                                                      | Solo se inyecta el catálogo de proveedores: sin servicio de búsqueda ni de actualización, el handler no puede leer ni escribir una fila; sin `@ApplySchema`, que cifraría el secreto en claro antes de `main()` |
| 8  | Cuenta con solo `tools.fileStorage.create` o con solo `tools.fileStorage.update`                            | La prueba se ejecuta (basta cualquiera de las dos, en REST y en GraphQL)                                                                                                      |
| 9  | Cuenta sin `create` ni `update` (p. ej. solo `tools.fileStorage.get`)                                       | `403` en REST y error de permiso en GraphQL; no se prueba nada                                                                                                                |
| 10 | La prueba del secreto almacenado (por id)                                                                   | No cambia: sigue exigiendo `tools.fileStorage.update` y es la única vía a `VERIFIED` / `CONNECTION_ERROR` (BR-TOOLS-FILE-STORAGE-002)                                         |
| 11 | Pantalla de detalle: en alta, o en edición con el campo secreto editado y no vacío (`dirty` y `trim() !== ''`) | El botón prueba el contenido del campo con el proveedor elegido en el formulario mediante la prueba sin guardar; tras ella no se recarga el registro, así que el estado mostrado no cambia |
| 12 | Pantalla de detalle: en edición con el campo secreto sin editar o vaciado                                   | El botón prueba el secreto almacenado por id, recarga solo el estado mostrado y conserva las ediciones sin guardar del formulario (p. ej. el nombre)                           |
| 13 | Pantalla de detalle: en alta con el campo secreto vacío, o sin proveedor elegido                            | El botón queda deshabilitado; un formulario con cambios sin guardar no lo deshabilita                                                                                     |

### Implementa

- `backend/src/@app/tools/file-storage/application/test-unsaved-connection/tools-test-unsaved-connection-file-storage.handler.ts:32-46` — `main`: valida el secreto en claro con `toolsFileStorageParseSecret` y devuelve tal cual el resultado de `descriptor(provider).testConnection(secret)`; sin lectura ni escritura de filas (casos 1-3, 5, 6).
- `backend/src/@app/tools/file-storage/application/test-unsaved-connection/tools-test-unsaved-connection-file-storage.handler.ts:20-28` — constructor con solo `FileStorageCatalogProviders` y ausencia deliberada de `@ApplySchema` (caso 7).
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-parse-secret.function.ts:20-46` — `toolsFileStorageParseSecret`: proveedor desconocido a `400` antes de buscar el descriptor, `FileStorageError` a `400` que nombra el campo, cualquier otro error se relanza (casos 3-5).
- `backend/src/@api/tools/file-storage/resolvers/tools-test-unsaved-connection-file-storage.resolver.ts:15` y `backend/src/@api/tools/file-storage/controllers/tools-test-unsaved-connection-file-storage.controller.ts:15` — `@Auth('tools.fileStorage.create', 'tools.fileStorage.update')`: basta cualquiera de los dos permisos (casos 8, 9).
- `backend/src/@app/tools/file-storage/shared/services/tools-file-storage-connection-test.service.ts:43-61` — la prueba por id, que no se toca y es la única que registra estado (caso 10).
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-form.component.ts:242-252` — `secretEdited` (campo `dirty` y no vacío) y `unsavedTestInput()` con el proveedor y el secreto actuales (casos 11-13).
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-detail.component.ts:157-167` — `usesUnsavedTest` y `testDisabled`: eligen la prueba por el estado del campo, no del formulario entero (casos 11-13).
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-detail.component.ts:190-198` — `onTestConnection`: despacha a la prueba sin guardar o a la de por id (casos 11, 12).
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/use-file-storage-connection-test.ts:73-75` — `testUnsaved`: no recarga el registro porque ningún estado cambió (caso 11).

### Tests

- `backend/src/@app/tools/file-storage/application/test-unsaved-connection/tools-test-unsaved-connection-file-storage.handler.spec.ts:'ToolsTestUnsavedConnectionFileStorageHandler > parses the plaintext secret BEFORE testing it, with the descriptor of the provider'`
- `backend/src/@app/tools/file-storage/application/test-unsaved-connection/tools-test-unsaved-connection-file-storage.handler.spec.ts:'ToolsTestUnsavedConnectionFileStorageHandler > rejects an invalid secret with a 400 naming the field and never reaches the descriptor test'`
- `backend/src/@app/tools/file-storage/application/test-unsaved-connection/tools-test-unsaved-connection-file-storage.handler.spec.ts:'ToolsTestUnsavedConnectionFileStorageHandler > returns a failing result exactly as the descriptor gives it'`
- `backend/src/@app/tools/file-storage/application/test-unsaved-connection/tools-test-unsaved-connection-file-storage.handler.spec.ts:'ToolsTestUnsavedConnectionFileStorageHandler > returns a passing result exactly as the descriptor gives it'`
- `backend/src/@app/tools/file-storage/application/test-unsaved-connection/tools-test-unsaved-connection-file-storage.handler.spec.ts:'ToolsTestUnsavedConnectionFileStorageHandler > lets an unexpected error of the descriptor surface'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-parse-secret.function.spec.ts:'toolsFileStorageParseSecret > parses the plaintext with the descriptor chosen by the provider'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-parse-secret.function.spec.ts:'toolsFileStorageParseSecret > maps a FileStorageError to a 400 that names the field and never carries a value'`
- `backend/src/@app/tools/file-storage/shared/functions/tools-file-storage-parse-secret.function.spec.ts:'toolsFileStorageParseSecret > rethrows any other error instead of reporting it as a bad secret'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > results > REST answers success for a working secret and hands the descriptor the PLAINTEXT secret'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > results > REST answers the failure code of the writer port for rejected credentials'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > results > GraphQL answers success and failure with the same shape'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > a malformed secret > REST rejects it with a 400 naming the field, echoing no value, without contacting the server'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > a malformed secret > GraphQL rejects it with an error naming the field and no value'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > it writes nothing > a stored VERIFIED file storage keeps its secret and status, and no row is created'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > permissions > an account with only create passes'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > permissions > an account with only update passes'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > permissions > an account with only get is forbidden on REST and nothing is tested'`
- `backend/test/acceptance/tools/file-storage-unsaved-connection-test.e2e-spec.ts:'tools/file-storage unsaved connection test (e2e) > permissions > an account with only get is forbidden on GraphQL and nothing is tested'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-form.component.spec.ts:'secretEdited turns true when the user types a secret'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-form.component.spec.ts:'secretEdited is false again when the field is emptied (edit mode keeps the stored secret)'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-form.component.spec.ts:'unsavedTestInput carries the CURRENT provider and secret of the form'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-form.component.spec.ts:'unsavedTestInput is null while no provider is selected'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-form.component.spec.ts:'shows the status of the refreshed record without touching the typed edits'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-detail.component.spec.ts:'edit mode: the button stays enabled on a dirty form'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-detail.component.spec.ts:'edit mode with an EDITED secret: tests the form data, not the stored one'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-detail.component.spec.ts:'edit mode with an emptied secret: falls back to the id-based test'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/file-storage-detail.component.spec.ts:'id-based test: refreshes the shown status and keeps the unsaved edits'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/use-file-storage-connection-test.spec.ts:'testUnsaved sends the provider and secret to the stateless mutation and toasts success'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/use-file-storage-connection-test.spec.ts:'testUnsaved toasts the TRANSLATED errorCode of a refused credential'`
- `frontend/src/app/domains/admin/apps/tools/file-storage/features/use-file-storage-connection-test.spec.ts:'testUnsaved never reloads the record: no status changed'`

### Reglas relacionadas

- **BR-TOOLS-FILE-STORAGE-001** — el parser del descriptor que valida el secreto es el mismo que el del guardado; la prueba sin guardar lo reutiliza (`toolsFileStorageParseSecret`).
- **BR-TOOLS-FILE-STORAGE-002** — el estado solo lo cambian el guardado (`CONFIGURED`) y la prueba del secreto almacenado; la prueba sin guardar no lo toca.
- **BR-TOOLS-MAILBOX-006** — misma regla para el catálogo de buzones.
