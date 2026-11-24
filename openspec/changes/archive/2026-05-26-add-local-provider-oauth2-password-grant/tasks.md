## 1. Dependencias y setup

- [x] 1.1 Añadir `@nestjs/throttler`, `@nestjs/schedule`, `@nestjs/jwt` a `backend/package.json` (`pnpm --filter aurora-back add @nestjs/throttler @nestjs/schedule @nestjs/jwt`). Verificar compatibilidad con NestJS 11.
- [x] 1.2 Generar keypair RSA: `catalyst keys --out ./backend/.keys/` desde el root del repo. Produce `oauth-private.key` y `oauth-public.key`.
- [x] 1.3 **Revisado por decisión del usuario**: NO se usa SOPS. `backend/.gitignore` ya excluye `*.key` y `/.keys`, por lo que ambas claves quedan locales por deploy. Cada entorno genera su propia keypair. La pública se sirve vía JWKS HTTP en runtime; no necesita estar en git.
- [x] 1.4 **Consolidado en task 14.1 (README)**: el path `backend/.env*` está denegado por permisos del harness. Las env vars se documentan en `backend/README.md` con la sección "Local Provider Setup". El usuario mantiene el `.env` real manualmente.

## 2. OAuthCredential aggregate (Catalyst-generado)

- [x] 2.1 Crear `blueprint/o-auth/credential.aurora.yaml` con: `id` (uuid pk), `rowId` (bigint autoinc), `grantType` (enum: PASSWORD, REFRESH_TOKEN, AUTHORIZATION_CODE), `accountId` (relation many-to-one a IamAccount), `accessTokenId` (relation one-to-one a OAuthAccessToken, nullable), `refreshTokenId` (relation one-to-one a OAuthRefreshToken, nullable), `ipAddress` (varchar 45), `userAgent` (varchar 255, nullable), `createdAt`, `updatedAt`, `deletedAt`. Aplicar skill `catalyst-schema`.
- [x] 2.2 Ejecutar `catalyst generate` para generar `backend/src/@app/o-auth/credential/` (CRUD scaffold) y `backend/src/@api/o-auth/credential/` (REST + GraphQL). El CLI también cableó automáticamente `OAuthCredentialApiControllers` y `OAuthCredentialApiResolvers` en `@api/o-auth/o-auth.module.ts`, y actualizó el barrel `@app/o-auth/index.ts`.
- [x] 2.3 Cero `.origin` files generados — codegen limpio sin conflictos que reconciliar (es un módulo nuevo).
- [x] 2.4 **Revisado**: este proyecto NO usa migraciones Sequelize. Aurora usa `sequelize.sync({ alter: true })` triggered por env vars `DATABASE_SYNCHRONIZE=true` + `DATABASE_SYNCHRONIZE_ALTER=true` (`backend/src/@aurora/services/bootstrap.service.ts:11-19`). La tabla `o_auth_credential` se creará automáticamente en el siguiente boot con sync activado. Index hints (`accountId+createdAt`, `createdAt`) ya declarados en el YAML como `index: index`.

## 3. Cross-BC ports en `@aurora/modules/authentication/domain/ports/`

- [x] 3.1 Crear `credential-verifier.port.ts` con interfaz `ICredentialVerifier { verify(username: string, password: string): Promise<{ accountId: string } | null> }`.
- [x] 3.2 Crear `credential-verifier.token.ts` con `export const CREDENTIAL_VERIFIER = Symbol('CREDENTIAL_VERIFIER')`.
- [x] 3.3 Crear `account-loader.port.ts` con interfaz `IAccountLoader { loadById(accountId: string): Promise<AuthenticatedAccount | null> }` y tipo co-localizado `AuthenticatedAccount` (shape `iamMeAccount`: id, clientId, email, username, isActive, scopes, dApplicationCodes, dPermissions, dTenants, meta, roles[], tenants[], user, createdAt, updatedAt, deletedAt). Sub-tipos `AuthenticatedAccountRole`, `AuthenticatedAccountTenant`, `AuthenticatedAccountUser` también exportados.
- [x] 3.4 Crear `account-loader.token.ts` con `export const ACCOUNT_LOADER = Symbol('ACCOUNT_LOADER')`.
- [x] 3.5 Crear `jwt-signer.port.ts` con `IJwtSigner { signAccess(payload: { aci: string }): Promise<SignedToken>; signRefresh(): Promise<SignedToken> }` y tipo `SignedToken { token: string; expiresAt: Date }` co-localizado.
- [x] 3.6 Crear `jwt-signer.token.ts` con `export const JWT_SIGNER = Symbol('JWT_SIGNER')`.
- [x] 3.7 Actualizar `domain/ports/index.ts` re-exportando los 3 ports + 3 tokens nuevos (en orden alfabético: account-loader, authentication-strategy, credential-verifier, jwt-signer).

## 4. Servicio cross-BC en iam (port `IamFindUserByUsernamePassword`)

- [x] 4.1 Crear `backend/src/@app/iam/user/application/find/iam-find-user-by-username-password.service.ts`. Carga `IamUser` con association `account` filtrando por `username`, verifica `account.isActive` y `bcrypt.compareSync(password, user.password)`. Devuelve `IamUserModel` o `null`. Sin value-objects (catalyst no los usa); password es plain string en el modelo.
- [x] 4.2 **Revisado**: catalyst NO usa CQRS query bus (`rg "queryBus"` devuelve cero en `backend/src`). Los adapters de bridges inyectan services directamente. No se crean `.query.ts` ni `.query-handler.ts`.
- [x] 4.3 **Doble edit en ficheros `@aurora-catalyst-generated`**: (a) `@app/iam/user/index.ts` añade `IamFindUserByUsernamePasswordService` al import + export + array `IamUserServices`; (b) `@api/iam/iam.module.ts` añade `exports: [IamFindUserByUsernamePasswordService]` con comentario sobre la re-aplicación tras regen. Esto permite a `BridgesModule` (que importa `IamModule`) inyectar el servicio en el futuro `IamCredentialVerifierAdapter`.
- [x] 4.4 Unit test `iam-find-user-by-username-password.service.spec.ts` con 5 casos: golden path, user-no-existe, cuenta-inactiva, password-incorrecto, password-vacío. Todos pasan. Suite total: 30 tests verde (era 25 antes de Phase 2).
- [x] 4.5 **No planeada — emergente**: añadida dependencia npm `bcrypt` + `@types/bcrypt` a `backend/package.json`. Estaba presente transitivamente vía `@aurorajs.dev/core-back` (en .pnpm store) pero no como dep directa, lo que hacía que ts-jest no resolviera los tipos en compilación.

## 5. Cross-BC adapters en `@bridges/iam/...` (path corregido: supplier-prefixed per skill)

- [x] 5.1 Crear `backend/src/@bridges/iam/user/adapters/iam-credential-verifier.adapter.ts` (`IamCredentialVerifierAdapter`) que implementa `ICredentialVerifier`. Inyecta `IamFindUserByUsernamePasswordService` directamente (NO query bus — catalyst no lo usa). Traduce `IamUserModel → { accountId }` o `null → null`.
- [x] 5.2 Crear `backend/src/@bridges/iam/account/adapters/iam-account-loader.adapter.ts` (`IamAccountLoaderAdapter`) que implementa `IAccountLoader`. Inyecta `IamFindAccountService` (NO `consolidatePermissions` — los campos `dPermissions`, `dApplicationCodes`, `dTenants` están DENORMALIZADOS en `IamAccount` per `blueprint/iam/account.aurora.yaml:62-90`). Mapea a `AuthenticatedAccount` shape (incluye serialización de Date → ISO string para fechas).
- [x] 5.3 Registrar todo en `BridgesModule` (ya `@Global()`):
   - Imports: `IamModule` (provee los services del @app/iam que los adapters consumen), `OAuthModule` (ya estaba).
   - Providers: ambos adapters como clases (`IamCredentialVerifierAdapter`, `IamAccountLoaderAdapter`) + dos bridge providers (`credentialVerifierBridge`, `accountLoaderBridge`) en archivos separados siguiendo el patrón existente `iam-client-reader.bridge.ts` (`useExisting`).
   - Exports: `CREDENTIAL_VERIFIER` y `ACCOUNT_LOADER` añadidos.
- [x] 5.4 **Emergente — IamModule exports**: añadido `IamFindAccountService` al `exports: [...]` de `@api/iam/iam.module.ts` (junto a `IamFindUserByUsernamePasswordService` ya añadido en Group 4). Sin este export, BridgesModule no puede inyectar el service en el adapter.

## 6. JwtSigner adapter (local, no cross-BC)

- [x] 6.1 Crear `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts` (`JwtSignerAdapter`) que implementa `IJwtSigner`. Lee `OAUTH_PRIVATE_KEY_PATH` y carga el PEM en boot vía `readFileSync` (no en cada firma — fail-fast si la clave falta). TTLs configurables: `JWT_ACCESS_TTL_SECONDS` (default 3600), `JWT_REFRESH_TTL_SECONDS` (default 2592000).
- [x] 6.2 `signAccess({ aci })` instancia `JwtService` con `{ privateKey, signOptions: { algorithm: 'RS256', issuer: 'Aurora Catalyst' } }` y firma `{ aci }` con `expiresIn` para que `jsonwebtoken` añada `iat` y `exp` automáticamente. Devuelve `{ token, expiresAt }`.
- [x] 6.3 `signRefresh()` genera `randomBytes(48).toString('base64url')` → 64 chars URL-safe sin padding. No firmado (opaco). `expiresAt = now + JWT_REFRESH_TTL_SECONDS * 1000`.
- [x] 6.4 Unit test `jwt-signer.adapter.spec.ts` con 6 casos: claims del access JWT (`{aci, iss, iat, exp}` exactamente, ningún otro), header `alg: 'RS256'` + `typ: 'JWT'`, `exp - iat === JWT_ACCESS_TTL_SECONDS`, refresh = 64 chars URL-safe (regex `^[A-Za-z0-9_-]+$`), refresh tokens consecutivos son distintos, `expiresAt` del refresh respeta TTL. Test usa `JwtService` (ya dep directa via `@nestjs/jwt`) como verifier — NO requiere jsonwebtoken como dep directa.

## 7. LocalProviderAdapter

- [x] 7.1 Crear `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.ts` (path final dentro del subfolder `local-provider/` junto a `jwt-signer.adapter.ts` — mantiene la implementación local-provider agrupada). Inyecta `ConfigService`, `CACHE_MANAGER`, y `IAccountLoader` vía `@Inject(ACCOUNT_LOADER)`.
- [x] 7.2 `getPassportOptions(): StrategyOptionsWithRequest` lee `OAUTH_PUBLIC_KEY_PATH` (default `./backend/.keys/oauth-public.key`) en el constructor (fail-fast con `readFileSync`), devuelve options con `secretOrKey: <PEM>`, `algorithms: ['RS256']`, `issuer: 'Aurora Catalyst'`, `jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken()`, `passReqToCallback: true`. La verificación de `iss` la hace passport-jwt automáticamente — un token con otro issuer falla la verificación de firma, no llega a `validate()`.
- [x] 7.3 `validate(req, payload)` reads `payload.aci` (rechaza si no es string), busca cache `jwt-account:${accountId}` (5 min TTL, mismo patrón que `AuroraHubConsumerAdapter`), miss → `IAccountLoader.loadById(accountId)`, cachea. Si `loadById` devuelve `null` (account borrado/deshabilitado entre emisión del token y este request) lanza `UnauthorizedException` con el mismo body 401 canónico que el guard.

## 8. Factory actualizado

- [x] 8.1 Editado `authentication-strategy.factory.ts`: añadido `'local-provider'` a `VALID_STRATEGIES`, segundo `if requested === 'local-provider'` antes del throw, `LocalProviderAdapter` añadido al `inject` array. Factory ahora resuelve entre dos adapters.
- [x] 8.2 Editado `authentication.module.ts`: `LocalProviderAdapter` y `JwtSignerAdapter` registrados como providers, binding `jwtSignerProvider = { provide: JWT_SIGNER, useExisting: JwtSignerAdapter }`, `JWT_SIGNER` añadido a exports para que consumers (los Issue Token handlers de Group 9) puedan inyectar `@Inject(JWT_SIGNER)`. **NO se importa `BridgesModule` explícitamente**: BridgesModule es `@Global()` (verificado en Phase 1), así que `ACCOUNT_LOADER` está disponible cross-module sin import explícito.

## 9. Handlers `issue-token` separados por grant type

- [x] 9.1 Crear `backend/src/@app/oauth/issue-token/application/password/issue-token-password.handler.ts`. Inyecta `@Inject(CREDENTIAL_VERIFIER)`, `@Inject(JWT_SIGNER)`, `@Inject(ACCOUNT_LOADER)`, más services concretos (`OAuthFindClientByIdService`, `OAuthCreateAccessTokenService`, `OAuthCreateRefreshTokenService`, `OAuthCreateCredentialService`). NO usa command bus (catalyst no lo tiene).
- [x] 9.2 Lógica password grant implementada: (1) `tryFindClient` envuelve `OAuthFindClientByIdService.main` y traduce `NotFoundException → null`; secret comparado con `timingSafeEqual` constant-time. (2) `credentialVerifier.verify` → `accountId | null`. (3) `accountLoader.loadById` confirma que el account sigue existiendo. (4) `jwtSigner.signAccess` + `signRefresh`. (5) 3 INSERTs sequential (sin transacción, retention job limpia orphans). (6) Response shape RFC 6749 §5.1.
- [x] 9.3 Crear `backend/src/@app/oauth/issue-token/application/refresh/issue-token-refresh.handler.ts`. Inyecta `JWT_SIGNER`, `ACCOUNT_LOADER`, `OAuthFindClientByIdService`, **`OAuthSequelizeRefreshTokenRepository` y `OAuthSequelizeAccessTokenRepository` directamente** (porque las YAMLs tienen `excludedOperations: [update]`, no hay services para `isRevoked: true`).
- [x] 9.4 Lógica refresh grant implementada: (1) verificación de cliente igual al password handler. (2) `repository.findOne({where: {token}})` por el refresh token plaintext. (3) Tres validaciones colapsando a `invalid_grant`: no existe, revocado, expirado. (4) `accessTokenRepo.findByPk` para obtener `accountId`. (5) `accountLoader.loadById` para confirmar el account. (6) **Rotación single-use** (RFC 6819 §5.2.2.3): `repository.update({isRevoked: true})` para AMBOS tokens viejos ANTES de emitir nuevos. (7) Nuevo par + nuevo Credential row con `grantType=REFRESH_TOKEN`.
- [x] 9.5 **Dos excepciones** creadas en `@app/oauth/issue-token/domain/errors/`: `InvalidClientError extends UnauthorizedException` (HTTP 401, body `{ error: 'invalid_client' }`) y `InvalidGrantError extends BadRequestException` (HTTP 400, body `{ error: 'invalid_grant' }`). RFC 6749 §5.2 distingue ambos códigos. Heredan de HttpException — NestJS produce el status correcto sin filter custom. Body puede incluir `statusCode` extra de NestJS — verificar en e2e con `toMatchObject` no `toEqual`.
- [x] 9.6 Unit tests: 8 casos password handler (golden, truncate userAgent, invalid_client por client no encontrado, invalid_client por secret mismatch, invalid_grant por verify null, invalid_grant por accountLoader null), 6 casos refresh handler (golden rotation, invalid_client, refresh-no-existe, refresh-revocado, refresh-expirado, access-row-missing, account-deleted). **14 oauth tests + 36 previos = 50 tests verde.**
- [x] 9.7 **Emergente — barrel `@app/oauth/index.ts`** con `OauthHandlers` array para wiring en Group 10. Re-exporta errors, handlers, types.

## 10. Controllers REST

- [x] 10.1 Crear `backend/src/@api/oauth/oauth.module.ts` (`OauthModule`) que importa `OAuthModule` (para los services + repositorios) y `AuthenticationModule` (para `JWT_SIGNER`); registra `IssueTokenController` y `JwksController` como controllers, `...OauthHandlers` como providers. `ThrottlerModule.forRoot([{ name: 'default', limit: 100, ttl: 60_000 }])` configurado dentro del módulo (no global) — el guard solo se activa donde se aplica explícitamente.
- [x] 10.2 Crear `IssueTokenController` (`@Controller('oauth')`). `@Post('token')` con `Content-Type` strict-check (`includes 'application/x-www-form-urlencoded'`) — si no, `throw UnsupportedMediaTypeException()` (HTTP 415). Headers `Cache-Control: no-store` + `Pragma: no-cache` per RFC 6749 §5.1.
- [x] 10.3 `parseBasicAuth(authorization)` helper: valida prefijo `Basic `, decodifica base64, splita en `clientId:clientSecret` por la PRIMERA `:` (secret puede contener `:`). Cualquier fallo → `null` → `throw new InvalidClientError()` (HTTP 401).
- [x] 10.4 Dispatch por `body.grant_type`: `'password'` → `passwordHandler.main(...)`, `'refresh_token'` → `refreshHandler.main(...)`, otro → `throw new UnsupportedGrantTypeError()` (HTTP 400, body `{ error: 'unsupported_grant_type' }`).
- [x] 10.5 `@UseGuards(ThrottlerGuard)` + `@Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })` con los valores leídos de `process.env.THROTTLE_OAUTH_TOKEN_LIMIT` y `THROTTLE_OAUTH_TOKEN_TTL_MS` al cargar el módulo (defaults 5 y 60_000).
- [x] 10.6 Crear `JwksController` (`@Controller()` sin prefix). `@Get('.well-known/jwks.json')` carga `OAUTH_PUBLIC_KEY_PATH` en el constructor, convierte PEM→JWK con `createPublicKey(...).export({ format: 'jwk' })`, calcula `kid` como `sha256(PEM).substring(0, 16)` para detectar rotación, devuelve `{ keys: [{ kty: 'RSA', alg: 'RS256', use: 'sig', kid, n, e }] }`.
- [x] 10.7 `main.ts` actualizado: `exclude: ['graphql', '.well-known/jwks.json']` — el endpoint JWKS se sirve sin el prefix `/api`.
- [x] 10.8 **Emergente — OAuthModule.exports extendido** con 5 entradas más: `OAuthCreateAccessTokenService`, `OAuthCreateRefreshTokenService`, `OAuthCreateCredentialService`, `OAuthSequelizeAccessTokenRepository`, `OAuthSequelizeRefreshTokenRepository`. Sin estos exports, OauthModule no puede inyectar lo necesario en los handlers. Documentado como "manually maintained, re-add after regen".
- [x] 10.9 `OauthModule` añadido a `app.module.ts` después de `OAuthModule` (los dos módulos coexisten — `OAuthModule` hyphen sirve CRUD de aggregates, `OauthModule` sin hyphen sirve flow de tokens).

## 11. Token retention service

- [x] 11.1 Crear `backend/src/@aurora/modules/authentication/infrastructure/retention/token-retention.service.ts` (`TokenRetentionService`) con `@Cron('0 3 * * *', { name: 'token-retention', timeZone: 'UTC' })` aplicado al método `purge()`.
- [x] 11.2 Inyecta `OAuthSequelizeAccessTokenRepository`, `OAuthSequelizeRefreshTokenRepository`, `OAuthSequelizeCredentialRepository` (los tres exportados de `OAuthModule` desde Group 10) más `ConfigService` para leer las env vars de retention en el constructor.
- [x] 11.3 `purge()` calcula 3 cutoffs (`now - retentionDays * DAY_MS`) y dispara 3 `repository.destroy({ where: { ...: { [Op.lt]: cutoff } }, force: true })` en secuencia. Tokens usan `expiresAt`; Credential usa `createdAt`. `force: true` por defensa en profundidad si algún model habilita `paranoid` en el futuro. Devuelve `{ access, refresh, credential }` counts + log via `NestJS Logger`.
- [x] 11.4 `TokenRetentionService` registrado en `OauthModule.providers` (REVISADO post-Group 14.4: estaba inicialmente en `AuthenticationModule`, pero importar `OAuthModule` desde `AuthenticationModule` creó ciclo via `@aurora/decorators` → guards barrel → authentication.module → OAuthModule → controllers → `@aurora/decorators`. Boot fallaba con `TypeError: (0, decorators_1.Auth) is not a function`. AuthenticationModule vuelve a ser leaf module. La file location del service se mantiene en `@aurora/modules/authentication/infrastructure/retention/` por organización conceptual, solo cambia su registración).
- [x] 11.5 `ScheduleModule.forRoot()` registrado en `OauthModule.imports` (movido desde `AuthenticationModule` por la misma razón circular dependency).
- [x] 11.6 Unit test `token-retention.service.spec.ts` con 3 casos: defaults (7d/7d/90d) — verifica que destroy se llama con cutoff en ventana [-7d±5ms]; custom env vars (30/60/365) — verifica que los cutoffs respetan los valores; columnas correctas — `expiresAt` para tokens, `createdAt` para credential. **3 tests verdes. Suite total: 53 tests verdes (era 50 antes de Group 11).**

## 12. Rate limiting setup

- [x] 12.1 **Adelantado en Group 10.1**: `ThrottlerModule.forRoot([{ name: 'default', limit: 100, ttl: 60_000 }])` está dentro de `OauthModule` (NO en CoreModule global). El default `100/min` es un fallback amplio que solo aplica donde el guard se monta.
- [x] 12.2 **Adelantado en Group 10.5**: `ThrottlerGuard` se monta SOLO en `IssueTokenController` via `@UseGuards(ThrottlerGuard)` aplicado al método `issueToken`. No hay `APP_GUARD` registrado → resto de endpoints NO throttled. `@SkipThrottle()` no necesario en ningún sitio.

## 13. Wiring final

- [x] 13.1 **Adelantado en Group 10.9**: `OauthModule` importado en `app.module.ts` después de `OAuthModule`.
- [x] 13.2 Orden final verificado: `CoreModule → AuthenticationModule → BridgesModule → IamModule → AuthorizationCodeModule → LibraryModule → OAuthModule → OauthModule`. AuthenticationModule antes que BridgesModule (provee los tokens que BridgesModule mapea); OAuthModule antes que OauthModule (OauthModule lo importa explícitamente vía `imports`, así que el orden del array es semántico, no funcional).
- [x] 13.3 Smoke build: `pnpm exec eslint` sobre TODOS los ficheros tocados por Phase 2 verde. Tests: **53 verde en 8 suites.** Build no se ejecuta per CLAUDE.md "Never build after changes".

## 14. Documentación

- [x] 14.1 `backend/README.md` reescrito (era 1 línea, ahora doc completa) con: tabla de strategies, comando `catalyst keys` como prerrequisito de TODO deploy (opción A confirmada por el usuario, no SOPS), todas las env vars con defaults y rationale, ejemplo curl password grant + verify + refresh, escenario consumer-instance contra esta HUB, tabla de error responses RFC 6749 §5.2, comandos estándar. **No menciona SOPS** porque el usuario eligió "no SOPS, gitignored".
- [x] 14.2 Comentario header en `authentication-strategy.factory.ts` documentando los 4 pasos para añadir una nueva strategy (referencia explícita a Phase 3 OIDC). Incluye recordatorio sobre `catalyst-cross-bounded-context-ports` cuando el adapter nuevo necesite servicios de otros BCs.
- [x] 14.3 **Emergente — hardening credential.aurora.yaml (fase 1)**: `excludedOperations` solo controla metadata/OpenAPI, NO la generación de ficheros (verificado contra access-token/refresh-token YAMLs). Sin `excludedFiles`, el codegen original de Group 2 generó endpoints REST/GraphQL para `update-credential-by-id` (write a un audit log — viola write-once invariant) y `get-raw-credentials` (bypass de field-schema sanitization). Añadido `getRaw` a excludedOperations y 12 entradas en `excludedFiles` cubriendo controllers + resolvers + handlers + services de ambas operaciones. Regenerado con `catalyst generate back module -n o-auth/credential -f`. Verificado: ficheros borrados quedan borrados, `o-auth.module.ts` mantiene mis +5 exports de Group 10 (`diff` empty), 53 tests verdes.
- [x] 14.4 **Emergente — hardening credential.aurora.yaml (fase 2, por observación del usuario)**: Después de 14.3 quedaban accesibles los endpoints `POST /api/o-auth/credential/create` y `DELETE /api/o-auth/credential/{id}` (más batch). Para un audit log, ambos son superficie de tampering: cualquiera con permission inyecta filas falsas o borra registros. Añadido `delete` a `excludedOperations` + 11 entradas más a `excludedFiles`: create controller/resolver/handler **(KEEP service.ts — consumida internamente por `IssueTokenPasswordHandler` y `IssueTokenRefreshHandler` via `@Inject`)**, delete-by-id y delete-batch al completo (controller, resolver, handler, service — la retention job usa `repo.destroy()` sin pasar por el service). Borrados 11 ficheros, regenerado, eliminado `index.origin.ts` (idéntico al barrel). **Surface final REST/GraphQL: solo `find`, `find-by-id`, `get`, `paginate` (read-only).** 53 tests verde. Confirmado que mi código sigue usando `OAuthCreateCredentialService` correctamente. **Limitación del CLI de Catalyst (no resuelta)**: el `.graphql` file declara mutations sin resolvers correspondientes — mismo bug que access-token ya tenía. No bloquea boot ni tests, pero es deuda upstream del CLI.

## 15. Tests E2E (cuando arregle config jest-e2e)

- [ ] 15.1 (Opcional, depende de fix de moduleNameMapper en jest-e2e.json) E2E test: arrancar con `OAUTH_STRATEGY=local-provider`, hacer `POST /api/oauth/token` con `grant_type=password`, verificar 200 + shape del response.
- [ ] 15.2 E2E test: refresh con el `refresh_token` recibido → 200 + nuevos tokens, viejos marcados como revoked.
- [ ] 15.3 E2E test: `GET /.well-known/jwks.json` → 200 + shape RFC 7517.
- [ ] 15.4 E2E test: 6 requests rápidos al mismo endpoint → la 6ª devuelve 429.

## 16. Smoke manual end-to-end

- [ ] 16.1 Arrancar `OAUTH_STRATEGY=local-provider APP_PORT=9080 pnpm back:dev`. App arranca sin errores.
- [ ] 16.2 `curl -X POST http://localhost:9080/api/oauth/token -u "<client_id>:<client_secret>" -d "grant_type=password&username=<user>&password=<pass>"`. Devuelve 200 con `access_token` (JWT decodable a `{aci, iss: 'Aurora Catalyst', iat, exp}`), `refresh_token` (64 chars URL-safe).
- [ ] 16.3 `curl http://localhost:9080/api/auth/verify -H "Authorization: Bearer <access_token>"` devuelve 200 con `req.user` hidratado (efectivo: el `LocalProviderAdapter` validó la firma + cargó cuenta vía port).
- [ ] 16.4 `curl http://localhost:9080/.well-known/jwks.json` devuelve JWK con `kty=RSA, alg=RS256`.
- [ ] 16.5 `curl -X POST .../oauth/token -d "grant_type=refresh_token&refresh_token=<token>"` con Basic auth devuelve nuevo par; el refresh anterior queda revocado (segundo intento con el mismo → 400 `invalid_grant`).
- [ ] 16.6 `curl -X POST .../oauth/token -d "grant_type=password&username=carlos&password=WRONG"` 6 veces seguidas → la 6ª devuelve 429.
- [ ] 16.7 Levantar SEGUNDA instancia catalyst con `OAUTH_STRATEGY=aurora-hub OAUTH_HUB_SERVER_URL=http://localhost:9080 APP_PORT=9081 pnpm back:dev`. Probar request con Bearer emitido por la PRIMERA instancia → 200. Esto demuestra que catalyst puede actuar como HUB de pleno derecho.
