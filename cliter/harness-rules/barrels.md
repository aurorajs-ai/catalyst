---
scope: project
bounded_contexts: []
last_updated: 2026-06-03
keywords:
  - barrel
  - barrel import
  - import por barrel
  - sub-barrel
  - deep import
  - deep-path import
  - import profundo
  - index.ts
  - public module surface
  - superficie pública del módulo
  - module encapsulation
  - encapsulamiento de módulo
  - bounded-contexts frontend
paths:
  - backend/src/@api/**
  - backend/src/@app/**
  - backend/src/@bridges/**
  - backend/src/@aurora/**
  - frontend/src/@aurora/**
  - frontend/src/app/domains/admin/bounded-contexts/**
---

# Imports por barrel (módulo y sub-barrel público)

> **Glosario**:
>
> - **Barrel**: el `index.ts` de un módulo que re-exporta su superficie pública.
> - **Sub-barrel público**: una subcarpeta del módulo con su PROPIO `index.ts` que expone una
>   superficie acotada (p.ej. `domain/ports`, `ports`, `infrastructure/guards`). Importar de él
>   es válido.
> - **Deep-path import**: import que apunta a un FICHERO de implementación interno
>   (`.../services/x.service`, `.../strategies/x.strategy`, `.../data-access/x.config`) en vez de
>   a un barrel.
> - **`[bc]/[module]`**: estructura `<alias-raíz>/<bounded-context>/<módulo>` común a `@api`,
>   `@app` y `@bridges` (p.ej. `@app/o-auth/shared`, `@bridges/o-auth/client`).
> - **Módulo de framework (`@aurora`)**: no es un BC. Backend: `@aurora/modules/<module>` (con
>   barrel) + áreas como `@aurora/decorators`; los ficheros sueltos de primer nivel sin barrel
>   (`@aurora/shared.module`, `@aurora/core.module`) se importan directamente. Frontend: `@aurora`
>   es un alias a un ÚNICO barrel (`src/@aurora/index.ts`), siempre `from '@aurora'`.

---

## HR-BARRELS-001 — Importar activos por barrel (módulo o sub-barrel público), no por deep-path

| Campo     | Valor                                                                                                                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                                                                                                                                       |
| Severidad | `informational`                                                                                                                                                                                                              |
| Origen    | Decisión de equipo (sesión 2026-06-03): consolidar los imports entre módulos sobre el barrel público. Aplicado a `@app/o-auth/shared`, `@bridges/o-auth/client` y `@bridges/iam/<module>`; ampliado a `@aurora` (back+front) y a los BC de frontend en la misma sesión. |

### Enunciado

Un activo de un módulo se importa a través de un **barrel** (`index.ts`): el del módulo
(`<alias>/<bc>/<module>`) o un **sub-barrel público** del módulo (una subcarpeta con su propio
`index.ts` que expone una superficie acotada, p.ej. `.../domain/ports`, `.../ports`,
`.../infrastructure/guards`). NUNCA por **deep-path a un fichero de implementación**
(`.../services/x.service`, `.../strategies/x.strategy`, `.../data-access/x.config`). El barrel es
la superficie pública; los ficheros internos son detalle de implementación y no deben aparecer en
el import specifier de OTRO módulo. Si el activo no está expuesto, se AÑADE al `index.ts`
correspondiente (del módulo o de un sub-barrel) y se importa por barrel.

Importar de un sub-barrel acotado en vez del barrel raíz no solo es válido: a veces es
OBLIGATORIO. Ej.: los contratos de `@aurora/modules/authentication/domain/ports` (Symbols +
interfaces, cero side-effects) se importan por ese sub-barrel para NO arrastrar el
`AuthenticationModule` vía el barrel raíz, respetando HR-MODGRAPH-001 (authentication es hoja).

**Alcance.** Backend: `@api`, `@app`, `@bridges` (`[bc]/[module]`) y `@aurora`
(`@aurora/modules/<module>`, `@aurora/decorators`, …; ficheros sueltos de primer nivel sin barrel
se importan directamente). Frontend: `@aurora` (barrel único, siempre `from '@aurora'`) y los BC
bajo `app/domains/admin/bounded-contexts/<bc>/<module>` y `<bc>/shared` (cada uno con su `index.ts`).

La regla gobierna la **FORMA** del import, no su **legitimidad**: qué módulo puede importar de cuál
lo siguen gobernando HR-BRIDGES-001 (cross-BC SOLO vía un port en `@bridges/`) y HR-MODULES-001.
Usar la forma barrel NUNCA autoriza un import cross-BC que esas reglas prohíben.

### Casos exhaustivos

| #   | Situación                                                                                                            | ¿Permitido? | Acción correcta                                                                            |
| --- | -------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------ |
| 1   | Importar de otro módulo por su barrel: `from '@app/o-auth/shared'`                                                    | SÍ          | Forma canónica: importar del `index.ts` del módulo.                                        |
| 2   | Importar de un sub-barrel público (carpeta con `index.ts`): `from '@aurora/modules/authentication/domain/ports'`     | SÍ          | Válido — y a veces obligatorio para no arrastrar el módulo (HR-MODGRAPH-001).              |
| 3   | Deep-path a un fichero de implementación: `from '@app/o-auth/shared/services/token-retention.service'`               | **NO**      | Exportar el activo en el `index.ts` (del módulo o de un sub-barrel) e importar por barrel. |
| 4   | El activo no está expuesto por ningún barrel                                                                          | SÍ          | Añadir `export * from './…'` al `index.ts` correspondiente; luego importar por barrel.     |
| 5   | Usar la forma barrel para cruzar a OTRO BC (`@app/<other-bc>/…`) y saltarse la frontera                              | **NO**      | No autoriza cross-BC: va por un port en `@bridges/` (HR-BRIDGES-001).                      |
| 6   | Imports relativos DENTRO del mismo módulo (`./…`) o los re-exports del propio `index.ts`                             | SÍ          | Lo interno del módulo usa rutas relativas; la regla aplica a imports ENTRE módulos.        |
| 7   | Fichero suelto de primer nivel de `@aurora` (backend) sin barrel (`@aurora/shared.module`, `@aurora/core.module`)    | SÍ          | No es un módulo con barrel: el import directo del fichero es correcto.                     |
| 8   | Frontend — deep-path a un fichero de otro módulo BC: `from '…/bounded-contexts/iam/user/data-access/user.list-config'` | **NO**      | Importar del barrel del módulo: `…/bounded-contexts/iam/user` (o `iam/shared`).            |
| 9   | Frontend — importar de `@aurora`: `from '@aurora'`                                                                    | SÍ          | Barrel único del frontend; nunca subrutas (el alias no las resuelve).                      |

### Anchor patterns

Un futuro guard (lint) debe vigilar — el discriminante es **fichero-de-implementación vs
carpeta-con-`index.ts`**, NO la profundidad de segmentos (una heurística por profundidad daría
falsos positivos en sub-barrels):

- **Backend**: un import bajo `@(api|app|bridges)/<bc>/<module>/…` o `@aurora/modules/<module>/…`
  cuyo destino es un FICHERO `.ts` de implementación (no una carpeta con `index.ts`). Importar de
  un sub-barrel (carpeta con `index.ts`: `ports`, `domain/ports`, `infrastructure/guards`) NO es
  violación.
- **Frontend**: un import a `app/domains/admin/bounded-contexts/<bc>/<module>/<subdir>/<file>` que
  apunta a un fichero interno en vez de al barrel `<bc>/<module>` o `<bc>/shared`. `@aurora` debe
  ser siempre `from '@aurora'` (sin subrutas; el alias no las resuelve).
- **Excepciones legítimas**: imports relativos `./…` internos al propio módulo; los
  `export * from './…'` del propio `index.ts`; los ficheros sueltos de primer nivel de `@aurora`
  backend; y cualquier sub-barrel público (carpeta con su propio `index.ts`).

### Implementa

- `backend/src/@app/o-auth/shared/index.ts` — expone `TokenRetentionService`.
- `backend/src/@bridges/o-auth/client/index.ts` — expone `OAuthClientReaderAdapter`.
- `backend/src/@bridges/iam/account/index.ts`, `bounded-context/index.ts`, `permission/index.ts`, `user/index.ts` — exponen sus adapters.
- `backend/src/@api/o-auth/o-auth.module.ts`, `backend/src/@api/iam/iam.module.ts` — importan esos activos por barrel.

### Reglas relacionadas

- **HR-BRIDGES-001** — gobierna QUÉ se importa cross-BC (vía port en `@bridges/`); HR-BARRELS-001 gobierna la FORMA (barrel) del import legítimo, sin relevar fronteras.
- **HR-MODGRAPH-001** — la razón por la que un sub-barrel acotado (`domain/ports`) es a veces obligatorio: importar por el barrel raíz arrastraría el `AuthenticationModule` (hoja) y arriesgaría un ciclo.
- **HR-MODULES-001** — barrel-and-spread para el registro en módulos; misma filosofía del barrel como superficie pública.
- **HR-FLOWS-001** — barrel-and-spread de flows hand-written; consistente con esta convención.
