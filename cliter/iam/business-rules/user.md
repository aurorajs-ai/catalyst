---
bounded_contexts:
  - iam
aggregates:
  - iam/user
last_updated: 2026-10-03
keywords:
  - campos sensibles
  - sensitive fields
  - enmascarado
  - masked read
  - tipo secret
  - secret type
  - twoFactorAuthenticationSecret
  - rememberToken
  - secreto TOTP
  - TOTP secret
  - lectura cruda por repositorio
  - raw repository read
  - IamUser
  - foto de perfil
  - profile photo
  - avatar
  - data URI
paths:
  - cliter/iam/user.aurora.yaml
  - backend/src/@app/iam/user/domain/iam-user.field-schema.ts
  - backend/src/@app/iam/user/application/find/**
  - backend/src/@app/iam/user/application/get/**
  - backend/src/@app/iam/user/application/paginate/**
  - backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.ts
  - backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts
  - backend/src/@app/iam/shared/functions/iam-omit-avatar-from-rows.function.ts
  - backend/src/@app/iam/user/application/paginate/iam-paginate-users.handler.ts
  - backend/src/@app/iam/account/application/paginate/iam-paginate-accounts.handler.ts
  - backend/src/database/migrations/drizzle/20261003142132_iam-user-avatar-data-uri/**
---

# Reglas de IamUser

> **Glosario**:
>
> - **`type: 'secret'`**: tipo de campo Aurora (core-back v3+) que enmascara a `undefined` en lectura (vía `@Format`) SIN transformar en escritura — el valor persiste byte-idéntico (verbatim). Es el análogo solo-lectura de `type: 'password'` (que además bcrypt-hashea en escritura).
> - **`@Format`**: decorador Aurora en los handlers de lectura (find, find-by-id, get, paginate) que enmascara los campos de tipo `secret`/`password` a `undefined` antes de serializar; recursa por las entradas `relation` del field schema, de modo que las cargas anidadas (p. ej. `account.user{}`) también se enmascaran.
> - **Lectura cruda por repositorio**: patrón para flujos internos que necesitan el valor real (p. ej. verificación TOTP futura): leer vía servicio/repositorio sin `@Format`, igual que `IamFindUserByUsernamePasswordService` lee el hash de `password` para el `bcrypt.compare` del login.
> - **`isMaskedReadProperty`** (CLI): predicado del codegen que excluye los campos `secret` y `password` de los fragments GraphQL y las columnas de listado emitidos; los formularios solo excluyen `secret` (los inputs de `password` se conservan — el write-side no cambia).

---

## BR-IAM-USER-001 — Los campos sensibles del usuario se enmascaran en toda lectura y solo se leen crudos server-side vía repositorio

| Campo     | Valor                                                                                    |
| --------- | ---------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                 |
| Severidad | `blocking`                                                                               |
| Origen    | `openspec/changes/archive/2026-07-26-add-secret-property-type/proposal.md` |

### Enunciado

Los campos sensibles de `IamUser` (`twoFactorAuthenticationSecret`, `rememberToken`) se declaran
`type: secret` y se enmascaran a `undefined` en **toda** lectura de API mediante `@Format` —
incluidos `Pagination.rows` y las cargas anidadas por relación (`account.user{}`, por recursión del
field schema). Se persisten **verbatim** (sin hash: el secreto TOTP exige el valor crudo para el
cálculo HMAC de RFC 6238 — diferencia deliberada con BR-OAUTH-APPLICATION-001, que hashea porque
`bcrypt.compare` le basta). Cualquier flujo interno que necesite el valor real lo lee crudo
server-side vía repositorio, nunca a través de un handler formateado. Ninguna superficie de lectura
generada por el CLI selecciona estos campos: los fragments GraphQL y las columnas omiten los types
`secret` y `password`; los formularios omiten solo `secret` (los inputs de `password` se conservan —
la escritura por API sigue abierta).

### Casos exhaustivos

| # | Operación / camino                                              | Resultado                                                              |
| - | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1 | Lectura API (`find`/`findById`/`get`)                           | `twoFactorAuthenticationSecret` y `rememberToken` → `undefined`        |
| 2 | `paginate` (`Pagination.rows`)                                  | Enmascarados también (`@Format` mapea sobre `rows`)                    |
| 3 | Carga anidada `account.user{}` (cualquier read de `iam/account`) | Enmascarados por recursión de la entrada `relation` del field schema  |
| 4 | Escritura (`updateById`/`update`) con valor nuevo               | Persiste byte-idéntico (sin trim, sin hash); validación varchar normal |
| 5 | Lectura interna vía repositorio (flujo TOTP/remember futuro)    | Valor crudo disponible (patrón del compare de `password` en el login)  |
| 6 | Fragment / columna frontend generados                           | Campo ausente de la selección y del listado                            |
| 7 | Formulario generado                                             | Sin control para `secret`; `password` sí emite su input de escritura   |

### Diagrama de cascada

```
Escritura (update):
  payload.twoFactorAuthenticationSecret (raw)
    │
    ▼ @ApplySchema({ schema: IamUserFieldSchema, operation: 'update' })
    │  → secret type handler: validate (varchar-espejo), SIN sanitize
    ▼
  iam_user.two_factor_authentication_secret = valor VERBATIM  (BD)

Lectura (find/find-by-id/get/paginate, y account.user{} por recursión):
  iam_user.two_factor_authentication_secret = valor
    │
    ▼ @Format(IamUserFieldSchema)
    │  → secret type handler: format() → undefined
    ▼
  response.twoFactorAuthenticationSecret = undefined  (fuera del JSON)

Flujo interno (verificación TOTP / remember-me, cuando se implemente):
  servicio → repositorio (SIN @Format) → valor crudo → cálculo HMAC / compare
```

### Implementa

- `packages/core-back/src/modules/type-handlers/handlers/secret.type-handler.ts` — handler `secret`:
  `validate` espejo de varchar (sin floor de longitud), sin `sanitize`, `format()` → `undefined`
  incondicional; registrado en `shared/type-handler.mapper.ts` (18.º handler).
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:74-84` — los dos campos con
  `type: 'secret'` (generado desde `cliter/iam/user.aurora.yaml`).
- `@Format(IamUserFieldSchema)` en los cuatro read handlers de `iam/user`
  (`find/iam-find-user.handler.ts`, `find/iam-find-user-by-id.handler.ts`,
  `get/iam-get-users.handler.ts`, `paginate/iam-paginate-users.handler.ts`).
- CLI `packages/cli/src/generator/domain/property-predicates.ts` — `isMaskedReadProperty`
  aplicado en los gates de `__module_name__.graphql.ts.eta` (fragment propio + subselecciones de
  relación) y `__module_name__.columns.ts.eta`.

### Tests

- `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts` — e2e contra el pipeline
  real: persistencia verbatim (espacios incluidos, con `password` bcrypt como contraste),
  enmascarado en `find`/`paginate` REST, enmascarado recursivo en `account.user{}`, y guardas
  401/403.
- `backend/src/@app/iam/user/domain/iam-user.field-schema.spec.ts` — guard de regresión: asierta
  `type: 'secret'` en ambos campos y `type: 'password'` en `password`.
- `packages/core-back/src/modules/type-handlers/handlers/secret.type-handler.spec.ts` — contrato del
  handler (11 casos), más los escenarios contrastivos en `functions/sanitize-record.function.spec.ts`
  (secret verbatim con whitespace preservado mientras `password` se hashea) y
  `functions/format-record.functions.spec.ts` (enmascarado plano y por recursión de relación).
- `packages/cli/test/codegen/frontend/secret-property-omission.test.ts` — omisión en
  fragment/columnas (secret y password) y asimetría de forms.

### Reglas relacionadas

- **BR-IAM-USER-002** — extiende esta regla: añade que los mismos campos sensibles dejan de ser
  referenciables desde `where`/`order`/`aggregation`, sin alterar ningún caso de esta tabla (que no
  decía nada sobre la superficie de consulta).

---

## BR-IAM-USER-002 — Los campos sensibles de `IamUser` no son referenciables desde `where`, `order` ni `aggregation`, y su lectura cruda server-side exige una exención explícita

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-03-guard-masked-properties-in-query-dsl/proposal.md`                |

### Enunciado

Extiende a **BR-IAM-USER-001** (no la contradice: su tabla de casos era muda sobre `where`/`order`/
`aggregation`, así que ningún caso existente cambia de resultado). Los campos sensibles de `IamUser`
(`password`, `twoFactorAuthenticationSecret`, `rememberToken`) dejan de ser **referenciables** desde
`where`, `order` o `aggregation` en cualquier operación de lectura o escritura del repositorio —
incluida la resolución por relación (p. ej. `user.password` desde un agregado relacionado). El
mismo `masked-property-query-guard` de `@aurorajs.dev/core-back` que protege
`OAuthAccessToken`/`OAuthRefreshToken` (ver **BR-OAUTH-ACCESSTOKEN-002**, donde vive el detalle
completo del mecanismo, el registro y los residuales) rechaza la referencia con un 403 traducido
salvo exención nominada. **A diferencia del `token` OAuth, ningún flujo interno de `iam/user`
declara hoy una exención**: `IamFindUserByUsernamePasswordService` (login) y las demás lecturas
localizan la fila por columnas no enmascaradas (`username`, `id`) y solo después leen el valor
crudo del registro ya resuelto — ese patrón no referencia la propiedad enmascarada como predicado,
así que no necesita exención y queda sin modificar.

### Casos exhaustivos

| #   | Operación / camino                                                                  | Resultado                                                                                    |
| --- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | `iamGetUsers(query: { aggregation: { fields: [{ fn: 'max', field: 'password', as: 'name' }], groupBy: ['id'] } })` con solo `iam.user.get` | Rechazado 403; ningún campo de la respuesta lleva el hash crudo                                |
| 2   | `iamPaginateAccounts` agregando `user.password` a través de la relación `account.user` | Rechazado 403 — el guard resuelve por el schema de `IamAccount`, registrado aunque no declare campo enmascarado propio |
| 3   | `where: { user: { password: { iLike: '$2b$%' } } }` (predicado anidado por relación)  | Rechazado 403 — cierra el oráculo de prefijo también por la vía relacional                     |
| 4   | `iamUpdateUserById` / `iamUpdateUsers` con `constraint.where` referenciando `password`/`rememberToken` sin exención | Rechazada 403 ANTES de tocar la fila; la fila queda byte-idéntica                              |
| 5   | `iamDeleteUserById` con `constraint` referenciando un campo enmascarado               | Rechazada 403; la fila sigue existiendo después del intento                                    |
| 6   | `IamFindUserByUsernamePasswordService` — localiza por `username`, luego lee `password` crudo del registro ya resuelto | Sin exención, sin cambio: la propiedad no se referencia como predicado (BR-IAM-USER-001, caso 5) |
| 7   | `find`/`findById`/`get`/`paginate` seleccionando el campo declarado (sin referenciarlo como predicado) | Sigue enmascarado a `undefined` vía `@Format` — sin cambio respecto a BR-IAM-USER-001          |
| 8   | Lectura interna server-side que necesite filtrar por `password`/`twoFactorAuthenticationSecret`/`rememberToken` sin exención declarada | Rechazada 403 — "ser código server-side" no es autorización por sí sola                        |

### Implementa

- `packages/core-back/src/modules/type-handlers/masked-properties/` — registro, guard, exención y error compartidos con `OAuthAccessToken`/`OAuthRefreshToken`; ver **BR-OAUTH-ACCESSTOKEN-002** → Implementa para las citas exactas de línea.
- `backend/src/@config/drizzle/aurora-field-schemas.ts` — `IamUser` e `IamAccount` (el padre no declarante) registrados en el mapa de 60 agregados.
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:74-84` — los dos campos `type: 'secret'` que el guard reconoce vía `MASKED_PROPERTY_TYPES`; `password` (tipo `password`) resuelve por el mismo predicado.
- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts:33` — lectura verificada SIN exención: localiza por `username`, no filtra por `password`.

### Tests

- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts` — variante `IamUser` (línea 447: `iamGetUsers` con alias sobre `password`), bypass por relación vía `IamAccount` (líneas 561-618: `iamPaginateAccounts` agregando y filtrando `user.password`), rutas de escritura (`iamUpdateUserById` línea 626, `iamDeleteUserById` línea 655, `iamUpdateUsers` línea 686).
- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-query.guard.spec.ts` — cobertura genérica de relación/dot-path que este agregado ejercita.

### Reglas relacionadas

- **BR-IAM-USER-001** — regla que esta extiende; su tabla de casos no cambia.
- **BR-OAUTH-ACCESSTOKEN-002** — mismo mecanismo (`masked-property-query-guard`), aplicado a
  `OAuthAccessToken.token`/`OAuthRefreshToken.token`; el detalle completo del guard, el registro y
  los residuales vive en esa regla para no duplicarlo aquí.

---

## BR-IAM-USER-003 — Bloqueo temporal de la cuenta tras N intentos de login fallidos, con la misma respuesta que una contraseña errónea

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Cada intento de login de un usuario existente, de cuenta activa y no bloqueada **reserva** un intento antes de comparar la contraseña, con un único `UPDATE` atómico sobre `failedLoginAttempts` (sin pérdida de cuentas bajo concurrencia). Al alcanzar `OAUTH_LOGIN_MAX_ATTEMPTS` (5 por defecto) el contador vuelve a 0 y `lockedUntil` se fija a ahora + `OAUTH_LOGIN_LOCK_SECONDS` (900 s por defecto). Un login correcto pone contador y bloqueo a cero. Mientras `lockedUntil` es futuro, el login devuelve `null` aunque la contraseña sea la correcta y no toca el contador. Bloqueo, usuario inexistente, cuenta inactiva y contraseña errónea son indistinguibles para el cliente. `failedLoginAttempts` y `lockedUntil` son de solo lectura para la API y no son campos enmascarados.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Usuario inexistente o cuenta inactiva | `null`; no se reserva intento |
| 2 | Cuenta bloqueada (`lockedUntil` futuro), contraseña correcta | `null`; contador intacto |
| 3 | Cuenta no bloqueada, contraseña errónea, intento < N | Intento reservado; `null` |
| 4 | Cuenta no bloqueada, el intento reservado es el N-ésimo | Contador a 0 y `lockedUntil` = ahora + `OAUTH_LOGIN_LOCK_SECONDS`; los intentos siguientes devuelven `null` aunque la contraseña sea la correcta |
| 5 | Cuenta no bloqueada, contraseña correcta | Contador y bloqueo a cero; devuelve el usuario |
| 6 | `lockedUntil` ya pasado | Se comporta como no bloqueada |
| 7 | Reserva rechazada por intentos concurrentes que acaban de bloquear | `null` aunque la contraseña sea la correcta |
| 8 | Sin variables `OAUTH_LOGIN_*` | 5 intentos y 900 s |

### Implementa

- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts`:59-79 — flujo de verificación.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts`:52-74 — `reserveLoginAttempt` atómico; `resetFailedLogins` justo debajo.
- `cliter/iam/user.aurora.yaml` — columnas `failedLoginAttempts` y `lockedUntil`.

### Tests

- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.spec.ts`:describe 'lockout (design D6)'
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'locks the account after the configured failures and answers the same body as a wrong password'

### Reglas relacionadas

- **BR-IAM-USER-004** — la comparación tarda lo mismo con el bloqueo activo.
- **BR-IAM-USER-001** — las columnas de bloqueo no son campos enmascarados.

---

## BR-IAM-USER-004 — La verificación de credenciales tarda lo mismo con usuario inexistente, inactivo o bloqueado (bcrypt asíncrono contra hash ficticio)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

`IamFindUserByUsernamePasswordService` hace **exactamente una** comparación `bcrypt.compare` asíncrona en todos los caminos, para que el tiempo de respuesta no revele si el usuario existe, está inactivo o bloqueado. Cuando no hay candidato válido se compara contra `DUMMY_HASH`, un hash bcrypt con el mismo coste que los hashes almacenados. Nunca se usa `compareSync`, que bloquearía el bucle de eventos para todas las peticiones concurrentes. El resultado de la comparación solo cuenta si el usuario es candidato.

### Casos exhaustivos

| # | Situación | Hash comparado |
| - | --- | --- |
| 1 | Usuario inexistente | `DUMMY_HASH` |
| 2 | Cuenta inactiva (con la contraseña correcta) | `DUMMY_HASH` |
| 3 | Cuenta bloqueada (con la contraseña correcta) | `DUMMY_HASH` |
| 4 | Usuario sin hash almacenado | `DUMMY_HASH` |
| 5 | Cuenta activa y no bloqueada, contraseña errónea o correcta | El hash almacenado del usuario |
| 6 | `DUMMY_HASH` frente a un hash almacenado | Mismo factor de coste |

### Implementa

- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts`:19 (`DUMMY_HASH`) y :68-76 — una comparación asíncrona siempre.

### Tests

- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.spec.ts`:describe 'timing: one asynchronous bcrypt.compare on every path'

### Reglas relacionadas

- **BR-IAM-USER-003** — bloqueo temporal y misma respuesta que una contraseña errónea.

---

## BR-IAM-USER-005 — La foto de perfil es un data URI PNG, JPEG o WebP (nunca SVG) cuyo contenido coincide con el tipo declarado y no supera 64 KB decodificado

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-03-add-iam-account-self-service-profile/proposal.md`                  |
| Trigger en | iam/account — `iamUpdateMeAccount` con `user.avatar`                                                    |
| Efecto en  | iam/user — columna `avatar`                                                                             |

### Enunciado

`IamUser.avatar` es un `text` que guarda la foto como data URI `data:<tipo>;base64,<payload>`. Solo se
aceptan `image/png`, `image/jpeg` e `image/webp`: SVG y cualquier otro tipo se rechazan, porque un SVG puede
llevar script. El payload debe ser base64 estricto, su tamaño decodificado no puede superar 64 KB
(65 536 bytes) y sus primeros bytes deben coincidir con la firma del tipo declarado. `null` quita la foto.
Cada rechazo es un 400 con `statusCode`, `message`, `translation` y `params`:
`iam.error.avatarMalformed`, `iam.error.avatarInvalidType`, `iam.error.avatarContentMismatch` e
`iam.error.avatarTooLarge`. La validación se hace antes de cualquier lectura o escritura, así que una foto
rechazada no deja nada.

La foto no viaja en los listados (`paginate` de usuarios y de cuentas la omiten) ni en el principal
cacheado: se lee con `iamMeAvatarAccount`, que lee la base de datos por el usuario de la cuenta del token.

**Alcance de la validación.** Se aplica solo en el camino de autoservicio (`iamUpdateMeAccount`). Las
escrituras de administración de `IamUser` / `IamAccount` no validan la foto: es un no-objetivo declarado
del cambio, no un olvido.

### Casos exhaustivos

| # | `user.avatar` recibido | Resultado |
| - | ---------------------- | --------- |
| 1 | Data URI base64 válido de PNG, JPEG o WebP, ≤ 64 KB decodificado, firma coincidente | Se guarda tal cual se recibió |
| 2 | `null` | Se guarda `NULL`: la foto se quita |
| 3 | `image/svg+xml`, `image/gif`, `application/pdf`, `text/plain` u otro tipo | 400 `iam.error.avatarInvalidType` con `params.mimetype` |
| 4 | Una URL, cadena vacía, data URI sin `;base64`, payload vacío, caracteres fuera del alfabeto base64, longitud no múltiplo de 4, relleno mal colocado o en exceso, espacios, base64 no canónico | 400 `iam.error.avatarMalformed` |
| 5 | Tipo permitido pero los bytes no tienen su firma (PNG con bytes JPEG, JPEG con WebP, WebP con PNG, contenedor RIFF que no es WEBP) | 400 `iam.error.avatarContentMismatch` |
| 6 | Exactamente 65 536 bytes decodificados | Se acepta |
| 7 | 65 537 bytes decodificados | 400 `iam.error.avatarTooLarge` con `params.maxBytes = 65536` |
| 8 | Cadena más larga que el data URI máximo posible | 400 `iam.error.avatarTooLarge` (o `avatarMalformed` si no empieza por `data:`), sin decodificar |
| 9 | Foto rechazada en `iamUpdateMeAccount` | No se escribe nada, ni siquiera `email` o `username` del mismo payload |
| 10 | `paginate` de usuarios o de cuentas con `relations: { user: true }` | Las filas no llevan `avatar`; el resto de campos y los contadores de página no cambian |
| 11 | `iamMeAvatarAccount` | Devuelve la foto del usuario de la cuenta del token, o `null` si no tiene foto o no tiene usuario |
| 12 | Escritura de administración (`iamUpdateUserById`, `iamUpdateAccountById`) con `avatar` | Sin validación de la foto (no-objetivo declarado) |
| 13 | Valor previo a la migración que no es un data URI PNG, JPEG o WebP | La migración lo convierte en `NULL` |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:4` — `IAM_AVATAR_MAX_BYTES = 65_536`.
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:10-20` — tipos permitidos y firma de cada uno (casos 3 y 5).
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:40-47` — corte por longitud antes de decodificar (caso 8).
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:49-60` — patrón del data URI y lista de tipos (casos 3 y 4).
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:62-68` — base64 estricto con ida y vuelta (caso 4).
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:70-81` — tamaño decodificado y firma (casos 5, 6, 7).
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:71-74` — único punto que invoca la validación, antes de cualquier lectura o escritura (casos 1, 9, 12); `null` no se valida (caso 2).
- `backend/src/@app/iam/shared/functions/iam-omit-avatar-from-rows.function.ts:9` — `iamOmitAvatarFromRows`: copia las filas sin la foto en la ruta indicada.
- `backend/src/@app/iam/user/application/paginate/iam-paginate-users.handler.ts:25` y `backend/src/@app/iam/account/application/paginate/iam-paginate-accounts.handler.ts:25` — aplican la omisión en los dos listados (caso 10).
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.ts:18-25` — lectura de la foto propia (caso 11).
- `backend/src/@api/iam/account/graphql/iam-account.graphql:179` — `iamMeAvatarAccount: String`; `backend/src/@api/iam/account/controllers/iam-me-avatar-account.controller.ts:13-18` — `GET iam/account/me-avatar`.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.ts:29` — columna `avatar` de tipo `text`; `cliter/iam/user.aurora.yaml:47-51` — declaración de la propiedad.
- `backend/src/database/migrations/drizzle/20261003142132_iam-user-avatar-data-uri/migration.sql` — pasa la columna a `text` y anula lo que no sea un data URI PNG, JPEG o WebP (caso 13).
- `backend/src/i18n/es/iam.json:29-32` y `backend/src/i18n/en/iam.json:29-32` — claves `avatarMalformed`, `avatarInvalidType`, `avatarContentMismatch`, `avatarTooLarge`.

### Tests

- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > accepted images > accepts a real %s image'`
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > type allowlist > refuses SVG, which can carry script, and reports the mimetype'`
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > type allowlist > refuses %s'`
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > content must match the declared type > refuses a PNG label on JPEG bytes'`
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > content must match the declared type > refuses a WebP label on a RIFF container that is not WEBP (offset 8 is checked)'`
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > size limit > accepts exactly 65 536 decoded bytes'`
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > size limit > refuses 65 537 decoded bytes and reports the limit'`
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > size limit > refuses an oversized string without decoding it'`
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.spec.ts:'iamAssertValidAvatarDataUri > malformed input > refuses %s'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > avatar > refuses an invalid avatar with the avatar-rule 400 and writes nothing'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > avatar > writes a valid data URI exactly as received'`
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.spec.ts:'IamUpdateMeAccountHandler > avatar > writes null when the avatar is null (the photo is removed)'`
- `backend/src/@app/iam/shared/functions/iam-omit-avatar-from-rows.function.spec.ts:'iamOmitAvatarFromRows > drops a top-level avatar from every row and keeps the other fields'`
- `backend/src/@app/iam/shared/functions/iam-omit-avatar-from-rows.function.spec.ts:'iamOmitAvatarFromRows > drops user.avatar from every account row and keeps the rest of the user'`
- `backend/src/@app/iam/user/application/paginate/iam-paginate-users.handler.spec.ts:'IamPaginateUsersHandler > returns rows without avatar and keeps the other fields and the page counters'`
- `backend/src/@app/iam/account/application/paginate/iam-paginate-accounts.handler.spec.ts:'IamPaginateAccountsHandler > returns rows whose user has no avatar and keeps the other fields and the page counters'`
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.spec.ts:'IamMeAvatarAccountHandler > reads the user by the principal\'s user id and returns its avatar'`
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.spec.ts:'IamMeAvatarAccountHandler > returns null when the user has no avatar'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > profile photo > refuses an SVG data URI with the translated 400 and stores nothing'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > profile photo > stores a valid WebP data URI as received and returns it through iamMeAvatarAccount and REST'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > light listings > carries no avatar on a user page nor on an account page that loads the user'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-009** — `iamUpdateMeAccount`, el único camino que valida la foto, solo actúa sobre la cuenta del token.
- **BR-IAM-USER-001** — otro campo de `IamUser` que no viaja en la lectura; allí por ser secreto, aquí por peso.

---
