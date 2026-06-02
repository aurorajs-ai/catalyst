<!-- TDD activo (Complex + lógica hand-written). Runner unit: `pnpm --filter aurora-back test` (scoped al fichero/patrón). e2e: `pnpm --filter aurora-back test:e2e`. Red → green → refactor: el test que falla va ANTES de su implementación. -->

## 1. Resolución del modo de autenticación (runtime)

- [x] 1.1 Test que falla: resolver de modo — default `none` (env ausente/vacío), acepta `none | aurora-hub | local-provider`, valor inválido lanza error enumerando los tres válidos.
- [x] 1.2 Implementar el resolver de modo en runtime, memoizado (lee `OAUTH_STRATEGY` vía `ConfigService`/`process.env` en request/instantiation time, NO en module-eval). Verde.

## 2. Cuenta anónima (dominio)

- [x] 2.1 Test que falla: `createAnonymousAccount()` devuelve la forma completa de `AuthenticatedAccount` con `dPermissions.all = []` y una instancia fresca por llamada.
- [x] 2.2 Implementar `domain/anonymous-account.ts` (factory). Verde.

## 3. Compuerta en `AuthenticationJwtGuard`

- [x] 3.1 Test que falla (contexto dual REST + GraphQL con `ExecutionContext` fake): modo `none` → `canActivate` devuelve `true` e inyecta la cuenta anónima en `request.user`; modo `local-provider` → delega en `super.canActivate` (passport). Nota: por la limitación ts-jest con clases `@Auth`-decoradas, testear el guard directo, no vía controller.
- [x] 3.2 Implementar el cortocircuito `none` en `canActivate` (sin tocar `handleRequest` ni `AuthorizationPermissionsGuard`). Verde.

## 4. Factory y adaptadores mode-aware (dormidos en `none`)

- [x] 4.1 Test que falla: `useFactory` del factory con modo `none` → devuelve una estrategia `none` dormida con `getPassportOptions()` dummy válido; `JwtSignerAdapter.signAccess`/`signRefresh` lanzan error claro ("token issuance disabled while OAUTH_STRATEGY=none") en `none`; `JwtSignerAdapter` y `LocalProviderAdapter` NO hacen `readFileSync` en `none`.
- [x] 4.2 Implementar: rama `none` en `authentication-strategy.factory.ts` (estrategia dormida, `validate` nunca invocado); `JwtSignerAdapter` y `LocalProviderAdapter` resuelven el modo en su constructor (vía `ConfigService`) y saltan `readFileSync` en `none`; `JwtSignerAdapter` lanza en `signAccess`/`signRefresh` en `none` (es el propio signer deshabilitado, sin provider separado). Verde.

## 5. Integración del módulo (estructura sin cambios)

- [x] 5.1 Test que falla (`TestingModule`): con `OAUTH_STRATEGY=none` el módulo compila SIN llaves presentes y `JWT_SIGNER` resuelve a `JwtSignerAdapter` dormido; con `aurora-hub`/`local-provider` el pipeline y `JWT_SIGNER` funcionan igual que hoy. Sin tocar import sites ni `imports:` (HR-MODGRAPH-001 + HR-PORTS-001 COMPLY). Verde tras grupo 4.

## 6. Aviso de boot

- [x] 6.1 Test que falla: cuando el modo resuelve a `none`, se emite un aviso prominente que nombra `OAUTH_STRATEGY=none` y el acceso anónimo.
- [x] 6.2 Implementar el aviso prominente en boot para modo `none`. Verde.

## 7. e2e: arranque limpio sin llaves

- [x] 7.1 Test e2e que falla: la app arranca con `OAUTH_STRATEGY=none` y SIN `.keys/`; un endpoint sin permisos responde 200, un endpoint `@Auth('x')` responde 403. Verde tras 1–6.

## 8. Config y documentación

- [x] 8.1 Documentar el valor `none` y el nuevo default en `.env.example` y README (marcar el cambio **BREAKING** del default). (`.env` protegido por permisos de sistema — actualizar manualmente.)
- [x] 8.2 Documentar el arranque limpio / bootstrap (cómo pasar de `none` a un proveedor real) en README.md.

## 9. Verificación (contexto fresco — NO el implementador)

- [x] 9.1 Ejecutar `judgment-day` (review dual a ciegas → fix de hallazgos confirmados → re-juzgar) sobre el diff completo. Juzgar CALIDAD de los tests: cada test debe fallar si se rompe la lógica que cubre (no tautológico). Gate previo a `/opsx:archive`. → APROBADO: 0 CRITICAL, seguridad/HR/spec OK; fixes R1 (lint, doble-cast→`id:'anonymous'`, README, test discriminante) y R2 (4 lint en tests) aplicados y verificados (eslint exit 0, 45 unit + 3 e2e en verde).
