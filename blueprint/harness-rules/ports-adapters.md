---
scope: project
bounded_contexts: []
last_updated: 2026-05-28
keywords:
  - port
  - adapter
  - adaptador
  - dependency inversion
  - inversión de dependencias
  - cross-layer
  - aurora provider
  - useClass provider
  - framework necesita app
  - current account service
paths:
  - backend/src/@aurora/**
  - frontend/src/@aurora/**
---

# Ports & adapters cross-layer (@aurora ↔ app)

> **Glosario**:
>
> - **Port**: interface abstracta declarada en `@aurora` (framework). No conoce app/BC.
> - **Adapter**: implementación concreta, BC-coupled, que vive en app.
> - **`aurora.provider.ts`**: punto de cableado `{ provide: Port, useClass: Adapter }`.
> - **Cross-layer**: dependencia que cruza la frontera framework (`@aurora`) ↔ aplicación (app/BC).

---

## HR-PORTS-001 — Default a ports/adapters para deps cross-layer @aurora ↔ app

| Campo     | Valor                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                           |
| Severidad | `blocking`                                                                                         |
| Origen    | auto-memory `feedback_generated_editable_and_ports_default.md` (parte 2, originSessionId 93db189a) |

### Enunciado

Cuando código framework (`@aurora`) necesita algo acoplado a app o a un BC, la respuesta POR DEFECTO
es: un **PORT** (interface abstracta) en `@aurora` + un **ADAPTER** (concreto, BC-coupled) en app,
cableados con `{ provide: Port, useClass: Adapter }` en `app/aurora.provider.ts`; los consumidores
inyectan el PORT, nunca el adapter. Así se resuelven las inversiones `@aurora → app` por dependency
inversion. NUNCA se pone código acoplado a app/IAM (una query específica, un tipo de app más allá de
`aurora.types`) dentro de `@aurora`. Es el mismo idiom en frontend (`AuthenticationService` port +
`AuthenticationAuroraAdapterService`) y en backend. Se propone DIRECTAMENTE, no como pregunta, salvo
fork genuino.

Ejemplo canónico (aplicado en el cambio `add-iam-me-account`, 2026-05-27): el port
`CurrentAccountService` vive en `@aurora`; el adapter `CurrentAccountIamAdapter` vive en app; se
cablean en `aurora.provider.ts`. La query `iamMeAccount`, por ser IAM-coupled, va a la data-access
del BC IAM (`account.graphql.ts`), no a `@aurora`.

### Casos exhaustivos

| #   | Situación                                                                              | ¿Permitido? | Acción correcta                                                                                          |
| --- | -------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| 1   | `@aurora` necesita una operación/dato acoplado a app o a un BC                          | SÍ          | Port (abstracto) en `@aurora` + adapter (concreto) en app + wiring `useClass` en `aurora.provider.ts`.   |
| 2   | Una query IAM/BC-coupled que el adapter necesita                                        | SÍ          | Vive en la data-access de su BC (`*.graphql.ts`), no en `@aurora`. El adapter la invoca.                 |
| 3   | Meter el tipo/la query/lo app-coupled directamente dentro de `@aurora`                  | **NO**      | Extraer la abstracción como port en `@aurora` y dejar lo concreto en app vía adapter.                    |

### Anchor patterns

Un futuro guard debe vigilar:

- Imports dentro de `backend/src/@aurora/**` (o `frontend/src/@aurora/**`) que resuelvan a `@app/**`,
  `@api/**` o a un BC concreto: inversión `@aurora → app` sin port.
- Tipos o queries con vocabulario de BC (IAM, OAuth, etc.) declarados dentro de `@aurora` más allá de
  `aurora.types`.
- Adapters concretos inyectados directamente (`useClass` referenciado por el consumer) en vez de
  inyectar el port por su abstracción.

### Reglas relacionadas

- **HR-BRIDGES-001** — misma mecánica de dependency inversion en la frontera BC↔BC (ports/adapters en
  `@bridges/`).
- **HR-CODEGEN-001** — cuando la dep cross-layer aparece al editar un archivo generado, el port/adapter
  es la respuesta; no se evita editando en paralelo.
- **HR-ACL-002** — el adapter consume el tipo canónico del aggregate (`@api/graphql`), no una interface
  local vía double cast.
