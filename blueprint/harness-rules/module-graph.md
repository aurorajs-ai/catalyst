---
scope: project
bounded_contexts: []
last_updated: 2026-11-02
keywords:
  - leaf module
  - módulo hoja
  - circular dependency
  - dependencia circular
  - authentication module
  - aurora decorators
  - auth decorator
  - guards barrel
  - authentication composition
  - punto de composición de autenticación
  - module imports cycle
  - Auth is not a function
  - schedule module placement
paths:
  - backend/src/@aurora/modules/authentication/*.module.ts
  - backend/src/@config/authentication/*.ts
---

# Grafo de dependencias entre módulos

> **Glosario**:
>
> - **Módulo hoja (leaf)**: módulo cuyo array `imports` no introduce dependencias hacia capas
>   superiores (módulos de aplicación `@api/*`). Solo importa infraestructura framework neutra.
> - **Punto de composición de autenticación** (`@config/authentication`): fichero generado por el CLI
>   según los paquetes instalados. `auth.decorator.ts` aplica `UseGuards(...authenticationGuards)`
>   con la lista que exporta. Con `identity` instalado selecciona `AuthenticationJwtGuard` +
>   `AuthorizationPermissionsGuard`; sin él, los guards deshabilitados y los providers locales
>   anónimo / nulo (`authenticationLocalProviders`), que `authentication.module.ts` esparce en su
>   array `providers`. Por eso TODO controller que use `@Auth(...)` depende transitivamente de los
>   ficheros que ese punto importa.
> - **Fichero hoja de `authentication`**: fichero bajo `@aurora/modules/authentication/` que no
>   importa el barrel `index.ts` (que re-exporta `authentication.module`). El punto de composición
>   importa solo ficheros hoja (`infrastructure/guards/index.js`, `domain/ports/index.js`,
>   adaptadores `local-provider`), nunca el barrel.
> - **Ciclo**: si un módulo alcanzado desde un controller importa de vuelta una capa superior, Node
>   resuelve el export parcial a `undefined` y el boot muere.

---

## HR-MODGRAPH-001 — `AuthenticationModule` (y todo módulo en el barrel de `@aurora/decorators`) es HOJA

| Campo     | Valor                                                                                                          |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                       |
| Severidad | `blocking`                                                                                                     |
| Origen    | auto-memory `feedback_authentication_module_is_leaf.md` (originSessionId 93db189a). Verificado contra `@aurora/modules/authentication/authentication.module.ts` el 2026-05-29 (docstring + imports limpios) |

### Enunciado

`@aurora/modules/authentication/authentication.module.ts` DEBE ser un **módulo hoja**. Su array
`imports` solo puede contener `PassportModule.register(...)` de `@nestjs/passport` (y, conceptualmente,
módulos `@Global()` como `BridgesModule`, que no necesitan import explícito).

Todo controller usa `@Auth('...')` desde `@aurora/decorators/auth.decorator.ts`, que lee los guards
de `@config/authentication` (`UseGuards(...authenticationGuards)`). Ese punto de composición importa
solo ficheros hoja de `@aurora/modules/authentication`, de modo que el decorator NO alcanza
`authentication.module.ts`. El camino que sí lo alcanza es el barrel `@aurora/modules/authentication`,
y por él, si `authentication.module.ts` importa un módulo de aplicación (`OAuthModule`, `IamModule`,
o cualquier `@api/*`), la cadena se cierra en ciclo:

```
controller.ts → @aurora/decorators → @config/authentication → @aurora/modules/authentication (barrel)
   → authentication.module.ts → OAuthModule → … → controller.ts
```

Node resuelve el símbolo que aún no se evaluó a `undefined` (export parcial) y el arranque muere
con un `TypeError`. El hint del stack apunta al controller, pero la RAÍZ está en
`authentication.module.ts` (o en el import de barrel del punto de composición).

### Casos exhaustivos

| #   | Situación                                                                                       | ¿Permitido? | Acción correcta                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1   | `authentication.module.ts` con `imports: [PassportModule.register({ defaultStrategy: 'jwt' })]` | SÍ          | Estado correcto: hoja.                                                                                                    |
| 2   | Añadir `OAuthModule` / `IamModule` / cualquier `@api/*` a `AuthenticationModule.imports`         | **NO**      | Revertir. Registrar el provider en el módulo CONSUMER que ya importa esa capa (p. ej. `@api/o-auth/o-auth.module.ts`).    |
| 3   | Un service vive bajo `authentication/` pero depende de módulos de aplicación (repos OAuth, etc.) | parcial     | El fichero puede quedar en `@aurora/modules/authentication/infrastructure/...`, pero su `providers:` se registra en el módulo consumer (p. ej. `TokenRetentionService` registrado en `@api/o-auth/o-auth.module.ts`). |
| 4   | `ScheduleModule.forRoot()` para providers programados de autenticación                           | **NO** aquí | Va en el módulo que aloja esos providers programados, NO en `AuthenticationModule`.                                       |

### Anchor patterns

Un futuro guard / la IA debe vigilar:

- Aparición de `OAuthModule`, `IamModule` o cualquier import `@api/*` en el array `imports:` de
  `authentication.module.ts` (o de otro módulo alcanzado por el barrel de `@aurora/decorators`).
- Aparición del barrel `@aurora/modules/authentication` (sin subruta) en
  `@config/authentication/authentication.composition.ts`: re-exporta `authentication.module`, que
  esparce los providers de ese mismo fichero.
- Síntoma de regresión en runtime: el boot muere con un `TypeError` por un export `undefined`. El
  stack apunta al controller (engañoso); la causa es un import de capa superior añadido a un módulo
  que debe ser hoja → revertir ese import.

> **Por qué advisory y no `detect` mecánico**: el constraint prohíbe TRES patrones distintos
> (`OAuthModule`, `IamModule`, `@api/*`) y un `detect.pattern` es un único substring literal
> (contrato `detect` actual). Un detect de un solo substring sería incompleto. Queda advisory: lo
> surfacean el guard de arquitectura, la inyección de contexto y la fase propose.

### Reglas relacionadas

- **HR-MODULES-001** — no crear módulos paralelos; editar el generado. Ortogonal pero del mismo dominio modular.
- **HR-BRIDGES-001** — los servicios cross-BC se exponen vía el `@Global() BridgesModule`, no importando el módulo proveedor (que es justo lo que rompería la condición de hoja aquí).
