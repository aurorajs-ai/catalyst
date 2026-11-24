---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/access-token
  - o-auth/refresh-token
last_updated: 2026-10-02
keywords:
  - masking
  - enmascarado
  - secret property type
  - tipo secret
  - token OAuth
  - OAuth token
  - lectura enmascarada
  - masked read
  - query-DSL aliasing
  - aggregation alias
  - iLike prefix oracle
  - oráculo de prefijo
  - residual exposure
  - exposición residual
  - masked-property-query-guard
  - guard de query
  - exención
  - exemption
  - unsafeAllowMaskedPropertyQuery
  - cuenta inactiva
  - inactive account
paths:
  - blueprint/o-auth/access-token.module.yaml
  - blueprint/o-auth/refresh-token.module.yaml
  - backend/src/@app/o-auth/access-token/**
  - backend/src/@app/o-auth/refresh-token/**
  - backend/src/@api/o-auth/access-token/**
  - backend/src/@api/o-auth/refresh-token/**
  - backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts
  - backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.ts
  - backend/src/@config/drizzle/aurora-field-schemas.ts
  - scripts/contracts/masked-property-guard.test.ts
  - backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts
  - backend/src/@app/o-auth/flows/application/sign-in/**
---

# Reglas de OAuth Access Token / Refresh Token

> **Glosario**:
>
> - **masking / enmascarado**: ocultar el valor almacenado de un campo en toda ruta de lectura
>   declarada, sin dejar de poder usarlo como predicado de búsqueda server-side.
> - **tipo `secret`**: property type de Aurora que persiste el valor verbatim y lo enmascara a
>   `undefined` en el pipeline `@Format`, igual que `password` pero sin transformación de escritura
>   (el valor debe sobrevivir intacto, no hashearse).
> - **exposición residual**: vector de lectura que no pasa por el nombre de propiedad declarado —
>   un alias de `aggregation`, una fila de `paginate` sin tipar, una key `as` de REST, o un filtro
>   `iLike`/`order` — y que por tanto el enmascarado por nombre de campo no cubre.

---

## BR-OAUTH-ACCESSTOKEN-001 — El `token` de `OAuthAccessToken`/`OAuthRefreshToken` se enmascara en toda lectura declarada; cinco vectores del Query DSL quedan fuera, documentados como deuda de framework

| Campo     | Valor                                                                          |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                       |
| Severidad | `blocking`                                                                     |
| Origen    | openspec/changes/archive/2026-09-02-mask-oauth-token-columns/proposal.md      |

### Enunciado

El campo `token` de `OAuthAccessToken` y de `OAuthRefreshToken` se declara `type: secret` en su
`field-schema`, cuyo `format()` devuelve siempre `undefined`; el pipeline `@Format` lo aplica en
toda ruta de lectura declarada (find, get, paginate, y la relación anidada `refreshToken`/
`accessToken`), sin excepción por permiso — quien sostiene `oAuth.accessToken.get` o
`oAuth.refreshToken.get` recibe el resto de campos del registro y nunca el `token` bajo su nombre
declarado. El campo de salida GraphQL es nullable para que ese enmascarado degrade a `null` en vez
de reventar el registro entero por non-null violation. Ningún módulo expone `getRaw`. Una
búsqueda `where: { token: { eq } }` server-side sigue funcionando sin pasar por `@Format` — la
refresca y la revocación siguen resolviendo el token exacto — y el valor entregado al cliente en la
emisión viene siempre del firmante JWT, nunca de una lectura de base de datos.

**Esto NO es una garantía de confidencialidad absoluta.** `@Format` enmascara por el NOMBRE DE
SALIDA del registro, no por la columna subyacente, y el Aurora Query DSL permite a quien ya sostiene
el permiso `get` elegir ese nombre de forma independiente al campo declarado. Un caller con
`oAuth.accessToken.get`, `oAuth.refreshToken.get` o `iam.user.get` puede seguir extrayendo el valor
crudo por cinco vectores que `@Format` no cubre: un alias `as` de `aggregation` en GraphQL sobre un
campo declarado, la fila sin tipar de `paginate` (`rows: [JSON]!`) con cualquier alias, una petición
REST `.../get` con una key `as` arbitraria, un filtro `where` `iLike` de prefijo usado como oráculo,
o un `order` aceptado sobre el campo enmascarado. Es un hueco de nivel framework en el
emparejamiento Query DSL / `@Format` — el mismo mecanismo drena `IamUser.password` por
`iam.user.get` — no un defecto propio de estos dos agregados. Se cierra con un cambio de framework
(hash del refresh token, o una regla de superficie de consulta que enmascare por columna en vez de
por alias de salida), no por esta regla.

### Casos exhaustivos

| # | Ruta                                                                 | Resultado                                                                                    |
| - | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 1 | `find`/`get`/`paginate` de `OAuthAccessToken` o `OAuthRefreshToken` (campo declarado `token`) | `token` ausente/`null`; el resto de campos del registro se devuelve                            |
| 2 | Lectura de `OAuthAccessToken` con eager-load de `refreshToken` (o al revés)                    | El registro anidado tampoco expone `token`                                                     |
| 3 | Inspección de la superficie de API de ambos módulos                                            | Ninguno expone `getRaw`                                                                        |
| 4 | Cliente selecciona explícitamente `token` en GraphQL                                           | El campo resuelve a `null`; sin error GraphQL; el resto del registro intacto                   |
| 5 | Refresh grant / revocación: lookup server-side por `where: { token: { eq } }`                  | Encuentra la fila por el valor exacto; `@Format` no interviene en el `where`                   |
| 6 | Respuesta de cualquier grant (`access_token`/`refresh_token`)                                  | Viene del firmante JWT/generador aleatorio, nunca de una lectura de base de datos              |
| 7 | Caller con `get` usa `aggregation` con `as` sobre el campo `token`                              | **Exposición residual**: devuelve el valor crudo bajo el alias — no cerrado por esta regla     |
| 8 | Caller con `get` usa `paginate` (`rows: [JSON]!`) con cualquier alias                            | **Exposición residual**: fila sin tipar expone el valor crudo — no cerrado por esta regla      |
| 9 | Caller con `get` usa REST `.../get` con una key `as` arbitraria                                 | **Exposición residual**: mismo mecanismo vía REST — no cerrado por esta regla                  |
| 10 | Caller con `get` usa `where: { token: { iLike: 'prefijo%' } }`                                  | **Exposición residual**: oráculo de prefijo, extrae el valor carácter a carácter — no cerrado  |
| 11 | Caller con `get` usa `order: [{ field: 'token' }]`                                              | **Exposición residual**: aceptado, no rechazado — no cerrado por esta regla                    |
| 12 | Escritura con `token` más largo que 2048 caracteres                                              | Rechazada por el `secret` type handler (`maxLength`), no truncada                              |

### Implementa

- `blueprint/o-auth/access-token.module.yaml:50` — campo `token` declarado `type: secret`, `maxLength: 2048`.
- `blueprint/o-auth/refresh-token.module.yaml` — mismo cambio de tipo; además `front.displayField` pasa de `token` a `id`.
- `backend/src/@app/o-auth/access-token/domain/o-auth-access-token.field-schema.ts:39-44` — `{ name: 'token', type: 'secret', nullable: false, maxLength: 2048, rules: { minLength: 1 } }`.
- `backend/src/@app/o-auth/refresh-token/domain/o-auth-refresh-token.field-schema.ts:32` — mismo shape para `OAuthRefreshToken`.
- `packages/core-back/src/modules/type-handlers/handlers/secret.type-handler.ts:33-36` — `format()` devuelve siempre `undefined`; ninguna transformación en `validate`/persistencia (verbatim).
- `backend/src/@api/o-auth/access-token/graphql/o-auth-access-token.graphql:25` — `token: GraphQLString` (nullable; antes `GraphQLString!`).
- `backend/src/@api/o-auth/refresh-token/graphql/o-auth-refresh-token.graphql:21` — mismo cambio.
- `backend/src/@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.schema.ts:23` — `token: varchar('token', { length: 2048 }).notNull()`.
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.schema.ts:22` — mismo shape.
- `blueprint/o-auth/access-token.module.yaml:96-99` / `blueprint/o-auth/refresh-token.module.yaml:75-78` — `excludedOperations` incluye `getRaw` en ambos módulos.
- `backend/src/database/migrations/drizzle/20260902105452_mask-oauth-token-columns/migration.sql` — `ALTER TABLE … ALTER COLUMN "token" SET DATA TYPE varchar(2048)` en ambas tablas, sin tocar índices.

### Tests

- `backend/test/acceptance/o-auth/token-masking.e2e-spec.ts` — boot real de `AppModule`, DB real, resolver GraphQL real; confirma `token` ausente en lectura propia y en la relación anidada, con anti-tautología verificada (revertir `type: 'secret'` a `type: 'text'` pone el test en rojo).
- `backend/src/@app/o-auth/flows/application/refresh-token/o-auth-create-token-refresh.service.spec.ts` — confirma que `findRefreshToken` sigue resolviendo por `{ where: { token: { eq } } }` y que ningún código lee `refreshRow.token` de vuelta.

### Reglas relacionadas

- **BR-OAUTH-APPLICATION-001** — precedente de enmascarado (`OAuthApplication.secret`, tipo `password`, bcrypt); esta regla lo sigue con `type: secret` (verbatim, no hasheado) porque el valor debe compararse exacto, no solo autenticarse.
- El mismo hueco de exposición residual (casos 7-11) afecta a `IamUser.password` por el mismo mecanismo de `aggregation`/`paginate`/REST `as`/`iLike`/`order` — documentado en `openspec/changes/archive/2026-09-02-mask-oauth-token-columns/design.md` bajo "Risks / Trade-offs" y en `openspec/specs/oauth-token-confidentiality/spec.md` requirement "An issued OAuth token is never returned by an API read surface". No se deroga ni se repara desde esta regla: requiere un cambio de framework.

### Derogación

Derogada el 2026-09-02 a partir del cambio archivado `openspec/changes/archive/2026-09-03-guard-masked-properties-in-query-dsl/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-OAUTH-ACCESSTOKEN-002 — El `token` de `OAuthAccessToken`/`OAuthRefreshToken` deja de ser referenciable desde `where`, `order` o `aggregation`, en lectura y en escritura

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-03-guard-masked-properties-in-query-dsl/proposal.md`                |

### Enunciado

Sucesora de **BR-OAUTH-ACCESSTOKEN-001** (derogada arriba), sin su salvedad de exposición residual.
El campo `token` de `OAuthAccessToken` y de `OAuthRefreshToken` sigue enmascarándose a `undefined`
en toda lectura declarada (eso no cambia), y además deja de ser **referenciable** desde `where`,
`order` o `aggregation` en cualquier operación de lectura o escritura del repositorio — incluida la
resolución por relación (p. ej. `accessToken.token` desde `OAuthCredential`). El
`masked-property-query-guard` de `@aurorajs.dev/core-back` rechaza con un 403 traducido
(`Errors.MaskedPropertyNotQueryable`) cualquier estatuto que nombre `token` en esos tres bloques,
salvo que la llamada declare una exención nominada (`unsafeAllowMaskedPropertyQuery`) con razón
escrita. Los cinco vectores que la regla anterior dejaba documentados como deuda de framework —
alias de `aggregation`, fila de `paginate` sin tipar, key `as` de REST, oráculo `iLike` de prefijo y
`order` aceptado — quedan cerrados; ya no hay salvedad de exposición residual sobre ellos.

**Lo que esta regla NO cubre — dicho explícitamente, no redondeado:**

1. ~~El guard rechaza REFERENCIAS de consulta; no enmascara valores devueltos. Una operación
   `getRaw` (sin `@Format`) seguiría exponiendo el `token` crudo íntegro. Ninguno de los dos
   módulos la expone hoy, y la plantilla `.eta` de `getRaw` en `packages/cli` no lleva `@Format` —
   arreglarlo es un cambio de contrato de generación, fuera de alcance de esta regla.~~ **Cerrado
   desde el lado del generador** por
   `openspec/changes/archive/2026-09-03-harden-generator-emission-contract/`: la generación aborta
   si un agregado declara una propiedad enmascarada y no excluye `getRaw`, y todo `getRaw` restante
   emite `@Format`. Este párrafo se conserva porque sigue siendo cierto sobre el guard EN SÍ (no
   enmascara valores devueltos, solo rechaza referencias) — lo que cambia es que la generación ya
   no permite crear el `getRaw` que lo explotaría.
2. Un `composeStatement*Hook` sobrescrito sin delegar al default del framework evade el guard para
   esa operación. Ninguna sobreescritura existe hoy en `backend/src`.
3. Un agregado ausente del registro (`aurora-field-schemas.ts`) no se recorre — fail-open. El
   único cierre es el check estático de `scripts/contracts/masked-property-guard.test.ts`, no el
   runtime.
4. ~~En un proyecto creado con `catalyst init`, el registro se hereda, pero nada lo mantiene cuando
   se generan módulos nuevos (`code-writer.ts` actualiza `auroraDrizzleSchema` en cada
   `catalyst generate` pero no tiene equivalente para `auroraFieldSchemas`), y
   `scripts/contracts/` no viaja al scaffold. Un módulo nuevo en un proyecto escafoldado entra al
   esquema Drizzle y NO entra al registro del guard, sin que nada falle para decirlo. Cerrarlo
   pertenece al generador (`packages/cli`), fuera de alcance de esta regla.~~ **Cerrado desde el
   lado del generador** por
   `openspec/changes/archive/2026-09-03-harden-generator-emission-contract/`: cada
   `catalyst generate back module` ahora registra el agregado generado en `aurora-field-schemas.ts`
   (upsert idempotente, aditivo). La reconciliación del registro que un proyecto YA escafoldado
   heredó del packager sigue sin cerrarse — pertenece al packager, no al generador — y
   `scripts/contracts/` sigue sin viajar al scaffold.

### Casos exhaustivos

| #   | Ruta                                                                                                              | Resultado                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 1   | `oAuthGetAccessTokens(query: { aggregation: { fields: [{ fn: 'max', field: 'token', as: 'name' }], groupBy: ['id'] } })` | Rechazado 403; ningún campo de la respuesta lleva el `token` crudo                                          |
| 2   | `paginate` con la misma agregación bajo cualquier alias, GraphQL o REST                                          | Rechazado 403                                                                                                 |
| 3   | REST `POST /o-auth/access-tokens/get` con una key `as` arbitraria                                                | Rechazado 403 — mismo `statusCode`/`message`/`translation`/`params` que el camino GraphQL                    |
| 4   | `where: { token: { iLike: 'prefijo%' } }` con prefijo correcto o incorrecto                                      | Rechazado 403 en ambos casos; la respuesta es indistinguible — cierra el oráculo de prefijo                  |
| 5   | `order: [{ field: 'token' }]`                                                                                     | Rechazado 403                                                                                                  |
| 6   | `oAuthGetCredentials`/`oAuthPaginateCredentials` referenciando `accessToken.token` en `where`/`aggregation`/`groupBy` | Rechazado 403 — el guard resuelve por el schema del PADRE (`OAuthCredential`), registrado aunque no declare campo enmascarado propio |
| 7   | Refresh grant: `where: { token: { eq: <presentado> } }` bajo la exención nominada de `o-auth-create-token-refresh.service.ts` | Permitido; encuentra la fila exacta y rota el par de tokens sin cambios                                    |
| 8   | Revocación: `where: { token: { eq: <presentado> } }` bajo la exención nominada de `o-auth-revoke-token.service.ts` | Permitido; encuentra la fila exacta y la marca revocada                                                     |
| 9   | Escritura (`updateById`/`update`/`delete`/`deleteById`) cuyo `where`/`constraint` referencia `token` sin exención | Rechazada 403 ANTES de tocar la fila; la fila queda byte-idéntica                                            |
| 10  | `find`/`get`/`paginate` seleccionando el campo declarado `token` (sin referenciarlo como predicado)              | Sigue enmascarado a `null`/ausente vía `@Format` — sin cambio respecto a BR-OAUTH-ACCESSTOKEN-001            |
| 11  | Lectura sobre un agregado NO registrado en `aurora-field-schemas.ts`                                             | El guard NO se ejecuta (fail-open); solo el check estático de `scripts/contracts/` lo detecta, no el runtime |
| 12  | Operación `getRaw` (si se habilitara en el futuro sobre alguno de los dos módulos)                               | El guard no la cubre: rechaza referencias de consulta, no enmascara valores devueltos — residual documentado arriba |
| 13  | Un `composeStatement*Hook` sobrescrito sin delegar al default del framework                                       | El guard no se ejecuta para esa operación — ninguna sobreescritura existe hoy                                |

### Implementa

- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-registry.ts:15,42,56` — `MASKED_PROPERTY_TYPES`, `registerMaskedPropertySchemas()`, `getRegisteredSchema()`.
- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-query.guard.ts:46` — `assertNoMaskedPropertyReferences()`: el recorrido de `where`/`order`/`aggregation`/`relations`.
- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-exemption.ts:46` — `unsafeAllowMaskedPropertyQuery()`, la única fábrica que produce una exención.
- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-query.error.ts:17` — `MaskedPropertyQueryError` (403, sin fragmento del valor ni SQL).
- `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts:110` — `assertQueryAvoidsMaskedProperties()`, llamada desde los 28 hooks (14 lectura+escritura × 2 clases repositorio).
- `backend/src/@config/drizzle/aurora-field-schemas.ts` — registro de los 60 agregados de la aplicación, incluidos los padres que no declaran campo enmascarado propio (`OAuthCredential`, `IamAccount`, `OAuthClient`, `HubApp`, `OAuthApplicationClient`).
- `backend/src/app.module.ts:43` — `maskedPropertySchemas: auroraFieldSchemas` en `CoreModule.forRoot()`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts:149` — exención nominada para el refresh grant.
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.ts:43` — exención nominada para la revocación.
- `frontend/public/i18n/en.json:25` / `frontend/public/i18n/es.json:25` — `Errors.MaskedPropertyNotQueryable`.
- `scripts/contracts/masked-property-guard.test.ts` — cobertura del registro + allowlist de exenciones revisado.

### Tests

- `backend/test/acceptance/o-auth/masked-property-query-guard.e2e-spec.ts` — vectores 1-5 (líneas 302-446), variante `IamUser` (línea 447), bypass por relación (línea 480), rutas de escritura guardadas (línea 620), estatuto malformado hacia el validador DSL (línea 715), cuerpo del error traducido (línea 754), los dos flujos exentos funcionando end-to-end (línea 829).
- `packages/core-back/src/modules/type-handlers/masked-properties/masked-property-query.guard.spec.ts`, `masked-property-registry.spec.ts`, `masked-property-exemption.spec.ts`, `masked-property-query.error.spec.ts`.
- `backend/src/@config/drizzle/aurora-field-schemas.spec.ts` — invariante de conteo (60 agregados registrados).

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-001** — regla derogada que esta sucede; heredaba el enmascarado por
  `@Format` y documentaba los cinco vectores del Query DSL como deuda de framework. Esta regla los
  cierra.
- **BR-IAM-USER-002** — el mismo mecanismo (`masked-property-query-guard`), aplicado a
  `IamUser.password` / `twoFactorAuthenticationSecret` / `rememberToken`; vive en un archivo propio
  porque protege un agregado distinto, pero comparte guard, registro y error.
- **BR-OAUTH-APPLICATION-001** — se mantiene sin cambios (`mantiene`, no derogada): su afirmación de
  que `OAuthApplication.secret` "solo se compara, nunca se devuelve legible" era falsificable por el
  mismo alias de `aggregation` y ahora es exigible; ningún caso de su tabla cambia de resultado.

### Derogación

Derogada el 2026-10-01 a partir del cambio archivado `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-OAUTH-ACCESSTOKEN-003 — El access token se valida contra su fila (`jti`) en cada petición: fila ausente, revocada o caducada, o cuenta inactiva, se rechaza

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Un access token firmado solo es válido mientras lo sea su fila `o_auth_access_token`, identificada por el claim `jti`. En **cada** petición (HTTP y handshake de WebSocket) se lee esa fila por clave primaria, sin caché, y se rechaza el token si la fila falta, está revocada, está caducada o pertenece a otra cuenta que el `sub`; también se rechaza si la cuenta no existe o está inactiva. El rechazo es un 401 con `error: invalid_token` y la cabecera `WWW-Authenticate: Bearer error="invalid_token"` (RFC 6750). La caché de cuenta (5 min) solo guarda datos de la cuenta y nunca decide la revocación. El token debe llevar la cabecera `typ: at+jwt`: una cookie `hub_session` firmada con la misma clave no vale como bearer.

### Casos exhaustivos

| # | Situación del token en la petición | Resultado |
| - | --- | --- |
| 1 | Firma válida, `typ: at+jwt`, fila viva de la misma cuenta, cuenta activa | Autenticado; `req.user` es una copia de la cuenta con `impersonatedBy` (claim `act.sub`) y `audience` (claim `aud`) de esta petición |
| 2 | Fila inexistente para el `jti` | 401 `invalid_token` |
| 3 | Fila con `isRevoked = true` | 401 `invalid_token` en la petición siguiente a la revocación |
| 4 | Fila caducada, o sin `expiresAt` que lo pruebe | 401 `invalid_token` |
| 5 | Fila de una cuenta distinta del `sub` del token | 401 `invalid_token` |
| 6 | Cuenta inexistente o inactiva (aunque esté en caché) | 401 `invalid_token` |
| 7 | Cabecera `typ` distinta de `at+jwt` (por ejemplo `hub-session+jwt`) | 401 `invalid_token` |
| 8 | Falta el claim `sub` o `jti` | 401 `invalid_token` |
| 9 | Scaffold sin lector de filas enlazado (adaptador nulo) | Falla cerrado: 401 `invalid_token` para todo token |

### Implementa

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.ts` — `validate`: exige `typ`, `sub` y `jti`, delega la comprobación de vida y devuelve una copia de la cuenta.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/access-token-liveness.service.ts` — `assertLive`: lectura de la fila en cada llamada y comprobaciones de revocación, caducidad, cuenta y actividad; compartida por HTTP y WebSocket.
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.ts`:69 — cuerpo `invalid_token` y cabecera `WWW-Authenticate`.
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.ts` — lector nulo del scaffold (falla cerrado).
- `backend/src/@bridges/providers/access-token-state-reader.bridge.ts` — enlaza el puerto `ACCESS_TOKEN_STATE_READER` con el adaptador de o-auth.

### Tests

- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.spec.ts`
- `backend/src/@aurora/modules/authentication/infrastructure/guards/authentication-jwt.guard.spec.ts`
- `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'a revoked token is rejected on the very next request with RFC 6750 invalid_token'
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'revoking an access token directly rejects it on the very next request'

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-005** — la cuenta inactiva tampoco obtiene tokens nuevos.
- **BR-IAM-ACCOUNT-006** — desactivar la cuenta o cambiar su contraseña revoca estas mismas filas.
- **BR-OAUTH-HUBSESSION-003** — la sesión del hub se valida contra su propia fila con el mismo criterio.

---

## BR-OAUTH-ACCESSTOKEN-004 — El valor del access token no se persiste y el refresh token se persiste solo como hash SHA-256 (sucesora de BR-OAUTH-ACCESSTOKEN-002)

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Sucesora de **BR-OAUTH-ACCESSTOKEN-002**, cuyo objeto (la columna `token`) ya no existe. `OAuthAccessToken` no guarda el valor del JWT: la fila se identifica por `id` (= `jti`) y la revocación es por ese id. `OAuthRefreshToken` guarda únicamente `tokenHash`, el SHA-256 en hexadecimal del valor opaco, con índice único; la búsqueda al refrescar o revocar es por igualdad exacta contra ese hash. Como el hash no es una credencial, `tokenHash` no es un campo `secret` y el grant de refresco y la revocación ya no necesitan exención del guard de propiedades enmascaradas.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --- | --- |
| 1 | Se emite un access token | Se inserta una fila con `id = jti`; no hay columna con el valor del JWT |
| 2 | Se emite un refresh token | Se inserta la fila con `tokenHash = sha256(valor)` y `familyId`; el valor solo viaja en la respuesta |
| 3 | Se vuelca la tabla `o_auth_refresh_token` | Ninguna columna contiene el valor del token |
| 4 | Se presenta un refresh token al grant de refresco o a la revocación | Se calcula su SHA-256 y se busca por `tokenHash` exacto, sin exención de consulta |
| 5 | Se presenta un valor sin fila con ese hash | `invalid_grant` (refresco) o respuesta idempotente (revocación) |

### Implementa

- `backend/src/@app/o-auth/shared/functions/o-auth-hash-refresh-token.function.ts`:9 — SHA-256 hexadecimal del valor.
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.ts`:64 — revocación por `tokenHash`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts` — búsqueda por digest y reemisión con el mismo `familyId`.
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.repository.ts` — repositorio con `revokeIfActive` y `revokeFamily`.

### Tests

- `backend/src/@app/o-auth/shared/functions/o-auth-hash-refresh-token.function.spec.ts`
- `backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'the database holds the refresh digest only, never a token value'

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-002** — regla derogada que esta sucede.
- **BR-OAUTH-REFRESHTOKEN-001** — rotación y reutilización del refresh token.

---

## BR-OAUTH-ACCESSTOKEN-005 — Ningún grant (password, refresh_token, authorization_code) emite tokens para una cuenta inactiva

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                                |
| Origen    | `openspec/changes/archive/2026-10-01-harden-o-auth-revocation-and-sessions/proposal.md`                |

### Enunciado

Los tres grants comprueban que la cuenta exista y esté activa **justo antes de emitir**, aunque la hubieran validado antes. Una cuenta inactiva recibe `invalid_grant`, la misma respuesta que cualquier otro fallo del grant, sin pista de la causa. En el grant de código de autorización el código ya queda consumido cuando la comprobación falla.

### Casos exhaustivos

| # | Grant | Cuenta activa | Cuenta inactiva o inexistente |
| - | --- | --- | --- |
| 1 | `password` | Emite el par de tokens | `invalid_grant`; no se emite nada |
| 2 | `refresh_token` | Emite el par de tokens y rota el refresh | `invalid_grant`; el refresh antiguo no se rota |
| 3 | `authorization_code` (cuenta desactivada entre `/authorize` y el canje) | Emite el par de tokens | `invalid_grant`; el código ya está consumido |

### Implementa

- `o-auth-create-token-password.service.ts`:55-66 (eliminado por `2026-10-02-spa-public-client-pkce-login`) — verificación de credenciales y carga de la cuenta.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts`:102 — `!account.isActive` lanza `invalid_grant`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts`:114 — `!account.isActive` lanza `invalid_grant`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-password.service.spec.ts`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'the refresh grant refuses an account deactivated behind the back of the revocation port'
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts`:'the authorization_code grant refuses an account deactivated between authorize and exchange'

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-003** — la misma cuenta inactiva es rechazada en cada petición con un token ya emitido.
- **BR-IAM-ACCOUNT-006** — la desactivación revoca los tokens vivos; esta regla cierra la emisión de nuevos.

### Derogación

Derogada el 2026-10-02 a partir del cambio archivado `openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-OAUTH-ACCESSTOKEN-006 — Ningún grant (refresh_token, authorization_code) emite tokens para una cuenta inactiva (sucesora de BR-OAUTH-ACCESSTOKEN-005)

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                     |
| Origen    | openspec/changes/archive/2026-10-02-spa-public-client-pkce-login/proposal.md                   |

### Enunciado

Los dos grants que quedan comprueban que la cuenta exista y esté activa **justo antes de emitir**, aunque la hubieran validado antes. Una cuenta inactiva o inexistente recibe `invalid_grant`, la misma respuesta que cualquier otro fallo del grant, sin pista de la causa. En el grant de código de autorización el código ya queda consumido cuando la comprobación falla; en el grant de refresh el refresh presentado no se rota.

### Casos exhaustivos

| # | Grant | Cuenta activa | Cuenta inactiva o inexistente |
| - | ----- | ------------- | ----------------------------- |
| 1 | `refresh_token` | Emite el par de tokens y rota el refresh | `invalid_grant`; el refresh presentado no se rota ni se revoca el access emparejado; no se emite nada |
| 2 | `authorization_code` (cuenta desactivada entre `/authorize` y el canje) | Emite el par de tokens | `invalid_grant`; el código ya está consumido; no se firma ni se escribe ninguna fila |
| 3 | `password` | Ya no existe: `grant_type=password` es `unsupported_grant_type` | No aplica |
| 4 | Inicio de sesión con credenciales (`POST /o-auth/sign-in`, no es un grant) | Crea la sesión del hub | `invalid_grant` idéntico a una contraseña errónea; no se crea fila ni cookie. La invariante la aplica `IamFindUserByUsernamePasswordService` (vía el verificador de credenciales), que responde `null` para una cuenta inactiva |
| 5 | `client_credentials` (fuera del título de la regla; la cuenta `SERVICE` también puede desactivarse entre la resolución y la emisión) | Emite el access token, sin refresh | `unauthorized_client`, como para un cliente sin cuenta `SERVICE` activa; no se firma ni se escribe ninguna fila. Ver **BR-OAUTH-ACCESSTOKEN-007** |

### Implementa

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts:100` — carga la cuenta; `:104` `!account || !account.isActive` lanza `InvalidGrantError` antes de rotar (la rotación empieza en el paso 6).
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.ts:110` — carga la cuenta; `:115` mismo rechazo, tras consumir el código (paso 6, `consumeCode`).
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.ts:35` — `credentialVerifier.verify(...)` devuelve `null` y se responde `InvalidGrantError` (`:36`).
- `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts:60` — `isActive` excluye la cuenta inactiva del candidato; todo fallo colapsa en `null` (`:75`).
- `backend/src/@app/o-auth/flows/application/create-token/o-auth-create-token.handler.ts:79` — `grant_type=password` ya no se despacha: cae en `UnsupportedGrantTypeError`.
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.ts:96` — caso 5: rechaza la cuenta `SERVICE` inactiva con `UnauthorizedClientError`.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.spec.ts:'is invalid_grant, with the presented row left unrotated and nothing issued'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-authorization-code.service.spec.ts:'refuses to issue tokens and writes no rows for a code bound to an inactive account'`
- `backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.spec.ts:'throws InvalidGrantError when the verifier returns null (unknown user, wrong password, inactive or locked account)'`
- `backend/src/@app/o-auth/flows/application/create-token/o-auth-create-token.handler.spec.ts:'is not dispatched: the transport maps it to UNSUPPORTED and the handler rejects it'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'the refresh grant refuses an account deactivated behind the back of the revocation port'`
- `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts:'the authorization_code grant refuses an account deactivated between authorize and exchange'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'refuses with unauthorized_client when the loaded account turns out inactive'`

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-005** — derogada. Conserva el invariante y el `invalid_grant` sin pista; pierde la fila `password`.
- **BR-OAUTH-ACCESSTOKEN-003** — la misma cuenta inactiva es rechazada en cada petición con un token ya emitido.
- **BR-IAM-ACCOUNT-006** — la desactivación revoca los tokens vivos; esta regla cierra la emisión de nuevos.
- **BR-OAUTH-HUBSESSION-008** — la sesión se crea tras verificar un factor; el verificador excluye las cuentas inactivas.
- **BR-OAUTH-ACCESSTOKEN-007** — el grant `client_credentials` aplica la misma invariante a la cuenta `SERVICE` (caso 5).

---

## Cascadas que dispara este agregado

- **Emisión de token (`authorization_code`, `refresh_token`)** → ver **BR-IAM-ACCOUNT-007** (`dPermissions` se recalcula en cada emisión de token; vive en
  [`account.md`](../../iam/business-rules/account.md)).

---

## BR-OAUTH-ACCESSTOKEN-007 — El grant client_credentials emite el token para la única cuenta SERVICE activa del cliente

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | openspec/changes/archive/2026-10-17-add-oauth-client-credentials-grant/proposal.md                   |

### Enunciado

El grant `client_credentials` emite el token en nombre de la única cuenta `IamAccount` de tipo `SERVICE`, activa y vinculada (`clientId`) al cliente `CLIENT_CREDENTIALS` resuelto. Si no hay ninguna responde `unauthorized_client`; si hay más de una es una mala configuración del servidor y falla con HTTP 500 sin elegir ninguna. El `sub` del JWT y la fila del access token llevan el id de esa cuenta.

### Casos exhaustivos

| # | Cuentas del cliente | Resultado |
| - | ------------------- | --------- |
| 1 | Ninguna cuenta `SERVICE` activa | `unauthorized_client`; no se firma ni se escribe nada |
| 2 | Exactamente una cuenta `SERVICE` activa | Emite el access token con `sub` = id de la cuenta `SERVICE`; sin refresh token |
| 3 | Más de una cuenta `SERVICE` activa | HTTP 500 sin elegir; se registra la aplicación, el cliente y el recuento; no se emite nada |
| 4 | Solo cuentas `USER` o cuentas `SERVICE` inactivas | No cuentan: equivale al caso 1, `unauthorized_client` |
| 5 | La cuenta se desactiva entre la búsqueda y la emisión | `unauthorized_client`; el adaptador responde `none` si la fila desaparece y el grant rechaza `isActive: false` tras la carga |

### Implementa

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.ts:87` — `none` lanza `UnauthorizedClientError`; `:88` `ambiguous` registra el error y lanza `InternalServerErrorException`; `:96` rechaza la cuenta inactiva; `:107` firma con `sub: account.id`.
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts:222` — `loadServiceAccountByClientId` filtra `type = SERVICE`, `clientId` e `isActive` con `limit: 2` y devuelve `none`, `ambiguous` o `found` (`:235-240`); no decide la política.

### Tests

- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'refuses with unauthorized_client when the client has no SERVICE account'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'fails with a 500, logging the application, client and count, when two accounts match'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'refuses with unauthorized_client when the loaded account turns out inactive'`
- `backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-client-credentials.service.spec.ts:'signs one access token for the SERVICE account with the application code and the default TTL'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'queries active SERVICE accounts of the client with limit 2'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'answers none and runs no roles, tenants or account load when nothing matches'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'answers ambiguous with the count and loads neither account when two match'`
- `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts:'answers none when the account vanishes between the lookup and the load'`
- `backend/test/acceptance/o-auth/client-credentials.e2e-spec.ts:'issues an access token with no refresh token and writes the audit rows'`
- `backend/test/acceptance/o-auth/client-credentials.e2e-spec.ts:'refuses a client with no SERVICE account with unauthorized_client'` — cubre también las cuentas `USER` e inactivas (caso 4).
- `backend/test/acceptance/o-auth/client-credentials.e2e-spec.ts:'fails closed with a 500 when the client has two active SERVICE accounts'`

### Reglas relacionadas

- **BR-OAUTH-ACCESSTOKEN-006** — la cuenta `SERVICE` inactiva tampoco obtiene token; esta regla añade el caso de `client_credentials`.
- **BR-IAM-ACCOUNT-007** — la cuenta se carga con el mismo recálculo de `dPermissions` que el resto de grants.
- **BR-OAUTH-CLIENT-001** — el cliente `CLIENT_CREDENTIALS` se resuelve antes, descartando los inactivos.
