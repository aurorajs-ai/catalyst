## Why

El validador JWT y los guards de autenticación viven hoy en `@app/authorization-code/`. Esto arrastra dos problemas concretos:

1. **El nombre miente.** `@app/authorization-code/` sugiere que el módulo trata sobre el OAuth2 authorization-code grant (RFC 6749 §4.1). En realidad solo contiene una `JwtStrategy` que valida tokens contra un HUB externo vía JWKS y dos guards genéricos. No tiene relación con el aggregate `@app/o-auth/authorization-code/`, que SÍ implementa el grant. Tener dos módulos llamados igual con propósitos distintos confunde a quien lee el código por primera vez.

2. **Inversión de capas.** `@aurora/decorators/auth.decorator.ts:1-3` importa los guards desde `@app/authorization-code`. `@aurora/` es infraestructura compartida y no debe depender de módulos de aplicación; hoy lo hace porque los guards están en el sitio equivocado.

Además, Catalyst está planeado para crecer hasta reemplazar al aurora legacy como proveedor de autenticación. La arquitectura actual —un único `jwt.strategy.ts` clavado a un HUB externo— no soporta múltiples estrategias seleccionables (local provider con Password Grant, OIDC externo, etc.) sin reescribir el archivo cada vez que se añade una.

Este cambio es **refactor puro**: redistribuye el código a su sitio correcto, fija el contrato del puerto y prepara el factory de selección runtime, sin alterar el comportamiento end-to-end. El sistema sigue validando contra el HUB legacy exactamente igual que hoy.

## What Changes

- **BREAKING (interno):** se elimina `backend/src/@app/authorization-code/`. No tiene API pública; todos los consumidores son imports internos del repo.
- Se crea `backend/src/@aurora/modules/authentication/` con estructura hexagonal (`domain/ports/`, `infrastructure/strategies/`, `infrastructure/guards/`, `infrastructure/factory/`, `authentication.module.ts`).
- `jwt.strategy.ts` se mueve a `infrastructure/strategies/aurora-hub-consumer.strategy.ts`, renombrado para señalar que es UN adaptador entre varios futuros. El comportamiento (JWKS + GraphQL `iamMeAccount` hidratado y cacheado) NO cambia.
- `authentication-jwt.guard.ts` y `authorization-permissions.guard.ts` se mueven a `infrastructure/guards/`.
- Se introduce `AuthenticationStrategyPort` en `domain/ports/` — interfaz que toda estrategia de autenticación debe implementar.
- Se introduce `AuthenticationStrategyFactory` en `infrastructure/factory/` — provider de NestJS que lee la env var `AUTH_STRATEGY` y devuelve el adaptador correspondiente. En esta fase solo conoce el valor `aurora-hub`.
- `@aurora/decorators/auth.decorator.ts` actualiza sus imports para tomar los guards desde `@aurora/modules/authentication`, eliminando la inversión de capas actual.
- Todos los consumidores en el codebase que importan desde `@app/authorization-code` actualizan sus imports a la nueva ubicación.
- `.env.example` añade `AUTH_STRATEGY=aurora-hub` (default) junto al `OAUTH_HUB_SERVER_URL` que ya existe.

**Fuera de scope (Phase 2 o posterior):**

- Crear `@app/o-auth/credential/` aggregate (prerrequisito de `local-provider`).
- Implementar `local-provider.strategy.ts` (OAuth2 Password Grant).
- Adaptador OIDC externo (Keycloak/Auth0/Azure).
- Modo `standalone` (no-auth).
- Cambios en el frontend (formulario de login).
- Cambios en `aurora-catalyst-cli` (proposal separada en ese repo).

## Capabilities

### New Capabilities

- `backend-authentication`: define el contrato y el flujo de autenticación de peticiones HTTP/GraphQL en el backend. Cubre el puerto `AuthenticationStrategyPort`, el factory de selección runtime por env var, los guards `AuthenticationJwtGuard` y `AuthorizationPermissionsGuard`, y la composición con el composite decorator `Auth()` ya existente en `@aurora/decorators/`.

### Modified Capabilities

- None. El spec `authentication` existente cubre el frontend (TokenStore + Apollo factory), no aplica a esta refactor backend.

## Business rules affected

None.

## Impact

- **Código backend:**
  - `backend/src/@app/authorization-code/` → eliminado completo (5 ficheros, ~192 LOC).
  - `backend/src/@aurora/modules/authentication/` → creado con ~6-8 ficheros nuevos (port, factory, strategy refactorizada, 2 guards movidos, módulo, barrel).
  - `backend/src/@aurora/decorators/auth.decorator.ts` → imports actualizados.
  - Todos los ficheros del codebase que importan `@app/authorization-code` → imports actualizados (find/replace mecánico).
- **Tests:** cualquier test que mockee `JwtStrategy`, los guards o que importe `@app/authorization-code` debe actualizar paths. Comportamiento del test no cambia.
- **Entorno:** `.env.example` añade `AUTH_STRATEGY=aurora-hub` (default explícito). Despliegues existentes funcionan sin la variable (fallback a `aurora-hub`).
- **Comportamiento end-to-end:** CERO cambio. Catalyst sigue validando tokens contra el HUB legacy vía JWKS + GraphQL `iamMeAccount`.
- **Dependencias externas:** ninguna nueva. `passport-jwt`, `jwks-rsa`, `cache-manager`, `axios` permanecen igual.
- **Frontend:** no se toca.
- **CLI (`aurora-catalyst-cli`):** no se toca. Se gestionará en una proposal aparte cuando este cambio esté estable; el CLI deberá actualizarse para emitir el scaffold nuevo en futuras instalaciones.
