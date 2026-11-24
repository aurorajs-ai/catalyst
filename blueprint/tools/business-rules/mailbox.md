---
bounded_contexts:
  - tools
  - business-partner-portal
aggregates:
  - tools/mailbox
last_updated: 2026-11-10
keywords:
  - buzón
  - mailbox
  - catálogo de buzones
  - mailbox catalog
  - secreto cifrado
  - encrypted secret
  - estado por dirección
  - direction status
  - CONFIGURED
  - VERIFIED
  - CONNECTION_ERROR
  - credenciales rechazadas
  - rejected credentials
  - cambio de dirección
  - address change
  - remitente
  - sender address
  - mailer deshabilitado
  - mailer disabled
paths:
  - blueprint/tools/mailbox.module.yaml
  - backend/src/@app/tools/mailbox/**
  - backend/src/@api/tools/mailbox/**
  - backend/src/@bridges/tools/mailbox/**
  - backend/src/@aurora/modules/mailbox/**
  - frontend/src/app/domains/admin/apps/tools/mailbox/**
---

# Reglas de Mailbox

> **Glosario**:
>
> - **Buzón (`tools/mailbox`)**: dirección de correo con la que la plataforma inicia sesión, para leerla (entrada), enviar desde ella (salida) o ambas. Otros bounded contexts la referencian por `mailboxId` a través de los puertos de `@bridges/tools/mailbox` y nunca guardan una conexión propia.
> - **Dirección (de comunicación)**: cada una de las dos direcciones de un buzón, `inbound` (lectura) y `outbound` (envío). Cada una tiene su propio proveedor, secreto cifrado y estado. No confundir con la dirección de correo (`address`).
> - **Secreto**: JSON que la plataforma presenta al proveedor (`inboundSecret`, `outboundSecret`). Su formato depende del proveedor y lo define el descriptor del adaptador (`MailboxCatalogProviders`). Tipo `encrypted`: se guarda cifrado y ninguna lectura de la API lo devuelve.
> - **Estado por dirección**: `inboundStatus` / `outboundStatus`, de solo lectura para el cliente: `CONFIGURED` (secreto válido guardado, sin probar), `VERIFIED` (la última prueba funcionó), `CONNECTION_ERROR` (la última prueba falló o la ingesta informó credenciales rechazadas). `NULL` mientras la dirección no tiene proveedor.
> - **Credencial de todo el tenant**: secreto de `GOOGLE` o `MICROSOFT_365`: la dirección del buzón solo elige sobre qué buzón actúa, así que conservarlo al cambiar la dirección permitiría alcanzar otro buzón. Los secretos `IMAP` y `SMTP` llevan su propio usuario y no lo son.

---

## Cascadas que afectan a este agregado

- ← **BR-BPP-LEGAL-ENTITY-004** (la ingesta de la sociedad que lee el buzón informa credenciales rechazadas y provoca la transición a `CONNECTION_ERROR`; vive en
  `business-partner-portal/business-rules/legal-entity.md`).

---

## BR-TOOLS-MAILBOX-001 — Los secretos de cada dirección se validan con el parser del adaptador, se guardan cifrados y ninguna lectura los devuelve

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | openspec/changes/archive/2026-10-28-add-tools-mailbox-catalog/proposal.md                  |

### Enunciado

Al crear o actualizar un buzón, cada secreto nuevo se valida con el parser del descriptor del proveedor resultante (el del propio adaptador) antes de escribir nada, y se persiste cifrado. Ninguna lectura de la API devuelve un secreto, ningún error ni respuesta de prueba lo cita, y solo el servidor lo descifra: el secreto en claro sale de `tools` únicamente dentro de una resolución `READY` del puerto de entrada, para que el consumidor lo entregue al lector de buzones.

### Casos exhaustivos

| #  | Situación                                                                                          | Resultado                                                                                                                   |
| -- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1  | Crear con proveedor y secreto válido en una dirección                                              | El secreto se parsea con el descriptor del proveedor, se guarda cifrado (el texto cifrado descifra al valor tecleado) y la dirección queda `CONFIGURED` |
| 2  | Crear o actualizar con un secreto que el parser rechaza                                            | `400` `tools.error.mailboxSecretInvalid` con `direction` y el mensaje del parser (nombra el campo, nunca un valor); no se escribe nada |
| 3  | Secreto enviado sin proveedor en el registro resultante                                            | `400` `tools.error.mailboxSecretWithoutProvider`; no se escribe nada                                                        |
| 4  | Proveedor nuevo sin secreto al crear                                                               | `400` (cambio de proveedor exige secreto nuevo); una dirección nueva siempre necesita uno                                   |
| 5  | Actualizar con secreto vacío u omitido y mismo proveedor                                           | Se conserva el secreto almacenado, sin reescribirlo                                                                         |
| 6  | Proveedor fuera de la dirección (p. ej. `SMTP` como entrada, `IMAP` como salida)                   | Rechazado nombrando `inboundProvider` / `outboundProvider`; no se escribe nada                                              |
| 7  | Cualquier lectura de la API (find, get, paginate, y la respuesta de create/update/delete)          | `inboundSecret` y `outboundSecret` no se devuelven: el handler de tipo `encrypted` devuelve `undefined` al formatear la lectura |
| 8  | Respuesta de una prueba de conexión, con éxito o con fallo                                         | Solo `success` y `errorCode`; nunca el secreto ni el texto del puerto (que podría repetirlo)                                |
| 9  | El servidor no puede descifrar el secreto almacenado (otro par de claves, valor corrupto)          | El envío falla con `INVALID_CREDENTIALS`; la prueba de entrada lo registra `CONNECTION_ERROR`; el puerto de lectura responde `UNDECRYPTABLE`; el puerto del proveedor no se llama |
| 10 | El servicio emisor registra el transporte en el mailer de la plataforma                            | El secreto se descifra dentro de `tools` y solo se entrega al descriptor; no sale a ningún otro bounded context             |

### Asunciones a verificar

- **[ASUNCIÓN]** caso 7: lo garantiza el framework (`encrypted` devuelve `undefined` al leer, `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md:205`) y el campo está declarado `type: encrypted` en el schema. Ningún test de `tools/mailbox` afirma que una lectura de GraphQL o REST omita el secreto. Los tests de `tools/mailbox` que leen el registro persistido lo hacen por el SERVICIO a propósito (un handler enmascararía el secreto).

### Implementa

- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:57-122` — `toolsMailboxResolveDirections`: resuelve las reglas por dirección sobre un payload ya pasado por `@ApplySchema` (secreto cifrado); descifra, parsea y marca `CONFIGURED` (casos 1, 3, 4, 5).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:115-118` — descifra el secreto nuevo y lo parsea con el descriptor antes de escribir (casos 1, 2).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:124-147` — `parseWithDescriptor`: el descriptor de entrada o de salida según la dirección; el único texto del secreto que llega a un error es el mensaje del parser (caso 2).
- `backend/src/@app/tools/mailbox/domain/tools-mailbox.field-schema.ts:44-49` y `:63-68` — `inboundSecret` y `outboundSecret` de tipo `encrypted` (caso 7).
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.ts:31` — aplica la resolución tras `@ApplySchema` en la creación (casos 1-4, 6).
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.ts:46` — la aplica sobre el registro persistido, leído por el servicio (ciphertext crudo) (casos 1-6).
- `backend/src/@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.ts:55-71` — secreto no descifrable: `CONNECTION_ERROR` sin llamar al puerto (caso 9); `:116-118` la respuesta solo lleva `success`/`errorCode` (caso 8).
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.ts:54-86` — la respuesta de la prueba de salida no incluye secreto (caso 8).
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:59-84` — descifra el secreto de salida y lo entrega solo al descriptor; falla con `INVALID_CREDENTIALS` si no puede descifrarlo (casos 9, 10); `:100-114` reduce el error de la librería a una categoría, sin `cause`.
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.ts:28-57` — el secreto descifrado sale solo dentro de `READY`; `UNDECRYPTABLE` sin secreto (caso 9).

### Tests

- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'stores each direction encrypted, validated by its own descriptor, and marks it CONFIGURED'`
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'rejects a malformed secret naming the field and never echoing the value, and writes nothing'`
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'rejects a secret without a provider'`
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'rejects a provider without a secret: a new direction always needs one'`
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'rejects an outbound-only provider as inbound, names inboundProvider, and writes nothing'`
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'rejects an inbound-only provider as outbound, names outboundProvider, and writes nothing'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'parses a new secret in its decrypted form with the descriptor of the resulting provider and marks the direction CONFIGURED'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'rejects a malformed secret with a field-naming error that never echoes the secret, and writes nothing'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'leaves the stored secret and status untouched when the secret is empty'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'rejects a secret that arrives without a provider in the resulting record'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'rejects an outbound-only provider as inbound, names inboundProvider, and writes nothing'`
- `backend/src/@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.spec.ts:'never puts the secret in the response, whatever the outcome'`
- `backend/src/@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.spec.ts:'reports a secret that cannot be decrypted as invalid credentials without calling the port'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'reports a secret that cannot be decrypted as invalid credentials without sending'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.spec.ts:'hands out the connection with the decrypted secret and the %s status'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.spec.ts:'answers UNDECRYPTABLE without a secret when this server cannot decrypt it'`

### Reglas relacionadas

- **BR-BPP-LEGAL-ENTITY-002** — derogada: su garantía (secreto cifrado y nunca devuelto en una lectura) sobre `mailboxCredentials` pasa a esta regla, que la aplica a los secretos del catálogo de buzones.
- **BR-TOOLS-MAILBOX-002** — el estado de cada dirección que deja un secreto nuevo (`CONFIGURED`).

---

## BR-TOOLS-MAILBOX-002 — El estado de cada dirección lo mantiene el servidor: un secreto nuevo la deja en CONFIGURED, una prueba correcta en VERIFIED, una prueba fallida o credenciales rechazadas por la ingesta en CONNECTION_ERROR, y un cambio de dirección o de proveedor obliga a revalidar

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | openspec/changes/archive/2026-10-28-add-tools-mailbox-catalog/proposal.md                  |
| Trigger en | tools/mailbox (create, update-by-id, test de conexión) y business-partner-portal/legal-entity (ingesta, vía `reportCredentialsRejected`) |
| Efecto en  | tools/mailbox — `inboundStatus`, `outboundStatus`, `inboundSecret`, `outboundSecret`        |

### Enunciado

`inboundStatus` y `outboundStatus` los escribe solo el servidor (`readOnly` para el cliente). Guardar un secreto nuevo deja la dirección en `CONFIGURED`; una prueba de conexión correcta, en `VERIFIED`; una prueba fallida, o credenciales que la ingesta informa como rechazadas, en `CONNECTION_ERROR`. Un cambio de `address` deja en `CONFIGURED` toda dirección que conserve proveedor, y las de `GOOGLE` o `MICROSOFT_365` exigen un secreto nuevo en la misma petición; cambiar de proveedor exige secreto nuevo; un proveedor `null` borra secreto y estado de esa dirección.

### Diagrama de cascada

```
create / update con secreto nuevo ─────────────────────┐
update con cambio de address (IMAP, SMTP, sin secreto)─┤──▶ CONFIGURED
prueba de conexión correcta ───────────────▶ VERIFIED  │
prueba fallida / secreto indescifrable ──┐             │
ingesta: credenciales rechazadas ────────┴─▶ CONNECTION_ERROR
   (entrada; UPDATE condicional: devuelve true solo a la llamada que cambia el estado)
                     │
                     ▼ resolveConnection → CONNECTION_ERROR
      los consumidores no leen hasta que alguien guarde un secreto
      (CONFIGURED) o la prueba de entrada dé VERIFIED
```

### Casos exhaustivos

| #  | Situación                                                                                               | Dirección | Resultado                                                                                                              |
| -- | ------------------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1  | Crear o actualizar con proveedor y secreto nuevo válido                                                 | ambas     | Estado `CONFIGURED` (también desde `VERIFIED` o `CONNECTION_ERROR`); la otra dirección no se toca                      |
| 2  | Prueba de conexión de entrada correcta                                                                  | entrada   | `VERIFIED`; respuesta `{ success: true }`                                                                              |
| 3  | Prueba de entrada: el puerto lanza `MailboxReaderError`                                                 | entrada   | `CONNECTION_ERROR`; respuesta `{ success: false, errorCode }`                                                          |
| 4  | Prueba de entrada: el secreto almacenado no se puede descifrar                                          | entrada   | `CONNECTION_ERROR` con `INVALID_CREDENTIALS`, sin llamar al puerto                                                     |
| 5  | Prueba de entrada: error que no es `MailboxReaderError`                                                 | entrada   | El error sube; el estado no se escribe                                                                                 |
| 6  | Prueba de salida correcta                                                                               | salida    | `VERIFIED`; `{ success: true }`                                                                                        |
| 7  | Prueba de salida: `MailboxReaderError` (credencial rechazada, proveedor no disponible)                  | salida    | `CONNECTION_ERROR`; `{ success: false, errorCode }`                                                                    |
| 8  | Prueba de salida con el mailer de la plataforma deshabilitado                                           | salida    | `{ success: false, errorCode: MAILER_DISABLED }`; el estado no cambia (es un estado de la instalación, no del buzón)    |
| 9  | La ingesta informa credenciales rechazadas y el estado de entrada no era `CONNECTION_ERROR`             | entrada   | `CONNECTION_ERROR` en un único `UPDATE` condicional; la llamada responde `true` (única que ve la transición)           |
| 10 | La ingesta informa lo mismo cuando ya estaba en `CONNECTION_ERROR`                                      | entrada   | Sin cambio; responde `false`                                                                                           |
| 11 | Dirección o buzón con entrada en `CONNECTION_ERROR`                                                     | entrada   | `resolveConnection` responde `CONNECTION_ERROR` sin secreto; los consumidores no leen                                  |
| 12 | Actualizar sin secreto, mismo proveedor y `address` sin cambio                                          | ambas     | Secreto y estado se conservan                                                                                          |
| 13 | `address` cambia; la dirección conserva proveedor `IMAP` o `SMTP`; sin secreto nuevo                    | cada una  | Se conserva el secreto y el estado pasa a `CONFIGURED` (hay que volver a probar)                                       |
| 14 | `address` cambia; la dirección conserva proveedor `GOOGLE` o `MICROSOFT_365`; sin secreto nuevo         | cada una  | `400` `tools.error.mailboxAddressChangeRequiresSecret` con `direction`; no se escribe nada, ni siquiera de la otra dirección |
| 15 | `address` cambia y llega un secreto nuevo en esa dirección                                              | cada una  | Se parsea, se guarda y el estado es `CONFIGURED`                                                                       |
| 16 | `address` cambia; una dirección sin proveedor                                                           | cada una  | Sigue en `NULL` (secreto y estado `NULL`)                                                                              |
| 17 | Se cambia el proveedor de una dirección sin enviar secreto nuevo                                        | cada una  | `400` `tools.error.mailboxProviderChangeRequiresSecret`; se conserva la dirección almacenada                           |
| 18 | Se envía el proveedor de una dirección a `null`                                                         | cada una  | `secret` y `status` de esa dirección pasan a `null`; la otra dirección no se toca                                      |
| 19 | El cliente envía `inboundStatus` u `outboundStatus` en el payload                                       | ambas     | Rechazado por el guardia `readOnly` de `@ApplySchema`; no llega a escribirse                                           |
| 20 | Un envío real (no una prueba) falla con `EAUTH`                                                         | salida    | Lanza `MailboxReaderError` `INVALID_CREDENTIALS` al llamante; el estado de salida no se actualiza (solo la prueba lo escribe) |

### Implementa

- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:57-122` — `toolsMailboxResolveDirections`: reglas por dirección de create y update-by-id (casos 1, 12-18).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:37-40` — `TENANT_WIDE_PROVIDERS`: `GOOGLE` y `MICROSOFT_365` (caso 14).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:66` — `addressChanged`: solo si `address` viaja en el payload y difiere del almacenado.
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:75-91` — proveedor `null`: limpia secreto y estado si se envió a propósito; secreto sin proveedor es `400` (casos 16, 18).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:93-113` — sin secreto nuevo: cambio de proveedor `400`, cambio de dirección con credencial de tenant `400`, resto conserva secreto y pasa a `CONFIGURED` si cambió la dirección (casos 12-14, 17).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts:115-118` — secreto nuevo: parsea y marca `CONFIGURED` (casos 1, 15).
- `backend/src/@app/tools/mailbox/domain/tools-mailbox.field-schema.ts:55` y `:74` — `inboundStatus` / `outboundStatus` `readOnly: true` (caso 19).
- `backend/src/@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.ts:40-119` — prueba de entrada y `record()`: escribe el estado por el servicio, que un payload de cliente no alcanza (casos 2-5).
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.ts:54-86` — prueba de salida (casos 6-8).
- `backend/src/@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.ts:49-62` — `markInboundCredentialsRejected`: `UPDATE` condicional (`IS DISTINCT FROM 'CONNECTION_ERROR'`), responde si ESTA llamada cambió la fila (casos 9, 10).
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.ts:35-37` y `:59-65` — `resolveConnection` responde `NOT_CONFIGURED` / `CONNECTION_ERROR`; `reportCredentialsRejected` delega en el repositorio (casos 9-11).
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:100-114` — un `EAUTH` real se convierte en `INVALID_CREDENTIALS` sin escribir estado (caso 20).

### Tests

- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'stores each direction encrypted, validated by its own descriptor, and marks it CONFIGURED'`
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'creates a mailbox with no direction and sets no status'`
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.spec.ts:'rejects a payload that carries a status'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'parses a new secret in its decrypted form with the descriptor of the resulting provider and marks the direction CONFIGURED'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'uses the outbound descriptor for the outbound direction and leaves the inbound status alone'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'rejects a changed provider without a new secret and keeps the stored direction'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'clears the secret and the status of a direction whose provider is set to null, leaving the other untouched'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'rejects a payload that carries a status, whoever sends it'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'resets the verified directions that keep a provider when the address changes'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'keeps the verified directions when the address is sent unchanged'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'leaves a direction without provider null when the address changes'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'rejects a changed address on a %s %s direction without a new secret and writes nothing'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'rejects the whole update when only one of two directions lacks the new secret'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'accepts a changed address when the new secret travels with it and marks CONFIGURED'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'requires no new secret when the address is sent unchanged'`
- `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.spec.ts:'keeps the stored IMAP and SMTP secrets and resets them to CONFIGURED on an address change'`
- `backend/src/@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.spec.ts:'resolves the Inbox only, with the decrypted secret, and marks the direction VERIFIED'`
- `backend/src/@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.spec.ts:'answers a port error with its category and marks the direction CONNECTION_ERROR'`
- `backend/src/@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.spec.ts:'reports a secret that cannot be decrypted as invalid credentials without calling the port'`
- `backend/src/@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.spec.ts:'lets an unexpected error surface instead of reporting a failed connection'`
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.spec.ts:'sends one e-mail to the recipient through the mailbox and marks the direction VERIFIED'`
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.spec.ts:'answers a provider failure with its category and marks the direction CONNECTION_ERROR'`
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.spec.ts:'says the mailer is disabled and leaves the status unchanged'`
- `backend/src/@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.spec.ts:'answers true when its statement changed the row'`
- `backend/src/@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.spec.ts:'answers false when the row was already in CONNECTION_ERROR, so no row matched'`
- `backend/src/@app/tools/mailbox/infrastructure/drizzle/tools-drizzle-mailbox.repository.spec.ts:'is ONE conditional statement: the transition is decided by the WHERE, not by a prior read'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.spec.ts:'answers CONNECTION_ERROR without the secret when the mailbox is failing'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.spec.ts:'answers true only for the call whose conditional update changed the status'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-inbound.adapter.spec.ts:'rejects an unknown id instead of answering false, which would read as "already reported"'`

### Reglas relacionadas

- **BR-TOOLS-MAILBOX-001** — validación y cifrado del secreto que provoca la transición a `CONFIGURED`.
- **BR-BPP-LEGAL-ENTITY-004** — la ingesta que informa credenciales rechazadas (casos 9 y 10) y avisa a la sociedad solo en la transición.
- **BR-BPP-LEGAL-ENTITY-003** — derogada: `isConfigurationComplete` y su transición a `false` al rechazar credenciales pasan al estado de entrada del buzón (esta regla y la 004).

---

## BR-TOOLS-MAILBOX-003 — El envío saliente usa siempre la dirección del buzón como remitente y falla de forma visible si el mailer está deshabilitado

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `derogated`                                                                                 |
| Severidad  | `blocking`                                                                                  |
| Origen     | openspec/changes/archive/2026-10-28-add-tools-mailbox-catalog/proposal.md (derogada por BR-TOOLS-MAILBOX-004) |

### Enunciado

Todo envío a través de un buzón del catálogo sale con `from` igual a la `address` del buzón, sin tomarlo nunca del llamante; el puerto de salida pasa los campos uno a uno, así que un `from` colado no llega al servicio. Si el mailer de la plataforma está deshabilitado (`MAILER_ENABLED` distinto de `true`), el envío falla con `503` `tools.error.mailboxMailerDisabled` en lugar de descartarse en silencio.

### Casos exhaustivos

| #  | Situación                                                                                       | Resultado                                                                                                      |
| -- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1  | El llamante envía un correo con un `from` propio                                                | Se ignora: `from` es `mailbox.address`                                                                         |
| 2  | Se envía por el puerto `TOOLS_MAILBOX_SENDER`                                                   | El adaptador copia `to`, `cc`, `bcc`, `replyTo`, `subject`, `text`, `html`, `attachments`; un `from` no llega al servicio |
| 3  | `MAILER_ENABLED` no es `true` (no hay `MailerService`)                                          | `ToolsMailboxMailerDisabledException` (`503`, `tools.error.mailboxMailerDisabled`); la plataforma arranca igualmente |
| 4  | El buzón no existe                                                                              | `404` `tools.error.mailboxNotFound`; no se envía                                                               |
| 5  | El buzón no tiene proveedor o secreto de salida                                                 | `400` `tools.error.mailboxDirectionNotConfigured` con `direction: outbound`; no se envía                       |
| 6  | Prueba de conexión de salida con el mailer deshabilitado                                        | Respuesta `{ success: false, errorCode: MAILER_DISABLED }`; el estado de salida no cambia (ver BR-TOOLS-MAILBOX-002, caso 8) |
| 7  | Cambia el proveedor, la dirección o el texto cifrado del buzón                                  | El transporte registrado se reemplaza en el siguiente envío (la huella cubre los tres); el `from` sigue siendo la dirección vigente |
| 8  | El proveedor falla (credencial rechazada, indisponible)                                         | Se lanza `MailboxReaderError` con solo una categoría (`INVALID_CREDENTIALS` si `EAUTH`, si no `PROVIDER_UNAVAILABLE`); sin `cause` |

### Implementa

- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:43-115` — `ToolsMailboxSenderService.send`: único emisor del catálogo.
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:86-99` — `sendMail` con `from: mailbox.address` fijo (`:90`), nunca del llamante (casos 1, 2).
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:52` — sin `MailerService`, lanza la excepción de mailer deshabilitado (caso 3); `:36-41` el `MailerService` es `@Optional()` a propósito.
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:46-50` — buzón inexistente o sin dirección de salida (casos 4, 5).
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:54-84` — huella del transporte: proveedor, dirección y texto cifrado (caso 7).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-errors.function.ts:57-66` — `ToolsMailboxMailerDisabledException` (`503`).
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-sender.adapter.ts:16-28` — copia campo a campo; un `from` no llega al servicio (caso 2).
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.ts:64-66` — responde `MAILER_DISABLED` sin tocar el estado (caso 6).

### Tests

- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'always sends from the mailbox address, whatever the caller tries'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'forwards recipients, bodies and attachments'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'fails visibly when the platform mailer is absent'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'rejects an unknown mailbox without sending'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'rejects a mailbox with %s without sending'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'replaces the transport when only the mailbox address changed'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-sender.adapter.spec.ts:'accepts no `from` from the caller: it never reaches the service'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-sender.adapter.spec.ts:'delegates the send to ToolsMailboxSenderService with the mailbox id and the mail'`
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.spec.ts:'says the mailer is disabled and leaves the status unchanged'`

### Reglas relacionadas

- **BR-TOOLS-MAILBOX-002** — estado de salida que escribe la prueba (caso 6 no lo cambia con el mailer apagado).
- **BR-TOOLS-MAILBOX-001** — el secreto de salida se descifra solo dentro de `tools`.

### Derogación

Derogada el 2026-10-28 por **BR-TOOLS-MAILBOX-004** (T-318). Razón: el remitente incluye el `senderName` del buzón cuando lo tiene, así que `from` ya no es solo la `address`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

## BR-TOOLS-MAILBOX-004 — El envío saliente usa siempre la dirección del buzón como remitente, con su nombre de remitente si lo tiene, y falla de forma visible si el mailer está deshabilitado

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | T-318 (deroga BR-TOOLS-MAILBOX-003)                                                         |

### Enunciado

Todo envío a través de un buzón del catálogo sale con la `address` del buzón como dirección del remitente, sin tomarla nunca del llamante; el puerto de salida pasa los campos uno a uno, así que un `from` colado no llega al servicio. Si el buzón tiene `senderName`, el remitente es `{ name: senderName, address }` y el destinatario ve «senderName <address>»; si no lo tiene (`null` o vacío), el remitente es solo la dirección. Si el mailer de la plataforma está deshabilitado (`MAILER_ENABLED` distinto de `true`), el envío falla con `503` `tools.error.mailboxMailerDisabled` en lugar de descartarse en silencio.

### Casos exhaustivos

| #  | Situación                                                                                       | Resultado                                                                                                      |
| -- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1  | El llamante envía un correo con un `from` propio                                                | Se ignora: el remitente sale del buzón (`address` y, si existe, `senderName`)                                  |
| 2  | Se envía por el puerto `TOOLS_MAILBOX_SENDER`                                                   | El adaptador copia `to`, `cc`, `bcc`, `replyTo`, `subject`, `text`, `html`, `attachments`; un `from` no llega al servicio |
| 3  | El buzón tiene `senderName`                                                                     | `from` es `{ name: senderName, address }`: «senderName <address>» con cualquier proveedor de salida             |
| 4  | El buzón tiene `senderName` `null` o vacío                                                      | `from` es solo `address`                                                                                       |
| 5  | Se guarda un `senderName` con solo espacios                                                     | El `sanitize` de varchar lo recorta a vacío al crear o actualizar; se envía como en el caso 4                   |
| 6  | Cambia `senderName` después de un envío                                                         | El siguiente envío usa el nombre nuevo; el transporte no se reconstruye (el nombre no forma parte de la huella) |
| 7  | `MAILER_ENABLED` no es `true` (no hay `MailerService`)                                          | `ToolsMailboxMailerDisabledException` (`503`, `tools.error.mailboxMailerDisabled`); la plataforma arranca igualmente |
| 8  | El buzón no existe                                                                              | `404` `tools.error.mailboxNotFound`; no se envía                                                               |
| 9  | El buzón no tiene proveedor o secreto de salida                                                 | `400` `tools.error.mailboxDirectionNotConfigured` con `direction: outbound`; no se envía                       |
| 10 | Prueba de conexión de salida con el mailer deshabilitado                                        | Respuesta `{ success: false, errorCode: MAILER_DISABLED }`; el estado de salida no cambia (ver BR-TOOLS-MAILBOX-002, caso 8) |
| 11 | Cambia el proveedor, la dirección o el texto cifrado del buzón                                  | El transporte registrado se reemplaza en el siguiente envío (la huella cubre los tres); el remitente sigue la dirección vigente |
| 12 | El proveedor falla (credencial rechazada, indisponible)                                         | Se lanza `MailboxReaderError` con solo una categoría (`INVALID_CREDENTIALS` si `EAUTH`, si no `PROVIDER_UNAVAILABLE`); sin `cause` |

### Implementa

- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:51-125` — `ToolsMailboxSenderService.send`: único emisor del catálogo.
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:95-109` — `sendMail` con el remitente del buzón (`:97-100`), nunca del llamante (casos 1 a 4).
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:60` — sin `MailerService`, lanza la excepción de mailer deshabilitado (caso 7); `:38-43` el `MailerService` es `@Optional()` a propósito.
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:54-58` — buzón inexistente o sin dirección de salida (casos 8, 9).
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:62-92` — huella del transporte: proveedor, dirección y texto cifrado, sin `senderName` (casos 6, 11).
- `backend/src/@app/tools/mailbox/application/create/tools-create-mailbox.handler.ts:30` y `backend/src/@app/tools/mailbox/application/update/tools-update-mailbox-by-id.handler.ts:30` — `@ApplySchema` aplica el `sanitize` de varchar (`trim`) a `senderName` (caso 5).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-errors.function.ts:57-70` — `ToolsMailboxMailerDisabledException` (`503`).
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-sender.adapter.ts:18-30` — copia campo a campo; un `from` no llega al servicio (caso 2).
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.ts:66-68` — responde `MAILER_DISABLED` sin tocar el estado (caso 10).

### Tests

- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'always sends from the mailbox address, whatever the caller tries'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'forwards recipients, bodies and attachments'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'fails visibly when the platform mailer is absent'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'rejects an unknown mailbox without sending'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'rejects a mailbox with %s without sending'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'replaces the transport when only the mailbox address changed'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-sender.adapter.spec.ts:'accepts no `from` from the caller: it never reaches the service'`
- `backend/src/@bridges/tools/mailbox/adapters/tools-mailbox-sender.adapter.spec.ts:'delegates the send to ToolsMailboxSenderService with the mailbox id and the mail'`
- `backend/src/@app/tools/mailbox/application/test-outbound-connection/tools-test-outbound-connection-mailbox.handler.spec.ts:'says the mailer is disabled and leaves the status unchanged'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'sends as "name <address>" when the mailbox has a sender name'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'sends from the bare address when the sender name is %j'`

### Reglas relacionadas

- **BR-TOOLS-MAILBOX-003** (derogada por esta regla).
- **BR-TOOLS-MAILBOX-002** — estado de salida que escribe la prueba (caso 10 no lo cambia con el mailer apagado).
- **BR-TOOLS-MAILBOX-001** — el secreto de salida se descifra solo dentro de `tools`.

---

## BR-TOOLS-MAILBOX-005 — Un buzón que otro contexto referencia no se puede borrar, y el error no dice quién lo usa

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md`                    |
| Trigger en | tools/mailbox — `toolsDeleteMailboxById`, `toolsDeleteMailboxes`                            |

Severidad `blocking`: borrar un buzón referenciado dejaría al consumidor apuntando a un buzón inexistente, sin forma de leer ni enviar.

### Enunciado

Un consumidor referencia un buzón con una clave foránea real a `tools_mailbox` (`onDelete: restrict` en su YAML); al borrar un buzón referenciado, Postgres rechaza el borrado y el handler traduce el error a 409 `tools.error.mailboxInUse` con un mensaje fijo que no nombra al consumidor, porque `tools` no conoce a sus consumidores. Cualquier otro error del borrado se devuelve sin cambios.

### Casos exhaustivos

| # | Situación                                                                          | Resultado                                                                                      |
| - | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 1 | borrado por id de un buzón sin referencias                                         | Se borra y se devuelve el buzón                                                                |
| 2 | borrado por id de un buzón referenciado por una FK (`23503` foreign_key_violation)  | 409 `tools.error.mailboxInUse`, «The mailbox is in use and cannot be deleted»; el buzón y el consumidor no cambian |
| 3 | la FK del consumidor es `RESTRICT` y Postgres responde `23001` restrict_violation  | Igual que el caso 2                                                                            |
| 4 | borrado masivo que incluye algún buzón referenciado                                | 409 `tools.error.mailboxInUse`; no se borra ninguno                                            |
| 5 | el borrado falla por otra causa (otro SQLSTATE o un error sin `cause`)             | El error original se propaga sin traducir                                                      |
| 6 | el buzón no existe (borrado por id)                                                | 404, antes de intentar el borrado                                                              |
| 7 | un consumidor guarda `mailboxId` sin declarar la FK                                | Nada impide el borrado: la protección la declara el YAML del consumidor, no la infiere `tools` |

### Implementa

- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-errors.function.ts:36-57` — `toolsMailboxTranslateDeleteError`: `23503` y `23001` del `cause` de Drizzle a 409 sin nombrar al consumidor; el resto, sin cambios (casos 2, 3, 5).
- `backend/src/@app/tools/mailbox/application/delete/tools-delete-mailbox-by-id.handler.ts:29-41` — 404 si no existe y traducción del error del borrado (casos 1, 2, 6).
- `backend/src/@app/tools/mailbox/application/delete/tools-delete-mailboxes.handler.ts:29-37` — misma traducción en el borrado masivo (caso 4).
- `backend/src/@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.ts:38` — consumidor de referencia: `mailbox_id` con `onDelete: 'restrict'` (casos 2, 7).

### Tests

- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-errors.function.spec.ts:'toolsMailboxTranslateDeleteError > translates SQLSTATE %s (%s) into the 409 mailboxInUse'`
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-errors.function.spec.ts:'toolsMailboxTranslateDeleteError > returns any other error unchanged'`
- `backend/src/@app/tools/mailbox/application/delete/tools-delete-mailbox.handlers.spec.ts:'tools/mailbox delete handlers > delete by id > deletes an unreferenced mailbox and returns it'`
- `backend/src/@app/tools/mailbox/application/delete/tools-delete-mailbox.handlers.spec.ts:'tools/mailbox delete handlers > delete by id > still reports an unknown mailbox as not found'`
- `backend/src/@app/tools/mailbox/application/delete/tools-delete-mailbox.handlers.spec.ts:'tools/mailbox delete handlers > delete by id > turns a 23503 foreign-key violation into the translated in-use conflict without naming the consumer'`
- `backend/src/@app/tools/mailbox/application/delete/tools-delete-mailbox.handlers.spec.ts:'tools/mailbox delete handlers > delete by id > does not mistake another SQLSTATE for an in-use mailbox'`
- `backend/src/@app/tools/mailbox/application/delete/tools-delete-mailbox.handlers.spec.ts:'tools/mailbox delete handlers > bulk delete > turns a 23503 foreign-key violation into the translated in-use conflict'`
- `backend/test/acceptance/tools/mailbox-catalog.e2e-spec.ts:'tools/mailbox catalog (e2e) > A linked mailbox cannot be deleted: 409 tools.error.mailboxInUse, mailbox and legal entity unchanged'`

### Reglas relacionadas

- **BR-TOOLS-MAILBOX-001** — el catálogo que referencian los consumidores por `mailboxId`.

---

## BR-TOOLS-MAILBOX-006 — Probar el secreto sin guardar de una dirección no escribe nada (ni registro ni estado) y ninguna respuesta ni error cita el secreto

| Campo     | Valor                                                                                      |
| --------- | ------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                   |
| Severidad | `blocking`                                                                                 |
| Origen    | `openspec/changes/archive/2026-11-10-add-tools-unsaved-secret-connection-test/proposal.md` |

Severidad `blocking`: la prueba recibe credenciales en claro y la de salida envía un correo real; si escribiera un registro o un estado pisaría un buzón que funciona, si tocara el transporte de un buzón guardado alteraría sus envíos, y si citara el secreto en una respuesta, un error o un log lo filtraría.

### Enunciado

Las pruebas de un secreto sin guardar (`toolsTestUnsavedInboundConnectionMailbox` y `toolsTestUnsavedOutboundConnectionMailbox`, `POST tools/mailbox/test-unsaved-inbound-connection` y `.../test-unsaved-outbound-connection`) reciben `provider`, `secret` y `address` en claro (la de salida, además, `recipient`), validan direcciones y secreto con las mismas funciones que el guardado (BR-TOOLS-MAILBOX-001) y solo entonces contactan al proveedor; no leen, crean ni modifican ningún buzón y no cambian ningún estado (BR-TOOLS-MAILBOX-002). La de salida envía un correo real con un transporte de un solo uso que nunca toca el de un buzón guardado, y ni respuestas ni errores citan el secreto.

### Casos exhaustivos

| #  | Situación                                                                                                        | Resultado                                                                                                                                                                         |
| -- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Entrada: `address` (o `recipient` en la de salida) que no es una única dirección (sin `@`, con lista, `<>`, comillas o espacios) | `400` `tools.error.mailboxInvalidAddress` / `tools.error.mailboxInvalidRecipient` sin repetir el valor; no se contacta al proveedor ni se envía nada                          |
| 2  | Entrada: proveedor que no pertenece a la dirección de la prueba (p. ej. uno solo de salida en la prueba de entrada, o `toString`) | `400` `tools.error.mailboxProviderNotInDirection`; no se busca descriptor ni se contacta al proveedor                                                                  |
| 3  | Entrada: secreto que el parser de la dirección rechaza (p. ej. IMAP sin `host`)                                  | `400` `tools.error.mailboxSecretInvalid` que nombra el campo y nunca un valor; no se contacta al proveedor ni se envía nada                                                      |
| 4  | Entrada con secreto válido y el proveedor lo acepta                                                              | `{ success: true }`; el lector recibe el secreto en claro y solo resuelve la carpeta `Inbox`, sin listar, leer ni mover mensajes                                                  |
| 5  | Entrada: el proveedor rechaza las credenciales, no responde o falta la carpeta                                   | `{ success: false, errorCode }` con el código del puerto (`MailboxReaderError`); la respuesta lleva solo `success` y `errorCode`; ningún estado cambia                            |
| 6  | Salida con secreto válido y el proveedor acepta el mensaje                                                       | Se envía un correo desde `address` a `recipient`, sin nombre de remitente (no hay registro) y se responde `{ success: true }`                                                     |
| 7  | Salida: el envío se hace por un transporte propio de la llamada                                                  | Se registra con un nombre único `tools-mailbox-unsaved-<uuid>` y se retira siempre en `finally`, también si el envío falla; nunca se lee ni modifica el transporte `tools-mailbox-<id>` ni su huella de un buzón guardado |
| 8  | Salida: el mailer de la plataforma está deshabilitado                                                            | `{ success: false, errorCode: 'MAILER_DISABLED' }`; no se construye transporte ni se envía nada; no cambia ningún estado                                                        |
| 9  | Salida: el proveedor rechaza el mensaje                                                                          | `EAUTH` se responde `INVALID_CREDENTIALS` y cualquier otro fallo `PROVIDER_UNAVAILABLE`, sin texto del proveedor ni `cause`; ningún estado cambia                                 |
| 10 | Un error que no es `MailboxReaderError` ni el del mailer deshabilitado                                           | Sube sin traducir: es un fallo, no el resultado de la prueba                                                                                                                      |
| 11 | Probar un secreto sin guardar con la dirección de un buzón guardado con ambas direcciones `VERIFIED`             | Ese buzón conserva sus secretos y sus estados, y sus envíos posteriores siguen usando su secreto almacenado; no se crea ninguna fila, aunque la prueba falle                      |
| 12 | Estructura de los handlers                                                                                       | No se inyecta servicio de búsqueda ni de actualización, así que no pueden leer ni escribir un buzón; sin `@ApplySchema`, que cifraría el secreto en claro antes de `main()`     |
| 13 | Cuenta con solo `tools.mailbox.create` o con solo `tools.mailbox.update`                                         | Ambas pruebas se ejecutan (basta cualquiera de las dos, en REST y en GraphQL)                                                                                                     |
| 14 | Cuenta sin `create` ni `update` (p. ej. solo `tools.mailbox.get`)                                                | `403` en REST y error de permiso en GraphQL; no se prueba ni se envía nada                                                                                                        |
| 15 | Las pruebas por id (entrada y salida)                                                                            | No cambian: siguen exigiendo `tools.mailbox.update` y son la única vía a `VERIFIED` / `CONNECTION_ERROR` (BR-TOOLS-MAILBOX-002)                                                  |
| 16 | Pantalla de detalle: cada dirección decide por separado; en alta, o en edición con el secreto de esa dirección editado y no vacío | Su botón prueba el contenido del campo con el proveedor de esa dirección y la `address` del formulario mediante la prueba sin guardar (la de salida pide antes el destinatario); no se recargan los estados mostrados |
| 17 | Pantalla de detalle: en edición con el secreto de esa dirección sin editar o vaciado                             | Su botón prueba la dirección almacenada por id, recarga los estados mostrados y conserva las ediciones sin guardar del formulario (p. ej. el nombre del remitente)                |
| 18 | Pantalla de detalle: la dirección sin proveedor elegido, o en alta con su secreto vacío                          | Su botón queda deshabilitado; un formulario con cambios sin guardar no lo deshabilita                                                                                         |

### Implementa

- `backend/src/@app/tools/mailbox/application/test-unsaved-inbound-connection/tools-test-unsaved-inbound-connection-mailbox.handler.ts:42-76` — `main`: valida `address`, parsea el secreto con la dirección de entrada, llama a `MailboxReaderService.testConnection` solo con `[MAILBOX_INBOX_FOLDER]` y convierte un `MailboxReaderError` en `{ success: false, errorCode }`; no lee ni escribe filas (casos 1-5, 10).
- `backend/src/@app/tools/mailbox/application/test-unsaved-inbound-connection/tools-test-unsaved-inbound-connection-mailbox.handler.ts:27-38` — constructor con solo catálogo y lector, y ausencia deliberada de `@ApplySchema` (caso 12).
- `backend/src/@app/tools/mailbox/application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.ts:48-92` — `main`: valida `address` y `recipient`, parsea el secreto de salida, envía con `sendUnsaved` y responde `MAILER_DISABLED` o el código del puerto sin escribir nada (casos 1-3, 6, 8-10).
- `backend/src/@app/tools/mailbox/application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.ts:32-39` — constructor con solo catálogo y servicio de envío; sin `@ApplySchema` (caso 12).
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:118-142` — `sendUnsaved`: transporte de un solo uso con nombre único retirado en `finally`, remitente `connection.address` sin nombre, fallo visible si no hay mailer (casos 6-8, 11).
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.ts:161-173` — `toSenderError`: solo sobrevive una categoría de error, sin texto del proveedor ni `cause` (caso 9).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-parse-secret.function.ts:22-55` — `toolsMailboxParseSecret`: proveedor fuera de la dirección a `400`, `MailboxReaderError` a `400` que nombra el campo, otros errores se relanzan (casos 2, 3).
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-single-address.function.ts:15-23` — `toolsMailboxAssertSingleAddress`: una única dirección, sin repetir el valor en el mensaje (caso 1).
- `backend/src/@api/tools/mailbox/resolvers/tools-test-unsaved-inbound-connection-mailbox.resolver.ts:15`, `backend/src/@api/tools/mailbox/resolvers/tools-test-unsaved-outbound-connection-mailbox.resolver.ts:15` y los dos controladores `backend/src/@api/tools/mailbox/controllers/tools-test-unsaved-{inbound,outbound}-connection-mailbox.controller.ts:15` — `@Auth('tools.mailbox.create', 'tools.mailbox.update')` (casos 13, 14).
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-form.component.ts:369-376` — `inboundSecretEdited` / `outboundSecretEdited` por dirección; justo debajo, las entradas de la prueba sin guardar (casos 16-18).
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-detail.component.ts:182-200` — `inboundUnsaved` / `outboundUnsaved` y `inboundTestDisabled` / `outboundTestDisabled`: cada dirección decide por el estado de su propio campo (casos 16-18).
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-detail.component.ts:224-241` — `onTestInbound` / `onConfirmTestOutbound`: despacho a la prueba sin guardar o a la de por id, con el destinatario en la de salida (casos 16, 17).
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/use-mailbox-connection-tests.ts:77-87` — `testUnsavedInbound` / `testUnsavedOutbound`: no recargan el registro (caso 16).

### Tests

- `backend/src/@app/tools/mailbox/application/test-unsaved-inbound-connection/tools-test-unsaved-inbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedInboundConnectionMailboxHandler > parses the plaintext secret BEFORE the reader, with the inbound descriptor'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-inbound-connection/tools-test-unsaved-inbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedInboundConnectionMailboxHandler > rejects an invalid secret with a 400 naming the field and never reaches the reader'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-inbound-connection/tools-test-unsaved-inbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedInboundConnectionMailboxHandler > asks the reader to resolve the Inbox only, with the given address, provider and secret'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-inbound-connection/tools-test-unsaved-inbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedInboundConnectionMailboxHandler > answers a port error as a failing result carrying its code and nothing else'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-inbound-connection/tools-test-unsaved-inbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedInboundConnectionMailboxHandler > lets an unexpected error surface'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedOutboundConnectionMailboxHandler > parses the plaintext secret BEFORE sending, with the outbound descriptor'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedOutboundConnectionMailboxHandler > rejects an invalid secret with a 400 naming the field and never sends'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedOutboundConnectionMailboxHandler > sends one test e-mail from the given address to the recipient and answers success'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedOutboundConnectionMailboxHandler > answers MAILER_DISABLED when the platform mailer is off'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedOutboundConnectionMailboxHandler > answers a port error as a failing result carrying its code and nothing else'`
- `backend/src/@app/tools/mailbox/application/test-unsaved-outbound-connection/tools-test-unsaved-outbound-connection-mailbox.handler.spec.ts:'ToolsTestUnsavedOutboundConnectionMailboxHandler > lets an unexpected error surface'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'ToolsMailboxSenderService > sendUnsaved > fails visibly when the platform mailer is absent, before building any transport'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'ToolsMailboxSenderService > sendUnsaved > builds the transport from the given connection and sends from the given address'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'ToolsMailboxSenderService > sendUnsaved > registers the transporter under a unique name and removes that same name afterwards'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'ToolsMailboxSenderService > sendUnsaved > removes the transporter also when the send fails'`
- `backend/src/@app/tools/mailbox/shared/services/tools-mailbox-sender.service.spec.ts:'ToolsMailboxSenderService > sendUnsaved > never touches the transporter or the fingerprint of a stored mailbox'`
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-parse-secret.function.spec.ts:'toolsMailboxParseSecret > uses the inbound descriptor for the inbound direction only'`
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-parse-secret.function.spec.ts:'toolsMailboxParseSecret > uses the outbound descriptor for the outbound direction only'`
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-parse-secret.function.spec.ts:'toolsMailboxParseSecret > rethrows any other error instead of reporting it as a bad secret'`
- `backend/src/@app/tools/mailbox/shared/functions/tools-mailbox-single-address.function.spec.ts:'toolsMailboxAssertSingleAddress > names the field in the translation key'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > inbound > REST answers success and hands the reader the plaintext secret and the Inbox only'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > inbound > REST answers invalid credentials without leaking the secret'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > inbound > GraphQL answers with the same shape'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > inbound > an invalid address is rejected with a 400 and the provider is not contacted'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > inbound > a malformed secret is a 400 naming the field, echoing no value, without contacting the provider'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > outbound > sends one e-mail from the given address through a one-shot transporter that is removed'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > outbound > answers the failure code and leaks nothing when the provider refuses the credentials'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > outbound > answers MAILER_DISABLED and sends nothing when the platform mailer is off'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > outbound > a malformed secret is a 400 naming the field and nothing is sent'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > it writes nothing > a stored mailbox keeps its secrets and statuses and no row is created'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > permissions > an account with only get is forbidden on both endpoints and nothing is tested'`
- `backend/test/acceptance/tools/mailbox-unsaved-connection-test.e2e-spec.ts:'tools/mailbox unsaved connection tests (e2e) > permissions > an account with only get is forbidden on GraphQL'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-form.component.spec.ts:'both secretEdited computeds are false on load'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-form.component.spec.ts:'typing in one direction edits ONLY that direction'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-form.component.spec.ts:'emptying the field (or leaving only whitespace) is not an edit'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-form.component.spec.ts:'unsaved test inputs carry the direction provider, its secret and the form address'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-form.component.spec.ts:'an unsaved test input is null while its direction has no provider'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-form.component.spec.ts:'shows the statuses of the refreshed record without touching the typed edits'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-detail.component.spec.ts:'create mode: both buttons show, disabled without provider and edited secret'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-detail.component.spec.ts:'edit mode: the buttons stay enabled on a dirty form'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-detail.component.spec.ts:'each direction decides alone: edited inbound goes stateless, unedited outbound by id'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-detail.component.spec.ts:'edited outbound secret: asks for the recipient, then sends the stateless test'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/mailbox-detail.component.spec.ts:'id-based inbound test: refreshes the shown statuses and keeps the unsaved edits'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/use-mailbox-connection-tests.spec.ts:'testUnsavedInbound sends the form data to the stateless mutation and never reloads'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/use-mailbox-connection-tests.spec.ts:'testUnsavedOutbound sends the form data AND the recipient and never reloads'`
- `frontend/src/app/domains/admin/apps/tools/mailbox/features/use-mailbox-connection-tests.spec.ts:'an unsaved test toasts the TRANSLATED errorCode of a refused credential'`

### Reglas relacionadas

- **BR-TOOLS-MAILBOX-001** — el parser de cada dirección y el rechazo sin eco del valor son los del guardado; las pruebas sin guardar los reutilizan (`toolsMailboxParseSecret`).
- **BR-TOOLS-MAILBOX-002** — el estado de cada dirección solo lo cambian el guardado (`CONFIGURED`) y la prueba del secreto almacenado; las pruebas sin guardar no lo tocan.
- **BR-TOOLS-MAILBOX-004** — rige el envío de un buzón guardado (remitente propio, fallo visible con el mailer deshabilitado); la prueba de salida sin guardar no tiene registro, así que envía desde la `address` escrita, sin nombre de remitente.
- **BR-TOOLS-FILE-STORAGE-004** — misma regla para el catálogo de almacenamientos de ficheros.
