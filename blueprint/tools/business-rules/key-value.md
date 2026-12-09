---
bounded_contexts:
  - tools
aggregates:
  - tools/key-value
last_updated: 2026-11-01
keywords:
  - clave-valor
  - key-value
  - configuración en runtime
  - runtime configuration
  - secreto
  - secret
  - SECRET
  - cifrado
  - encryption
  - clave inactiva
  - inactive key
  - isActive
  - caché de configuración
  - config cache
  - getKeyValue
  - setKeyValue
paths:
  - blueprint/tools/key-value.module.yaml
  - backend/src/@app/tools/key-value/**
  - backend/src/@api/tools/key-value/**
  - backend/src/@bridges/tools/key-value/**
  - frontend/src/app/domains/admin/apps/tools/key-value/**
---

# Reglas de Key-Value

> **Glosario**:
>
> - **Clave-valor (`tools/key-value`)**: almacén de configuración de la aplicación, modificable sin redesplegar. Cada fila tiene `key`, `type`, `value` (texto), `isCached` e `isActive`.
> - **SECRET**: tipo cuyo `value` se guarda cifrado con `Crypt.encryptWithAuroraPublicKey` y se descifra solo dentro de `ToolsKeyValueConfigService`.
> - **Puerto de configuración (`TOOLS_KEY_VALUE_CONFIG`)**: `getKeyValue(key)` / `setKeyValue(key, value, type)`, la vía por la que otros bounded contexts leen y escriben configuración, frente al CRUD de la API (GraphQL/REST).

---

## BR-TOOLS-KEY-VALUE-001 — Un valor SECRET se guarda cifrado, las lecturas de la API lo devuelven enmascarado y solo el puerto de configuración lo descifra; leída por el puerto, una clave inactiva se comporta como inexistente

| Campo      | Valor                                                                    |
| ---------- | ------------------------------------------------------------------------ |
| Estado     | `active`                                                                 |
| Severidad  | `blocking`                                                               |
| Origen     | `openspec/changes/archive/2026-11-01-add-bc-process-catalog/proposal.md` |
| Trigger en | tools/key-value — CRUD GraphQL/REST y puerto `TOOLS_KEY_VALUE_CONFIG`    |

Severidad `blocking`: un secreto en claro en la base o en una respuesta de la API expone credenciales, y una clave inactiva que siguiera leyéndose por el puerto mantendría activa una configuración que el administrador apagó.

### Enunciado

Un valor de tipo SECRET se cifra con `Crypt.encryptWithAuroraPublicKey` antes de persistirlo, y las lecturas de la API (GraphQL/REST) lo devuelven enmascarado como `null`. Solo `getKeyValue` del puerto `TOOLS_KEY_VALUE_CONFIG` lo descifra, por diseño, para el bounded context que lo pide, y nunca lo guarda en caché. Leída por ese puerto, una clave inactiva devuelve `null`, igual que una clave inexistente.

### Casos exhaustivos

| #  | Vía                                   | Situación                                                         | Resultado                                                                                                 |
| -- | ------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 1  | API create / createBatch              | `type = SECRET` con valor                                         | Se cifra antes de persistir; la respuesta del alta individual devuelve `value = null`                     |
| 2  | API update                            | fila SECRET, valor ausente, `null` o vacío                        | Se conserva el texto cifrado guardado                                                                     |
| 3  | API update                            | el tipo entra o sale de SECRET sin valor nuevo                    | 400 `tools.error.keyValueSecretTypeChangeRequiresValue`                                                   |
| 4  | API update                            | el tipo pasa a SECRET, o sigue en SECRET, con valor nuevo         | Se cifra el valor nuevo antes de persistir; la respuesta devuelve `value = null`                          |
| 5  | API find / get / paginate / delete    | fila SECRET, o fila con `value` sin `type` (proyección)           | `value = null` en la respuesta                                                                            |
| 6  | API lecturas con `aggregation`        | agrega, agrupa o aliasa sobre `value` o `type`                    | 400 `tools.error.keyValueSecretAggregationNotAllowed`                                                     |
| 7  | puerto `getKeyValue`                  | fila SECRET activa                                                | Devuelve el valor descifrado al llamante; no lo escribe en caché aunque `isCached` sea `true`             |
| 8  | puerto `getKeyValue`                  | fila inactiva, sin entrada en caché                               | Devuelve `null`, igual que una clave inexistente                                                          |
| 9  | puerto `getKeyValue`                  | clave inexistente                                                 | Devuelve `null`                                                                                           |
| 10 | API update / delete                   | se desactiva, cambia o borra una fila                             | Se invalida la entrada de caché de la clave anterior, así que la siguiente lectura por el puerto ve el estado nuevo |

### Asunciones a verificar

- **[ASUNCIÓN]** Hueco conocido, fuera de lo que la regla garantiza: `setKeyValue` (`backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.ts:92-118`) serializa con el `type` que pasa el llamante, no con el guardado en la fila (`:102`). Una fila SECRET escrita con `type: STRING` guarda el valor en claro, y el siguiente `getKeyValue` falla al descifrarlo (`:168-170`).
- **[ASUNCIÓN]** Hueco conocido, fuera de lo que la regla garantiza: `setKeyValue` busca la fila sin mirar `isActive` (`tools-key-value-config.service.ts:94-100`) y escribe en una fila inactiva, mientras que con una clave inexistente no hace nada. La equivalencia entre inactiva e inexistente solo cubre la lectura por el puerto.

### Implementa

- `backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.ts:47-84` — `getKeyValue`: caché primero, `null` si no existe o está inactiva (`:63-70`), descifrado de SECRET y sin caché para SECRET (`:79-81`) (casos 7 a 9).
- `backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.ts:184-199` — `serializeValueByType`: único punto de cifrado.
- `backend/src/@app/tools/key-value/application/create/tools-create-key-value.handler.ts:29-39` y `backend/src/@app/tools/key-value/application/create/tools-create-key-values.handler.ts:26-33` — cifrado en el alta (caso 1).
- `backend/src/@app/tools/key-value/shared/functions/tools-key-value-resolve-secret-update.function.ts:17-43` y `backend/src/@app/tools/key-value/application/update/tools-update-key-value-by-id.handler.ts:64-105` — reglas de SECRET al actualizar, cifrado, invalidación de caché y máscara de la respuesta (casos 2 a 4, 10).
- `backend/src/@app/tools/key-value/shared/functions/tools-key-value-mask-secret.function.ts:18-39` — máscara por fila, fail-closed sin `type` (caso 5).
- `backend/src/@app/tools/key-value/shared/functions/tools-key-value-assert-no-secret-aggregation.function.ts:26-39` — rechazo de agregaciones sobre `value` o `type` (caso 6).
- `backend/src/@app/tools/key-value/application/delete/tools-delete-key-value-by-id.handler.ts:49` y `backend/src/@app/tools/key-value/application/delete/tools-delete-key-values.handler.ts:45` — invalidación de caché al borrar (caso 10).
- `backend/src/@bridges/tools/key-value/adapters/tools-key-value-config.adapter.ts:22-28` — el puerto delega en el servicio sin lógica propia.

### Tests

- `backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.spec.ts:'returns null when the record has isActive=false (treated as absent)'`
- `backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.spec.ts:'returns null when DB returns null (no record for key)'`
- `backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.spec.ts:'decrypts SECRET value when reading (returns decrypted string, not raw ciphertext)'`
- `backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.spec.ts:'does NOT write decrypted SECRET to cache even when isCached=true'`
- `backend/src/@app/tools/key-value/shared/services/tools-key-value-config.service.spec.ts:'encrypts value via Crypt.encryptWithAuroraPublicKey when type is SECRET'`
- `backend/src/@app/tools/key-value/shared/functions/tools-key-value-mask-secret.function.spec.ts:'nulls the value of a SECRET row and keeps every other field'`
- `backend/src/@app/tools/key-value/shared/functions/tools-key-value-mask-secret.function.spec.ts:'hides the value of a row that carries a value but no type (a groupBy projection must not leak ciphertext)'`
- `backend/src/@app/tools/key-value/shared/functions/tools-key-value-mask-secret.function.spec.ts:'masks the rows of a pagination and keeps its counters'`

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-007** — el mismo patrón (cifrado al guardar, nunca devuelto por la API) para los campos personalizados ENCRYPTED.
