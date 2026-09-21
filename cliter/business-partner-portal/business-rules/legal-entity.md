---
bounded_contexts:
  - business-partner-portal
aggregates:
  - business-partner-portal/legal-entity
last_updated: 2026-09-21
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
paths:
  - backend/src/@app/business-partner-portal/legal-entity/**
  - backend/src/@api/business-partner-portal/legal-entity/**
  - frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/**
  - cliter/business-partner-portal/legal-entity.aurora.yaml
---

# Reglas de Legal Entity

> **Glosario**:
>
> - **Legal Entity (Sociedad)**: compania de la holding que recibe facturas de proveedor. Tabla de
>   configuracion: sin tenant, sin sincronizacion ERP mas alla del cruce por `externalId`.
> - **isConfigurationComplete**: indicador de solo lectura (`readOnly`) que marca si la sociedad
>   tiene todo lo que necesita el flujo automatico de ingesta de facturas.
> - **mailboxCredentials**: secreto que la plataforma presenta al proveedor de correo para leer
>   `mailboxAddress`. Tipo `encrypted`: se guarda cifrado, nunca se devuelve en una lectura.

---

## BR-BPP-LEGAL-ENTITY-001 — isConfigurationComplete se calcula en el backend, nunca lo suministra el cliente

| Campo      | Valor                                          |
| ---------- | ----------------------------------------------- |
| Estado     | `active`                                        |
| Severidad  | `blocking`                                      |
| Origen     | retro-documentada                               |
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

- `backend/src/@app/business-partner-portal/legal-entity/shared/functions/business-partner-portal-compute-legal-entity-configuration-complete.function.ts:16` — `businessPartnerPortalComputeLegalEntityConfigurationComplete`: función pura, compartida por ambos handlers.
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.ts:31-37` — calcula el indicador sobre el payload (ya saneado por `@ApplySchema`) y lo añade al objeto que recibe el service (casos 1, 2, 6).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.ts:46-54` — recalcula sobre la mezcla persistido+payload por clave (`'externalId' in payload ? payload.externalId : legalEntity.externalId`, etc.; casos 3, 4, 5, 6).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.ts:65-67` — `Obj.diffAtomic<...>({ ...payload, isConfigurationComplete }, legalEntity)`: solo escribe el indicador si cambió (caso 5, sin re-escritura espuria).
- `cliter/business-partner-portal/legal-entity.aurora.yaml` — `isConfigurationComplete: type boolean, nullable: false, defaultValue: false, readOnly: true` (la guardia `readOnly` de `@ApplySchema`/`sanitizeRecord` cierra el caso 6).

### Tests

- `backend/src/@app/business-partner-portal/legal-entity/shared/functions/business-partner-portal-compute-legal-entity-configuration-complete.function.spec.ts:'returns true when externalId, mailboxAddress and mailboxCredentials are all present'` (caso 1).
- `backend/src/@app/business-partner-portal/legal-entity/shared/functions/business-partner-portal-compute-legal-entity-configuration-complete.function.spec.ts:'returns false when externalId is missing'` (caso 2).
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

---

## BR-BPP-LEGAL-ENTITY-002 — mailboxCredentials se guarda cifrado y ninguna lectura lo devuelve

| Campo      | Valor                                          |
| ---------- | ----------------------------------------------- |
| Estado     | `active`                                        |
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

### Implementa

- `packages/core-back/src/modules/type-handlers/handlers/encrypted.type-handler.ts` — `sanitize` cifra con `Crypt.encryptWithAuroraPublicKey`; `format` siempre devuelve `undefined` (casos 1, 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.ts:26` — `@ApplySchema` con `operation: 'create'` aplica el cifrado antes de que el payload llegue a `main()` (caso 1).
- `backend/src/@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.handler.ts:15` — `@Format` enmascara el valor de retorno de una lectura por API (caso 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.ts:65-67` — `Obj.diffAtomic` sobre las claves propias del payload: una `mailboxCredentials` ausente en el payload nunca se incluye en el delta persistido (caso 3).
- `cliter/business-partner-portal/legal-entity.aurora.yaml` — `mailboxCredentials: type encrypted, maxLength: 1022, nullable: true`.
- `frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/features/legal-entity-form.component.ts:396-400` — `submit()` borra `mailboxCredentials` del payload si está vacío en modo `edit` (caso 4).

### Tests

- `backend/src/@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.handler.spec.ts:'encrypts mailboxCredentials before it reaches the create service — not the plaintext'` (caso 1).
- `backend/src/@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.handler.spec.ts:'masks a persisted mailboxCredentials ciphertext to undefined on read'` (caso 2).
- `backend/src/@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.handler.spec.ts:'does not re-encrypt mailboxCredentials when the payload omits it — no needless write'` (caso 3).

### Reglas relacionadas

- **BR-BPP-LEGAL-ENTITY-001** — la comprobación de completitud lee la PRESENCIA de
  `mailboxCredentials` (ciphertext u `undefined` según quién la lea), nunca su contenido descifrado.
