---
scope: project
bounded_contexts: []
last_updated: 2026-07-31
keywords:
  - cross-bc
  - cross-bounded-context
  - puente entre bounded contexts
  - port
  - adapter
  - adaptador
  - bridges
  - dependency inversion entre BCs
  - app no importa otro app
paths:
  - backend/src/@bridges/**
---

# Cross-BC bridges (ports y adapters)

> **Glosario**:
>
> - **Consumer BC**: bounded context que necesita datos/operaciones de otro BC.
> - **Supplier BC**: bounded context que ofrece esos datos/operaciones.
> - **Port**: interface que declara el consumer en `@bridges/<consumer-bc>/`.
> - **Adapter**: implementación del port, vive en `@bridges/<supplier-bc>/`.
> - **`@bridges/<bc>/`**: cara EXTERNA del BC (contratos cross-BC). `@app/<bc>/`: cara INTERNA
>   (handlers, services, repositories, models). Juntos forman el BC completo.

---

## HR-BRIDGES-001 — Cross-BC ports y adapters viven en @bridges/

| Campo     | Valor                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                              |
| Severidad | `blocking`                                                                                            |
| Origen    | spec `openspec/specs/cross-bc-ports/spec.md` (convención formalizada); supersede `feedback_cross_bc_adapter_location.md`, que toleraba adapters en `@app/` |

### Enunciado

Toda dependencia cross-BC se materializa bajo `backend/src/@bridges/<bc>/`, NUNCA bajo `@app/<bc>/`
ni `@api/<bc>/`. `@bridges/<bc>/` es la cara externa del BC (los contratos cross-BC); `@app/<bc>/`
es la interna (handlers, services, repositories). Juntos forman el BC completo. Gracias a esta
separación, la regla **"ningún archivo bajo `@app/<bc>/` importa de otro `@app/<other-bc>/`"** pasa
a ser ENFORCEABLE POR LINTER (un regex de una línea en eslint), algo imposible en la convención DDD
canónica donde los adapters cross-BC viven en `@app` y violarían `@app → @app` por diseño. Aurora
DIVERGE INTENCIONALMENTE del DDD literal de Evans/Vernon (que coloca el port con su consumer y el
adapter con su supplier, ambos dentro del dominio): Catalyst, como meta-framework, trata la
integración cross-BC como un concern separable y lo materializa en `@bridges/`.

### Casos exhaustivos

| #   | Situación                                                                                  | ¿Permitido? | Acción correcta                                                                                                       |
| --- | ------------------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| 1   | Declarar un port para que un consumer BC lea datos de otro BC                               | SÍ          | `@bridges/<consumer-bc>/<feature>/ports/<thing>.port.ts` + `<thing>.token.ts` (Symbol DI co-localizado).              |
| 2   | Implementar ese port (adapter)                                                              | SÍ          | `@bridges/<supplier-bc>/<module>/adapters/<thing>.adapter.ts`, nombrado con prefijo del **supplier**, `@Injectable()`. |
| 3   | Colocar el port en `@app/<consumer>/shared/ports/` o el adapter en `@app/<supplier>/.../infrastructure/adapters/` | **NO**      | Moverlos a `@bridges/<bc>/<feature>/`. Esa ubicación rompe la regla `@app → @app` enforceable por linter.             |
| 4   | Que un handler/módulo de `@app/<consumer>` importe directamente de `@app/<supplier>`        | **NO**      | Inyectar el port por token (`@Inject(TOKEN)`); la resolución la sirve `BridgesModule` (`@Global`).                    |

> **Aclaración aditiva al caso 1 (no deroga, no cambia el resultado `SÍ`, no crea id nueva):**
> cuando el BC lector es un **BC de capacidad de plataforma** (p.ej. `tools`, no un BC de dominio
> par como `iam` u `o-auth`) y el contrato es **consumer-agnostic** (todo método discrimina al
> llamante SOLO por un parámetro tipo `entityType`, y el DTO devuelto es un snapshot mínimo sin
> proyección específica de un consumidor concreto), el puerto y su token PUEDEN vivir en el
> territorio del **supplier** (`@bridges/<supplier-bc>/<feature>/ports/`) en vez del consumidor —
> variante open-host / published-language. El caso 1 sigue siendo `SÍ` sin cambios: el puerto
> sigue bajo `@bridges/`, sin ningún import `@app → @app`. Precedentes: `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`
> (write port) y `TOOLS_KEY_VALUE_CONFIG`; ejemplo trabajado: `TOOLS_CUSTOM_FIELD_DEFINITION_READER`
> (`@bridges/tools/custom-field/ports/`). Ver skill `catalyst-cross-bounded-context-ports`
> (sección "Platform-capability read port") y `openspec/specs/cross-bc-ports/spec.md`.

### Anchor patterns

Un futuro guard debe vigilar:

- Cualquier `*.adapter.ts` o `*.port.ts` cross-BC bajo `backend/src/@app/**/infrastructure/adapters/**`
  o `@app/**/ports/**`: ubicación incorrecta, deben vivir en `@bridges/`.
- Un import en un archivo bajo `backend/src/@app/<bc>/**` que resuelva a `@app/<other-bc>/**` o
  `@api/<other-bc>/**` (cross-`@app` directo): viola la separación; debe pasar por un port de
  `@bridges/`.
- Un `bridges.module.ts` que exporte clases de adapter o services concretos del supplier en lugar de
  solo los Symbols (tokens).

### Reglas relacionadas

- **HR-PORTS-001** — el patrón ports/adapters como default para deps cross-layer `@aurora ↔ app`;
  misma mecánica de dependency inversion, distinta frontera (framework↔app vs BC↔BC).
