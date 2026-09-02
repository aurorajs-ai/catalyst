---
bounded_contexts:
  - o-auth
aggregates:
  - o-auth/access-token
  - o-auth/refresh-token
last_updated: 2026-09-02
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
paths:
  - cliter/o-auth/access-token.aurora.yaml
  - cliter/o-auth/refresh-token.aurora.yaml
  - backend/src/@app/o-auth/access-token/**
  - backend/src/@app/o-auth/refresh-token/**
  - backend/src/@api/o-auth/access-token/**
  - backend/src/@api/o-auth/refresh-token/**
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
| Estado    | `active`                                                                       |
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
