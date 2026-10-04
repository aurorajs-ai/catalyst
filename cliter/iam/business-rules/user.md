---
bounded_contexts:
  - iam
aggregates:
  - iam/user
last_updated: 2026-10-04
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
  - restablecimiento de contraseña
  - password reset
  - enlace de restablecimiento
  - reset link
  - rememberTokenExpiresAt
  - forgot-password
  - reset-password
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
  - backend/src/@app/iam/user/application/forgot-password/**
  - backend/src/@app/iam/user/application/reset-password/**
  - backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts
  - backend/src/@app/iam/shared/functions/iam-hash-password-reset-token.function.ts
  - backend/src/@api/iam/user/controllers/iam-forgot-password-user.controller.ts
  - backend/src/@api/iam/user/controllers/iam-reset-password-user.controller.ts
  - frontend/src/app/domains/auth/forgot-password/**
  - frontend/src/app/domains/auth/reset-password/**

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
salvo exención nominada. **A diferencia del `token` OAuth, solo un flujo interno de `iam/user` declara una exención**: el restablecimiento de contraseña, que localiza al usuario por el hash SHA-256 de `rememberToken` mediante una exención nominada `unsafeAllowMaskedPropertyQuery` para `IamUser`/`rememberToken` (ver **BR-IAM-USER-006**), fijada además en la lista revisada de `scripts/contracts/masked-property-guard.test.ts`. `IamFindUserByUsernamePasswordService` (login) y las demás lecturas localizan la fila por columnas no enmascaradas (`username`, `id`) y solo después leen el valor crudo del registro ya resuelto — ese patrón no referencia la propiedad enmascarada como predicado, así que no necesita exención y queda sin modificar.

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
| 9   | `consumePasswordResetToken` — el restablecimiento filtra por `rememberToken` (hash del token) con la exención nominada `IamUser`/`rememberToken` | Permitido: es la única exención de `IamUser`; cubre solo esa propiedad de ese agregado (no `password`, ni otro agregado) |
| 10  | La misma consulta sin exención, o con una exención de otra propiedad u otro agregado           | Rechazada 403 antes de escribir; la fila no cambia                                                                                  |
| 11  | `where` / `order` por `rememberToken` desde la API de consulta (`/iam/users/paginate`) con la exención ya presente en el código | Rechazado 403: la exención vale para la llamada del restablecimiento, no abre la superficie de la API                               |

### Implementa

- `packages/core-back/src/modules/type-handlers/masked-properties/` — registro, guard, exención y error compartidos con `OAuthAccessToken`/`OAuthRefreshToken`; ver **BR-OAUTH-ACCESSTOKEN-002** → Implementa para las citas exactas de línea.
- `backend/src/@config/drizzle/aurora-field-schemas.ts` — `IamUser` e `IamAccount` (el padre no declarante) registrados en el mapa de 60 agregados.
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:74-84` — los dos campos `type: 'secret'` que el guard reconoce vía `MASKED_PROPERTY_TYPES`; `password` (tipo `password`) resuelve por el mismo predicado.
- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts:33` — lectura verificada SIN exención: localiza por `username`, no filtra por `password`.
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts:20-27` — `REMEMBER_TOKEN_LOOKUP_EXEMPTION`: la única exención nominada de `IamUser` (`aggregate: 'IamUser'`, `properties: ['rememberToken']`), como literal en el sitio de llamada para que el test de contrato la audite (casos 9-11).
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:144` — `assertQueryAvoidsMaskedProperties(statement, exemption)` en `consumePasswordResetToken`: sin exención válida lanza antes de escribir (casos 9, 10).
- `scripts/contracts/masked-property-guard.test.ts:45-54` — `REVIEWED_EXEMPTION_ALLOWLIST`: fija el archivo, el agregado y la propiedad de la exención; añadir otra exige una entrada revisada aquí.

### Tests

- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts` — variante `IamUser` (línea 447: `iamGetUsers` con alias sobre `password`), bypass por relación vía `IamAccount` (líneas 561-618: `iamPaginateAccounts` agregando y filtrando `user.password`), rutas de escritura (`iamUpdateUserById` línea 626, `iamDeleteUserById` línea 655, `iamUpdateUsers` línea 686).
- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-query.guard.spec.ts` — cobertura genérica de relación/dot-path que este agregado ejercita.
- `scripts/contracts/masked-property-guard.test.ts` — la lista `REVIEWED_EXEMPTION_ALLOWLIST` (entrada `IamUser`/`rememberToken` en el handler de restablecimiento) y la auditoría de que no existe ningún sitio `unsafeAllowMaskedPropertyQuery(` fuera de ella.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > REJECTS the rememberToken predicate without the exemption and writes nothing'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > REJECTS an exemption scoped to another aggregate or property'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > token accepted > hands the repository a genuine IamUser/rememberToken exemption'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > surface > keeps filtering users by rememberToken forbidden with 403'`

### Reglas relacionadas

- **BR-IAM-USER-001** — regla que esta extiende; su tabla de casos no cambia.
- **BR-OAUTH-ACCESSTOKEN-002** — mismo mecanismo (`masked-property-query-guard`), aplicado a
  `OAuthAccessToken.token`/`OAuthRefreshToken.token`; el detalle completo del guard, el registro y
  los residuales vive en esa regla para no duplicarlo aquí.
- **BR-IAM-USER-006** — extiende esta regla en sentido contrario: aporta la primera exención nominada de `IamUser` (`rememberToken`) y el motivo (el token de restablecimiento se busca por su hash); no cambia ninguno de los casos 1-8.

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
| 9 | Restablecimiento de contraseña correcto (BR-IAM-USER-008), con la cuenta bloqueada o con intentos acumulados | Contador a 0 y `lockedUntil` a `NULL` en la misma escritura que la contraseña nueva, sin necesitar un login correcto; es un segundo camino de desbloqueo |

### Implementa

- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts`:59-79 — flujo de verificación.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts`:52-74 — `reserveLoginAttempt` atómico; `resetFailedLogins` justo debajo.
- `cliter/iam/user.aurora.yaml` — columnas `failedLoginAttempts` y `lockedUntil`.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts`:138-165 — `consumePasswordResetToken` pone `failedLoginAttempts: 0` y `lockedUntil: null` (líneas 153-154) junto con la contraseña nueva.

### Tests

- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.spec.ts`:describe 'lockout (design D6)'
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'locks the account after the configured failures and answers the same body as a wrong password'
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts`:'iam/user — password reset by emailed link (e2e) > the effects of a successful reset > unlocks a locked user, who can then sign in with the new password'
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts`:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > is ONE UPDATE: new hash, token and expiry cleared, failed logins and lock reset'

### Reglas relacionadas

- **BR-IAM-USER-004** — la comparación tarda lo mismo con el bloqueo activo.
- **BR-IAM-USER-001** — las columnas de bloqueo no son campos enmascarados.
- **BR-IAM-USER-008** — un restablecimiento correcto es un segundo camino de desbloqueo (caso 9); no sustituye al login, que sigue poniendo a cero contador y bloqueo (caso 5).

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

---

## BR-IAM-USER-006 — Un único enlace de restablecimiento vivo por usuario: solo se guarda el hash SHA-256 del token, caduca y se consume una sola vez de forma atómica

| Campo     | Valor                                                                                  |
| --------- | -------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                               |
| Severidad | `blocking`                                                                             |
| Origen    | `openspec/changes/archive/2026-10-04-add-iam-password-reset/proposal.md`               |

### Enunciado

El token de restablecimiento es una cadena aleatoria de 256 bits que solo viaja en el correo: en
`IamUser.rememberToken` se guarda únicamente su hash SHA-256 en hexadecimal, junto con el instante de
caducidad en `IamUser.rememberTokenExpiresAt`. Cada solicitud para el mismo usuario sobrescribe el par, así
que hay como máximo un enlace vivo y cualquier enlace anterior queda invalidado. El enlace caduca a los
`IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES` minutos (60 por defecto), medidos con el reloj de la base de datos tanto
al emitirlo como al usarlo. Consumirlo es **una sola sentencia** que comprueba y gasta el token a la vez, de
modo que dos usos concurrentes del mismo token no pueden triunfar los dos. Token desconocido, ya usado,
caducado o sustituido producen la misma respuesta 400 `iam.error.invalidPasswordResetToken`, y no cambia nada.
`rememberToken` sigue enmascarado en toda lectura de API (BR-IAM-USER-001) y `rememberTokenExpiresAt` es de solo
lectura para los clientes.

### Casos exhaustivos

| #  | Situación                                                                                         | Resultado                                                                                                              |
| -- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1  | Solicitud para una cuenta activa con perfil de usuario                                            | Token de 32 bytes aleatorios (base64url, 43 caracteres); se guarda `sha256_hex(token)` en `rememberToken`, nunca el token |
| 2  | Misma solicitud                                                                                   | `rememberTokenExpiresAt` = `now()` de la base de datos + TTL, en la misma sentencia que el hash                         |
| 3  | Segunda solicitud del mismo usuario con el primer enlace aún vivo                                 | El par se sobrescribe; el primer token se rechaza como desconocido y el segundo se acepta                              |
| 4  | `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES` ausente / con valor                                        | 60 minutos / el valor indicado (también es la validez en horas que muestra el correo)                                  |
| 5  | Uso con el hash coincidente y `rememberTokenExpiresAt > now()`                                    | Una sentencia `UPDATE ... RETURNING` gasta el token (lo borra, junto con la caducidad) y escribe la contraseña        |
| 6  | Segundo uso del mismo token                                                                       | 400 `iam.error.invalidPasswordResetToken`; la contraseña no cambia                                                     |
| 7  | Token caducado (`rememberTokenExpiresAt` pasado)                                                  | 400 `iam.error.invalidPasswordResetToken`; la contraseña no cambia                                                     |
| 8  | Token sustituido por una solicitud posterior, o desconocido                                       | 400 `iam.error.invalidPasswordResetToken`, indistinguible de los casos 6 y 7                                           |
| 9  | Dos usos concurrentes del mismo token vivo                                                        | Exactamente uno devuelve 200 y el otro 400 con el mismo error; solo la contraseña del ganador queda guardada          |
| 10 | Contraseña inválida (menos de 8 caracteres) con token vivo                                        | 400 antes de consumir: el enlace sigue vivo y un reintento con contraseña válida funciona                              |
| 11 | Lectura de API de `IamUser` (`find`, `paginate`, `account.user{}`)                                | `rememberToken` → `undefined` (BR-IAM-USER-001); el hash nunca sale del servidor                                       |
| 12 | `rememberTokenExpiresAt` enviado por un cliente en una creación o actualización                   | No se toma del payload (campo `readOnly`); solo lo escribe el backend                                                  |
| 13 | `where` / `order` / `aggregation` sobre `rememberToken` desde la API de consulta                  | 403, como antes (BR-IAM-USER-002); el hash no se puede usar como oráculo de búsqueda                                   |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-hash-password-reset-token.function.ts:8-10` — `iamHashPasswordResetToken`: SHA-256 hexadecimal sin sal; basta porque el token lleva 256 bits aleatorios y, a diferencia de bcrypt, permite búsqueda exacta (caso 1).
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.ts:41-50` — TTL desde `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES` (60 por defecto), token `randomBytes(32).toString('base64url')` y almacenamiento solo del hash (casos 1, 4).
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:100-123` — `storePasswordResetToken`: un solo `UPDATE` que escribe hash y `now() + make_interval(mins => ttl)` (reloj de la base de datos) y sobrescribe el par anterior (casos 2, 3).
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:138-165` — `consumePasswordResetToken`: comprobación (`rememberToken = digest` y `rememberTokenExpiresAt > now()`) y gasto del token en una sola sentencia; Postgres reevalúa el `WHERE` en la sentencia concurrente tras el commit de la primera, así que no hace falta transacción (casos 5-9).
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts:47-48` — `@Sanitize` valida y hashea con bcrypt la contraseña antes de `main`, así que una contraseña corta se rechaza sin consumir el token (caso 10).
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts:69-76` — token no consumible → 400 con `translation: 'iam.error.invalidPasswordResetToken'`, igual en los cuatro supuestos (casos 6-8).
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:84-89` y `cliter/iam/user.aurora.yaml:87-93` — `rememberTokenExpiresAt`: `dateTime`, anulable, `readOnly` (caso 12); `rememberToken` sigue `type: secret` (caso 11).
- `backend/src/database/migrations/drizzle/20261004083305_add-iam-user-remember-token-expires-at/migration.sql` — columna `remember_token_expires_at` (`timestamp with time zone`).
- `backend/src/i18n/es/iam.json` y `backend/src/i18n/en/iam.json` — clave `iam.error.invalidPasswordResetToken`.

### Tests

- `backend/src/@app/iam/shared/functions/iam-hash-password-reset-token.function.spec.ts:'iamHashPasswordResetToken > returns the lowercase hex SHA-256 of the token (NIST vector for "abc")'`
- `backend/src/@app/iam/shared/functions/iam-hash-password-reset-token.function.spec.ts:'iamHashPasswordResetToken > is always 64 lowercase hex characters, so it fits rememberToken (maxLength 255)'`
- `backend/src/@app/iam/shared/functions/iam-hash-password-reset-token.function.spec.ts:'iamHashPasswordResetToken > differs from the token, is deterministic and distinguishes tokens'`
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.spec.ts:'IamForgotPasswordUserHandler > equal work and equal answer for known and unknown emails > stores the digest of the very token it emails, never the token'`
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.spec.ts:'IamForgotPasswordUserHandler > equal work and equal answer for known and unknown emails > generates a different token on every request'`
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.spec.ts:'IamForgotPasswordUserHandler > token lifetime > reads the TTL in minutes from IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > storePasswordResetToken > is ONE UPDATE that writes the digest and a database-clock expiry'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > is ONE UPDATE: new hash, token and expiry cleared, failed logins and lock reset'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > matches the digest AND an expiry still in the future by the database clock'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > returns the user id and account id, or null for unknown, used, expired or superseded'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > password validation (the @Sanitize pipeline runs before main) > refuses a too-short password with a 400 and never touches the token'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > token refused (unknown, used, expired or superseded) > answers the translated 400 and revokes nothing'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > token accepted > looks the token up by its SHA-256 digest, never by the plain token'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > requesting a link > stores the SHA-256 digest of the emailed token, never the token'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > requesting a link > supersedes the first link when a second one is requested'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > using a link > refuses an expired link and leaves the password unchanged'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > using a link > accepts a link once: the stored hash matches the new password and a second use is refused'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > using a link > lets exactly one of two concurrent uses of the same link succeed'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > using a link > refuses a short password with 400 and keeps the link usable'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > surface > keeps filtering users by rememberToken forbidden with 403'`

### Reglas relacionadas

- **BR-IAM-USER-001** — `rememberToken` sigue siendo `type: secret`: se enmascara en toda lectura y ahora guarda el hash del token, nunca el token (casos 1, 11).
- **BR-IAM-USER-002** — la búsqueda por el hash en `consumePasswordResetToken` es la primera exención nominada del guard de propiedades enmascaradas de `IamUser`; la consulta desde la API sigue siendo 403 (caso 13).
- **BR-IAM-USER-007** — la solicitud que escribe este par no revela si el email existe.
- **BR-IAM-USER-008** — qué ocurre cuando el token se consume con éxito.

---

## BR-IAM-USER-007 — La solicitud de restablecimiento no revela si el email existe: misma respuesta y mismo trabajo síncrono, y el correo sale sin esperarlo

| Campo     | Valor                                                                                  |
| --------- | -------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                               |
| Severidad | `blocking`                                                                             |
| Origen    | `openspec/changes/archive/2026-10-04-add-iam-password-reset/proposal.md`               |

### Enunciado

`POST iam/user/forgot-password` es público (sin `@Auth`, solo REST) y responde siempre HTTP 200 con `true`,
exista o no el email, esté la cuenta activa o inactiva. El trabajo síncrono es el mismo en todos los caminos:
un token generado, un hash calculado y **una** sentencia `UPDATE` contra la base de datos, que no cambia
ninguna fila si el email no corresponde a una cuenta activa con perfil de usuario. El correo se envía sin que
la respuesta lo espere, y un fallo de entrega se registra con el id del usuario y no altera la respuesta. El
email se compara de forma exacta (distingue mayúsculas), igual que en el login. El origen del enlace sale solo
de `OAUTH_SIGN_IN_FRONTEND_URL`, nunca de la petición. El único rechazo previo al trabajo es un 400 por un
`email` vacío o ausente, que no depende de si el email existe. Es la contrapartida, para el flujo de recuperación,
de lo que **BR-IAM-USER-003** garantiza en el login: el cliente no distingue los casos.

### Casos exhaustivos

| #  | Situación                                                                                    | Resultado                                                                                                                       |
| -- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Email de una cuenta activa con perfil de usuario                                             | 200 `true`; un token, un hash, un `UPDATE` con fila afectada; se envía un correo con el enlace                                  |
| 2  | Email de una cuenta inactiva                                                                 | 200 `true`; mismo trabajo síncrono; el `UPDATE` no afecta a ninguna fila; no se envía correo                                    |
| 3  | Email desconocido (o cuenta activa sin perfil de usuario)                                    | 200 `true`; mismo trabajo síncrono; ninguna fila cambia; no se envía correo                                                     |
| 4  | Email que solo difiere en mayúsculas de uno existente                                        | Tratado como desconocido (caso 3): comparación exacta, igual que el login                                                        |
| 5  | Servidor de correo que aún no ha respondido                                                  | La respuesta 200 sale antes de que termine el envío                                                                              |
| 6  | Transporte de correo que rechaza el mensaje                                                  | 200 `true`; el fallo se registra con el id del usuario, sin el token ni el enlace                                                |
| 7  | Cuerpo sin `email`, con `email` vacío, solo espacios o que no es cadena                      | 400 antes de generar ningún token ni escribir nada                                                                               |
| 8  | Petición con `origin`, `Host` o claves extra en el cuerpo                                    | El enlace emitido empieza siempre por `OAUTH_SIGN_IN_FRONTEND_URL`; las claves no declaradas se descartan                        |
| 9  | Sexta petición de un mismo cliente en la ventana (por defecto 5 por 60 s, `THROTTLE_IAM_PASSWORD_RESET_*`) | 429; otro cliente no se ve afectado por esa ventana                                                                              |
| 10 | Esquema GraphQL                                                                              | No existen `iamForgotPasswordUser` ni `iamResetPasswordUser`: el flujo es solo REST                                              |
| 11 | Pantalla `/auth/forgot-password` con cualquier email bien formado                            | Muestra siempre la misma confirmación; un fallo de la petición muestra un error genérico, no una confirmación                    |

### Implementa

- `backend/src/@api/iam/user/controllers/iam-forgot-password-user.controller.ts:11-12` — límite y ventana desde `THROTTLE_IAM_PASSWORD_RESET_LIMIT` (5) y `THROTTLE_IAM_PASSWORD_RESET_TTL_MS` (60 000) (caso 9).
- `backend/src/@api/iam/user/controllers/iam-forgot-password-user.controller.ts:20-27` — endpoint público (sin `@Auth`), `@HttpCode(200)`, `ThrottlerGuard` y `@Throttle`; sin `@Auditing` ni parámetro de constraint a propósito (casos 9, 10).
- `backend/src/@api/iam/user/controllers/iam-forgot-password-user.controller.ts:35` — solo se reenvía la clave declarada `email`; el resto del cuerpo se descarta (caso 8).
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.ts:33-39` — 400 por `email` no cadena, vacío o en blanco (caso 7).
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.ts:44-50` — un token y una llamada de almacenamiento en todos los caminos (casos 1-3).
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.ts:52-64` — envío solo si volvió una fila, con `void` (sin esperar), y retorno `true` siempre (casos 1-3, 5).
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:100-123` — `storePasswordResetToken`: filtro `account.email eq email` y `account.isActive eq true`, una sola sentencia con `RETURNING` (casos 1-4).
- `backend/src/@app/iam/user/application/forgot-password/iam-send-password-reset-email.service.ts:39-77` — `send` nunca rechaza; el enlace usa `OAUTH_SIGN_IN_FRONTEND_URL` (línea 66); el `catch` registra solo el id del usuario (casos 6, 8).
- `frontend/src/app/domains/auth/forgot-password/forgot-password-form.ts` y `forgot-password.component.ts` — pantalla de solicitud con confirmación uniforme (caso 11).

### Tests

- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.spec.ts:'IamForgotPasswordUserHandler > input check > refuses %s with a 400 and does no work'`
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.spec.ts:'IamForgotPasswordUserHandler > equal work and equal answer for known and unknown emails > for %s: one token, one store call with its digest, and the answer is true'`
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.spec.ts:'IamForgotPasswordUserHandler > email delivery > sends only when a row came back, with that row and the request data'`
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.spec.ts:'IamForgotPasswordUserHandler > email delivery > does not send when no row matched'`
- `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.spec.ts:'IamForgotPasswordUserHandler > email delivery > answers without waiting for the mail server'`
- `backend/src/@app/iam/user/application/forgot-password/iam-send-password-reset-email.service.spec.ts:'IamSendPasswordResetEmailService > builds the link from the configured frontend URL and the token, never from the request'`
- `backend/src/@app/iam/user/application/forgot-password/iam-send-password-reset-email.service.spec.ts:'IamSendPasswordResetEmailService > logs a send failure with the user id, never rejects, and never logs the token or the link'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > storePasswordResetToken > matches only an ACTIVE account with that email, through a relation predicate'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > storePasswordResetToken > returns the user id, account id and language, or null when no row matched'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > requesting a link > answers an existing and an unknown email identically, and mails only the existing one'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > rate limit > answers the sixth link request from one client within the window with 429'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > surface > exposes neither password-reset operation over GraphQL'`
- `frontend/src/app/domains/auth/forgot-password/forgot-password-form.spec.ts:'ForgotPasswordForm > shows the same confirmation whichever well-formed email was typed'`
- `frontend/src/app/domains/auth/forgot-password/forgot-password-form.spec.ts:'ForgotPasswordForm > shows the generic error, no confirmation, and clears loading when the request itself fails'`

### Reglas relacionadas

- **BR-IAM-USER-003** — misma idea en el login: bloqueo, cuenta inactiva y usuario inexistente son indistinguibles; aquí lo son existente, inactivo y desconocido.
- **BR-IAM-USER-004** — el tiempo de respuesta del login es constante; esta regla no promete tiempo igual, sino el mismo trabajo síncrono (un token, un hash, una sentencia) y un correo no esperado.
- **BR-IAM-USER-006** — el par hash/caducidad que escribe esta solicitud y su ciclo de vida.

---

## BR-IAM-USER-008 — Un restablecimiento correcto desbloquea la cuenta en la misma escritura que la contraseña y revoca todos sus tokens y sesiones

| Campo     | Valor                                                                                  |
| --------- | -------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                               |
| Severidad | `blocking`                                                                             |
| Origen    | `openspec/changes/archive/2026-10-04-add-iam-password-reset/proposal.md`               |

### Enunciado

`POST iam/user/reset-password` (público, solo REST, el token es la prueba de identidad) guarda en **una única
escritura** el hash bcrypt de la contraseña nueva, borra `rememberToken` y `rememberTokenExpiresAt` y pone
`failedLoginAttempts = 0` y `lockedUntil = null`: un restablecimiento correcto desbloquea la cuenta aunque el
bloqueo siguiera vigente. Después de esa escritura, en la misma petición, llama a `IAM_ACCOUNT_SESSION_REVOKER`
para revocar todos los access tokens, refresh tokens y sesiones del hub de la cuenta, con el mismo contrato que
**BR-IAM-ACCOUNT-006**: si la revocación falla, la petición falla y la contraseña ya está guardada. La contraseña
se valida con las mismas reglas que el cambio de contraseña del propio usuario y se rechaza antes de consumir el
token. Token y contraseña nunca llegan al pipeline de auditoría ni a un log.

### Casos exhaustivos

| #  | Situación                                                                                      | Resultado                                                                                                                              |
| -- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Token vivo y contraseña válida (8 caracteres o más)                                            | 200 `true`; una sola escritura: hash bcrypt nuevo, `rememberToken` y `rememberTokenExpiresAt` a `NULL`, contador a 0 y `lockedUntil` a `NULL` |
| 2  | Cuenta bloqueada (`lockedUntil` futuro) con un enlace vivo                                     | El restablecimiento la desbloquea; el login con la contraseña nueva funciona de inmediato                                              |
| 3  | Restablecimiento correcto con tokens y sesión del hub de la cuenta                             | Tras la escritura se revocan access token, refresh token y sesión del hub: el access token da 401 `invalid_token`, el refresh falla con `invalid_grant` y la sesión ya no autentica `/authorize` |
| 4  | `revokeAllForAccounts` lanza                                                                   | La petición falla (el error se propaga); la contraseña ya está guardada y el token gastado, así que el enlace no sirve de nuevo y hay que pedir otro |
| 5  | Token desconocido, usado, caducado o sustituido                                                | 400 `iam.error.invalidPasswordResetToken`; no se cambia nada, no se desbloquea y no se revoca ninguna sesión                           |
| 6  | Contraseña con menos de 8 caracteres                                                           | 400 antes de consumir el token: el enlace sigue vivo, la contraseña no cambia y no se revoca nada                                       |
| 7  | `token` o `password` ausente, vacío o que no es cadena                                         | 400; el repositorio y el revocador no se tocan                                                                                          |
| 8  | Cuerpo con claves extra (`id`, `accountId`)                                                    | Se ignoran: el controlador reenvía solo `token` y `password`; el destino lo fija únicamente el token                                    |
| 9  | Cuenta desactivada después de emitir el enlace                                                 | El `UPDATE` no filtra por `isActive`: la contraseña se guarda, se desbloquea y se revoca; la cuenta sigue inactiva y no puede iniciar sesión (BR-IAM-USER-003, caso 1) |
| 10 | Restablecimiento correcto                                                                      | No se modifica `isActive` ni ningún campo del usuario distinto de los de la escritura del caso 1                                        |
| 11 | Pantalla `/auth/reset-password/:token`                                                         | Envía solo `{ token, password }` y navega a `/auth/sign-in`; con menos de 8 caracteres o contraseñas distintas no envía nada            |
| 12 | Sexta petición de un mismo cliente en la ventana (por defecto 5 por 60 s)                      | 429, igual que en la solicitud (`THROTTLE_IAM_PASSWORD_RESET_*`)                                                                        |

### Implementa

- `backend/src/@api/iam/user/controllers/iam-reset-password-user.controller.ts:11-12,20-27` — endpoint público, `@HttpCode(200)`, `ThrottlerGuard` y `@Throttle` con `THROTTLE_IAM_PASSWORD_RESET_*`; sin `@Auditing` para que token y contraseña no tengan camino a la auditoría (casos 12, y la cláusula de auditoría).
- `backend/src/@api/iam/user/controllers/iam-reset-password-user.controller.ts:32` — reenvía solo `token` y `password` (caso 8).
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts:47-48` — `@Sanitize` valida y hashea la contraseña antes de `main` (caso 6).
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts:50-61` — 400 por `token` o `password` no cadena o vacíos (caso 7).
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts:63-76` — consumo del token y rechazo uniforme (caso 5).
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts:78` — `await this.sessionRevoker.revokeAllForAccounts([user.accountId])` después de la escritura; sin captura, así que el fallo se propaga (casos 3, 4).
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:138-165` — `consumePasswordResetToken`: la misma sentencia fija la contraseña y pone a cero token, caducidad, contador y bloqueo (líneas 150-154); sin filtro de `isActive` (casos 1, 2, 9, 10).
- `backend/src/@bridges/providers/iam-account-session-revoker.bridge.ts` — enlace del puerto `IAM_ACCOUNT_SESSION_REVOKER` con el adaptador de o-auth (caso 3).
- `frontend/src/app/domains/auth/reset-password/reset-password-form.ts` y `reset-password.component.ts` — pantalla de nueva contraseña (caso 11).

### Tests

- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > wires the session revoker through the IAM_ACCOUNT_SESSION_REVOKER port token'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > password validation (the @Sanitize pipeline runs before main) > refuses a too-short password with a 400 and never touches the token'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > password validation (the @Sanitize pipeline runs before main) > refuses %s with a 400 and never touches the token'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > token refused (unknown, used, expired or superseded) > answers the translated 400 and revokes nothing'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > token accepted > writes a bcrypt hash that matches the plaintext, never the plaintext'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > token accepted > revokes every session of the account after the write and answers true'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > token accepted > awaits the revocation: a failure propagates'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > is ONE UPDATE: new hash, token and expiry cleared, failed logins and lock reset'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > the effects of a successful reset > unlocks a locked user, who can then sign in with the new password'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > the effects of a successful reset > ends the access token, the refresh token and the hub session'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > using a link > refuses a short password with 400 and keeps the link usable'`
- `frontend/src/app/domains/auth/reset-password/reset-password-form.spec.ts:'ResetPasswordForm > sends the route token and the password — and only those — then navigates to sign-in'`
- `frontend/src/app/domains/auth/reset-password/reset-password-form.spec.ts:'ResetPasswordForm > is invalid below 8 characters and sends nothing'`
- `frontend/src/app/domains/auth/reset-password/reset-password-form.spec.ts:'ResetPasswordForm > is invalid when the two passwords differ, so the submit button is disabled, and sends nothing'`

### Reglas relacionadas

- **BR-IAM-USER-003** — el restablecimiento es un segundo camino, además del login correcto, que pone a cero contador y bloqueo (casos 1, 2).
- **BR-IAM-ACCOUNT-006** — misma revocación tras escribir una contraseña nueva y mismo contrato de fallo (casos 3, 4).
- **BR-IAM-USER-006** — consumo atómico del token y su caducidad.
- **BR-IAM-USER-001** — la contraseña se guarda solo como hash bcrypt y nunca se devuelve.
