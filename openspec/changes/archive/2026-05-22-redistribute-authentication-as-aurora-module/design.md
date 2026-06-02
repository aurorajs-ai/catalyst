## Context

`backend/src/@app/authorization-code/` aloja hoy la `JwtStrategy` de Passport (117 LOC) y dos guards genéricos: `AuthenticationJwtGuard` y `AuthorizationPermissionsGuard`. El composite decorator `Auth()` vive en `backend/src/@aurora/decorators/auth.decorator.ts:1-3` e importa los guards desde `@app/authorization-code`.

El módulo `@app/authorization-code/` NO tiene relación con el aggregate OAuth2 `@app/o-auth/authorization-code/` que SÍ implementa el authorization-code grant. Comparten nombre pero NO propósito. Esta colisión semántica es una de las dos motivaciones del cambio; la otra es la **inversión de capas** que introduce el import desde `@aurora/` hacia `@app/`.

El comportamiento actual del validador es:

1. Descarga el JWKS público desde `${OAUTH_HUB_SERVER_URL}/.well-known/jwks.json` (con cache de 10 min).
2. Verifica la firma RS256 contra la clave pública.
3. Llama al GraphQL del HUB (`POST ${OAUTH_HUB_SERVER_URL}/graphql` con query `iamMeAccount`) para hidratar el account, las roles, los tenants, etc.
4. Cachea el account hidratado por 5 min en cache-manager.

Catalyst está planeado para crecer hasta sustituir al aurora legacy como provider. La siguiente fase añadirá un adaptador `local-provider` que emite tokens propios (OAuth2 Password Grant). Una fase posterior añadirá adaptadores OIDC externos (Keycloak/Auth0/Azure). El diseño actual no soporta múltiples estrategias sin reescritura.

## Goals / Non-Goals

**Goals:**

- Eliminar la inversión de capas `@aurora/ → @app/` que existe en `auth.decorator.ts`.
- Renombrar el módulo a algo que refleje su propósito real (`authentication`, no `authorization-code`).
- Introducir el puerto y el factory de selección runtime que la fase 2 va a necesitar.
- Cero cambio de comportamiento end-to-end: el sistema sigue validando contra el HUB legacy igual que hoy.
- Dejar la puerta abierta para subir el módulo a `@aurorajs.dev/core-back` cuando esté estable (post-OIDC).

**Non-Goals:**

- Implementar `local-provider` (Phase 2).
- Crear `@app/o-auth/credential/` aggregate (Phase 2).
- Implementar adaptador OIDC externo (Phase 3).
- Implementar modo `standalone` (deferred).
- Tocar el frontend (Phase 2 cuando se construya el form de login).
- Actualizar `aurora-catalyst-cli` (proposal separada en ese repo).
- Resolver cómo se distribuye la firma JWT en deploys multi-instancia (problema del Phase 2 `local-provider`).

## Decisions

### Decisión 1 — Ubicación: `@aurora/modules/authentication/`

**Elegida:** alojar el módulo en `backend/src/@aurora/modules/authentication/`, siguiendo el patrón existente (`criteria/`, `lang/`, `mailer/`, `graphql/`, `server-static/`).

**Alternativas consideradas:**

- `@app/o-auth/authentication/` (submódulo de o-auth). Rechazada porque obliga a montar `@app/o-auth/` en consumer-only deploys, incluso cuando la instalación solo necesita validar tokens externos.
- `@app/authentication/` (BC top-level nuevo). Rechazada porque mantiene la inversión `@aurora/decorators → @app/...` que el cambio intenta arreglar.
- `@app/authorization-code/` con rename a `@app/authentication/`. Rechazada por la misma razón anterior.

**Por qué `@aurora/`:** es el sitio canónico para infraestructura compartida no específica de un BC. Arregla la inversión de capas porque ahora `@aurora/decorators/auth.decorator.ts` importa desde otro folder dentro de `@aurora/`, no desde `@app/`. Además habilita la migración futura a `@aurorajs.dev/core-back` sin mover de sitio dos veces.

### Decisión 2 — Guards dentro del módulo, NO en `@aurora/decorators/`

**Elegida:** los guards viven en `@aurora/modules/authentication/infrastructure/guards/`. El composite `Auth()` se queda en `@aurora/decorators/auth.decorator.ts`.

**Por qué:** los guards de NestJS son una primitiva distinta de los decoradores; mezclar ambos en `@aurora/decorators/` confunde el folder. `Auth()` SÍ es un decorador (compone `Permissions(...)` y `UseGuards(...)`) y se queda donde está; los guards son su implementación interna y viven en el módulo que los provee.

### Decisión 3 — Puerto + factory en Phase 1, no solo file-move

**Elegida:** introducir `AuthenticationStrategyPort` y `AuthenticationStrategyFactory` ahora, aunque solo haya un adaptador (`aurora-hub-consumer`).

**Alternativa considerada:** file-move mínimo (solo mover archivos, sin port, sin factory). Rechazada porque Phase 2 tendría que tocar TODO lo recién movido para retro-encajar el patrón, duplicando el riesgo de la refactor. Coste de hacerlo ahora: ~40 LOC adicionales.

### Decisión 4 — Una única Passport `JwtStrategy` delegadora; los "adapters" son implementaciones del port, no PassportStrategies separadas

**Elegida:** existe **una** clase `JwtPassportStrategy` registrada como `PassportStrategy(Strategy, 'jwt')`. Su `validate()` delega en el adaptador activo (resuelto por el factory). Los adapters (`AuroraHubConsumerAdapter`, futuro `LocalProviderAdapter`) son simplemente clases que implementan `IAuthenticationStrategy` — NO extienden `PassportStrategy`.

**Alternativa considerada:** una PassportStrategy distinta por adapter, cada una con su propio nombre (`AuthGuard('aurora-hub')`, `AuthGuard('local-provider')`). Rechazada porque obligaría al guard a saber qué nombre usar; aumenta el acoplamiento entre guard y configuración runtime.

**Implicación práctica:** las opciones que hoy pasa `JwtStrategy` a `super()` (`jwtFromRequest`, `secretOrKeyProvider`, `algorithms`, `issuer`) se mueven a un método `getPassportOptions(): StrategyOptions` del puerto. El factory resuelve el adapter activo **en tiempo de construcción de la PassportStrategy**, no per-request — la estrategia no cambia durante la vida del proceso.

```
IAuthenticationStrategy {
  getPassportOptions(): StrategyOptions
  validate(req: Request, payload: JwtPayload): Promise<AuthenticatedAccount>
}
```

### Decisión 5 — Factory por env var con default backwards-compatible

**Elegida:** `AuthenticationStrategyFactory` lee `process.env.AUTH_STRATEGY`. Si la variable falta o vale `aurora-hub`, devuelve `AuroraHubConsumerAdapter`. En Phase 1 cualquier otro valor lanza un error claro en bootstrap listando los valores válidos.

**Por qué default `aurora-hub`:** despliegues existentes no tienen la variable; deben seguir funcionando sin tocar `.env`.

**Por qué error al bootstrap (no en runtime):** un valor inválido detectado al construir la app es mejor que un fallo de auth opaco en el primer request.

### Decisión 6 — Naming: `authentication`, no `authorization-code`

**Elegida:** el módulo se llama `authentication`. El path es `@aurora/modules/authentication/`. La interfaz del puerto es `IAuthenticationStrategy`. El token DI es `AUTHENTICATION_STRATEGY`.

**Por qué:** el módulo autentica peticiones entrantes — ese es su propósito real. `authorization-code` es el nombre del grant OAuth2 (RFC 6749 §4.1) y se reserva para el aggregate `@app/o-auth/authorization-code/`. Usar el mismo nombre para dos cosas distintas es el origen del problema que el cambio resuelve.

### Decisión 7 — Migración a `@aurorajs.dev/core-back`: norte, no MVP

**Elegida:** vive en `@aurora/` local. Cuando esté estable (post-OIDC, post-standalone) se evalúa promoverlo upstream con una operación dedicada.

**Por qué no ahora:** los ports van a evolucionar cuando se añadan adapters de fase 2 y 3. Estabilizar la API en un paquete publicado limita la iteración. La promoción upstream es una sola operación al final, no incremental.

## Risks / Trade-offs

- **[Riesgo] Algún consumidor olvidado importa de `@app/authorization-code` y rompe el build.** → Mitigación: TypeScript fallará en compilación; borrar `@app/authorization-code/` se hace en el ÚLTIMO paso después de actualizar todos los imports. `grep -r "@app/authorization-code" backend/src/` debe devolver cero antes del borrado.

- **[Riesgo] Tests rompen por paths.** → Mitigación: cambio mecánico (find/replace de import strings). Comportamiento idéntico, mismos mocks, mismas aserciones.

- **[Riesgo] La abstracción del puerto no encaja en Phase 2 cuando se añada `local-provider`.** → Mitigación: el puerto Phase 1 es deliberadamente mínimo (`getPassportOptions()` + `validate()`). Phase 2 añadirá ports SEPARADOS (`CredentialVerifierPort`, `AccountLoaderPort`, `JwtSignerPort`) que `LocalProviderAdapter` consume vía bridges; `IAuthenticationStrategy` NO necesita cambiar.

- **[Riesgo] `AUTH_STRATEGY` con valor inválido tumba el bootstrap en prod.** → Mitigación: error al cargar el módulo, no en el primer request; mensaje incluye la lista de valores válidos. Coste de un crash al deploy <<< coste de fallos de auth opacos en runtime.

- **[Trade-off] `~40 LOC adicionales` en Phase 1 por el port + factory.** → Aceptado a cambio de evitar refactor-on-refactor en Phase 2. El skill `catalyst-cross-bounded-context-ports` aplica desde el día 1 en lugar de retro-encajarlo.

- **[Trade-off] `@aurora/modules/authentication/` colisiona en NOMBRE con el spec frontend `authentication` ya existente (que vive en `frontend/src/...`).** → Aceptado: viven en árboles distintos (`backend/src/@aurora/...` vs `frontend/src/...`), no hay conflicto físico. El nombre del *capability spec* del backend se distingue como `backend-authentication` para que `openspec/specs/` los aloje sin colisión.

## Migration Plan

Pasos en orden estricto (cada paso debe dejar el repo en estado compilable y funcional):

1. **Crear `@aurora/modules/authentication/`** con port, factory, módulo, barrels. Aún no se mueve nada.
2. **Crear `aurora-hub-consumer.adapter.ts`** copiando la lógica de `jwt.strategy.ts` (sin borrar el original todavía). Implementa `IAuthenticationStrategy`.
3. **Crear `JwtPassportStrategy`** delegador que consume el adaptador resuelto por el factory.
4. **Mover los guards** `authentication-jwt.guard.ts` y `authorization-permissions.guard.ts` a `infrastructure/guards/`. Re-exportar desde el barrel del módulo.
5. **Actualizar `@aurora/decorators/auth.decorator.ts`** para importar guards desde `@aurora/modules/authentication`. Verificar que el build sigue verde.
6. **Importar `AuthenticationModule` en `app.module.ts`** y registrar la passport strategy. Verificar que la app arranca y autentica un request real.
7. **Buscar y reemplazar imports** de `@app/authorization-code` en todo el codebase backend (`grep -r "@app/authorization-code" backend/src/`). Cero resultados después.
8. **Borrar `@app/authorization-code/`** completo. Build verde + tests verdes + smoke test manual de auth.
9. **Actualizar `.env.example`** con `AUTH_STRATEGY=aurora-hub`.

**Rollback:** `git revert` del merge. Cero migración de datos, cero cambio de infra, cero dependencia nueva.
