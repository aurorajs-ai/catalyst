---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/access-token
  - o-auth/refresh-token
last_updated: 2026-09-03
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
paths:
  - cliter/o-auth/access-token.aurora.yaml
  - cliter/o-auth/refresh-token.aurora.yaml
  - backend/src/@app/o-auth/access-token/**
  - backend/src/@app/o-auth/refresh-token/**
  - backend/src/@api/o-auth/access-token/**
  - backend/src/@api/o-auth/refresh-token/**
  - backend/src/@app/o-auth/flows/application/create-token/services/o-auth-create-token-refresh.service.ts
  - backend/src/@app/o-auth/flows/application/revoke-token/services/o-auth-revoke-token.service.ts
  - backend/src/@config/drizzle/aurora-field-schemas.ts
  - scripts/contracts/masked-property-guard.test.ts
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

- `cliter/o-auth/access-token.aurora.yaml:50` — campo `token` declarado `type: secret`, `maxLength: 2048`.
- `cliter/o-auth/refresh-token.aurora.yaml` — mismo cambio de tipo; además `front.displayField` pasa de `token` a `id`.
- `backend/src/@app/o-auth/access-token/domain/o-auth-access-token.field-schema.ts:39-44` — `{ name: 'token', type: 'secret', nullable: false, maxLength: 2048, rules: { minLength: 1 } }`.
- `backend/src/@app/o-auth/refresh-token/domain/o-auth-refresh-token.field-schema.ts:32` — mismo shape para `OAuthRefreshToken`.
- `packages/core-back/src/modules/type-handlers/handlers/secret.type-handler.ts:33-36` — `format()` devuelve siempre `undefined`; ninguna transformación en `validate`/persistencia (verbatim).
- `backend/src/@api/o-auth/access-token/graphql/o-auth-access-token.graphql:25` — `token: GraphQLString` (nullable; antes `GraphQLString!`).
- `backend/src/@api/o-auth/refresh-token/graphql/o-auth-refresh-token.graphql:21` — mismo cambio.
- `backend/src/@app/o-auth/access-token/infrastructure/drizzle/o-auth-drizzle-access-token.schema.ts:23` — `token: varchar('token', { length: 2048 }).notNull()`.
- `backend/src/@app/o-auth/refresh-token/infrastructure/drizzle/o-auth-drizzle-refresh-token.schema.ts:22` — mismo shape.
- `cliter/o-auth/access-token.aurora.yaml:96-99` / `cliter/o-auth/refresh-token.aurora.yaml:75-78` — `excludedOperations` incluye `getRaw` en ambos módulos.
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
| Estado    | `active`                                                               |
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

