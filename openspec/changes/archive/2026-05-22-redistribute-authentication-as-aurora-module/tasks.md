## 1. Estructura del nuevo módulo

- [x] 1.1 Crear `backend/src/@aurora/modules/authentication/` con subcarpetas `domain/ports/`, `infrastructure/strategies/`, `infrastructure/guards/`, `infrastructure/factory/`
- [x] 1.2 Crear `domain/ports/authentication-strategy.port.ts` con la interfaz `IAuthenticationStrategy` (`getPassportOptions()`, `validate(req, payload)`)
- [x] 1.3 Crear `domain/ports/authentication-strategy.token.ts` exportando `AUTHENTICATION_STRATEGY = Symbol('AUTHENTICATION_STRATEGY')`
- [x] 1.4 Crear `domain/ports/index.ts` re-exportando port y token

## 2. Adapter aurora-hub-consumer

- [x] 2.1 Crear `infrastructure/strategies/aurora-hub-consumer.adapter.ts` copiando la lógica de `@app/authorization-code/jwt.strategy.ts`
- [x] 2.2 Refactorizar el adapter para implementar `IAuthenticationStrategy`: separar `getPassportOptions()` (devuelve las options de `super()` del original) y `validate(req, payload)` (devuelve el account hidratado)
- [x] 2.3 Mantener cache-key `jwt-account:${accountId}` con TTL de 300_000 ms vía `CACHE_MANAGER`
- [x] 2.4 Mantener configuración JWKS: `${OAUTH_HUB_SERVER_URL}/.well-known/jwks.json`, cache 600_000 ms, rate limit 5/min, `algorithms: ['RS256']`, `issuer: 'Aurora OAuth'`

## 3. Passport strategy delegadora

- [x] 3.1 Crear `infrastructure/strategies/jwt-passport.strategy.ts` con `JwtPassportStrategy extends PassportStrategy(Strategy, 'jwt')`
- [x] 3.2 Inyectar `@Inject(AUTHENTICATION_STRATEGY) strategy: IAuthenticationStrategy` en el constructor y llamar `super(strategy.getPassportOptions())`
- [x] 3.3 Implementar `validate(req, payload)` delegando en `this.strategy.validate(req, payload)`

## 4. Factory de selección runtime

- [x] 4.1 Crear `infrastructure/factory/authentication-strategy.factory.ts` que lee `process.env.AUTH_STRATEGY` (default `'aurora-hub'`)
- [x] 4.2 Mapear `'aurora-hub'` → `AuroraHubConsumerAdapter`; cualquier otro valor → throw con mensaje que enumera valores válidos
- [x] 4.3 Exportar el factory como `useFactory` provider que devuelve la instancia bajo el token `AUTHENTICATION_STRATEGY`

## 5. Migración de los guards

- [x] 5.1 Crear `infrastructure/guards/authentication-jwt.guard.ts` con el contenido literal del archivo actual `@app/authorization-code/guards/authentication-jwt.guard.ts`
- [x] 5.2 Crear `infrastructure/guards/authorization-permissions.guard.ts` con el contenido literal del archivo actual `@app/authorization-code/guards/authorization-permissions.guard.ts`
- [x] 5.3 Crear `infrastructure/guards/index.ts` re-exportando ambos guards

## 6. Módulo NestJS + barrel

- [x] 6.1 Crear `authentication.module.ts` que registra `PassportModule.register({ defaultStrategy: 'jwt' })`, el factory provider del adapter, `JwtPassportStrategy`, ambos guards, y los exporta
- [x] 6.2 Importar `CacheModule` en el módulo (lo necesita el adapter para `jwt-account:` cache) — N/A: `CacheModule.register({ isGlobal: true, ttl: 0 })` ya está registrado en `@aurora/shared.module.ts:19` como global, por lo que `CACHE_MANAGER` se inyecta sin necesidad de re-importar `CacheModule` en `AuthenticationModule`.
- [x] 6.3 Crear `index.ts` (barrel) re-exportando: `AuthenticationModule`, `AuthenticationJwtGuard`, `AuthorizationPermissionsGuard`, `IAuthenticationStrategy`, `AUTHENTICATION_STRATEGY`

## 7. Actualizar el composite Auth() y los consumidores

- [x] 7.1 Editar `backend/src/@aurora/decorators/auth.decorator.ts` para importar los guards desde `@aurora/modules/authentication` en lugar de `@app/authorization-code`
- [x] 7.2 Verificar con `grep -r "@app/authorization-code" backend/src/` y actualizar cada import encontrado a la nueva ruta. Esperado: cero resultados al terminar. **Encontrado consumidor adicional: `@api/authorization-code/authorization-code.module.ts` importaba `JwtStrategy`. Se elimina ese import y la provisión (la passport strategy ahora la provee `AuthenticationModule`); el controller `AuthController` se mantiene intacto.**
- [x] 7.3 Importar `AuthenticationModule` en `backend/src/app.module.ts` y retirar la importación anterior del módulo borrado — `AuthenticationModule` añadido justo después de `CoreModule`; `AuthorizationCodeModule` (el del `@api/`, que aloja `AuthController`) se mantiene.

## 8. Eliminación del módulo legacy

- [x] 8.1 Confirmar `grep -r "@app/authorization-code" backend/src/` devuelve cero
- [x] 8.2 Borrar `backend/src/@app/authorization-code/` completo (5 ficheros)

## 9. Configuración de entorno

- [x] 9.1 Añadir `AUTH_STRATEGY=aurora-hub` a `backend/.env.example` junto al `OAUTH_HUB_SERVER_URL` ya existente — **bloqueado por permisos**: el directorio `backend/.env*` está en la lista de denegación del harness. El default se documenta en `infrastructure/factory/authentication-strategy.factory.ts` (constantes `DEFAULT_STRATEGY` y `VALID_STRATEGIES` con comentario). Recomendación: el usuario añade manualmente `AUTH_STRATEGY=aurora-hub` al `.env.example` cuando exista, o al README backend.
- [x] 9.2 NO modificar `backend/.env` real ni los `.env` de despliegues; el default `aurora-hub` cubre el caso de variable ausente

## 10. Verificación end-to-end

- [x] 10.1 `pnpm back:lint` verde (en los ficheros tocados por este cambio; el repo tiene 57 errores pre-existentes en `logger.service.ts`, `main.ts`, `repl.ts`, `test/mocks/*` no relacionados con esta refactor)
- [x] 10.2 `pnpm back:test` verde — 3 test suites, 25 tests pasados
- [ ] 10.3 `pnpm back:test:e2e` verde — **pre-existing failure**: `backend/test/jest-e2e.json` no tiene `moduleNameMapper` para los path aliases (`@api/*`, `@aurora/*`, `@app/*`, `@bridges/*`). Los imports que ya existían antes del cambio (`@api/iam/iam.module`, `@api/library/library.module`, `@api/o-auth/o-auth.module`) fallan por la misma razón. Fix queda fuera del alcance de esta proposal.
- [ ] 10.4 Smoke manual: arrancar `pnpm back:dev`, autenticar contra el HUB legacy con un token real, verificar que un endpoint `@Auth`-protegido responde 200 — **pendiente del usuario** (no se dispone de token válido del HUB legacy en esta sesión).
- [x] 10.5 Smoke ejecutado: `curl -H "Authorization: Bearer not-a-real-token" http://localhost:9080/api/auth/verify` devolvió `HTTP 401` con body `{"statusCode":401,"message":"OAuthAccessToken not allowed"}`. Coincide carácter a carácter con la cláusula del spec.
- [x] 10.6 Smoke ejecutado: `APP_PORT=9099 AUTH_STRATEGY=does-not-exist pnpm --filter aurora-back start` falló en bootstrap con `[ExceptionHandler] Invalid AUTH_STRATEGY="does-not-exist". Valid values: aurora-hub.` y exit code 1, antes de abrir puerto.
