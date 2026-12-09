## Context

Phase 1 (archivada `2026-05-22-redistribute-authentication-as-aurora-module`) movió la lógica de validación de tokens a `@aurora/modules/authentication/` y dejó el patrón puerto + factory + adapter listo para un segundo adapter. Hoy solo existe `AuroraHubConsumerAdapter`, que valida tokens emitidos por una HUB legacy. Para que catalyst pueda operar autónomo —sin depender de una instalación legacy paralela—, necesita aprender a emitir tokens.

El legacy aurora ya tiene una implementación funcional (`backend/src/@api/o-auth/credential/handlers/o-auth-create-credentials.handler.ts`, ~300 LOC con 3 grant types entrelazados). Ese código sirve como **referencia de comportamiento** pero NO se porta 1:1: catalyst rediseña con el patrón Hexagonal limpio, ports cross-BC explícitos, handlers separados por grant type, y endpoint RFC 6749 estricto en lugar de la variante JSON+camelCase del legacy.

El password storage YA existe en catalyst: `IamUser.password` está declarado como `type: password` en `blueprint/iam/user.aurora.yaml`, lo que Aurora interpreta como bcrypt work-factor 10-12 automático. La verificación es `bcrypt.compareSync(input, stored)` JS-side tras cargar el user JOIN account. Esto se encapsula tras `ICredentialVerifier`.

Los aggregates `OAuthAccessToken` y `OAuthRefreshToken` ya existen con CRUD generado por Catalyst. Falta crear `OAuthCredential` (log transaccional de cada emisión — ver memoria `[[project_oauth_credential_semantics]]`: NO es store de passwords).

## Goals / Non-Goals

**Goals:**

- Habilitar emisión de tokens en catalyst (`LocalProviderAdapter`) preservando la compatibilidad con `AuroraHubConsumerAdapter`.
- Endpoint `/api/oauth/token` interoperable con clientes OAuth2 genéricos del ecosistema (RFC 6749 §4.3 + §6 estrictos).
- Soportar Password Grant y Refresh Token Grant. Refresh tokens opacos persistidos en DB.
- JWKS endpoint que permita a OTRAS instancias catalyst en modo `aurora-hub-consumer` validar tokens emitidos por esta.
- JWT payload mínimo (`aci, iss, iat, exp`). El consumer hidrata roles/permissions vía query con cache de 5 min.
- Audit trail via `OAuthCredential` con `ip` y `userAgent` por emisión, retención configurable.
- Defensa básica contra brute-force vía rate limiting TIER 1 en el endpoint de token.
- Cero regresión para despliegues actuales (`OAUTH_STRATEGY=aurora-hub` o sin variable sigue funcionando).
- Código alineado con skills: `catalyst-handler-composer`, `catalyst-cross-bounded-context-ports`, `catalyst-field-schema`, `catalyst-nestjs-primitives`.

**Non-Goals:**

- Authorization Code grant (`grant_type=authorization_code`) — el frontend Phase 2.2 usa Password Grant directamente.
- Form de login en el frontend.
- Adaptador OIDC externo, modo standalone.
- Política tiered de rate limiting global.
- Token revocation endpoint (`/oauth/revoke`).
- Soporte multitenant en el JWT payload (B.2 lo descarta deliberadamente).
- Token introspection endpoint (`/oauth/introspect` RFC 7662).
- 2FA flow en el password grant (queda fuera; el RFC OAuth2 no lo cubre — se haría como step-up auth en otra proposal).

## Decisions

### Decisión 0 — Estrategia de implementación: REDESIGN (no port 1:1 del legacy)

**Elegida:** rediseñar siguiendo skills catalyst (handler-composer, cross-bc-ports), usando el legacy únicamente como referencia funcional para evitar drift de comportamiento.

**Alternativa considerada:** PORT 1:1 del handler legacy. Rechazada porque (a) violaría el skill `catalyst-handler-composer` (legacy mete 3 grant types en un handler de 300 LOC), (b) heredaría deuda técnica innecesaria, (c) el catalyst es la versión que va a perdurar — pagar por la limpieza ahora es más barato que después.

**Mitigación del drift:** los handlers nuevos se desarrollan con TDD; los tests E2E describen el comportamiento esperado replicando casos del legacy. Si un test pasa contra el legacy y falla contra catalyst, hay drift.

### Decisión A — Endpoint shape RFC 6749 estricto (A.1)

**Elegida:** `POST /api/oauth/token` con body `application/x-www-form-urlencoded`, `grant_type` en snake_case, autenticación de cliente via `Authorization: Basic <base64(client_id:client_secret)>`, respuesta JSON con campos `access_token`, `token_type: "Bearer"`, `expires_in`, `refresh_token`, `scope`. Errores según RFC 6749 §5.2: HTTP 400/401 con body `{ "error": "invalid_grant" | "invalid_client" | ... , "error_description": "..." }`.

**Alternativa considerada:** legacy-compat (JSON body + `grantType` camelCase + `applicationCode` en Basic auth). Rechazada porque (a) anula la oportunidad del REDESIGN, (b) los clientes OIDC genéricos del ecosistema (postman, openid-client, Passport.js) hablan RFC strict, (c) la fase 3 (OIDC externo) usa libs estándar; mantener simetría reduce complejidad.

**Implicaciones operativas:** clientes que esperaban el shape legacy NO funcionan contra catalyst. Frontend Phase 2.2 se diseña sabiendo esto. No hay clientes externos hoy (catalyst es greenfield).

### Decisión B — JWT payload simplificado (B.2)

**Elegida:** el JWT contiene solo `aci` (account id), `iss` (`Aurora Catalyst`), `iat`, `exp`. Sin `dPermissions`, `dApplicationCodes`, `dTenants`, `scopes`, ni cualquier otra consolidación. El consumer (cualquier guard) hidrata el account completo vía la query existente `iamMeAccount`, con cache de 5 min en `cache-manager` (idéntico patrón al `AuroraHubConsumerAdapter`).

**Alternativa considerada:** payload full (B.1, lo que hace legacy). Rechazada porque (a) el JWT crece a 4-8 KB con muchos permisos, (b) cambios de permisos requieren esperar al `exp` del JWT para reflejarse, (c) catalyst YA tiene la query y el cache patrón — DRY masivo.

**Trade-off explícito:** B.2 añade 1 query GraphQL por request no cacheado. Con cache de 5 min en la cuenta, eso es aceptable. Si esto se vuelve cuello de botella en producción, se puede revisar con datos reales — la decisión es reversible cambiando solo el `LocalProviderAdapter`.

### Decisión C — JWKS endpoint habilitado (C.1)

**Elegida:** `GET /.well-known/jwks.json` sirve la clave pública en formato JWK (RFC 7517). Lee `oauth-public.key` del filesystem y construye el JWKS estructura RFC. Esto convierte cualquier instalación catalyst con `OAUTH_STRATEGY=local-provider` en un HUB de pleno derecho — otras instancias catalyst en modo `aurora-hub-consumer` pueden apuntar a esta vía `OAUTH_HUB_SERVER_URL` y validar sus tokens.

**Alternativa considerada:** no exponer JWKS (validación local-only). Rechazada porque contradice el objetivo declarado "catalyst reemplaza al legacy como HUB". Implementarlo cuesta ~30 LOC con un patrón legacy bien establecido.

### Decisión D — Storage de claves: SOPS + comando `catalyst keys` (D.1)

**Elegida:** las claves se generan con el comando existente `catalyst keys --out ./backend/.keys/` (RSA 2048, PEM PKCS#1, archivos `oauth-private.key` y `oauth-public.key`). La privada se encripta manualmente con SOPS (`sops -e -i backend/.keys/oauth-private.key`); la pública se commitea en claro. El backend lee las rutas via `OAUTH_PRIVATE_KEY_PATH` y `OAUTH_PUBLIC_KEY_PATH` (defaults `./.keys/oauth-private.key`, `./.keys/oauth-public.key`).

**Alternativas consideradas:**

- Env var con PEM multilínea: rechazada por seguridad y legibilidad de `.env`.
- HashiCorp Vault / AWS Secrets Manager: sobre-ingeniería para hoy; el repo ya usa SOPS para todos los secretos.

**Limitación conocida:** el comando `catalyst keys` no encripta con SOPS automáticamente. Hay que hacerlo manual. Una mejora opcional (`catalyst keys --sops`) queda como proposal separada en `aurora-catalyst-cli`.

### Decisión E — Refresh tokens opacos (E.2)

**Elegida:** el refresh token es un string aleatorio de 64 caracteres URL-safe, NO un JWT firmado. Se persiste como `OAuthRefreshToken.token` (campo ya existente en el aggregate). La validación es lookup en DB por token + check de `expiresAt` y `isRevoked`.

**Alternativa considerada:** JWT con claim `jit` referenciando el aggregate (lo que hace legacy). Rechazada porque (a) el "stateless validation" del JWT no aplica a refresh tokens (revocación SIEMPRE necesita DB), (b) menos código (no firma, no verificación de firma), (c) rotation de la clave JWT no invalida refresh tokens activos, (d) RFC 6749 trata el refresh como opaque-from-client, así que la forma interna es irrelevante para el cliente.

### Decisión F — Rate limiting solo TIER 1 en `/oauth/token` (F.1)

**Elegida:** `@nestjs/throttler` con override por endpoint. Solo `POST /api/oauth/token` lleva `@Throttle({ default: { limit: THROTTLE_OAUTH_TOKEN_LIMIT, ttl: THROTTLE_OAUTH_TOKEN_TTL_MS } })` con defaults 5/min por IP. Resto del backend SIN throttler en esta proposal.

**Alternativas consideradas:**

- Política tiered global (Tier 1 auth, Tier 2 writes, Tier 3 reads, Tier 4 public): scope demasiado amplio para esta proposal — afecta a TODO el backend. Queda como `add-tiered-rate-limiting` separada.
- Sin rate limit: rechazado. Password grant es el endpoint de brute-force por excelencia (RFC 6819 §4.4.4). Sin protección es invitación al ataque.

### Decisión G — TTLs configurables, defaults cómodos (G.c)

**Elegida:** `JWT_ACCESS_TTL_SECONDS` (default 3600 = 1h), `JWT_REFRESH_TTL_SECONDS` (default 2592000 = 30d). El handler lee los env vars en cada emisión (no en boot — permite cambio sin reinicio).

**Por qué cómodos por defecto:** catalyst es un admin panel. 15-min sessions son para banca. 1h access + 30d refresh es industry-standard para herramientas internas (Auth0 default, GitHub default, etc.).

**Por qué configurable:** prod/staging/dev tienen requisitos distintos. Documentar en `.env.example` con rationale.

### Decisión H — `OAuthCredential` como log mínimo (H.1)

**Elegida:** persistir un row `OAuthCredential` por cada emisión exitosa con campos `grantType`, `accountId`, `accessTokenId`, `refreshTokenId`, `ipAddress`, `userAgent`, `createdAt`, `updatedAt`, `deletedAt`, `id`, `rowId`. **No** incluye `clientSecret`, `redirect`, `username` (que sí están en legacy pero son información sensible que no aporta al audit).

**Por qué persistir vs no persistir:**

- Audit: "¿quién hizo login y desde dónde?" para forensics post-incidente.
- Revocación masiva por account/ip si hay compromiso (DELETE WHERE accountId=X).
- Cumplimiento GDPR (access logs disponibles 30+ días).

**Por qué shape mínima:** el `clientSecret` no debe estar en logs (RFC 6749 §10.1). El `username` está implícito vía `accountId → IamAccount.username` (sin denormalizar). El `redirect` no aplica al password grant.

### Decisión I — Un handler por grant type (I.2)

**Elegida:** `IssueTokenPasswordHandler` (en `@app/oauth/issue-token/password/`) e `IssueTokenRefreshHandler` (en `@app/oauth/issue-token/refresh/`). El controller `IssueTokenController` hace `switch(grant_type)` con 5 líneas de glue.

**Alternativa considerada:** un handler con dispatcher interno (I.1). Rechazada porque (a) viola "1 handler = 1 caso de uso" del skill `catalyst-handler-composer`, (b) testear un handler con switch interno es testear N casos de uso entrelazados.

### Decisión Purge — Retention service in-process (P.1)

**Elegida:** un servicio `TokenRetentionService` en `@aurora/modules/authentication/infrastructure/retention/`, decorado con `@Cron('0 3 * * *')` (daily 3am UTC) vía `@nestjs/schedule`. Ejecuta tres DELETEs:

```sql
DELETE FROM o_auth_access_token  WHERE expiresAt < NOW() - INTERVAL ':retention_days days'
DELETE FROM o_auth_refresh_token WHERE expiresAt < NOW() - INTERVAL ':retention_days days'
DELETE FROM o_auth_credential    WHERE createdAt < NOW() - INTERVAL ':retention_days days'
```

Cada uno con su env var (`OAUTH_ACCESS_TOKEN_RETENTION_DAYS=7`, `OAUTH_REFRESH_TOKEN_RETENTION_DAYS=7`, `OAUTH_CREDENTIAL_RETENTION_DAYS=90`).

**Alternativas consideradas:**

- Postgres declarative partitioning: O(1) drop pero operacional pesado, no idiomático catalyst.
- Cron externo (k8s CronJob, GitHub Action): desacopla del backend pero añade infra que mantener.
- Sin purge en MVP: rechazado por el riesgo de "ya lo haremos" que se cumple jamás.

**Trade-off:** si hay N instancias catalyst corriendo, todas ejecutarían el cron concurrentemente. Los DELETEs son idempotentes (no rompen) pero generan ruido en logs. Aceptable para Phase 2; si crece la flota se puede añadir un lock distribuido o mover a CronJob k8s en una proposal futura.

### Decisión adicional — Multitenant: NO en MVP

Catalyst hoy tiene `IamAccount.hasTenant: false` (verificado en `blueprint/iam/account.aurora.yaml`). El payload simplificado B.2 hace este punto irrelevante: ni el JWT ni el endpoint reciben/emiten `tenant_id`. Si en el futuro multitenant entra, será una modificación aditiva al `oauth-token-issuance` spec.

## Risks / Trade-offs

- **[Riesgo] Drift de comportamiento con el legacy (REDESIGN).** → Mitigación: tests E2E que repliquen casos del legacy ANTES de implementar; cada divergencia debe ser intencional y documentada.

- **[Riesgo] El `LocalProviderAdapter.validate()` hidrata cuenta via query GraphQL en cada request no cacheado (B.2).** → Mitigación: cache de 5 min idéntico al `AuroraHubConsumerAdapter`. Si latency se vuelve problema, revisitar con datos reales — la decisión es reversible.

- **[Riesgo] La clave privada se commitea sin encriptar por descuido.** → Mitigación: añadir `oauth-private.key` (sin extensión `.enc`) a `.gitignore` PROHIBIDO; SOPS marca el archivo encriptado con un header detectable. Pre-commit hook que verifique no se cuela una clave plain (queda como mejora opcional).

- **[Riesgo] El comando `catalyst keys` no encripta con SOPS automáticamente.** → Mitigación: documentar el paso manual en `backend/README.md` "Local Provider Setup". Proposal futura para el flag `--sops`.

- **[Riesgo] Sin lock distribuido, N instancias ejecutan el cron de retention en paralelo.** → Mitigación: los DELETEs son idempotentes; el ruido en logs es aceptable hasta crecer la flota.

- **[Riesgo] El env var `OAUTH_STRATEGY` (renombrada de `AUTH_STRATEGY` post-Phase 1) no está reflejada en el spec archivado.** → Mitigación: esta proposal incluye una `MODIFIED Requirement` en `backend-authentication` actualizando el nombre.

- **[Riesgo] Rate limit de 5/min puede bloquear tests automatizados que login muchas veces.** → Mitigación: env var permite subirlo en test environments. CI puede setear `THROTTLE_OAUTH_TOKEN_LIMIT=100`.

- **[Trade-off] Refresh token opaco vs JWT (E.2).** → Aceptado: simplicidad sobre stateless validation que no aplicaba.

- **[Trade-off] JWT payload mínimo (B.2).** → Aceptado: 1 query GraphQL por request no cacheado, a cambio de tokens pequeños e invalidación rápida de permisos.

- **[Trade-off] Cron in-process vs external CronJob (P.1).** → Aceptado: cero infra extra, operacional simple. Migrable después si crece.

## Migration Plan

Pasos en orden estricto (cada paso deja el repo en estado compilable y funcional):

1. **Crear `OAuthCredential` aggregate.** Añadir `blueprint/o-auth/credential.aurora.yaml`. Ejecutar `catalyst generate` para producir CRUD scaffold (`backend/src/@app/o-auth/credential/` + `backend/src/@api/o-auth/credential/`). Crear migration Sequelize para la tabla.

2. **Añadir dependencias npm:** `@nestjs/throttler`, `@nestjs/schedule`, `@nestjs/jwt`. Verificar compatibilidad con NestJS 11.

3. **Definir los 3 cross-BC ports** en `@aurora/modules/authentication/domain/ports/`: `ICredentialVerifier`, `IAccountLoader`, `IJwtSigner`. Cada port con su token DI co-localizado (skill `catalyst-cross-bounded-context-ports`).

4. **Implementar adapters cross-BC** en `@bridges/oauth/`:
   - `credential-verifier.adapter.ts` (consume `IamFindUserByUsernamePasswordService` — portar del legacy a catalyst en `@app/iam/user/application/find/`).
   - `account-loader.adapter.ts` (usa la query existente que también consume `AuroraHubConsumerAdapter`).
   - `jwt-signer.adapter.ts` (usa `@nestjs/jwt` `JwtService` configurado con `oauth-private.key`).

5. **Implementar `LocalProviderAdapter`** en `@aurora/modules/authentication/infrastructure/strategies/`. Inyecta los 3 ports. `getPassportOptions()` devuelve config con `secretOrKey` leído de `oauth-public.key`. `validate()` hidrata cuenta vía `IAccountLoader`.

6. **Extender el factory** `authentication-strategy.factory.ts` con segundo case `'local-provider'`. Actualizar `VALID_STRATEGIES`. Actualizar `AuthenticationModule` providers.

7. **Implementar handlers de issue-token** en `@app/oauth/issue-token/`:
   - `password/issue-token-password.handler.ts`: verifica credenciales, emite access+refresh+credential.
   - `refresh/issue-token-refresh.handler.ts`: valida refresh token, emite access+refresh nuevos+credential.

8. **Crear controller** `@api/oauth/controllers/issue-token.controller.ts` con `POST /api/oauth/token`, body `application/x-www-form-urlencoded`, dispatch por `grant_type`. Aplicar `@Throttle()`.

9. **Crear controller JWKS** `@api/oauth/controllers/jwks.controller.ts` con `GET /.well-known/jwks.json`. Lee `oauth-public.key`, devuelve estructura RFC 7517.

10. **Implementar `TokenRetentionService`** con `@Cron('0 3 * * *')`. Tres DELETEs configurables por env var.

11. **Cablear `OauthModule`** en `@api/oauth/oauth.module.ts` registrando controllers + servicios. Importar en `app.module.ts`.

12. **Generar y configurar keys.** Ejecutar `catalyst keys --out ./backend/.keys/`. Encriptar privada con SOPS. Commit. Actualizar `.env.example` con las nuevas variables.

13. **Documentar setup** en `backend/README.md` sección "Local Provider Setup".

14. **Tests:** unit per handler, integration del flujo password+refresh+credential persistido, E2E del endpoint con cliente HTTP real (form-urlencoded, Basic auth, error cases del RFC 6749 §5.2).

15. **Smoke manual:** `OAUTH_STRATEGY=local-provider pnpm back:dev`, `curl POST /api/oauth/token` con credenciales reales, verificar tokens válidos + JWKS sirve clave pública correcta.

**Rollback:** `git revert` del merge + drop de la tabla `o_auth_credential`. Las claves generadas se pueden conservar — no rompen nada.

## Open Questions

- ¿Conviene añadir un endpoint `/oauth/userinfo` (RFC 7662-style) que devuelva el account hidratado? El consumer ya tiene `iamMeAccount` query; añadir REST sería redundante. Decisión actual: NO.
- ¿`scope` se persiste en `OAuthAccessToken` y `OAuthCredential`? Hoy `OAuthAccessToken` tiene campo `name` pero no `scope` explícito. Si lo añadimos, ¿qué semántica? Pospuesta — el JWT B.2 no lleva scope, así que de momento no aplica.
- ¿`expires_in` en la response es absoluto (segundos hasta vencer) o relativo (segundos desde `iat`)? RFC 6749 dice relativo desde la emisión. Aplicar literal.
