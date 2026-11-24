## Why

Hoy un clone limpio del backend **no arranca**: las llaves OAuth están en `.gitignore` y `JwtSignerAdapter` (exportado como `JWT_SIGNER`, inyectado por `OAuthModule`) hace `readFileSync` de la clave privada en su constructor con fail-fast, así que sin llaves el boot muere. Para una instalación nueva no existe forma de levantar la aplicación y empezar a configurarla sin antes montar un proveedor de autenticación completo (generar llaves para `local-provider` o levantar un HUB para `aurora-hub`).

Queremos un modo de arranque **`none`** — sin autenticación — pensado como estado transitorio de bootstrap: la app levanta usable, expone lo que no requiere permisos, y se cambia a un proveedor real cuando se configura.

## What Changes

- `OAUTH_STRATEGY` admite un tercer valor: **`none`** (junto a `aurora-hub` y `local-provider`).
- **BREAKING**: el valor por defecto pasa de `aurora-hub` a **`none`**. Un deployment que dependía del default implícito arrancaría con la autenticación desactivada tras actualizar (mitigado con un aviso prominente en boot; ver Impact).
- En modo `none`, `AuthenticationJwtGuard` **cortocircuita**: inyecta una cuenta **anónima sin permisos** (`dPermissions.all = []`) en `request.user` y deja pasar la petición sin tocar passport. Endpoints sin permisos declarados funcionan; los `@Auth('x')` siguen devolviendo 403.
- `AuthenticationModule` pasa a ser un **módulo dinámico**: en modo `none` no registra el pipeline JWT (ni los adaptadores que leen llaves), y expone un `JWT_SIGNER` **deshabilitado** (lanza un error claro si se invoca) para satisfacer la DI de `OAuthModule` sin instanciar `JwtSignerAdapter`. Así la app **arranca sin llaves**.
- Consecuencia coherente: en modo `none` la emisión de tokens OAuth queda inactiva (no autenticas → no emites).
- `AuthorizationPermissionsGuard`, el port `IAuthenticationStrategy`, los adaptadores JWT existentes y el decorador `@Auth` **no se tocan**.

## Capabilities

### New Capabilities
<!-- Ninguna capability nueva: el modo none modifica el comportamiento del capability de autenticación backend existente. -->

### Modified Capabilities
- `backend-authentication`: el factory de estrategia pasa de aceptar dos valores (`aurora-hub | local-provider`, default `aurora-hub`) a tres (`none | aurora-hub | local-provider`, default `none`); se añade el comportamiento del modo `none` (cortocircuito del guard con cuenta anónima sin permisos); el módulo pasa a registro dinámico condicional por modo; y `JWT_SIGNER` se sirve deshabilitado en modo `none`. La invariante "comportamiento end-to-end sin cambios" se acota: solo aplica a los modos `aurora-hub`/`local-provider`.

## Business rules affected

None

<!-- Catálogo de Business Rules vacío (blueprint/business-rules-index.json: totalRules sin BCs). El modo none es una restricción de arranque/seguridad del framework, no un invariante de dominio. -->

## Harness rules applicable

- **HR-MODGRAPH-001** (blocking) — **COMPLY**. `authentication.module.ts` se convierte en módulo dinámico (`forRootAsync`) pero su array `imports` sigue libre de cualquier módulo `@api/*` / `OAuthModule` / `IamModule`; permanece HOJA. La resolución del modo usa `ConfigService` (inject), no un import de capa de aplicación. El `JWT_SIGNER` deshabilitado y los providers condicionales viven en `providers:`, no en `imports:`.
- **HR-PORTS-001** (blocking) — **COMPLY**. Todo el código nuevo vive en `@aurora/modules/authentication/` e implementa abstracciones `@aurora` ya existentes: el signer deshabilitado implementa el port `IJwtSigner` (mismo nivel, no es una dependencia acoplada a app), y la cuenta anónima usa el tipo framework `AuthenticatedAccount`. Ningún fichero nuevo bajo `@aurora/**` importa `@app/**` ni `@api/**` → no se introduce inversión `@aurora → app`.

## Impact

- **Código tocado** (todo bajo `backend/src/@aurora/modules/authentication/`):
  - `authentication.module.ts` — registro dinámico condicional por modo.
  - `infrastructure/guards/authentication-jwt.guard.ts` — cortocircuito en modo `none`.
  - `infrastructure/factory/authentication-strategy.factory.ts` — resolución de modo (o nuevo resolver dedicado en runtime, memoizado).
  - Nuevos: `domain/anonymous-account.ts` (factory de cuenta anónima), resolver de modo de autenticación, provider de `JWT_SIGNER` deshabilitado.
- **Config / docs**: `.env` y `.env.example` documentan el valor `none` y el nuevo default; documentación de arranque limpio.
- **Seguridad**: aviso prominente en boot cuando el modo resuelve a `none` (autenticación desactivada, acceso anónimo) — mitiga el footgun del cambio de default.
- **Sin cambios de comportamiento** para `aurora-hub` y `local-provider`: el camino JWT (passport, validación, 401) es idéntico al actual.
- **Fuera de alcance (follow-ups)**: el frontend (el flujo de login en modo `none` no tiene sentido — se aborda en un cambio aparte); auditoría de endpoints OAuth que leen llaves en boot (p. ej. `o-auth-get-jwks.controller`) por si requieren guarda en modo `none`.
