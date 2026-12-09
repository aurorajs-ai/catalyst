---
scope: project
bounded_contexts: []
last_updated: 2026-05-29
keywords:
  - protocol flow
  - flow handcrafted
  - flujo hecho a mano
  - hand-written flow
  - barrel-and-spread
  - composite handler
  - handler compuesto
  - dispatch por transporte
  - controller resolver dispatch
  - oauth token issuance
  - jwks
  - webhook
paths:
  - backend/src/@api/**
  - backend/src/@app/**
---

# Flujos de protocolo hechos a mano (no-agregado)

> **Glosario**:
>
> - **Flujo de protocolo hand-written**: endpoint NO generado por `catalyst generate` (emisión de tokens OAuth, JWKS, webhooks custom). No tiene `*.module.yaml`.
> - **Barrel-and-spread**: el patrón con el que cada agregado Catalyst se registra — un `index.ts` exporta arrays (`<Bc>FlowsApiControllers`, etc.) que el `<bc>.module.ts` generado esparce (`...`) en sus propios arrays.
> - **Composite handler**: el handler que contiene el dispatch por discriminador; los transportes (REST/GraphQL) lo invocan, no lo replican.

---

## HR-FLOWS-001 — Los flujos hand-written siguen barrel-and-spread + un único composite handler

| Campo     | Valor                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                       |
| Severidad | `blocking`                                                                                      |
| Origen    | auto-memory `feedback_protocol_flow_structure_and_dispatch.md`; corregido 2× (Phase 2.2 y 2026-05-27). Verificado contra `@api/o-auth/flows` + `@app/o-auth/flows` el 2026-05-29 |

### Enunciado

Un flujo de protocolo escrito a mano (sin `blueprint/<bc>/<folder>.module.yaml`) se estructura con la
MISMA convención que un agregado Catalyst, NO con ficheros planos y NO con un `<flow>.module.ts`
dedicado:

```
@api/<bc>/<flow>/
├── index.ts          ← BARREL: exporta <Bc>FlowsApi{Controllers,Resolvers,Handlers} (arrays)
├── controllers/      ← controllers REST en subdir
├── resolvers/        ← resolvers GraphQL en subdir
└── graphql/          ← fragmentos de schema en subdir
```

El `<bc>.module.ts` **generado** importa el barrel del flow y **esparce** sus arrays en sus propios
`controllers:` / `providers:` (sección manually-maintained) — igual que los agregados. **NO** hay
`<flow>.module.ts` dedicado, **NO** hay `imports: [<Flow>Module]`, **NO** hay entrada en
`app.module.ts`.

La lógica de negocio —incluido el dispatch entre variantes— vive en UN **composite handler**
(`@app/<bc>/<flow>/application/<flow>.handler.ts`), nunca duplicada entre transportes. El controller
REST y el resolver GraphQL parsean su forma de transporte y ambos llaman `composite.main(input)`;
NUNCA replican el `if (grantType === …) … else …`.

### Casos exhaustivos

| #   | Situación                                                                                  | ¿Permitido? | Acción correcta                                                                                       |
| --- | ------------------------------------------------------------------------------------------ | ----------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Nuevo flujo hand-written expuesto sobre REST y/o GraphQL                                    | SÍ          | Subdirs `controllers/`/`resolvers/`/`graphql/` + `index.ts` barrel; esparcir en el `<bc>.module.ts` generado |
| 2   | Ficheros del flujo planos en la raíz (`<flow>/foo.controller.ts` sin subdir)               | **NO**      | Moverlos a los subdirs canónicos                                                                       |
| 3   | Crear `<flow>.module.ts` dedicado e `imports: [<Flow>Module]` / entrada en `app.module.ts` | **NO**      | Barrel-and-spread en el `<bc>.module.ts` generado (sección manually-maintained). Ver `HR-MODULES-001`. |
| 4   | Endpoint en REST Y GraphQL: meter el dispatch en cada transporte                            | **NO**      | Dispatch en un composite handler; los transportes llaman `composite.main(input)`                       |
| 5   | DTO de input GraphQL del flujo                                                              | usar codegen | Importar el tipo de `@api/graphql` (regenerado de los `*.graphql`); alias `<X>GraphQLInput` solo si choca con un tipo de dominio del mismo nombre |
| 6   | Poner el DTO de transporte GraphQL en `@app/<bc>/<flow>/domain/flows.types.ts`              | **NO**      | `flows.types.ts` es la capa DOMINIO (Hexagonal, sin framework); aloja el input CANÓNICO transport-agnostic, no el DTO de transporte |

### Anchor patterns

Un futuro guard / la IA debe vigilar:

- Un `*.module.ts` nuevo bajo `@api/<bc>/<flow>/` o un `imports: [<Flow>Module]` añadido al `<bc>.module.ts` o a `app.module.ts` para un flujo hand-written.
- Ficheros `*.controller.ts` / `*.resolver.ts` planos en la raíz del directorio del flujo (fuera de `controllers/`/`resolvers/`).
- El mismo `switch`/`if` de discriminador (grantType, etc.) presente tanto en el controller como en el resolver del mismo flujo (dispatch duplicado).
- Una `interface` local de input en el resolver "para desacoplar del codegen", o un DTO de transporte declarado en `domain/flows.types.ts`.

### Reglas relacionadas

- **HR-MODULES-001** — no crear módulos paralelos; el registro va por barrel-and-spread en el generado (mismo mecanismo que este flujo usa).
- **HR-ACL-001** — el input GraphQL del flujo es el tipo canónico de `@api/graphql`, no una interface local.
