## Context

La autenticación backend vive en `@aurora/modules/authentication/` con layout hexagonal (port `IAuthenticationStrategy`, adaptadores `aurora-hub` y `local-provider`, un único `JwtPassportStrategy`, y los guards `AuthenticationJwtGuard` + `AuthorizationPermissionsGuard`). Un factory provider lee `process.env.OAUTH_STRATEGY` en construcción y resuelve el adaptador activo bajo el token `AUTHENTICATION_STRATEGY` (gobernado por el spec `backend-authentication`).

Estado actual relevante:

- El port `IAuthenticationStrategy` es **intrínsecamente JWT**: `getPassportOptions(): StrategyOptionsWithRequest` + `validate(req, payload)` con el payload de un JWT ya decodificado. Los dos adaptadores validan un Bearer token.
- Quien **rechaza** una petición sin token no es la estrategia, es `AuthenticationJwtGuard.handleRequest` (lanza 401 si passport no produce `user`).
- `AuthorizationPermissionsGuard` lee `request.user.dPermissions.all`; **asume que `request.user` existe**.
- Las llaves OAuth están en `.gitignore`. `LocalProviderAdapter` (clave pública) y `JwtSignerAdapter` (clave privada, exportado como `JWT_SIGNER` e inyectado por `OAuthModule`) hacen `readFileSync` en su **constructor** con fail-fast → en un clone limpio sin llaves, el boot muere.

## Goals / Non-Goals

**Goals:**

- Un modo de arranque `none` que levante la app **sin llaves ni proveedor configurado**, exponiendo lo que no requiere permisos.
- Modelar `none` como lo que es — la **ausencia** de autenticación — sin contaminar el contrato JWT.
- Cero cambios de comportamiento para `aurora-hub` y `local-provider`.

**Non-Goals:**

- Frontend (el flujo de login en `none` se aborda aparte).
- Mantener viva la emisión de tokens OAuth en modo `none` (queda inactiva por diseño).
- Generalizar el port a estrategias no-JWT (sesión, mTLS, API key) — se reserva para cuando aparezca esa necesidad real.

## Decisions

### D1 — `none` es una compuerta en el guard, NO una estrategia JWT más

Hay dos preguntas **ortogonales** que el código hoy mezcla: *"¿hay autenticación?"* (interruptor) vs *"¿qué validador JWT?"* (bombilla). El port `IAuthenticationStrategy` solo modela la segunda. `none` pertenece a la primera.

`AuthenticationJwtGuard.canActivate`: si el modo es `none`, inyecta `createAnonymousAccount()` en `request.user` (vía `Api.getRequestFromExecutionContext`) y devuelve `true` **sin tocar passport**; en otro caso delega en `super.canActivate()` (camino JWT actual, intacto). `handleRequest` **no se debilita**.

`AuthorizationPermissionsGuard` queda **sin cambios**: con `dPermissions.all = []` ya deja pasar lo público y devuelve 403 en lo gated — la semántica "anónima sin permisos" sale gratis.

**Alternativas consideradas:**

- *Generalizar el port* a `authenticate(context): Promise<AuthenticatedAccount>` con `NoneStrategy` polimórfica. Más puro (sin rama en el guard) pero reescribe la fontanería de seguridad (se deja de usar `AuthGuard('jwt')` de `@nestjs/passport`) — mayor radio de impacto en el módulo más sensible, por una feature transitoria. Rechazada por ahora.
- *Objeto-nulo detrás del guard JWT*: un `NoAuthAdapter` con opciones de passport dummy + debilitar `handleRequest`. Abstracción equivocada disfrazada y, sobre todo, **debilita el camino de rechazo de un guard de seguridad**. Rechazada.

### D2 — Cuenta anónima sin permisos, como factory

`createAnonymousAccount(): AuthenticatedAccount` con la forma exacta del port (`account-loader.port.ts`) y `dPermissions: { all: [] }`. Es **factory** (objeto fresco por request), no constante congelada, para evitar estado mutable compartido si un interceptor de tenant escribe sobre `request.user`. Semántica: *sin identidad → sin autoridad*; evita el footgun de una cuenta superadmin de fábrica.

### D3 — Default `none` (BREAKING) + aviso de boot

El default pasa de `aurora-hub` a `none` para que un install limpio levante sin configuración. Es un cambio de seguridad: un deployment que dependía del default implícito arrancaría sin auth tras actualizar. Mitigación: **log prominente en boot** cuando el modo resuelve a `none` (`⚠ AUTHENTICATION DISABLED — anonymous access, no identity`). Se mantiene el nombre `OAUTH_STRATEGY` (decisión de producto, pese a que `none` no es OAuth).

### D4 — Resolución del modo en RUNTIME, no en module-eval

Leer `process.env.OAUTH_STRATEGY` en import-time es un footgun: este backend carga `.env` vía `ConfigModule.forRoot({ isGlobal: true })` **sin preload de dotenv**, así que en import-time el valor aún no existe (sería `undefined`). El modo se resuelve SIEMPRE en runtime: en el `useFactory` del factory (corre durante la instanciación de providers, tras `ConfigModule`) y en los constructores de los adaptadores que leen llaves; para el guard, un resolver memoizado invocado en request time. Consistente con el factory actual, que ya lee en construcción (runtime), no en import.

### D5 — Providers siempre registrados; adaptadores mode-aware dormidos en `none`

En NestJS el array de `providers` de un módulo se fija de forma **síncrona en import-time**, pero `.env` carga en boot. Por tanto NO se puede registrar condicionalmente el pipeline JWT según el modo sin un bug de orden (en import-time `OAUTH_STRATEGY` sería `undefined` y nunca se registraría el pipeline aunque `.env` pusiera `local-provider`). Solución elegida: **registro estático sin cambios** + resolución de modo en runtime dentro de los constructores/factory. No se toca `main.ts` ni los import sites.

- `authentication.module.ts`: array de `providers` SIN cambios estructurales; sigue siendo HOJA. Import sites (`app.module.ts`, `@api/o-auth/o-auth.module.ts`) sin cambios.
- `authentication-strategy.factory.ts` (`useFactory`, runtime): rama `none` → devuelve una **estrategia `none` dormida** que implementa `IAuthenticationStrategy` con `getPassportOptions()` mínimo válido (dummy) y `validate()` que **nunca se invoca** (el guard cortocircuita antes de passport).
- `JwtSignerAdapter` y `LocalProviderAdapter`: resuelven el modo en su constructor (vía `ConfigService`, runtime-safe) y en `none` **NO** hacen `readFileSync` → **boot sin llaves**. Además, en `none`, `JwtSignerAdapter.signAccess`/`signRefresh` lanzan un error claro (*"token issuance disabled while OAUTH_STRATEGY=none"*); así `JwtSignerAdapter` ES el signer deshabilitado en `none`, sin provider separado.

**Cumplimiento de Harness Rules** (paths bajo `@aurora/**` y `authentication/*.module.ts`):

- **HR-MODGRAPH-001 COMPLY**: la estructura del módulo no cambia; `imports:` sigue sin módulos `@api/*` → sigue siendo HOJA.
- **HR-PORTS-001 COMPLY**: la estrategia dormida y los adaptadores siguen implementando ports `@aurora` existentes (`IAuthenticationStrategy`, `IJwtSigner`); la cuenta anónima usa el tipo framework `AuthenticatedAccount`. Ningún fichero nuevo bajo `@aurora/**` importa `@app/**`/`@api/**`.

### D6 — Estrategia de test y runner (TDD obligatorio)

Cambio Complex con lógica hand-written → **TDD (red → green → refactor)**. Runner: **`pnpm --filter aurora-back test`** (unit, jest), acotado al fichero/patrón bajo prueba; e2e con **`pnpm --filter aurora-back test:e2e`**.

- **Unit `AuthenticationJwtGuard`** (contexto dual REST + GraphQL vía `ExecutionContext` fake): `none` → `canActivate` devuelve `true` e inyecta cuenta anónima con `dPermissions.all = []`; modo `local-provider` → delega en `super.canActivate` (passport). Nota: por la limitación conocida de ts-jest con clases `@Auth`-decoradas (ESM de cache-manager/jwks-rsa sin transformar), se testea el guard directo, no a través de un controller decorado.
- **Unit resolver de modo**: default `none`; valor inválido lanza error con los valores válidos.
- **Unit `createAnonymousAccount`**: forma completa de `AuthenticatedAccount`, `dPermissions.all = []`, objeto fresco por llamada.
- **Unit signer deshabilitado**: `signAccess`/`signRefresh` lanzan el error de "disabled".
- **e2e boot en `none` SIN llaves**: la app levanta; un endpoint sin permisos responde 200; un endpoint `@Auth('x')` responde 403.

El test interrogará la CALIDAD: cada test debe fallar si se rompe la lógica que cubre (no tautológico).

## Risks / Trade-offs

- **[Cambio de default desactiva la seguridad al actualizar]** → aviso prominente en boot (D3) + **BREAKING** documentado en proposal, `.env.example` y notas de migración. El operador ve el modo activo en cada arranque.
- **[Estrategia `none` dormida con opciones passport dummy]** → es **inerte**: el guard cortocircuita en `none` y nunca delega a passport, así que `validate()`/`getPassportOptions()` de la estrategia dormida no se ejercitan. Queda contenida en el módulo, sin tocar `main.ts` ni los import sites. (Se evaluó la alternativa de preload de dotenv + registro condicional síncrono, descartada para no cambiar el bootstrap.)
- **[Emisión de tokens OAuth inactiva en `none`]** → coherente (sin auth no se emiten tokens); el signer deshabilitado falla con error claro en vez de firmar con una clave inexistente. Documentado como consecuencia esperada.
- **[Endpoints OAuth que leen llaves en boot, p. ej. `o-auth-get-jwks.controller`]** → fuera de alcance de este cambio; se audita como follow-up por si necesitan guarda en modo `none`.

## Migration Plan

1. Deploy backend con el modo `none` soportado. Deployments existentes que ya fijan `OAUTH_STRATEGY=aurora-hub|local-provider` **no cambian de comportamiento**.
2. Deployments que dependían del **default implícito** (`aurora-hub`) DEBEN fijar explícitamente `OAUTH_STRATEGY=aurora-hub` para conservar el comportamiento previo (lo recogen las notas BREAKING + el aviso de boot).
3. **Rollback**: revertir el deploy; el modo `none` es aditivo en lógica salvo el default — fijar `OAUTH_STRATEGY` explícitamente neutraliza el cambio de default sin rollback de código.

## Open Questions

- ¿El aviso de boot debe escalar a refuso de arranque si `NODE_ENV=production` + modo `none`? Se decidió NO (el escenario es bootstrap transitorio, válido en cualquier entorno); se reconsiderará si el equipo lo pide.
