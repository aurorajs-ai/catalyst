---
bounded_contexts:
  - iam
aggregates:
  - iam/user
last_updated: 2026-10-18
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
  - segundo factor
  - two-factor
  - 2FA
  - TOTP
  - códigos de recuperación
  - recovery codes
  - reto de inicio de sesión
  - sign-in challenge
  - política obligatoria
  - forced policy
  - IAM_TWO_FACTOR_ENABLED
  - iam.twoFactor.required
paths:
  - blueprint/iam/user.module.yaml
  - backend/src/@app/iam/user/domain/iam-user.field-schema.ts
  - backend/src/@app/iam/user/application/find/**
  - backend/src/@app/iam/user/application/update/iam-update-user-by-id.handler.ts
  - backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts
  - backend/src/@app/iam/shared/functions/iam-omit-avatar-from-rows.function.ts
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
  - backend/src/@app/iam/user/application/two-factor/**
  - backend/src/@app/iam/shared/functions/iam-totp.function.ts
  - backend/src/@app/iam/shared/functions/iam-two-factor-*.function.ts
  - backend/src/@app/iam/shared/functions/iam-is-two-factor-available.function.ts
  - backend/src/@app/iam/shared/iam-two-factor.constants.ts
  - backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.ts
  - backend/src/database/migrations/drizzle/20261005200145_iam-user-two-factor-totp/**
  - backend/src/database/migrations/drizzle/20261005200154_reset-iam-user-two-factor-state/**
  - frontend/src/app/domains/auth/sign-in/**
  - frontend/src/app/domains/admin/apps/iam/account/features/account-profile-two-factor.component.ts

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
| Estado    | `derogated`                                                                                 |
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
  `type: 'secret'` (generado desde `blueprint/iam/user.module.yaml`).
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

### Derogación

Derogada el 2026-10-05 a partir del cambio archivado `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-IAM-USER-002 — Los campos sensibles de `IamUser` no son referenciables desde `where`, `order` ni `aggregation`, y su lectura cruda server-side exige una exención explícita

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-03-guard-masked-properties-in-query-dsl/proposal.md`                |

### Enunciado

Extiende a **BR-IAM-USER-001** (no la contradice: su tabla de casos era muda sobre `where`/`order`/
`aggregation`, así que ningún caso existente cambia de resultado). Los campos sensibles de `IamUser`
(`password`, `rememberToken`, el secreto TOTP `twoFactorAuthenticationSecret` —tipo `encrypted` desde BR-IAM-USER-009— y los digests de recuperación y del reto de 2FA, tipo `secret`) dejan de ser **referenciables** desde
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
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:67-117` — las columnas de 2FA: el secreto TOTP (`type: 'encrypted'`) y los digests de recuperación y del reto (`type: 'secret'`); `rememberToken` (`secret`) y `password` (tipo `password`) resuelven por el mismo predicado `MASKED_PROPERTY_TYPES`.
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

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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
- `blueprint/iam/user.module.yaml` — columnas `failedLoginAttempts` y `lockedUntil`.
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
| Estado     | `derogated`                                                                                                |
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
- `iam-paginate-users.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) y `backend/src/@app/iam/account/application/paginate/iam-paginate-accounts.handler.ts:25` — aplican la omisión en los dos listados (caso 10).
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.ts:18-25` — lectura de la foto propia (caso 11).
- `backend/src/@api/iam/account/graphql/iam-account.graphql:179` — `iamMeAvatarAccount: String`; `backend/src/@api/iam/account/controllers/iam-me-avatar-account.controller.ts:13-18` — `GET iam/account/me-avatar`.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.ts:29` — columna `avatar` de tipo `text`; `blueprint/iam/user.module.yaml:47-51` — declaración de la propiedad.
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

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:84-89` y `blueprint/iam/user.module.yaml:87-93` — `rememberTokenExpiresAt`: `dateTime`, anulable, `readOnly` (caso 12); `rememberToken` sigue `type: secret` (caso 11).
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

---

## BR-IAM-USER-009 — Los campos sensibles del usuario se enmascaran en toda lectura; el secreto TOTP se guarda cifrado y los códigos de recuperación y el reto de inicio de sesión solo como hash (sucesora de BR-IAM-USER-001)

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                   |

Severidad `blocking`: una fuga del secreto, de los digests de recuperación o del digest del reto
permite saltarse el segundo factor; es el mismo nivel que la regla que sucede.

### Enunciado

Los campos sensibles de `IamUser` (`password`, `rememberToken`, `twoFactorAuthenticationSecret`,
`twoFactorAuthenticationRecoveryCodes`, `twoFactorAuthenticationChallengeHash`) se enmascaran a
`undefined` en **toda** lectura de API, incluidas las filas de `paginate` y las cargas anidadas
(`account.user{}`), y no son referenciables desde `where`, `order` ni `aggregation`. Respecto de
BR-IAM-USER-001 cambia el almacenamiento del secreto TOTP: ya no se guarda literal, sino cifrado con
la clave pública RSA de OAuth (tipo `encrypted`), y solo se descifra en servidor, dentro de la
transacción que verifica un código. Los códigos de recuperación y el reto de inicio de sesión se
guardan únicamente como SHA-256 en columnas `secret`, y ninguna ruta genérica de escritura puede
tocar las columnas de 2FA (`readOnly`).

### Casos exhaustivos

| # | Operación / camino | Resultado |
| - | ------------------ | --------- |
| 1 | Lectura API (`find`/`findById`/`get`/`paginate`, REST o GraphQL) de un usuario con 2FA activo | El secreto, los códigos de recuperación y el digest del reto no aparecen; tampoco el secreto en claro, su cifrado ni ningún digest. `isTwoFactorAuthenticationEnabled` sí es legible |
| 2 | Carga anidada `account.user{}` | Enmascarados por recursión de la entrada `relation` del field schema |
| 3 | Persistencia tras el enrolamiento | `two_factor_authentication_secret` guarda texto cifrado (columna `text`), distinto del base32 entregado; solo la clave privada de OAuth lo recupera |
| 4 | Persistencia tras activar o regenerar | `two_factor_authentication_recovery_codes` es un JSON con el SHA-256 de cada código normalizado; ningún código en claro |
| 5 | Persistencia al emitir un reto | Solo se guarda el SHA-256 del verificador; el reto `<userId>.<verificador>` en claro solo viaja al cliente que presentó la contraseña |
| 6 | Salida del secreto en claro | Una única vez, en la respuesta del enrolamiento (perfil o dentro del login); ninguna lectura posterior lo devuelve |
| 7 | Lectura interna server-side del secreto | Se lee la fila cruda y se descifra con `Crypt.decryptWithAuroraPrivateKey` dentro de la transacción de verificación; nunca a través de un handler con `@Format` |
| 8 | Escritura del secreto por la operación de 2FA | Se cifra explícitamente con `Crypt.encryptWithAuroraPublicKey`: `readOnly` cierra el pipeline de field schema que lo cifraría |
| 9 | `POST` REST de update-by-id con `twoFactorAuthenticationSecret` en el cuerpo | 400; el secreto almacenado no cambia |
| 10 | `iamUpdateUserById` / `iamUpdateAccountById` con `isTwoFactorAuthenticationEnabled` | Falla la validación del documento (el input no declara el campo); nada se escribe |
| 11 | `where` sobre el secreto (o sobre las demás columnas enmascaradas) desde la API de consulta | 403 antes de leer filas; la respuesta para un prefijo que acierta y otro que no es idéntica (BR-IAM-USER-002 cubre las columnas nuevas sin exención nueva: el reto se localiza por id) |
| 12 | `rememberToken` y `password` | Sin cambio respecto de BR-IAM-USER-001: `rememberToken` persiste verbatim y enmascarado; `password` se hashea con bcrypt y se enmascara |
| 13 | Superficies generadas por el CLI (fragments GraphQL y columnas de listado) | Excluyen los tipos `secret`, `password` y `encrypted`: el secreto, los códigos y el digest del reto no se seleccionan; los contadores, el paso y las caducidades no sensibles sí |
| 14 | Filas existentes antes del despliegue | La migración fija `is_two_factor_authentication_enabled = false` y `two_factor_authentication_secret = NULL`: ningún valor sin cifrar sobrevive |

### Asunciones a verificar

- **[ASUNCIÓN]**: rotar el par de claves RSA de OAuth deja indescifrable todo secreto almacenado; la vía de recuperación es el restablecimiento del administrador (BR-IAM-ACCOUNT-011). Está documentado en `blueprint/iam/user.module.yaml` (descripción de la columna) y en `blueprint/iam/CONTEXT.md`, sin test.

### Implementa

- `blueprint/iam/user.module.yaml:69-121` — declara las ocho columnas de 2FA: secreto `encrypted`, códigos de recuperación y digest del reto `secret`, todas `readOnly`.
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:67-117` — field schema generado con esos tipos; el tipo enmascarado lo reconoce `MASKED_PROPERTY_TYPES` (`secret`, `password`, `encrypted`).
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:269-273` — `newSecret`: genera el secreto y lo cifra con la clave pública.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:279-300` — `toDecisionState`: descifra el secreto y parsea los digests de la fila cruda, solo server-side.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:240-251` — los códigos de recuperación se generan en claro, se hashean con `iamHashRecoveryCode` y solo se devuelven al aceptar la decisión.
- `backend/src/@app/iam/shared/functions/iam-two-factor-challenge.function.ts:7-23` — `<userId>.<verificador>` y su digest SHA-256.
- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.ts:17-23` — normalización y SHA-256 del código de recuperación.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:248-256` — `storeTwoFactorChallenge`: persiste solo el digest y la caducidad con el reloj de la base de datos.
- `backend/src/database/migrations/drizzle/20261005200145_iam-user-two-factor-totp/migration.sql` — columnas nuevas y `two_factor_authentication_secret` a `text`.
- `backend/src/database/migrations/drizzle/20261005200154_reset-iam-user-two-factor-state/migration.sql:2` — normaliza las filas existentes a "2FA apagado".
- `packages/core-back/src/modules/type-handlers/handlers/encrypted.type-handler.ts:42` — `format()` devuelve `undefined` incondicionalmente.
- `frontend/src/app/domains/admin/apps/iam/user/data-access/user.graphql.ts:51-54` — el fragment selecciona los contadores y caducidades, y no el secreto, los códigos ni el digest del reto.

### Tests

- `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts:'case 1 — persistence: ciphertext at rest for the TOTP secret, verbatim rememberToken, bcrypt-hashed password'`
- `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts:'case 2 — REST find-by-id masks the 3 sensitive fields for an account with iam.user.get'`
- `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts:'case 4 — nested masking: account.user{} recurses @Format over the related IamUser'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > the secret is masked on every read path > never appears in REST find-by-id, REST paginate, GraphQL paginate or the nested account.user'` (incluye el secreto, su cifrado, los códigos y sus digests)
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > the secret is masked on every read path > refuses a where on the secret with 403, as a prefix oracle would need'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > the generic update input never writes the second factor > REST update-by-id with the secret is 400 and the stored secret is unchanged'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > the generic update input never writes the second factor > GraphQL update-by-id has no input field for the flag: the call fails and the flag is unchanged'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > walks enroll -> activate -> regenerate -> disable, with the secret as ciphertext and the codes shown once'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the password step > answers a two-factor user with 200 { step: totp, challenge } and creates no cookie and no session'` (solo el digest del reto queda guardado)
- `backend/src/@app/iam/user/domain/iam-user.field-schema.spec.ts:'IamUserFieldSchema > declares `twoFactorAuthenticationSecret` as type: "encrypted" and readOnly (design D2)'`
- `backend/src/@app/iam/user/domain/iam-user.field-schema.spec.ts:'IamUserFieldSchema > declares `%s` as readOnly: only the dedicated two-factor operations write it'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > enroll (profile) > stores the secret ENCRYPTED and returns the plaintext once, with the otpauth URI'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > issueChallenge > stores only the digest of the verifier, for ten minutes, and returns <userId>.<verifier>'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.spec.ts:'iamHashRecoveryCode > is the SHA-256 hex of the NORMALIZED code, so every typing of one code hashes alike'`
- `packages/cli/test/codegen/frontend/encrypted-property-omission.test.ts:'encrypted property — frontend read-surface omission > GraphQL fragment (frontend-graphql-documents spec) > does NOT select the aggregate's own encrypted scalar in the fragment'`

### Reglas relacionadas

- **BR-IAM-USER-001** — derogada. Conserva el enmascarado en toda lectura, la lectura cruda solo server-side y la omisión en las superficies generadas; cambia el almacenamiento del secreto (de literal a cifrado) y amplía la lista de columnas enmascaradas.
- **BR-IAM-USER-002** — extiende esta regla: las columnas nuevas (`encrypted` y `secret`) quedan bajo el mismo guard de consulta sin exención nueva.
- **BR-IAM-USER-010**, **BR-IAM-USER-011** y **BR-IAM-USER-012** — leen el estado almacenado aquí (último paso, contadores, digests de recuperación).
- **BR-IAM-USER-014** — el secreto se genera y cifra también dentro del login.
- **BR-IAM-ACCOUNT-011** — única vía de recuperación si el secreto deja de descifrarse.
- **BR-OAUTH-HUBSESSION-009** — el reto guardado aquí como digest es el que consume el segundo paso del login.

---

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-IAM-USER-010 — Un código TOTP se acepta una sola vez: se rechaza todo paso de tiempo igual o anterior al último aceptado

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                   |

Severidad `blocking`: un código reutilizable permite repetir una prueba capturada (replay) y vacía el segundo factor.

### Enunciado

Un código TOTP (RFC 6238: HMAC-SHA1, 6 dígitos, periodo de 30 s) se acepta si coincide con el paso de
tiempo actual o con uno de sus vecinos inmediatos (ventana ±1), comparado en tiempo constante. Cada
usuario guarda el último paso aceptado (`twoFactorAuthenticationLastUsedStep`) y se rechaza todo código
cuyo paso sea menor o igual, aunque sea válido. El paso se guarda en la misma transacción, con la fila
del usuario bloqueada (`SELECT … FOR UPDATE`), que concede el resultado: dos envíos simultáneos del
mismo código no pueden aceptarse los dos.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Código del paso actual o de ±1, con paso mayor que el último aceptado | Aceptado; se guarda su paso (el del código, no el actual); contador y bloqueo de 2FA a cero |
| 2 | El mismo código otra vez (paso igual al último) | `invalid-code`; cuenta como intento fallido (BR-IAM-USER-011) |
| 3 | Código de un paso anterior al último aceptado (aceptado el paso N+1, llega el de N) | Rechazado y contado |
| 4 | Código de un paso posterior al último aceptado | Aceptado |
| 5 | Código a dos pasos de distancia (fuera de la ventana) | Rechazado y contado |
| 6 | Código que no son exactamente 6 dígitos (vacío, con espacios, letras) | No coincide con ningún paso; rechazado y contado |
| 7 | Dos envíos simultáneos del mismo código y el mismo reto | Exactamente uno se acepta y crea una sesión; el otro obtiene `invalid_challenge` o `invalid_code` |
| 8 | Código de recuperación aceptado | No toca `twoFactorAuthenticationLastUsedStep` (lo gobierna BR-IAM-USER-012) |
| 9 | El primer código que activa el 2FA (perfil o alta forzada) | También guarda su paso: regenerar los códigos de recuperación justo después exige un código de un paso posterior |
| 10 | Desactivar o restablecer el 2FA | El último paso vuelve a `NULL`; un enrolamiento nuevo empieza sin historial |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-totp.function.ts:79-97` — `iamTotpMatchStep`: formato de 6 dígitos (`:84`), tres candidatos ±1 siempre calculados y comparados en tiempo constante (`:91-94`); devuelve el paso, no un booleano.
- `backend/src/@app/iam/shared/functions/iam-totp.function.ts:58-71` — `iamHotp`: HMAC-SHA1 con truncamiento dinámico a 6 dígitos.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:119-127` — `acceptableStep`: rechaza `step <= lastUsedStep` (`:124`).
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:130-156` — `checkProof`: en éxito escribe el paso (`:154`); el código de recuperación no lo toca (`:143-146`).
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:214-224` — `disable` pone `twoFactorAuthenticationLastUsedStep` a `null`.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:201-240` — `withLockedTwoFactorState`: transacción con `SELECT … FOR UPDATE` (`:213`), decisión sobre una foto consistente y escritura del parche antes del commit.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:284-298` — `resetTwoFactor` borra el paso.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:254-267` — `execute`: toda verificación pasa por esa transacción.

### Tests

- `backend/src/@app/iam/shared/functions/iam-totp.function.spec.ts:'iamTotpMatchStep (RFC 6238 SHA-1, 6 digits, 30 s) > accepts the code of the previous step and reports THAT step'`
- `backend/src/@app/iam/shared/functions/iam-totp.function.spec.ts:'iamTotpMatchStep (RFC 6238 SHA-1, 6 digits, 30 s) > rejects the codes two steps away on both sides'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — TOTP code > rejects a replay: a step equal to the last used one, and counts it'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — TOTP code > rejects a step older than the last used one (current code after accepting the next step)'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — TOTP code > accepts a step newer than the last used one'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — lock and counter > counts a malformed code like a wrong one'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — recovery codes > accepts a stored code (any typing), removes ONLY its digest and does not touch the step'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the code step > a code of a time step already used is refused; a later step is accepted'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the challenge > two parallel submissions of one valid code with one challenge create exactly one session'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > walks enroll -> activate -> regenerate -> disable, with the secret as ciphertext and the codes shown once'` (regenerar usa `codeAt(secret, 1)`, un paso posterior al de la activación)

### Reglas relacionadas

- **BR-IAM-USER-011** — el intento rechazado por reutilización cuenta para el bloqueo.
- **BR-IAM-USER-012** — el código de recuperación tiene su propio mecanismo de un solo uso y no usa el paso.
- **BR-IAM-USER-009** — columna `twoFactorAuthenticationLastUsedStep` y su `readOnly`.
- **BR-OAUTH-HUBSESSION-009** — la sesión solo se crea tras aceptar el código; la carrera de dos envíos termina en una sola sesión.

---

## BR-IAM-USER-011 — Tras N códigos de segundo factor fallidos el paso se bloquea temporalmente, con contadores propios separados del bloqueo de contraseña

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                   |

Severidad `blocking`: sin este límite un código de 6 dígitos se adivina por fuerza bruta durante la vida del reto (10 min).

### Enunciado

Cada usuario tiene un contador de fallos y un instante de bloqueo del segundo factor
(`twoFactorAuthenticationFailedAttempts`, `twoFactorAuthenticationLockedUntil`), separados de
`failedLoginAttempts` y `lockedUntil` de la contraseña (BR-IAM-USER-003). Cada código TOTP o de
recuperación rechazado con el paso desbloqueado suma un fallo; al llegar a `IAM_TWO_FACTOR_MAX_ATTEMPTS`
(5 por defecto) el contador vuelve a 0 y el bloqueo se fija a ahora + `IAM_TWO_FACTOR_LOCK_SECONDS`
(900 por defecto). Mientras el bloqueo sea futuro, todo código se rechaza como `locked` (incluso el
correcto) sin contar; un código aceptado pone contador y bloqueo a cero. El mismo contador sirve a todos
los sitios donde se comprueba un código.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Código erróneo, paso sin bloqueo, fallo número < N | `invalid-code`; contador +1; el reto sigue vivo |
| 2 | El fallo es el N-ésimo | `locked`: contador a 0 y `lockedUntil` = ahora + 900 s (reloj de la base de datos); los envíos siguientes devuelven `locked` |
| 3 | Paso bloqueado, código TOTP o de recuperación correcto | `locked`; no se cuenta, no se consume el código ni el reto |
| 4 | `lockedUntil` ya pasado, código correcto | Aceptado; contador y bloqueo a cero |
| 5 | Código correcto con fallos acumulados sin bloqueo | Aceptado; contador a cero |
| 6 | Sitios que comparten el contador | Paso de código del login, confirmación del alta forzada, activación, desactivación y regeneración del perfil |
| 7 | Generar el secreto del alta (primer paso del enrolamiento) | No cuenta: no hay código que comprobar |
| 8 | Reto desconocido, caducado o de otro usuario | `invalid-challenge` antes de comprobar bloqueo o código; nada se cuenta |
| 9 | Perfil: código ausente, vacío o no cadena; desactivación con ambas pruebas o ninguna | 400 `iam.error.invalidTwoFactorCode` sin gastar intento |
| 10 | Fallo de segundo factor | `failedLoginAttempts` y `lockedUntil` de la contraseña no cambian; con el bloqueo 2FA levantado la contraseña sigue llegando al paso del código |
| 11 | Respuesta al cliente | Login: 400 `two_factor_locked`; perfil: 400 `iam.error.twoFactorLocked` |
| 12 | Sin variables `IAM_TWO_FACTOR_*` | 5 intentos y 900 s |
| 13 | Restablecimiento por un administrador | Contador y bloqueo a cero (BR-IAM-ACCOUNT-011) |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:97-116` — `failure`: suma el fallo y, en el N-ésimo (`>=`, `:103`), devuelve `locked` con contador a 0 y `lockedUntil`.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:158-159` — `isLocked`.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:78-81` — `SUCCESS_RESET`: contador y bloqueo a cero en toda aceptación.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:181-234` — el bloqueo se comprueba antes de la prueba en `sign-in`, `confirm-enrollment`, `activate`, `disable` y `regenerate`; `start-enrollment` (`:173-179`) no cuenta.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:82-96` — límites leídos de `IAM_TWO_FACTOR_MAX_ATTEMPTS` y `IAM_TWO_FACTOR_LOCK_SECONDS`.
- `backend/src/@app/iam/shared/iam-two-factor.constants.ts:7-8` — valores por defecto (5 y 900).
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:201-240` — el reloj de la decisión es `now()` de la base de datos (`:209`), el mismo que escribe el bloqueo.
- `backend/src/@app/o-auth/flows/domain/errors/o-auth-second-factor-refusal.function.ts:7-18` — `locked` → `two_factor_locked`.
- `backend/src/@app/iam/shared/functions/iam-two-factor-error.function.ts:39-42` y `:73-77` — `iam.error.twoFactorLocked` en el perfil.
- `backend/src/@app/iam/account/application/activate-two-factor-me/iam-activate-two-factor-me-account.handler.ts:25-27` y `.../disable-two-factor-me/iam-disable-two-factor-me-account.handler.ts:24-26` — rechazo sin contar de pruebas mal formadas.

### Tests

- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — lock and counter > answers locked WITHOUT counting while the lock is in the future, even for a correct code'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — lock and counter > treats an expired lock as unlocked and resets the counter on success'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — lock and counter > counts a wrong code and keeps the challenge alive'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — lock and counter > locks at the Nth failure: lock instant = now + lockSeconds, counter back to 0, outcome locked'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — activate (profile) > counts a wrong code toward the lock'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — disable (profile) > keeps 2FA active and counts the failure on a wrong code'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — confirm-enrollment (forced policy, inside the sign-in) > answers locked, consuming nothing, while locked even with a valid code'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > configuration > defaults to 5 attempts, 900 s lock and the Aurora issuer'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > activate > applies the configured limits: the Nth wrong code locks'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the code step > five wrong codes lock the step, which then refuses even the correct code until it expires'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the code step > leaves the password lockout untouched: the password counters keep their values and the password still reaches the step once the 2FA lock lifts'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the code step > a wrong code is invalid_code with no cookie, counts an attempt and leaves the challenge usable'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > a wrong activation code keeps 2FA inactive and counts an attempt'`

### Reglas relacionadas

- **BR-IAM-USER-003** — mismos parámetros de diseño (contador, N, duración) con columnas distintas; un fallo de segundo factor nunca toca el bloqueo de contraseña, y el verificador de credenciales no cambia.
- **BR-IAM-USER-010** — la reutilización de un código cuenta como fallo.
- **BR-IAM-USER-012** — un código de recuperación erróneo también cuenta.
- **BR-IAM-ACCOUNT-011** — el restablecimiento del administrador pone a cero contador y bloqueo.
- **BR-OAUTH-HUBSESSION-009** — `locked` llega al cliente como `two_factor_locked`.

---

## BR-IAM-USER-012 — Diez códigos de recuperación de un solo uso, mostrados una única vez y guardados como hash; usar uno lo elimina

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                   |

Severidad `blocking`: un código de recuperación reutilizable o legible en reposo es una segunda llave permanente que anula el segundo factor.

### Enunciado

Al activar el 2FA (perfil o alta forzada) se generan diez códigos de recuperación de 80 bits, de 16
caracteres base32 en cuatro grupos (`XXXX-XXXX-XXXX-XXXX`); se devuelven en claro una única vez y solo se
guardan sus SHA-256 (suficiente por la entropía, sin sal). Un código de recuperación vale donde vale un
código TOTP, tras normalizar mayúsculas, espacios y guiones; al aceptarse se elimina su digest en la misma
transacción, por lo que nunca sirve dos veces. El titular puede regenerar el conjunto presentando un
código TOTP (no uno de recuperación), lo que reemplaza todos los anteriores.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Activación en el perfil o confirmación del alta forzada | Diez códigos distintos con el formato indicado, en claro solo en esa respuesta; en base de datos, el JSON de sus SHA-256 |
| 2 | Cualquier lectura posterior | Nunca devuelve códigos ni digests; el estado solo informa de cuántos quedan (`remainingRecoveryCodes`) |
| 3 | Código de recuperación válido en el login (cualquier tecleo: minúsculas, espacios, guiones) | Aceptado; se elimina solo su digest (si era el último, el conjunto queda `[]`, no `NULL`); el paso TOTP no se toca; sesión creada |
| 4 | El mismo código otra vez | `invalid-code`; cuenta como fallo (BR-IAM-USER-011) |
| 5 | Desactivar con un código de recuperación | Se acepta y se limpia todo el 2FA, incluido el conjunto |
| 6 | Regenerar con un código TOTP válido | El conjunto se reemplaza por diez nuevos, mostrados una vez; los anteriores dejan de valer |
| 7 | Regenerar presentando un código de recuperación | Rechazado como `invalid-code`; el conjunto almacenado no cambia (el código pertenece al conjunto que se reemplazaría) |
| 8 | Activación o regeneración rechazadas | No se devuelven códigos y el conjunto no cambia |
| 9 | Estado tras gastar un código | `remainingRecoveryCodes` baja en uno |
| 10 | Restablecimiento por un administrador o desactivación | El conjunto pasa a `NULL` |
| 11 | Perfil | Los códigos se muestran una vez tras activar o regenerar; no hay forma de volver a verlos |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.ts:11-15` — `iamGenerateRecoveryCodes`: diez códigos de 10 bytes aleatorios en base32, en grupos de cuatro.
- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.ts:17-23` — normalización y SHA-256.
- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.ts:26-35` — `iamRecoveryDigestIndex`: compara todos los digests en tiempo constante.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:136-147` — `checkProof`: acepta un digest presente y escribe el conjunto restante sin él.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:226-234` — `regenerate`: solo `{ code }`; no admite código de recuperación.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:191-212` — `confirm-enrollment` y `activate` guardan los digests nuevos.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:240-251` — `executeWithCodes`: genera, hashea y devuelve los códigos solo si la decisión es `accepted`.
- `backend/src/@app/iam/account/application/regenerate-two-factor-recovery-codes-me/iam-regenerate-two-factor-recovery-codes-me-account.handler.ts:20-33` — el payload solo ofrece `code`.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:324-334` — `remainingRecoveryCodes` se calcula contando los digests, sin devolverlos.
- `frontend/src/app/domains/admin/apps/iam/account/features/account-profile-two-factor.component.ts:285-323` — activar y regenerar; el perfil muestra los códigos una vez.

### Tests

- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.spec.ts:'iamGenerateRecoveryCodes > returns ten distinct codes of 16 base32 characters in four dash-separated groups'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.spec.ts:'iamNormalizeRecoveryCode > upper-cases and strips spaces and dashes'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.spec.ts:'iamRecoveryDigestIndex > returns the position of the digest'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — recovery codes > accepts a stored code (any typing), removes ONLY its digest and does not touch the step'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — recovery codes > writes an empty array, not null, when the last code is spent'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — recovery codes > rejects a code that is not stored (already used) and counts it'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — regenerate (profile) > does NOT accept a recovery code: it is an invalid code and the stored set is untouched'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — regenerate (profile) > replaces the whole set with the new digests and stores the step'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — disable (profile) > with a recovery code clears every 2FA column, the set included'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > disable and regenerate > regenerate replaces the set with ten new codes when given a TOTP code'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the code step > a recovery code opens the session once and is refused the second time'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > regeneration needs a TOTP code: a recovery code or a wrong code leaves the set untouched'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > the status query counts the recovery codes left after one is spent'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-profile-two-factor.component.spec.ts:'AccountProfileTwoFactor > activates: enrollment, code, recovery codes shown once, then active with the refreshed count'`

### Reglas relacionadas

- **BR-IAM-USER-009** — los digests viven en una columna `secret` enmascarada y no consultable.
- **BR-IAM-USER-010** — el código de recuperación no usa ni actualiza el último paso.
- **BR-IAM-USER-011** — un código de recuperación erróneo cuenta para el bloqueo.
- **BR-IAM-USER-013** — la activación entrega el conjunto; la desactivación lo borra.
- **BR-IAM-USER-014** — el alta forzada entrega el conjunto al confirmar.

---

## BR-IAM-USER-013 — El titular activa el 2FA solo tras validar un primer código y lo desactiva solo con la política obligatoria apagada y un código válido

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                               |
| Trigger en | iam/account — `iamEnrollTwoFactorMeAccount`, `iamActivateTwoFactorMeAccount`, `iamDisableTwoFactorMeAccount` (GraphQL y REST) |
| Efecto en  | iam/user — flag, secreto, códigos de recuperación, último paso y reto                                   |

Severidad `blocking`: activar sin prueba deja al usuario sin acceso; desactivar sin prueba o bajo política obligatoria elimina la defensa.

### Enunciado

El 2FA se activa en dos pasos desde el perfil: el enrolamiento guarda un secreto pendiente (cifrado) con
el 2FA aún inactivo, y la activación solo marca el 2FA como activo si el titular presenta un código válido
de ese secreto. Desactivarlo exige un código TOTP o de recuperación válido y que la política obligatoria
(`iam.twoFactor.required`) esté apagada; con la política activa se rechaza aun con un código correcto.
Todas las operaciones actúan sobre la cuenta del token, sin permiso (BR-IAM-ACCOUNT-009), y ninguna revoca
tokens ni sesiones.

### Casos exhaustivos

| # | Operación | Situación | Resultado |
| - | --------- | --------- | --------- |
| 1 | Enrolar | 2FA inactivo | Genera un secreto nuevo (sustituye al pendiente anterior), cifrado; el 2FA sigue inactivo; devuelve `otpauthUri` y el secreto base32 |
| 2 | Enrolar | 2FA ya activo | 409 `iam.error.twoFactorAlreadyEnabled`; no se genera nada. Si una activación se cuela entre la lectura y la escritura condicional, el mismo 409 |
| 3 | Activar | Secreto pendiente y código válido | Flag a `true`, paso guardado, diez códigos de recuperación devueltos una vez (BR-IAM-USER-012); no se revoca ninguna sesión |
| 4 | Activar | Código erróneo | 400 `iam.error.invalidTwoFactorCode`; el 2FA sigue inactivo; el fallo cuenta (BR-IAM-USER-011) |
| 5 | Activar | Sin secreto pendiente | 400 `iam.error.twoFactorNotEnrolled` |
| 6 | Activar | 2FA ya activo | 409 `iam.error.twoFactorAlreadyEnabled` |
| 7 | Desactivar | Política apagada, código TOTP o de recuperación válido | Flag a `false`; se limpian secreto, códigos, último paso y reto; el siguiente login no pide código; no se revoca ninguna sesión |
| 8 | Desactivar | Política obligatoria activa, código válido | 409 `iam.error.twoFactorRequired`; el 2FA sigue activo. La política se comprueba antes de la prueba, así que no gasta intento |
| 9 | Desactivar | 2FA inactivo | 400 `iam.error.twoFactorNotEnabled` |
| 10 | Desactivar | Prueba errónea | 400 `iam.error.invalidTwoFactorCode`; nada cambia; cuenta como fallo |
| 11 | Desactivar | Ambas pruebas o ninguna | 400 `iam.error.invalidTwoFactorCode` sin gastar intento; nada cambia |
| 12 | Cualquiera | Cuenta sin usuario (SERVICE) | 400 |
| 13 | Cualquiera | Capacidad apagada | 400 `iam.error.twoFactorUnavailable` (BR-IAM-USER-015) |
| 14 | Cualquiera | Un `id` ajeno en el cuerpo | Se ignora: la operación actúa sobre el usuario de la cuenta del token |
| 15 | Perfil (frontend) | Política obligatoria activa | El bloque no ofrece "Desactivar"; el bloque desaparece si la capacidad no está disponible |

### Asunciones a verificar

- **[ASUNCIÓN]**: que activar, desactivar y enrolar no revocan sesiones se deduce de que sus handlers no inyectan el revocador (BR-IAM-ACCOUNT-006 no se amplía); solo el restablecimiento del administrador lo tiene cubierto por test (BR-IAM-ACCOUNT-011, caso 5). No hay un test que lo afirme para estas tres operaciones.

### Implementa

- `backend/src/@app/iam/account/application/enroll-two-factor-me/iam-enroll-two-factor-me-account.handler.ts:19-27` — rechaza con 409 si ya está activo y escribe el secreto pendiente.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:265-275` — `storePendingTwoFactorSecret`: el `UPDATE` es condicional a `isTwoFactorAuthenticationEnabled = false`.
- `backend/src/@app/iam/account/application/activate-two-factor-me/iam-activate-two-factor-me-account.handler.ts:20-34` — activar con el código sobre el usuario del token.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:203-212` — `activate`: `already-enabled`, `not-enrolled`, `locked` y verificación del código; en éxito, flag, códigos y reinicio de contadores.
- `backend/src/@app/iam/account/application/disable-two-factor-me/iam-disable-two-factor-me-account.handler.ts:22-38` — exactamente una prueba (`:25`), `not-enabled` (`:29`), política obligatoria antes de la prueba (`:31-32`).
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:214-224` — `disable`: limpia todo el 2FA en éxito.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:104-106` — `isPolicyRequired` (solo `true` cuenta).
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:117-129` — `requireOwner`: capacidad encendida y cuenta con usuario, antes de todo.
- `backend/src/@app/iam/shared/functions/iam-two-factor-error.function.ts:14-59` — errores traducidos (409 para `twoFactorAlreadyEnabled` y `twoFactorRequired`, 400 el resto).
- `backend/src/@app/iam/account/application/me-two-factor/iam-me-two-factor-account.handler.ts:19-30` — estado en vivo (disponible, obligatoria, activo, códigos restantes).
- `backend/src/@api/iam/account/controllers/iam-enroll-two-factor-me-account.controller.ts:15` — `@Auth()` sin permiso (idem activate y disable; resolvers `:12`).
- `frontend/src/app/domains/admin/apps/iam/account/features/account-profile-two-factor.component.ts:59` y `:128` — el bloque solo se pinta si está disponible y "Desactivar" solo si no es obligatoria.

### Tests

- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — activate (profile) > activates and stores the digests and the step, leaving any sign-in challenge untouched'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — activate (profile) > answers not-enrolled without a pending secret'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — activate (profile) > answers already-enabled when 2FA is active'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — disable (profile) > with a valid TOTP code clears every 2FA column'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — disable (profile) > answers not-enabled when 2FA is not active'`
- `backend/src/@app/iam/account/application/enroll-two-factor-me/iam-enroll-two-factor-me-account.handler.spec.ts:'IamEnrollTwoFactorMeAccountHandler > refuses with 409 iam.error.twoFactorAlreadyEnabled when 2FA is active, before generating a secret'`
- `backend/src/@app/iam/account/application/enroll-two-factor-me/iam-enroll-two-factor-me-account.handler.spec.ts:'IamEnrollTwoFactorMeAccountHandler > refuses the same way when the conditional write finds 2FA activated meanwhile'`
- `backend/src/@app/iam/account/application/activate-two-factor-me/iam-activate-two-factor-me-account.handler.spec.ts:'IamActivateTwoFactorMeAccountHandler > activates the user of the TOKEN account (an id in the payload is ignored) and returns the codes'`
- `backend/src/@app/iam/account/application/disable-two-factor-me/iam-disable-two-factor-me-account.handler.spec.ts:'IamDisableTwoFactorMeAccountHandler > refuses with 409 iam.error.twoFactorRequired under the forced policy, even with a valid code'`
- `backend/src/@app/iam/account/application/disable-two-factor-me/iam-disable-two-factor-me-account.handler.spec.ts:'IamDisableTwoFactorMeAccountHandler > refuses with 400 iam.error.twoFactorNotEnabled when 2FA is not active'`
- `backend/src/@app/iam/account/application/disable-two-factor-me/iam-disable-two-factor-me-account.handler.spec.ts:'IamDisableTwoFactorMeAccountHandler > disables with a recovery code'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > walks enroll -> activate -> regenerate -> disable, with the secret as ciphertext and the codes shown once'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > activating without enrolling, and enrolling twice over an active 2FA, are refused'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > refuses a deactivation under the forced policy even with a valid code'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > refuses a deactivation with a wrong proof, with both proofs or with none, and changes nothing'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > is reachable over GraphQL with the same behaviour'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-profile-two-factor.component.spec.ts:'AccountProfileTwoFactor > does not offer "Deactivate" under the forced policy'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-profile-two-factor.component.spec.ts:'AccountProfileTwoFactor > deactivates with a TOTP code when the policy is off, then shows 2FA as inactive'`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-009** — estas operaciones amplían la lista de autoservicio: `@Auth()` sin permiso y destino tomado de `@CurrentAccount()`.
- **BR-IAM-ACCOUNT-006** — activar, desactivar y enrolar no revocan tokens ni sesiones.
- **BR-IAM-USER-009**, **BR-IAM-USER-010**, **BR-IAM-USER-011**, **BR-IAM-USER-012** — almacenamiento del secreto, paso, bloqueo y códigos que estas operaciones usan.
- **BR-IAM-USER-014** — la misma activación ocurre dentro del login cuando la política es obligatoria; aquí se desactiva solo si no lo es.
- **BR-IAM-USER-015** — con la capacidad apagada las tres operaciones se rechazan.
- **BR-IAM-ACCOUNT-011** — el administrador puede restablecer lo que el titular no puede desactivar bajo política obligatoria.

---

## BR-IAM-USER-014 — Con la política obligatoria activa, un usuario sin 2FA que inicia sesión con contraseña se da de alta dentro del login antes de tener sesión

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                               |
| Trigger en | o-auth/hub-session — `POST /api/o-auth/sign-in` y los endpoints `sign-in/two-factor/enrollment*`        |
| Efecto en  | iam/user — secreto pendiente, flag, códigos de recuperación y reto                                      |

Severidad `blocking`: si la política no se aplica, un USER sin 2FA entra solo con la contraseña; si se aplica mal, queda sin sesión.

### Enunciado

Con la capacidad encendida y la clave `iam.twoFactor.required` en `true` (clave `tools` BOOLEAN, sembrada a
`false` sin pisar el valor del operador), un USER que acierta la contraseña y no tiene 2FA no recibe
sesión: recibe el paso `enroll` y un reto. Dentro del login genera el secreto (sin consumir el reto), valida
un primer código y solo entonces se activa el 2FA, se consume el reto, se muestran los diez códigos de
recuperación y se crea la sesión por el punto de convergencia. La política se aplica desde el siguiente
inicio de sesión: no revoca sesiones vivas.

### Diagrama de cascada

```
POST /o-auth/sign-in  (contraseña correcta)
  │
  ▼ puerto OAUTH_SECOND_FACTOR.begin(accountId)
  │   capacidad apagada, cuenta sin usuario o no USER sin 2FA → 'none' (sesión directa)
  │   2FA activo → 'totp'
  │   USER sin 2FA y política === true → 'enroll' + reto
  ▼ 200 { step: 'enroll', challenge }          (sin cookie ni fila de sesión)
  │
POST /o-auth/sign-in/two-factor/enrollment { challenge }
  ▼ reto 'enroll' vivo → secreto pendiente cifrado (2FA sigue inactivo); el reto NO se consume
  ▼ 200 { otpauthUri, secret }
  │
POST /o-auth/sign-in/two-factor/enrollment/confirmation { challenge, code }
  ▼ código válido → flag true + 10 digests + reto consumido (una transacción)
  ▼ OAuthCompleteSignInService → fila o_auth_session
  ▼ 200 { recoveryCodes } + cookie hub_session
```

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Capacidad on, política `true`, USER sin 2FA, contraseña correcta | 200 `{ step: 'enroll', challenge }`; sin cookie ni fila de sesión |
| 2 | Política `true`, usuario con 2FA activo | Paso `totp` (la política no cambia nada) |
| 3 | Política `false`, ausente, inactiva o `null` | `none`: el USER sin 2FA entra directo (204 y cookie) |
| 4 | Política `true`, cuenta que no es USER (p. ej. SERVICE) o sin fila de usuario | `none` |
| 5 | Pedir el secreto con un reto `enroll` vivo | 200 `{ otpauthUri, secret }` con `Cache-Control: no-store`, sin cookie; el secreto se guarda cifrado, el 2FA sigue inactivo y el reto no se consume; repetir la petición sustituye al secreto pendiente |
| 6 | Confirmar con el código válido del secreto pendiente | 200 `{ recoveryCodes }` (diez) con cookie; 2FA activo, reto consumido, una fila de sesión; el siguiente login del usuario da el paso `totp` |
| 7 | Confirmar con un código erróneo | 400 `invalid_code`; sin cookie; el 2FA sigue inactivo y el reto vivo; el fallo cuenta (BR-IAM-USER-011) |
| 8 | Confirmar sin haber pedido antes el secreto | 400 `invalid_challenge` |
| 9 | Pedir el secreto con un reto `totp` (2FA ya activo) | 400 `invalid_challenge`; el secreto almacenado no cambia |
| 10 | Usar un reto `enroll` en el paso de código | 400 `invalid_challenge` |
| 11 | Reto caducado, consumido, sustituido o de una cuenta ya inactiva | 400 `invalid_challenge` |
| 12 | El operador pone la política a `true` con una sesión viva | La sesión sigue válida (el mismo `hub_session` obtiene código en `/authorize`); la política muerde en el siguiente login |
| 13 | Arranque del backend | Siembra la clave a `false` con id fijo sin sobrescribir `value`: lo que fijó el operador sobrevive a cada arranque |
| 14 | Capacidad apagada | La política no tiene efecto (BR-IAM-USER-015) |
| 15 | Login (frontend) | Pasos `enroll` y `recovery-codes`; la navegación a `continue` solo ocurre tras confirmar que se han guardado los códigos |

### Implementa

- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.ts:44-59` — `begin`: capacidad, resumen del usuario, tipo `USER`, política y emisión del reto; `'none'` si no hace falta.
- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.ts:75-102` — `startEnrollment` y `confirmEnrollment` en el vocabulario de o-auth.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:104-106` y `:132-141` — lectura de la política y emisión del reto.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:153-171` — `startEnrollmentWithChallenge`: comprueba el reto y guarda el secreto en la misma transacción.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:181-192` — `confirmEnrollment`.
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.ts:173-179` y `:191-201` — `start-enrollment` y `confirm-enrollment`: el reto `totp` no puede enrolar; el código activa, guarda los digests y consume el reto.
- `backend/src/@app/iam/shared/iam-two-factor.constants.ts:2` — clave `iam.twoFactor.required`.
- `backend/src/@app/iam/iam.seed.ts:324-337` — siembra de la clave (`BOOLEAN`, `value: 'false'`, id fijo).
- `backend/src/@api/iam/iam.seeder.ts:15-22` — nunca actualiza `value` en conflicto.
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-start-two-factor-enrollment.handler.ts:25-35` y `o-auth-confirm-two-factor-enrollment.handler.ts:27-43` — handlers del alta forzada; la sesión se crea solo tras aceptar.
- `backend/src/@api/o-auth/flows/controllers/o-auth-start-two-factor-enrollment.controller.ts:26-43` y `o-auth-confirm-two-factor-enrollment.controller.ts:30-50` — transporte (Origin primero, `no-store`, cookie solo en la confirmación).
- `frontend/src/app/domains/auth/sign-in/login-form.ts:342-390` y `:503-534` — pasos `enroll` y `recovery-codes` del formulario de login.

### Tests

- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.spec.ts:'IamSecondFactorAdapter > begin > answers enroll with a challenge for a USER without 2FA under the forced policy'`
- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.spec.ts:'IamSecondFactorAdapter > begin > answers none for a user without 2FA when the policy is off'`
- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.spec.ts:'IamSecondFactorAdapter > begin > answers none for a non-USER account under the forced policy'`
- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.spec.ts:'IamSecondFactorAdapter > begin > asks for no policy lookup when 2FA is active: the answer does not depend on it'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > isPolicyRequired > counts %j as not required'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — start-enrollment > stores the pending secret and leaves the challenge alive'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — start-enrollment > refuses a totp challenge, leaving the stored secret unchanged'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — confirm-enrollment (forced policy, inside the sign-in) > activates 2FA, stores the new digests and the step, and consumes the challenge'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-decision.function.spec.ts:'iamDecideTwoFactor — confirm-enrollment (forced policy, inside the sign-in) > answers not-enrolled when no pending secret exists'`
- `backend/src/@api/iam/iam.seeder.spec.ts:'IamSeeder > never updates `value` on conflict, so a value an operator set survives every boot'`
- `backend/src/@app/iam/iam.seed.spec.ts:'iam seed > key-value iam.twoFactor.required > is an active BOOLEAN seeded "false" (the text the key-value parser reads as false), with a fixed id'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the forced policy > turns a user without two-factor into step enroll, which finishes through the enrollment endpoints'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the forced policy > a wrong first code leaves the enrollment pending and creates no session'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the forced policy > confirming before starting the enrollment, or using an enroll challenge as a code step, is invalid_challenge'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the forced policy > a totp challenge cannot be used to start an enrollment (it would replace the secret)'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the forced policy > keeps a live session alive when the policy is turned on: the same cookie still gets a code from /authorize'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the forced policy > a user who already has two-factor still gets the totp step under the policy'`
- `frontend/src/app/domains/auth/sign-in/login-form.spec.ts:'LoginForm — second factor > forced enrollment > the confirmation shows the recovery codes and navigates only after done'`
- `frontend/src/app/domains/auth/sign-in/login-form.spec.ts:'LoginForm — second factor > forced enrollment > loads the enrollment for the challenge and shows its secret'`

### Reglas relacionadas

- **BR-OAUTH-HUBSESSION-009** — define los endpoints y la creación de la sesión; esta regla es el invariante de IAM (quién debe enrolarse y cómo queda el usuario).
- **BR-IAM-USER-013** — bajo esta política el titular no puede desactivar el 2FA desde el perfil.
- **BR-IAM-USER-012** — los diez códigos de recuperación se entregan al confirmar.
- **BR-IAM-USER-011** y **BR-IAM-USER-010** — el primer código sigue el bloqueo y la regla de un solo uso.
- **BR-IAM-USER-015** — con la capacidad apagada la política no tiene efecto.

---

## BR-IAM-USER-015 — Con la variable de capacidad desactivada el login no pide código, el perfil no ofrece el 2FA y la política obligatoria no tiene efecto

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-05-add-iam-two-factor-totp/proposal.md`                   |

Severidad `blocking`: es el interruptor operativo de toda la capacidad; si falla, un despliegue con la variable apagada seguiría pidiendo códigos o aplicando una política que debería estar inerte.

### Enunciado

La capacidad solo está encendida si la variable de entorno del backend `IAM_TWO_FACTOR_ENABLED` es
exactamente la cadena `true`; cualquier otro valor, o su ausencia, la apaga. Es la única fuente del
interruptor: la SPA lo aprende del backend, nunca lo lee. Apagada, el login no pide ningún segundo factor
(ni siquiera a un usuario con 2FA activo), la política obligatoria no tiene efecto, y las operaciones de
autoservicio se rechazan; el restablecimiento del administrador sigue disponible. Apagarla no borra nada:
el estado almacenado vuelve a regir al encenderla.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Variable ausente, `false`, `TRUE`, `1`, `yes`, vacía o ` true` (con espacio) | Capacidad apagada: solo la cadena exacta `true` la enciende |
| 2 | Apagada, usuario con 2FA activo, contraseña correcta | 204 y cookie `hub_session`, como un usuario sin 2FA; no se emite reto |
| 3 | Apagada, política `true`, USER sin 2FA | Sesión directa, sin paso `enroll` |
| 4 | Apagada, enrolar, activar, desactivar o regenerar | 400 `iam.error.twoFactorUnavailable`; no se escribe nada (el 2FA activo y su secreto siguen intactos) |
| 5 | Apagada, consulta de estado | `isAvailable: false` e `isRequired: false` (la política ni se lee); si la cuenta no tiene usuario, estado todo apagado en vez de error |
| 6 | Apagada, restablecimiento por un administrador | Permitido: el estado almacenado siempre se puede limpiar |
| 7 | Se vuelve a encender | Un usuario con 2FA activo vuelve a recibir el paso `totp`: nada se borró al apagar (sin test propio) |
| 8 | Reto emitido antes de apagar la capacidad | Los endpoints del segundo paso no consultan la variable: un reto vivo (≤ 10 min) con código válido aún crea la sesión (sin test propio) |
| 9 | Perfil (frontend) | El bloque de 2FA no se pinta cuando el backend dice que no está disponible |

### Asunciones a verificar

- **[ASUNCIÓN]**: casos 7 y 8 se deducen del código (`begin` sale antes de leer o escribir, `adapter.verify` no consulta la variable) y no tienen test. El caso 8 es una ventana de a lo sumo 10 minutos tras apagar la variable y solo para quien ya probó su contraseña; no se considera un fallo, pero afina el alcance de "el login no pide código": no se *emite* ningún reto nuevo.

### Implementa

- `backend/src/@app/iam/shared/functions/iam-is-two-factor-available.function.ts:6-8` — el único lector del interruptor: `config.get('IAM_TWO_FACTOR_ENABLED') === 'true'`.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:99-101` — `isAvailable`.
- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.ts:44-46` — `begin` devuelve `none` sin leer nada si la capacidad está apagada.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:117-129` — `requireOwner`: `twoFactorUnavailable` antes de leer nada.
- `backend/src/@app/iam/account/application/me-two-factor/iam-me-two-factor-account.handler.ts:19-30` — `isRequired` solo se lee con la capacidad encendida.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:217-220` — `reset` no depende del interruptor.
- `frontend/src/app/domains/admin/apps/iam/account/features/account-profile-two-factor.component.ts:59` — el bloque solo se pinta con `isAvailable`.

### Tests

- `backend/src/@app/iam/shared/functions/iam-is-two-factor-available.function.spec.ts:'iamIsTwoFactorAvailable > is true only for the string "true"'`
- `backend/src/@app/iam/shared/functions/iam-is-two-factor-available.function.spec.ts:'iamIsTwoFactorAvailable > is false for %j: any other value, or its absence, disables the capability'` (`it.each` con `false`, `TRUE`, `1`, `yes`, vacía, ` true`, `undefined` y el booleano `true`)
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > configuration > is available only when IAM_TWO_FACTOR_ENABLED is the string true'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > requireOwner > refuses with iam.error.twoFactorUnavailable while the capability is off, before reading anything'`
- `backend/src/@bridges/iam/user/adapters/iam-second-factor.adapter.spec.ts:'IamSecondFactorAdapter > begin > answers none and reads nothing while the capability is off, even for a user with 2FA'`
- `backend/src/@app/iam/account/application/me-two-factor/iam-me-two-factor-account.handler.spec.ts:'IamMeTwoFactorAccountHandler > reports the policy only while the capability is available'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the capability switch off > ignores a user flagged with two-factor: plain 204 and the cookie'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the capability switch off > ignores the forced policy: a user without two-factor signs in directly'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > with the capability off the status says so and the operations are refused'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > administrator reset > works while the capability is off, so stored state can always be cleared'`
- `frontend/src/app/domains/admin/apps/iam/account/features/account-profile-two-factor.component.spec.ts:'AccountProfileTwoFactor > renders nothing when the backend reports the capability as unavailable'`

### Reglas relacionadas

- **BR-IAM-USER-013** — las operaciones de autoservicio se rechazan con la capacidad apagada.
- **BR-IAM-USER-014** — la política obligatoria queda inerte con la capacidad apagada.
- **BR-IAM-ACCOUNT-011** — el restablecimiento funciona con el interruptor apagado.
- **BR-OAUTH-HUBSESSION-009** — con la capacidad apagada `POST /o-auth/sign-in` conserva el comportamiento de la regla derogada 008 para todos los usuarios.

---

## Cascadas que afectan a este agregado

- ← **BR-OAUTH-HUBSESSION-009** (vive en [`hub-session.md`](../../o-auth/business-rules/hub-session.md); el reto, los contadores y el paso de este agregado se escriben desde el login).
- ← **BR-IAM-ACCOUNT-011** (vive en [`account.md`](./account.md); el restablecimiento del administrador limpia las columnas de 2FA de este agregado).

---

## BR-IAM-USER-016 — El guard de consultas rechaza cualquier referencia a un campo enmascarado de IamUser en las lecturas que exponen la relación con el usuario

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md`                |

### Enunciado

Sucesora de **BR-IAM-USER-002**; el invariante no cambia, pero el API de `iam/user` está retirado y las lecturas que exponen al usuario son ahora las de cuenta que anidan la relación `account.user` (`iamGetAccounts`, `iamPaginateAccounts`, `iamFindAccountById`) y las escrituras de cuenta con `constraint` (`iamUpdateAccountById`, `iamDeleteAccountById`). Los campos sensibles de `IamUser` (`password`, `rememberToken`, el secreto TOTP `twoFactorAuthenticationSecret` —tipo `encrypted`— y los digests de recuperación y del reto de 2FA, tipo `secret`) no son **referenciables** desde `where`, `order` ni `aggregation` en esas operaciones, ni por la relación (p. ej. `user.password`): el `masked-property-query-guard` de `@aurorajs.dev/core-back` (ver **BR-OAUTH-ACCESSTOKEN-002** para el mecanismo, el registro y los residuales) lo rechaza con un 403 traducido (`statusCode` y `translation` en `extensions.originalError`), salvo exención nominada. **Solo un flujo interno de `iam/user` declara una exención**: el restablecimiento de contraseña, que localiza al usuario por el hash SHA-256 de `rememberToken` con `unsafeAllowMaskedPropertyQuery` para `IamUser`/`rememberToken` (ver **BR-IAM-USER-006**), fijada además en la lista revisada de `scripts/contracts/masked-property-guard.test.ts`. `IamFindUserByUsernamePasswordService` (login) localiza la fila por columnas no enmascaradas (`account.username`) y solo después lee el valor crudo del registro ya resuelto, así que no necesita exención.

### Casos exhaustivos

| #   | Operación / camino                                                                  | Resultado                                                                                    |
| --- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | `iamGetAccounts(query: { aggregation: { fields: [{ fn: 'max', field: 'user.password', as: 'name' }], groupBy: ['id'] } })` con solo un permiso de lectura | Rechazado 403; ningún campo de la respuesta lleva el hash crudo                                |
| 2   | `iamPaginateAccounts` agregando `user.password` a través de la relación `account.user` | Rechazado 403 — el guard resuelve por el schema de `IamAccount`, registrado aunque no declare campo enmascarado propio |
| 3   | `where: { user: { password: { iLike: '$2b$%' } } }` (predicado anidado por relación) | Rechazado 403 — cierra el oráculo de prefijo también por la vía relacional                     |
| 4   | `iamUpdateAccountById` con `constraint.where` referenciando `user.password` sin exención | Rechazada 403 ANTES de tocar la fila; la fila queda byte-idéntica; acierto y fallo del prefijo dan la misma respuesta |
| 5   | `iamDeleteAccountById` con `constraint` referenciando `user.password`                  | Rechazada 403; la fila sigue existiendo después del intento                                    |
| 6   | `IamFindUserByUsernamePasswordService` — localiza por `account.username`, luego lee `password` crudo del registro ya resuelto | Sin exención, sin cambio: la propiedad no se referencia como predicado                         |
| 7   | `iamFindAccountById`, `iamGetAccounts` o `iamPaginateAccounts` con `relations.user` seleccionando el campo declarado (sin referenciarlo como predicado) | Sigue enmascarado a `undefined` vía `@Format` (BR-IAM-USER-017)                                |
| 8   | Lectura interna server-side que necesite filtrar por `password`/`twoFactorAuthenticationSecret`/`rememberToken` sin exención declarada | Rechazada 403 — "ser código server-side" no es autorización por sí sola                        |
| 9   | `consumePasswordResetToken` — el restablecimiento filtra por `rememberToken` (hash del token) con la exención nominada `IamUser`/`rememberToken` | Permitido: es la única exención de `IamUser`; cubre solo esa propiedad de ese agregado (no `password`, ni otro agregado) |
| 10  | La misma consulta sin exención, o con una exención de otra propiedad u otro agregado           | Rechazada 403 antes de escribir; la fila no cambia                                                                                  |
| 11  | `where` / `order` por `user.rememberToken` desde `iamPaginateAccounts` con la exención ya presente en el código | Rechazado 403: la exención vale para la llamada del restablecimiento, no abre la superficie de la API |

### Implementa

- `packages/core-back/src/modules/type-handlers/masked-properties/` — registro, guard, exención y error compartidos con `OAuthAccessToken`/`OAuthRefreshToken`; ver **BR-OAUTH-ACCESSTOKEN-002** → Implementa para las citas exactas de línea.
- `backend/src/@config/drizzle/aurora-field-schemas.ts:158` y `:167` — `IamAccount` (el padre no declarante) e `IamUser` registrados en el mapa de field schemas.
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:62-125` — `password` (tipo `password`), las columnas de 2FA (el secreto TOTP `encrypted` y los digests `secret`) y `rememberToken` (`secret`) resuelven por el mismo predicado `MASKED_PROPERTY_TYPES`.
- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts:54-58` — lectura verificada SIN exención: localiza por `account.username`, no filtra por `password`.
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.ts:20-28` — `REMEMBER_TOKEN_LOOKUP_EXEMPTION`: la única exención nominada de `IamUser` (`aggregate: 'IamUser'`, `properties: ['rememberToken']`), como literal en el sitio de llamada para que el test de contrato la audite (casos 9-11).
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:166` — `assertQueryAvoidsMaskedProperties(statement, exemption)` en `consumePasswordResetToken`: sin exención válida lanza antes de escribir (casos 9, 10).
- `scripts/contracts/masked-property-guard.test.ts:45-54` — `REVIEWED_EXEMPTION_ALLOWLIST`: fija el archivo, el agregado y la propiedad de la exención; añadir otra exige una entrada revisada aquí.

### Tests

- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts:'masked-property query guard — the six measured attack shapes (e2e) > vector 6 (IamUser variant): iamGetAccounts must not leak user.password via an alias'` (línea 389).
- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts:'masked-property query guard — the six measured attack shapes (e2e) > the relation bypass through an aggregate that declares no masked property > iamPaginateAccounts cannot aggregate user.password'` (línea 424).
- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts:'masked-property query guard — the six measured attack shapes (e2e) > the relation bypass through an aggregate that declares no masked property > iamPaginateAccounts closes the relation-keyed where oracle on user.password'` (línea 452).
- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts:'masked-property query guard — the six measured attack shapes (e2e) > the write paths are guarded, and a rejected write mutates nothing > iamUpdateAccountById cannot be used as a prefix oracle through a user.password constraint'` (línea 492).
- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts:'masked-property query guard — the six measured attack shapes (e2e) > the write paths are guarded, and a rejected write mutates nothing > iamDeleteAccountById cannot be used as an oracle, and the row survives the rejection'` (línea 521).
- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-query.guard.spec.ts` — cobertura genérica de relación/dot-path que este agregado ejercita.
- `scripts/contracts/masked-property-guard.test.ts` — la lista `REVIEWED_EXEMPTION_ALLOWLIST` (entrada `IamUser`/`rememberToken` en el handler de restablecimiento) y la auditoría de que no existe ningún sitio `unsafeAllowMaskedPropertyQuery(` fuera de ella.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > REJECTS the rememberToken predicate without the exemption and writes nothing'`
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.spec.ts:'IamDrizzleUserRepository > password-reset token > consumePasswordResetToken > REJECTS an exemption scoped to another aggregate or property'`
- `backend/src/@app/iam/user/application/reset-password/iam-reset-password-user.handler.spec.ts:'IamResetPasswordUserHandler > token accepted > hands the repository a genuine IamUser/rememberToken exemption'`
- `backend/test/acceptance/iam/password-reset.e2e-spec.ts:'iam/user — password reset by emailed link (e2e) > surface > keeps filtering users by rememberToken forbidden with 403'`

### Reglas relacionadas

- **BR-IAM-USER-002** — regla derogada que esta sucede (retirado el API de `iam/user`; las lecturas con relación `account.user` son ahora el camino).
- **BR-IAM-USER-017** — enmascarado en lectura del mismo agregado; esta regla cierra además su referencia desde `where`, `order` y `aggregation`.
- **BR-OAUTH-ACCESSTOKEN-002** — mismo mecanismo (`masked-property-query-guard`), aplicado a
  `OAuthAccessToken.token`/`OAuthRefreshToken.token`; el detalle completo del guard, el registro y
  los residuales vive en esa regla para no duplicarlo aquí.
- **BR-IAM-USER-006** — aporta la primera exención nominada de `IamUser` (`rememberToken`) y el motivo (el token de restablecimiento se busca por su hash).

---

## BR-IAM-USER-017 — El segundo factor se enmascara en lectura y solo lo escriben sus operaciones dedicadas, en los transportes vigentes

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md`                |

Severidad `blocking`: una fuga del secreto, de los digests de recuperación o del digest del reto
permite saltarse el segundo factor; es el mismo nivel que la regla que sucede.

### Enunciado

Sucesora de **BR-IAM-USER-009**; el API de `iam/user` (lecturas, `iamUpdateUserById`, `iamDeleteUserById` y el REST de usuario salvo `forgot-password` y `reset-password`) está retirado, así que los campos sensibles de `IamUser` (`password`, `rememberToken`, `twoFactorAuthenticationSecret`, `twoFactorAuthenticationRecoveryCodes`, `twoFactorAuthenticationChallengeHash`) solo se alcanzan por las lecturas de cuenta que anidan al usuario (`iamFindAccountById`, `iamGetAccounts`, `iamPaginateAccounts` con `relations.user`) y se enmascaran a `undefined` en todas, incluidas las filas de `paginate` y la carga anidada `account.user{}`. El secreto TOTP se guarda cifrado con la clave pública RSA de OAuth (tipo `encrypted`) y solo se descifra en servidor, dentro de la transacción que verifica un código; los códigos de recuperación y el reto de inicio de sesión se guardan únicamente como SHA-256 en columnas `secret`. Ningún contrato de escritura de los transportes vigentes (`iamCreateAccount`, `iamUpdateAccountById`) declara `isTwoFactorAuthenticationEnabled` ni las columnas de 2FA —el campo inexistente falla en la validación del documento GraphQL—, y las columnas son `readOnly`: solo las escriben las operaciones dedicadas de 2FA y el segundo paso del login.

### Casos exhaustivos

| # | Operación / camino | Resultado |
| - | ------------------ | --------- |
| 1 | Lectura GraphQL de cuenta (`iamFindAccountById`, `iamGetAccounts`, `iamPaginateAccounts`) con `relations.user` de un usuario con 2FA activo | El secreto, los códigos de recuperación y el digest del reto no aparecen; tampoco el secreto en claro, su cifrado ni ningún digest. `isTwoFactorAuthenticationEnabled` sí es legible |
| 2 | Carga anidada `account.user{}` | Enmascarados por recursión de la entrada `relation` del field schema |
| 3 | Persistencia tras el enrolamiento | `two_factor_authentication_secret` guarda texto cifrado (columna `text`), distinto del base32 entregado; solo la clave privada de OAuth lo recupera |
| 4 | Persistencia tras activar o regenerar | `two_factor_authentication_recovery_codes` es un JSON con el SHA-256 de cada código normalizado; ningún código en claro |
| 5 | Persistencia al emitir un reto | Solo se guarda el SHA-256 del verificador; el reto `<userId>.<verificador>` en claro solo viaja al cliente que presentó la contraseña |
| 6 | Salida del secreto en claro | Una única vez, en la respuesta del enrolamiento (perfil o dentro del login); ninguna lectura posterior lo devuelve |
| 7 | Lectura interna server-side del secreto | Se lee la fila cruda y se descifra con `Crypt.decryptWithAuroraPrivateKey` dentro de la transacción de verificación; nunca a través de un handler con `@Format` |
| 8 | Escritura del secreto por la operación de 2FA | Se cifra explícitamente con `Crypt.encryptWithAuroraPublicKey`: `readOnly` cierra el pipeline de field schema que lo cifraría |
| 9 | `iamUpdateAccountById` con `user.twoFactorAuthenticationSecret` | Falla la validación del documento (el input no declara el campo); el secreto almacenado no cambia |
| 10 | `iamUpdateAccountById` con `user.isTwoFactorAuthenticationEnabled` | Falla la validación del documento (el input no declara el campo); nada se escribe |
| 11 | `iamUpdateUserById`, el REST de update-by-id de usuario o cualquier otra escritura directa de `IamUser` | No existen: ninguna petición por ellos puede cambiar un valor de 2FA |
| 12 | `where` sobre el secreto (o sobre las demás columnas enmascaradas) desde una lectura de cuenta (`user.twoFactorAuthenticationSecret`) | 403 antes de leer filas; la respuesta para un prefijo que acierta y otro que no es idéntica (BR-IAM-USER-016 cubre las columnas sin exención nueva: el reto se localiza por id) |
| 13 | `rememberToken` y `password` | Sin cambio respecto de BR-IAM-USER-001: `rememberToken` persiste verbatim y enmascarado; `password` se hashea con bcrypt y se enmascara |
| 14 | Superficies generadas por el CLI (fragments GraphQL y columnas de listado) | Excluyen los tipos `secret`, `password` y `encrypted`: el secreto, los códigos y el digest del reto no se seleccionan; los contadores, el paso y las caducidades no sensibles sí |
| 15 | Filas existentes antes del despliegue | La migración fija `is_two_factor_authentication_enabled = false` y `two_factor_authentication_secret = NULL`: ningún valor sin cifrar sobrevive |

### Asunciones a verificar

- **[ASUNCIÓN]**: rotar el par de claves RSA de OAuth deja indescifrable todo secreto almacenado; la vía de recuperación es el restablecimiento del administrador (BR-IAM-ACCOUNT-011). Está documentado en `blueprint/iam/user.module.yaml` (descripción de la columna) y en `blueprint/iam/CONTEXT.md`, sin test.

### Implementa

- `blueprint/iam/user.module.yaml:69-121` — declara las ocho columnas de 2FA: secreto `encrypted`, códigos de recuperación y digest del reto `secret`, todas `readOnly`.
- `backend/src/@app/iam/user/domain/iam-user.field-schema.ts:67-117` — field schema generado con esos tipos; el tipo enmascarado lo reconoce `MASKED_PROPERTY_TYPES` (`secret`, `password`, `encrypted`).
- `backend/src/@app/iam/account/application/paginate/iam-paginate-accounts.handler.ts:16-17` y `backend/src/@app/iam/account/application/find/iam-find-account-by-id.handler.ts:15` — `@Format(IamAccountFieldSchema)` enmascara por recursión las filas con `user` (casos 1 y 2).
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:269-273` — `newSecret`: genera el secreto y lo cifra con la clave pública.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:279-300` — `toDecisionState`: descifra el secreto y parsea los digests de la fila cruda, solo server-side.
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.ts:239-251` — los códigos de recuperación se generan en claro, se hashean con `iamHashRecoveryCode` y solo se devuelven al aceptar la decisión.
- `backend/src/@app/iam/shared/functions/iam-two-factor-challenge.function.ts:7-23` — `<userId>.<verificador>` y su digest SHA-256.
- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.ts:17-23` — normalización y SHA-256 del código de recuperación.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.repository.ts:248-256` — `storeTwoFactorChallenge`: persiste solo el digest y la caducidad con el reloj de la base de datos.
- `backend/src/database/migrations/drizzle/20261005200145_iam-user-two-factor-totp/migration.sql` — columnas nuevas y `two_factor_authentication_secret` a `text`.
- `backend/src/database/migrations/drizzle/20261005200154_reset-iam-user-two-factor-state/migration.sql:2` — normaliza las filas existentes a "2FA apagado".
- `packages/core-back/src/modules/type-handlers/handlers/encrypted.type-handler.ts:42` — `format()` devuelve `undefined` incondicionalmente.
- `frontend/src/app/domains/admin/apps/iam/user/data-access/user.graphql.ts:32-37` — el fragment selecciona los contadores y caducidades, y no el secreto, los códigos ni el digest del reto.

### Tests

- `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts:'case 1 — persistence: ciphertext at rest for the TOTP secret, verbatim rememberToken, bcrypt-hashed password'`
- `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts:'case 2 — account.user (find-by-id) masks the 3 sensitive fields for an account with iam.account.get'`
- `backend/test/acceptance/iam/user-sensitive-fields-masking.e2e-spec.ts:'case 3 — account paginate (untyped JSON rows) masks the 3 sensitive fields on the nested user'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > the secret is masked on every read path > never appears in GraphQL paginate, find-by-id or the nested account.user'` (incluye el secreto, su cifrado, los códigos y sus digests)
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > the secret is masked on every read path > refuses a where on the secret with 403, as a prefix oracle would need'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > the generic update input never writes the second factor > the account update has no user input field for the flag: the call fails and the flag is unchanged'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > the generic update input never writes the second factor > the account update has no user input field for the secret: the call fails and the stored secret is unchanged'`
- `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts:'iam/account — two-factor self-service and reset (e2e) > enrollment, activation, regeneration and deactivation > walks enroll -> activate -> regenerate -> disable, with the secret as ciphertext and the codes shown once'`
- `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts:'o-auth — two-factor sign-in (e2e) > the password step > answers a two-factor user with 200 { step: totp, challenge } and creates no cookie and no session'` (solo el digest del reto queda guardado)
- `backend/src/@app/iam/user/domain/iam-user.field-schema.spec.ts:'IamUserFieldSchema > declares `twoFactorAuthenticationSecret` as type: "encrypted" and readOnly (design D2)'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > enroll (profile) > stores the secret ENCRYPTED and returns the plaintext once, with the otpauth URI'`
- `backend/src/@app/iam/user/application/two-factor/iam-two-factor.service.spec.ts:'IamTwoFactorService > issueChallenge > stores only the digest of the verifier, for ten minutes, and returns <userId>.<verifier>'`
- `backend/src/@app/iam/shared/functions/iam-two-factor-recovery-code.function.spec.ts:'iamHashRecoveryCode > is the SHA-256 hex of the NORMALIZED code, so every typing of one code hashes alike'`
- `packages/cli/test/codegen/frontend/encrypted-property-omission.test.ts:'encrypted property — frontend read-surface omission > GraphQL fragment (frontend-graphql-documents spec) > does NOT select the aggregate's own encrypted scalar in the fragment'`

### Reglas relacionadas

- **BR-IAM-USER-009** — regla derogada que esta sucede (retirados el API de `iam/user` y su REST de update-by-id).
- **BR-IAM-USER-001** — derogada. Origen del enmascarado en toda lectura, de la lectura cruda solo server-side y de la omisión en las superficies generadas.
- **BR-IAM-USER-016** — las columnas `encrypted` y `secret` quedan bajo el mismo guard de consulta sin exención nueva.
- **BR-IAM-USER-010**, **BR-IAM-USER-011** y **BR-IAM-USER-012** — leen el estado almacenado aquí (último paso, contadores, digests de recuperación).
- **BR-IAM-USER-014** — el secreto se genera y cifra también dentro del login.
- **BR-IAM-ACCOUNT-011** — única vía de recuperación si el secreto deja de descifrarse.
- **BR-OAUTH-HUBSESSION-009** — el reto guardado aquí como digest es el que consume el segundo paso del login.

---

## BR-IAM-USER-018 — La foto de perfil es un data URI PNG, JPEG o WebP (nunca SVG) cuyo contenido coincide con el tipo declarado y no supera 64 KB decodificado

| Campo      | Valor                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                                |
| Severidad  | `blocking`                                                                                              |
| Origen     | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md`                            |
| Trigger en | iam/account — `iamUpdateMeAccount` con `user.avatar`                                                    |
| Efecto en  | iam/user — columna `avatar`                                                                             |

### Enunciado

Sucesora de **BR-IAM-USER-005**; conserva su invariante y cambia solo el caso de administración, porque `iamUpdateUserById` ya no existe y la escritura de administración de `avatar` pasa por `iamUpdateAccountById` (y por `iamCreateAccount` al crear la cuenta), que no validan la foto: es un no-objetivo declarado, no un olvido. `IamUser.avatar` es un `text` que guarda la foto como data URI `data:<tipo>;base64,<payload>`; en el camino de autoservicio (`iamUpdateMeAccount`) solo se aceptan `image/png`, `image/jpeg` e `image/webp` (SVG se rechaza porque puede llevar script), con base64 estricto, hasta 64 KB (65 536 bytes) decodificados y firma coincidente con el tipo declarado; `null` quita la foto. Cada rechazo es un 400 con `statusCode`, `message`, `translation` y `params` (`iam.error.avatarMalformed`, `avatarInvalidType`, `avatarContentMismatch`, `avatarTooLarge`) y se produce antes de cualquier lectura o escritura. La foto no viaja en `iamPaginateAccounts` (omite `user.avatar`) ni en el principal cacheado: se lee con `iamMeAvatarAccount`.

### Casos exhaustivos

| # | `user.avatar` recibido | Resultado |
| - | ---------------------- | --------- |
| 1 | Data URI base64 válido de PNG, JPEG o WebP, ≤ 64 KB decodificado, firma coincidente, por `iamUpdateMeAccount` | Se guarda tal cual se recibió |
| 2 | `null` por `iamUpdateMeAccount` | Se guarda `NULL`: la foto se quita |
| 3 | `image/svg+xml`, `image/gif`, `application/pdf`, `text/plain` u otro tipo | 400 `iam.error.avatarInvalidType` con `params.mimetype` |
| 4 | Una URL, cadena vacía, data URI sin `;base64`, payload vacío, caracteres fuera del alfabeto base64, longitud no múltiplo de 4, relleno mal colocado o en exceso, espacios, base64 no canónico | 400 `iam.error.avatarMalformed` |
| 5 | Tipo permitido pero los bytes no tienen su firma (PNG con bytes JPEG, JPEG con WebP, WebP con PNG, contenedor RIFF que no es WEBP) | 400 `iam.error.avatarContentMismatch` |
| 6 | Exactamente 65 536 bytes decodificados | Se acepta |
| 7 | 65 537 bytes decodificados | 400 `iam.error.avatarTooLarge` con `params.maxBytes = 65536` |
| 8 | Cadena más larga que el data URI máximo posible | 400 `iam.error.avatarTooLarge` (o `avatarMalformed` si no empieza por `data:`), sin decodificar |
| 9 | Foto rechazada en `iamUpdateMeAccount` | No se escribe nada, ni siquiera `email` o `username` del mismo payload |
| 10 | `iamPaginateAccounts` con `relations: { user: true }` | Las filas no llevan `user.avatar`; el resto de campos y los contadores de página no cambian |
| 11 | `iamMeAvatarAccount` | Devuelve la foto del usuario de la cuenta del token, o `null` si no tiene foto o no tiene usuario |
| 12 | Escritura de administración (`iamUpdateAccountById` con `user.avatar`, o `iamCreateAccount`) | Sin validación de la foto (no-objetivo declarado); `iamUpdateUserById` ya no existe |
| 13 | Valor previo a la migración que no es un data URI PNG, JPEG o WebP | La migración lo convierte en `NULL` |

### Implementa

- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:4` — `IAM_AVATAR_MAX_BYTES = 65_536`.
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:10-20` — tipos permitidos y firma de cada uno (casos 3 y 5).
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:41-47` — corte por longitud antes de decodificar (caso 8).
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:49-60` — patrón del data URI y lista de tipos (casos 3 y 4).
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:62-68` — base64 estricto con ida y vuelta (caso 4).
- `backend/src/@app/iam/shared/functions/iam-assert-valid-avatar-data-uri.function.ts:70-81` — tamaño decodificado y firma (casos 5, 6, 7).
- `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts:71-74` — único punto que invoca la validación, antes de cualquier lectura o escritura (casos 1, 9, 12); `null` no se valida (caso 2).
- `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts:320-336` — pasa `payload.user` (con `avatar`) al servicio de usuario sin validar la foto (caso 12).
- `backend/src/@app/iam/account/application/create/iam-create-account.handler.ts:240` — copia `payload.user.avatar` sin validarlo (caso 12).
- `backend/src/@app/iam/shared/functions/iam-omit-avatar-from-rows.function.ts:9` — `iamOmitAvatarFromRows`: copia las filas sin la foto en la ruta indicada.
- `backend/src/@app/iam/account/application/paginate/iam-paginate-accounts.handler.ts:25` — aplica la omisión en el listado de cuentas (caso 10).
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.ts:18-25` — lectura de la foto propia (caso 11).
- `backend/src/@api/iam/account/graphql/iam-account.graphql:196` — `iamMeAvatarAccount: String`; `backend/src/@api/iam/account/controllers/iam-me-avatar-account.controller.ts:18-25` — `GET iam/account/me-avatar`.
- `backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.ts:29` — columna `avatar` de tipo `text`; `blueprint/iam/user.module.yaml:47-51` — declaración de la propiedad.
- `backend/src/database/migrations/drizzle/20261003142132_iam-user-avatar-data-uri/migration.sql` — pasa la columna a `text` y anula lo que no sea un data URI PNG, JPEG o WebP (caso 13).
- `backend/src/i18n/es/iam.json:30-33` y `backend/src/i18n/en/iam.json:30-33` — claves `avatarMalformed`, `avatarInvalidType`, `avatarContentMismatch`, `avatarTooLarge`.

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
- `backend/src/@app/iam/account/application/paginate/iam-paginate-accounts.handler.spec.ts:'IamPaginateAccountsHandler > returns rows whose user has no avatar and keeps the other fields and the page counters'`
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.spec.ts:'IamMeAvatarAccountHandler > reads the user by the principal\'s user id and returns its avatar'`
- `backend/src/@app/iam/account/application/me-avatar/iam-me-avatar-account.handler.spec.ts:'IamMeAvatarAccountHandler > returns null when the user has no avatar'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > profile photo > refuses an SVG data URI with the translated 400 and stores nothing'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > profile photo > stores a valid WebP data URI as received and returns it through iamMeAvatarAccount and REST'`
- `backend/test/acceptance/iam/iam-account-self-service.e2e-spec.ts:'iam/account — self-service profile (e2e) > light listings > carries no avatar on an account page that loads the user'`

### Reglas relacionadas

- **BR-IAM-USER-005** — regla derogada que esta sucede (retirado `iamUpdateUserById` y el listado de usuarios).
- **BR-IAM-ACCOUNT-009** — `iamUpdateMeAccount`, el único camino que valida la foto, solo actúa sobre la cuenta del token.
- **BR-IAM-USER-017** — otro campo de `IamUser` que no viaja en la lectura; allí por ser secreto, aquí por peso.
