---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/legal-entity
last_updated: 2026-10-28
keywords:
  - legal entity
  - sociedad
  - configuration complete
  - configuracion completa
  - SAP company code
  - codigo de sociedad SAP
  - mailbox credentials
  - credenciales del buzon
  - encrypted
  - cifrado
  - invoice ingestion
  - ingesta de facturas
  - mailbox provider
  - proveedor de correo
  - mailbox ingestion job
  - job de ingesta de buzones
  - credenciales rechazadas
  - rejected credentials
paths:
  - backend/src/@app/business-partner-portal/legal-entity/**
  - backend/src/@api/business-partner-portal/legal-entity/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/**
  - backend/src/@app/business-partner-portal/shared/mailbox-ingestion/**
  - blueprint/business-partner-portal/legal-entity.module.yaml
---

# Reglas de Legal Entity

> **Glosario**:
>
> - **Legal Entity (Sociedad)**: compania de la holding que recibe facturas de proveedor. Tabla de
>   configuracion: sin tenant, sin sincronizacion ERP mas alla del cruce por `externalId`.
> - **isConfigurationComplete**: indicador de solo lectura (`readOnly`) que marca si la sociedad
>   tiene todo lo que necesita el flujo automatico de ingesta de facturas.
> - **mailboxProvider**: proveedor de correo que aloja el buzon de la sociedad (`MICROSOFT_365` o
>   `IMAP`). Es el dato que el puerto de buzones usa para elegir el adaptador y, por tanto, el formato
>   de `mailboxCredentials`.
> - **mailboxCredentials**: secreto que la plataforma presenta al proveedor de correo para leer
>   `mailboxAddress`. Tipo `encrypted`: se guarda cifrado, nunca se devuelve en una lectura.

---

## BR-BPP-LEGAL-ENTITY-001 — isConfigurationComplete se calcula en el backend, nunca lo suministra el cliente

| Campo      | Valor                                          |
| ---------- | ----------------------------------------------- |
| Estado     | `derogated`                                     |
| Severidad  | `blocking`                                      |
| Origen     | retro-documentada (derogada por BR-BPP-LEGAL-ENTITY-003) |
| Trigger en | business-partner-portal/legal-entity (create, update-by-id) |
| Efecto en  | business-partner-portal/legal-entity — columna `isConfigurationComplete` (propio agregado) |

### Enunciado

`isConfigurationComplete` es `true` cuando `externalId`, `mailboxAddress` y `mailboxCredentials`
estan los tres presentes; en cualquier otro caso es `false`. El valor lo calcula el handler de
creacion y el de actualizacion, nunca el cliente: el campo es `readOnly` en el esquema, así que
`@ApplySchema` rechaza con `400` cualquier payload que lo incluya. En la actualizacion, el valor se
recalcula sobre la MEZCLA del registro persistido y el payload: una clave ausente en el payload
conserva el valor persistido; una clave puesta a `null` lo limpia.

### Casos exhaustivos

| # | Caso                                                                          | Resultado                                        |
| - | ------------------------------------------------------------------------------ | --------------------------------------------------- |
| 1 | Crear con `externalId`, `mailboxAddress` y `mailboxCredentials` los tres presentes | `isConfigurationComplete = true` persistido          |
| 2 | Crear sin uno cualquiera de los tres                                           | `isConfigurationComplete = false` persistido         |
| 3 | Actualizar añadiendo la pieza que faltaba (los otros dos ya estaban)          | `isConfigurationComplete` pasa a `true`              |
| 4 | Actualizar poniendo a `null` una pieza antes presente                        | `isConfigurationComplete` pasa a `false`             |
| 5 | Actualizar omitiendo las tres claves de completitud                          | Se conserva el veredicto persistido, sin re-escritura |
| 6 | El payload de creacion o actualizacion incluye `isConfigurationComplete`      | Rechazado con `400` (guardia `readOnly`); no llega al service |

### Implementa

- `business-partner-portal-compute-legal-entity-configuration-complete.function.ts` (eliminado por `add-tools-mailbox-catalog`) — `businessPartnerPortalComputeLegalEntityConfigurationComplete`: función pura, compartida por ambos handlers.
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.ts:31-37` — calcula el indicador sobre el payload (ya saneado por `@ApplySchema`) y lo añade al objeto que recibe el service (casos 1, 2, 6).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.ts:46-54` — recalcula sobre la mezcla persistido+payload por clave (`'externalId' in payload ? payload.externalId : legalEntity.externalId`, etc.; casos 3, 4, 5, 6).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.ts:65-67` — `Obj.diffAtomic<...>({ ...payload, isConfigurationComplete }, legalEntity)`: solo escribe el indicador si cambió (caso 5, sin re-escritura espuria).
- `blueprint/business-partner-portal/legal-entity.module.yaml` — `isConfigurationComplete: type boolean, nullable: false, defaultValue: false, readOnly: true` (la guardia `readOnly` de `@ApplySchema`/`sanitizeRecord` cierra el caso 6).

### Tests

- `business-partner-portal-compute-legal-entity-configuration-complete.function.spec.ts:'returns true when externalId, mailboxAddress and mailboxCredentials are all present'` (eliminado por `add-tools-mailbox-catalog`) (caso 1).
- `business-partner-portal-compute-legal-entity-configuration-complete.function.spec.ts:'returns false when externalId is missing'` (eliminado por `add-tools-mailbox-catalog`) (caso 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.spec.ts:'persists isConfigurationComplete=true when externalId, mailboxAddress and mailboxCredentials are all present'` (caso 1).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.spec.ts:'persists isConfigurationComplete=false when externalId is missing'` (caso 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.spec.ts:'rejects a client payload that carries isConfigurationComplete — readOnly guard, never reaches the service'` (caso 6).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'flips isConfigurationComplete to true when the payload adds the last missing piece'` (caso 3).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'flips isConfigurationComplete to false when the payload nulls a previously-present field'` (caso 4).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'keeps the persisted verdict when the payload omits all three completeness fields'` (caso 5).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'rejects a client payload that carries isConfigurationComplete — readOnly guard, never reaches the service'` (caso 6).

### Reglas relacionadas

- **BR-BPP-LEGAL-ENTITY-002** — una de las tres piezas de completitud (`mailboxCredentials`) es
  precisamente el campo que esta regla nunca lee en texto plano: la comprobación de presencia le
  basta, sin descifrar.

### Derogación

Derogada el 2026-10-09 por **BR-BPP-LEGAL-ENTITY-003** (Backlog T-151).
Razón: la sociedad declara ahora su proveedor de correo (`mailboxProvider`), que pasa a ser la cuarta
pieza de completitud, y el job de ingesta de buzones escribe `isConfigurationComplete = false` cuando
el proveedor rechaza las credenciales guardadas; cambian el enunciado y el resultado de los casos 1 a 5.

---

## BR-BPP-LEGAL-ENTITY-002 — mailboxCredentials se guarda cifrado y ninguna lectura lo devuelve

| Campo      | Valor                                          |
| ---------- | ----------------------------------------------- |
| Estado     | `derogated`                                        |
| Severidad  | `blocking`                                      |
| Origen     | retro-documentada                               |
| Trigger en | business-partner-portal/legal-entity (create, update-by-id) |
| Efecto en  | business-partner-portal/legal-entity — columna `mailbox_credentials` (texto cifrado) |

### Enunciado

`mailboxCredentials` es de tipo `encrypted`: el texto que envía el cliente se cifra
(`Crypt.encryptWithAuroraPublicKey`) antes de persistirse, y ninguna lectura de la API lo devuelve
— `@Format` lo enmascara siempre a `undefined`, igual que `secret` y `password`. El descifrado
(`Crypt.decryptWithAuroraPrivateKey`) es exclusivamente server-side, fuera de este pipeline. Un
payload de actualización que omite la clave no la vuelve a cifrar: el formulario del frontend borra
`mailboxCredentials` del payload cuando se deja en blanco en modo edición, y `Obj.diffAtomic` nunca
escribe una clave ausente del payload.

### Casos exhaustivos

| # | Caso                                                                    | Resultado                                                    |
| - | -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1 | Crear con `mailboxCredentials` en texto plano                            | Lo que llega al create service es ciphertext (`wrappedKey:iv:authTag:cipherText`), no el texto plano |
| 2 | Leer una sociedad con `mailboxCredentials` persistido (find-by-id, API)   | `mailboxCredentials` llega como `undefined`                        |
| 3 | Actualizar omitiendo `mailboxCredentials`                                 | No se re-cifra ni se reescribe el valor persistido                  |
| 4 | El formulario del frontend deja `mailboxCredentials` vacío en modo edición | El campo se elimina del payload antes de enviarlo (no se envía `''`) |
| 5 | El job de ingesta o la prueba de conexión necesitan el secreto para llamar al puerto de buzones | Se lee el registro persistido por un service, se descifra en el servidor con la clave privada y el texto plano solo viaja en la conexión del puerto: no se devuelve, no se registra, no se persiste; un valor que no se puede descifrar se trata como credenciales inválidas |

### Implementa

- `packages/core-back/src/modules/type-handlers/handlers/encrypted.type-handler.ts` — `sanitize` cifra con `Crypt.encryptWithAuroraPublicKey`; `format` siempre devuelve `undefined` (casos 1, 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.ts:26` — `@ApplySchema` con `operation: 'create'` aplica el cifrado antes de que el payload llegue a `main()` (caso 1).
- `backend/src/@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.handler.ts:15` — `@Format` enmascara el valor de retorno de una lectura por API (caso 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.ts:65-67` — `Obj.diffAtomic` sobre las claves propias del payload: una `mailboxCredentials` ausente en el payload nunca se incluye en el delta persistido (caso 3).
- `blueprint/business-partner-portal/legal-entity.module.yaml` — `mailboxCredentials: type encrypted, maxLength: 1022, nullable: true`.
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/features/legal-entity-form.component.ts:492-498` — `submit()` borra `mailboxCredentials` del payload si está vacío en modo `edit` (caso 4).
- `business-partner-portal-legal-entity-mailbox-connection.function.ts` (eliminado por `add-tools-mailbox-catalog`) — `businessPartnerPortalBuildLegalEntityMailboxConnection`: único punto que descifra `mailboxCredentials` (`Crypt.decryptWithAuroraPrivateKey`) y construye la conexión del puerto; lo comparten el job de ingesta y la prueba de conexión (caso 5).

### Tests

- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.spec.ts:'encrypts mailboxCredentials before it reaches the create service — not the plaintext'` (caso 1).
- `backend/src/@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.handler.spec.ts:'masks a persisted mailboxCredentials ciphertext to undefined on read'` (caso 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'does not re-encrypt mailboxCredentials when the payload omits it — no needless write'` (caso 3).
- `business-partner-portal-legal-entity-mailbox-connection.function.spec.ts:'carries the provider, the address and the DECRYPTED secret to the port connection'` (eliminado por `add-tools-mailbox-catalog`) (caso 5).
- `business-partner-portal-legal-entity-mailbox-connection.function.spec.ts:'reports UNDECRYPTABLE — never throws — when the stored secret cannot be decrypted'` (eliminado por `add-tools-mailbox-catalog`) (caso 5).
- `backend/src/@app/business-partner-portal/legal-entity/application/test-mailbox-connection/business-partner-portal-test-mailbox-connection-legal-entity.handler.spec.ts:'never returns the secret nor its ciphertext'` (caso 5).

### Reglas relacionadas

- **BR-BPP-LEGAL-ENTITY-001** — la comprobación de completitud lee la PRESENCIA de
  `mailboxCredentials` (ciphertext u `undefined` según quién la lea), nunca su contenido descifrado.
  Derogada por BR-BPP-LEGAL-ENTITY-003, que conserva esa lectura.

---

### Derogación

Derogada el 2026-10-27 a partir del cambio archivado `openspec/changes/archive/2026-10-28-add-tools-mailbox-catalog/`. Reemplazada por **BR-TOOLS-MAILBOX-001**. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-BPP-LEGAL-ENTITY-003 — isConfigurationComplete exige cuatro piezas, lo calcula el backend y el job de ingesta lo pone a false cuando el buzón rechaza las credenciales

| Campo      | Valor                                          |
| ---------- | ----------------------------------------------- |
| Estado     | `derogated`                                        |
| Severidad  | `blocking`                                      |
| Origen     | Backlog T-151 (ingesta de facturas desde el buzón de cada sociedad; sustituye a BR-BPP-LEGAL-ENTITY-001) |
| Trigger en | business-partner-portal/legal-entity (create, update-by-id, test-mailbox-connection) y job de ingesta de buzones |
| Efecto en  | business-partner-portal/legal-entity — columna `isConfigurationComplete` (propio agregado) |

### Enunciado

`isConfigurationComplete` es `true` cuando `externalId`, `mailboxProvider`, `mailboxAddress` y
`mailboxCredentials` estan los cuatro presentes; en cualquier otro caso es `false`. Lo calculan el
handler de creacion y el de actualizacion, nunca el cliente: el campo es `readOnly` en el esquema, asi
que `@ApplySchema` rechaza con `400` cualquier payload que lo incluya. En la actualizacion, el valor se
recalcula en CADA guardado sobre la MEZCLA del registro persistido y el payload: una clave ausente
conserva su valor persistido; una clave puesta a `null` lo limpia. El valor persistido del propio
indicador no cuenta: solo la presencia de las cuatro piezas.

El job de ingesta de buzones y la prueba de conexion del buzon son los unicos otros escritores. El job
solo escribe `false`: cuando el proveedor de
correo rechaza las credenciales guardadas (`INVALID_CREDENTIALS`), o cuando una sociedad marcada como
completa no tiene en realidad proveedor, direccion o credenciales, o sus credenciales no se pueden
descifrar, persiste `isConfigurationComplete = false`, avisa a los contactos suscritos a
`INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` y omite esa sociedad sin detener a las demas (cada sociedad es
un job propio). El aviso salta solo en esa transicion `true` a `false`: una sociedad con el indicador a
`false` no se encola y por tanto no vuelve a avisar. El indicador vuelve a `true` cuando alguien
guarda la sociedad y el handler de actualizacion lo recalcula, o cuando una prueba de conexion
EXITOSA lo recalcula por presencia sobre el registro persistido (misma funcion pura) y lo escribe
por el service de actualizacion si difiere del persistido, sin enviar aviso; una prueba fallida no
escribe nada. Un fallo transitorio (red, caida del proveedor, carpeta inexistente) no toca el
indicador: solo falla el job de esa sociedad.

### Casos exhaustivos

| # | Caso                                                                                   | Resultado                                                           |
| - | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1 | Crear con `externalId`, `mailboxProvider`, `mailboxAddress` y `mailboxCredentials` los cuatro presentes | `isConfigurationComplete = true` persistido                         |
| 2 | Crear sin uno cualquiera de los cuatro (incluido `mailboxProvider`)                     | `isConfigurationComplete = false` persistido                        |
| 3 | Actualizar añadiendo la pieza que faltaba (los otros tres ya estaban)                   | `isConfigurationComplete` pasa a `true`                             |
| 4 | Actualizar poniendo a `null` una pieza antes presente (incluido `mailboxProvider`)      | `isConfigurationComplete` pasa a `false`                            |
| 5 | Actualizar omitiendo las cuatro claves de completitud                                   | El indicador se recalcula igualmente por presencia sobre el registro persistido: con las cuatro piezas presentes queda `true` (aunque el job lo hubiera puesto a `false`); si falta alguna, `false` |
| 6 | El payload de creacion o actualizacion incluye `isConfigurationComplete`                | Rechazado con `400` (guardia `readOnly`); no llega al service       |
| 7 | El job lee el buzon y el proveedor rechaza las credenciales (al listar o al leer un adjunto) | Persiste `false`, emite el aviso, omite la sociedad; las demas siguen |
| 8 | El job encuentra una sociedad marcada como completa a la que falta proveedor, direccion o credenciales, o con credenciales que no se pueden descifrar | Igual que el caso 7, sin llamar al buzon |
| 9 | El job falla por un error transitorio (`MAILBOX_UNREACHABLE`, `PROVIDER_UNAVAILABLE`, `FOLDER_NOT_FOUND`) | El indicador no cambia, no hay aviso, falla solo el job de esa sociedad |
| 10 | La sociedad inactiva, inexistente o con el indicador a `false` llega al job             | Se omite sin leer el buzon, sin escribir el indicador y sin avisar   |
| 11 | Una sociedad con el indicador a `false` por el job se guarda con la configuracion corregida | El handler recalcula `true` y el siguiente tick vuelve a encolarla (caso 3) |
| 12 | La prueba de conexion del buzon tiene exito sobre una sociedad cuyo indicador persistido difiere del calculado por presencia (p. ej. `false` tras el job y configuracion completa) | Se persiste el valor calculado por el service de actualizacion, sin aviso; el siguiente tick la encola si pasa a `true` |
| 13 | La prueba de conexion falla, o el indicador persistido ya coincide con el calculado | No se escribe nada                                                   |

### Implementa

- `business-partner-portal-compute-legal-entity-configuration-complete.function.ts` (eliminado por `add-tools-mailbox-catalog`) — `businessPartnerPortalComputeLegalEntityConfigurationComplete`: función pura, compartida por ambos handlers (casos 1 a 4).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.ts:34-35` — calcula el indicador sobre el payload (ya saneado por `@ApplySchema`) y lo añade al objeto que recibe el service (casos 1, 2, 6).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.ts:48-58` — recalcula sobre la mezcla persistido+payload por clave, ahora también `mailboxProvider` (casos 3, 4, 5, 6, 11).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.ts:69-71` — `Obj.diffAtomic<...>({ ...payload, isConfigurationComplete }, legalEntity)`: solo escribe el indicador si cambió (caso 5).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:272` — `reportConfigurationIncomplete`: persiste `isConfigurationComplete = false` ANTES de emitir el aviso, y solo se alcanza desde una sociedad marcada como completa (casos 7, 8).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:79` — `ingest`: omite la sociedad no elegible (caso 10), distingue `INVALID_CREDENTIALS` de un fallo transitorio (casos 7, 9) y no detiene a las demás sociedades porque cada una es un job.
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.ts:89` — el tick solo encola sociedades activas con `isConfigurationComplete = true` (casos 10, 11).
- `backend/src/@app/business-partner-portal/legal-entity/application/test-mailbox-connection/business-partner-portal-test-mailbox-connection-legal-entity.handler.ts:101-110` — tras una prueba exitosa recalcula el indicador y lo escribe por el service de actualizacion solo si cambia (casos 12, 13).
- `blueprint/business-partner-portal/legal-entity.module.yaml` — `isConfigurationComplete: type boolean, nullable: false, defaultValue: false, readOnly: true` (la guardia `readOnly` cierra el caso 6) y `mailboxProvider: type enum, nullable: true`.

### Tests

- `business-partner-portal-compute-legal-entity-configuration-complete.function.spec.ts:'returns true when externalId, mailboxProvider, mailboxAddress and mailboxCredentials are all present'` (eliminado por `add-tools-mailbox-catalog`) (caso 1).
- `business-partner-portal-compute-legal-entity-configuration-complete.function.spec.ts:'returns false when mailboxProvider is missing'` (eliminado por `add-tools-mailbox-catalog`) (caso 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.spec.ts:'persists isConfigurationComplete=true when externalId, mailboxProvider, mailboxAddress and mailboxCredentials are all present'` (caso 1).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.spec.ts:'persists isConfigurationComplete=false when mailboxProvider is missing'` (caso 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.spec.ts:'rejects a client payload that carries isConfigurationComplete — readOnly guard, never reaches the service'` (caso 6).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'flips isConfigurationComplete to true when the payload adds the missing mailboxProvider'` (caso 3).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'flips isConfigurationComplete to false when the payload nulls mailboxProvider'` (caso 4).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'keeps the persisted verdict when the payload omits all four completeness fields'` (caso 5).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'rejects a client payload that carries isConfigurationComplete — readOnly guard, never reaches the service'` (caso 6).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'persists isConfigurationComplete=false, emits the notice and skips when the mailbox rejects the credentials'` (caso 7).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'does the same when the credentials are rejected while reading an attachment'` (caso 7).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'reports the configuration incomplete, without touching the mailbox, when the record has mailboxCredentials missing'` (caso 8).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'reports the configuration incomplete, without touching the mailbox, when the record has credentials this server cannot decrypt'` (caso 8).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'fails the job but leaves the flag and the notices alone on a MAILBOX_UNREACHABLE error: a transient failure is not a credential failure'` (caso 9).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'skips a legal entity that is already flagged incomplete without reading, flagging or notifying'` (caso 10).
- `backend/src/@app/business-partner-portal/legal-entity/application/test-mailbox-connection/business-partner-portal-test-mailbox-connection-legal-entity.handler.spec.ts:'persists true, through the update service, when the test succeeds on a record flagged false that is in fact complete'` (caso 12).
- `backend/src/@app/business-partner-portal/legal-entity/application/test-mailbox-connection/business-partner-portal-test-mailbox-connection-legal-entity.handler.spec.ts:'persists false when the test succeeds on a record flagged true that lacks a piece the connection does not read (externalId)'` (caso 12).
- `backend/src/@app/business-partner-portal/legal-entity/application/test-mailbox-connection/business-partner-portal-test-mailbox-connection-legal-entity.handler.spec.ts:'writes nothing when the computed flag already equals the persisted one'` (caso 13).
- `backend/src/@app/business-partner-portal/legal-entity/application/test-mailbox-connection/business-partner-portal-test-mailbox-connection-legal-entity.handler.spec.ts:'writes nothing when the test fails'` (caso 13).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.spec.ts:'enqueues ONE job per active, configuration-complete legal entity, each in its own job'` (casos 10, 11).

### Reglas relacionadas

- **BR-BPP-LEGAL-ENTITY-001** — derogada por esta regla; misma redacción con tres piezas de completitud y un único escritor.
- **BR-BPP-LEGAL-ENTITY-002** — la comprobación de presencia lee `mailboxCredentials` sin descifrar; el job y la prueba de conexión son los únicos que lo descifran, en el servidor.
- **BR-BPP-SUPPLIER-DOCUMENT-009** — cada adjunto del buzón crea su documento por el servicio de recepción, que encola su extracción.

### Derogación

Derogada el 2026-10-27 a partir del cambio archivado `openspec/changes/archive/2026-10-28-add-tools-mailbox-catalog/`. Reemplazada por **BR-TOOLS-MAILBOX-002** y **BR-BPP-LEGAL-ENTITY-004**. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-BPP-LEGAL-ENTITY-004 — La sociedad es elegible para la ingesta si está activa, tiene externalId y buzón vinculado con entrada configurada; el aviso de configuración incompleta salta en la transición del buzón a CONNECTION_ERROR

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | openspec/changes/archive/2026-10-28-add-tools-mailbox-catalog/proposal.md                  |
| Trigger en | business-partner-portal/legal-entity (job de ingesta de buzones)                           |
| Efecto en  | tools/mailbox — `inboundStatus`; aviso `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` a la sociedad |

### Enunciado

El planificador encola un job por tick para cada sociedad activa con `externalId` y `mailboxId`; el servicio de ingesta vuelve a comprobar esos tres datos y solo lee el buzón si la entrada del catálogo está configurada y no en `CONNECTION_ERROR`. Cuando la lectura informa credenciales rechazadas (o el secreto no se puede descifrar), la ingesta lo comunica al catálogo, que marca la entrada `CONNECTION_ERROR`, y solo la llamada que provocó esa transición envía el aviso `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` a la sociedad activa que usa el buzón. Un buzón sirve a lo sumo a una sociedad (índice único sobre `mailboxId`), porque la ingesta archiva todo el correo bajo la sociedad que lo lee.

### Diagrama de cascada

```
tick (BPP_MAILBOX_INGESTION_ENABLED = "true")
  │
  ▼ activa + externalId + mailboxId           ──no──▶ no se encola
encola job (id = sociedad + minuto; no si ya hay uno activo)
  │
  ▼ el servicio revalida los tres datos       ──no──▶ SKIPPED
resolveConnection(mailboxId)
  │
  ├─ NOT_CONFIGURED / CONNECTION_ERROR ───────────▶ SKIPPED (sin leer, sin aviso)
  ├─ READY ──▶ lee la bandeja ──credenciales rechazadas──┐
  └─ UNDECRYPTABLE ──────────────────────────────────────┤
                                                         ▼
                        reportCredentialsRejected(mailboxId)  [tools/mailbox]
                                                         │
                          true (esta llamada hizo la transición)  ──▶ aviso a cada sociedad ACTIVA con ese mailboxId
                          false (ya estaba en CONNECTION_ERROR)   ──▶ sin aviso
                                                         │
                                                         ▼
                                      resultado CONFIGURATION_INCOMPLETE
```

### Casos exhaustivos

| #  | Sociedad / buzón                                                                                           | Resultado                                                                                                              |
| -- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1  | `BPP_MAILBOX_INGESTION_ENABLED` distinto de `true`                                                         | El tick no hace nada: ni bloqueo, ni lectura, ni job                                                                   |
| 2  | Activa, con `externalId` y con `mailboxId`                                                                 | El planificador encola UN job; no lo encola si el job anterior de esa sociedad sigue esperando o en curso             |
| 3  | Inactiva, sin `externalId` o sin `mailboxId`                                                               | El planificador no la encola; si el registro cambió entre el tick y el job, el servicio responde `SKIPPED` sin resolver el buzón |
| 4  | Elegible; entrada sin proveedor o sin secreto (`NOT_CONFIGURED`)                                           | `SKIPPED`: no lee, no escribe, no avisa                                                                                |
| 5  | Elegible; entrada en `CONNECTION_ERROR`                                                                    | `SKIPPED`: el catálogo ya lo sabe; corregir el buzón reanuda a todas las sociedades que lo usan                        |
| 6  | Elegible; entrada `CONFIGURED` o `VERIFIED` (`READY`)                                                      | Lee la bandeja con la conexión que resolvió el puerto                                                                  |
| 7  | Credenciales rechazadas al listar o al leer un adjunto, o secreto no descifrable (`UNDECRYPTABLE`)         | La ingesta informa al catálogo; si hizo la transición a `CONNECTION_ERROR` (`true`), avisa a cada sociedad activa con ese `mailboxId`; resultado `CONFIGURATION_INCOMPLETE` |
| 8  | Mismo rechazo, pero el catálogo responde `false` (un job anterior ya marcó la entrada)                     | `CONFIGURATION_INCOMPLETE` sin aviso; no se consulta qué sociedades usan el buzón                                      |
| 9  | Fallo transitorio (`MAILBOX_UNREACHABLE`, `PROVIDER_UNAVAILABLE`, `FOLDER_NOT_FOUND`)                      | El job falla; no se informa al catálogo ni se avisa                                                                    |
| 10 | La prueba de conexión manual del buzón falla                                                               | La entrada pasa a `CONNECTION_ERROR` (BR-TOOLS-MAILBOX-002) SIN aviso: el aviso solo lo envía la ingesta              |
| 11 | La sociedad que usa el buzón está inactiva cuando se informa el rechazo                                    | La entrada se marca, pero no se avisa a ninguna sociedad (el filtro es `isActive = true`)                              |
| 12 | Intentar vincular a una segunda sociedad un buzón ya vinculado (create o update)                           | `409` `Errors.UniqueConstraint` por `mailbox_id`; la sociedad no queda con buzón                                       |
| 13 | El aviso lanza error tras haber marcado la entrada                                                         | El aviso se pierde (nada vuelve a informar): compromiso asumido, documentado en el código                              |

### Asunciones a verificar

- **[ASUNCIÓN]** caso 3 y título: el planificador no consulta el estado de la entrada del buzón; la exigencia de "entrada configurada" se aplica en el servicio, tras `resolveConnection` (casos 4-6). El efecto neto es el mismo (no se lee nada sin entrada configurada), pero la elegibilidad del planificador es solo `isActive + externalId + mailboxId`.
- **[ASUNCIÓN]** caso 13: sin test que lo cubra; lo afirma el comentario del propio método `reportCredentialsRejected`.

### Implementa

- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.ts:67-85` — tick: exige `BPP_MAILBOX_INGESTION_ENABLED = "true"` y el bloqueo consultivo (caso 1).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.ts:87-134` — filtro `isActive eq true`, `externalId isNull false`, `mailboxId isNull false` (`:92-98`); omite sociedades con job en curso (`:103-116`) (casos 2, 3).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:76-90` — revalida `isActive`, `externalId` y `mailboxId`; si no, `SKIPPED` (caso 3).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:92-117` — `resolveConnection`: `UNDECRYPTABLE` informa el rechazo; `NOT_CONFIGURED` / `CONNECTION_ERROR` es `SKIPPED`; el rechazo al listar informa (casos 4-7).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:119-143` — rechazo al leer un adjunto informa; el resto de errores falla el job (casos 7, 9).
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.ts:272-299` — `reportCredentialsRejected`: marca antes de avisar y avisa a las sociedades activas del buzón solo si la llamada hizo la transición (casos 7, 8, 11, 13).
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.ts:28-65` — puerto de entrada: `resolveConnection` y `reportCredentialsRejected`.
- `backend/src/@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.ts:49-62` — `UPDATE` condicional que decide la transición (casos 7, 8).
- `backend/src/@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.ts:62` — `uniqueIndex('bpp_legal_entity_mailbox_id')`, y `:38` clave foránea `ON DELETE RESTRICT` (caso 12).

### Tests

- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.spec.ts:'does nothing: no lock, no read, no job'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.spec.ts:'enqueues ONE job per active legal entity with a SAP code and a mailbox, each in its own job'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.spec.ts:'does not enqueue a legal entity whose previous job is still waiting or running'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'skips a legal entity that %s without resolving a mailbox, reading or notifying'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'skips silently on %s: no mail read, nothing written, nobody notified'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'reports the mailbox and notifies the legal entity that uses it when the list is rejected'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'does the same when the credentials are rejected while reading an attachment'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'treats a secret this server cannot decrypt as rejected credentials, without touching the mailbox'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'sends no notice when the report did not make the transition (an earlier job already marked it)'`
- `backend/src/@app/business-partner-portal/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.service.spec.ts:'fails the job but writes and notifies nothing on a %s error: a transient failure is not a credential failure'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.spec.ts:'answers true only for the call whose conditional update changed the status'`
- `backend/src/@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.spec.ts:'is ONE conditional statement: the transition is decided by the WHERE, not by a prior read'`
- `backend/test/acceptance/tools/mailbox-catalog.e2e-spec.ts:'A mailbox already linked to another legal entity cannot be linked again (create): 409 Errors.UniqueConstraint on mailbox_id'`
- `backend/test/acceptance/tools/mailbox-catalog.e2e-spec.ts:'A mailbox already linked to another legal entity cannot be linked again (update): 409 and the legal entity keeps no mailbox'`

### Reglas relacionadas

- **BR-TOOLS-MAILBOX-002** — define las transiciones del estado de entrada y el `UPDATE` condicional que decide quién envía el aviso.
- **BR-BPP-LEGAL-ENTITY-003** — derogada: el indicador `isConfigurationComplete` y su paso a `false` al rechazar credenciales se sustituyen por el estado de entrada del buzón y por esta regla.
- **BR-BPP-SUPPLIER-DOCUMENT-009** — cada adjunto aceptado crea su documento por el servicio de recepción.
