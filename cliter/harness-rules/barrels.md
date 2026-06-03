---
scope: project
bounded_contexts: []
last_updated: 2026-06-03
keywords:
  - barrel
  - barrel import
  - import por barrel
  - deep import
  - deep-path import
  - import profundo
  - index.ts
  - public module surface
  - superficie pública del módulo
  - module encapsulation
  - encapsulamiento de módulo
paths:
  - backend/src/@api/**
  - backend/src/@app/**
  - backend/src/@bridges/**
---

# Imports por barrel (`[bc]/[module]`)

> **Glosario**:
>
> - **Barrel**: el `index.ts` de un módulo que re-exporta su superficie pública.
> - **Deep-path import**: import que apunta a un fichero interno del módulo
>   (`.../services/x.service`) en vez de a su barrel.
> - **`[bc]/[module]`**: estructura `<alias-raíz>/<bounded-context>/<módulo>` común a
>   `@api`, `@app` y `@bridges` (p.ej. `@app/o-auth/shared`, `@bridges/o-auth/client`).

---

## HR-BARRELS-001 — Importar activos por el barrel del módulo, no por deep-path

| Campo     | Valor                                                                                                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                                                                                                   |
| Severidad | `informational`                                                                                                                                                                           |
| Origen    | Decisión de equipo (sesión 2026-06-03): consolidar los imports entre módulos sobre el barrel público. Aplicado primero a `@app/o-auth/shared` (TokenRetentionService) y `@bridges/o-auth/client` (OAuthClientReaderAdapter). |

### Enunciado

Un activo de un módulo se importa a través del **barrel público del módulo**
(`<alias>/<bc>/<module>`, que resuelve a su `index.ts`), NUNCA por **deep-path** a un
fichero interno (`<alias>/<bc>/<module>/<subdir>/<file>`). El barrel es la superficie
pública del módulo; sus rutas internas (`services/`, `application/`, `infrastructure/`,
`functions/`, `adapters/`, `domain/`, …) son detalle de implementación y no deben
aparecer en el import specifier de OTRO módulo. Aplica a todo alias con estructura
`[bc]/[module]`: `@api`, `@app`, `@bridges`. Si el activo no está expuesto, se AÑADE al
`index.ts` del módulo de origen y se importa por el barrel.

La regla gobierna la **FORMA** del import, no su **legitimidad**: qué módulo puede
importar de cuál lo siguen gobernando HR-BRIDGES-001 (cross-BC SOLO vía un port en
`@bridges/`) y HR-MODULES-001. Usar la forma barrel NUNCA autoriza un import cross-BC
que esas reglas prohíben.

### Casos exhaustivos

| #   | Situación                                                                                       | ¿Permitido? | Acción correcta                                                                               |
| --- | ----------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| 1   | Importar un activo de otro módulo desde su barrel: `import { X } from '@app/o-auth/shared'`      | SÍ          | Forma canónica: importar del `index.ts` del módulo.                                           |
| 2   | Deep-path a un fichero interno: `import { X } from '@app/o-auth/shared/services/x.service'`      | **NO**      | Exportar el activo en el `index.ts` del módulo e importar desde `@app/o-auth/shared`.         |
| 3   | El activo aún no está expuesto por el barrel del módulo de origen                                | SÍ          | Añadir `export * from './…'` al `index.ts` del módulo; luego importar por el barrel.          |
| 4   | Usar la forma barrel para importar de OTRO BC (`@app/<other-bc>/…`) y saltarse la frontera       | **NO**      | La forma barrel no autoriza cross-BC: va por un port en `@bridges/` (HR-BRIDGES-001).         |
| 5   | Imports relativos DENTRO del mismo módulo (`./…`) o los re-exports del propio `index.ts`         | SÍ          | Lo interno del módulo usa rutas relativas; la regla aplica a imports ENTRE módulos vía alias. |

### Anchor patterns

Un futuro guard (lint) debe vigilar:

- Un import specifier que matchea `@(api|app|bridges)/<bc>/<module>/…` con ≥1 segmento
  TRAS `<module>` (penetra subcarpetas internas: `/services/`, `/application/`,
  `/infrastructure/`, `/functions/`, `/adapters/`, `/domain/`, …) en vez de parar en el
  barrel `@<alias>/<bc>/<module>`. Heurística regex: `from '@(app|api|bridges)/[^/]+/[^/]+/.+'`.
- Excepción legítima: imports relativos `./…` internos al propio módulo y los
  `export * from './…'` del propio `index.ts` (un barrel SÍ apunta a sus ficheros internos).

### Implementa

- `backend/src/@app/o-auth/shared/index.ts` — expone `TokenRetentionService`.
- `backend/src/@bridges/o-auth/client/index.ts` — expone `OAuthClientReaderAdapter`.
- `backend/src/@api/o-auth/o-auth.module.ts` — importa ambos por barrel (`@app/o-auth/shared`, `@bridges/o-auth/client`).

### Reglas relacionadas

- **HR-BRIDGES-001** — gobierna QUÉ se importa cross-BC (vía port en `@bridges/`); HR-BARRELS-001 gobierna la FORMA (barrel) del import legítimo, sin relevar fronteras.
- **HR-MODULES-001** — barrel-and-spread para el registro en módulos; misma filosofía del barrel como superficie pública.
- **HR-FLOWS-001** — barrel-and-spread de flows hand-written; consistente con esta convención.
