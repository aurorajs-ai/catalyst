---
scope: project
bounded_contexts: []
last_updated: 2026-10-18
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
  - apps frontend
  - bridges barrel
  - superficie de consumo
  - consumer surface
  - wiring surface
  - superficie de wiring
  - adapters sub-barrel
  - code splitting
  - code-splitting
  - chunk boundary
  - límite de chunk
  - lazy route
  - ruta lazy
paths:
  - backend/src/@api/**
  - backend/src/@app/**
  - backend/src/@bridges/**
  - backend/src/@aurora/**
  - frontend/src/@aurora/**
  - frontend/src/app/domains/admin/apps/**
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
>   expone un barrel raíz (`src/@aurora/index.ts`, siempre `from '@aurora'`) MÁS un conjunto de
>   **sub-barrel aliases declarados explícitamente** en `frontend/tsconfig.json`
>   (`@aurora/components`, `@aurora/modules/health`, …, HR-BARRELS-005); un specifier que nombra
>   un fichero de implementación NO está en esa tabla y simplemente no resuelve.

---

## HR-BARRELS-001 — Importar activos por barrel (módulo o sub-barrel público), no por deep-path

| Campo     | Valor                                                                                                                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                                                                                                                                                    |
| Severidad | `informational`                                                                                                                                                                                                              |
| Origen    | Decisión de equipo (sesión 2026-06-03): consolidar los imports entre módulos sobre el barrel público. Aplicado a `@app/o-auth/shared`, `@bridges/o-auth/client` y `@bridges/iam/<module>`; ampliado a `@aurora` (back+front) y a los BC de frontend en la misma sesión. Sustituida por **HR-BARRELS-003** (change `reduce-frontend-eager-payload`). |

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
bajo `app/domains/admin/apps/<bc>/<module>` y `<bc>/shared` (cada uno con su `index.ts`).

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
| 8   | Frontend — deep-path a un fichero de otro módulo BC: `from '…/apps/iam/user/data-access/user.list-config'` | **NO**      | Importar del barrel del módulo: `…/apps/iam/user` (o `iam/shared`).            |
| 9   | Frontend — importar de `@aurora`: `from '@aurora'`                                                                    | SÍ          | Barrel único del frontend; nunca subrutas (el alias no las resuelve).                      |

### Anchor patterns

Un futuro guard (lint) debe vigilar — el discriminante es **fichero-de-implementación vs
carpeta-con-`index.ts`**, NO la profundidad de segmentos (una heurística por profundidad daría
falsos positivos en sub-barrels):

- **Backend**: un import bajo `@(api|app|bridges)/<bc>/<module>/…` o `@aurora/modules/<module>/…`
  cuyo destino es un FICHERO `.ts` de implementación (no una carpeta con `index.ts`). Importar de
  un sub-barrel (carpeta con `index.ts`: `ports`, `domain/ports`, `infrastructure/guards`) NO es
  violación.
- **Frontend**: un import a `app/domains/admin/apps/<bc>/<module>/<subdir>/<file>` que
  apunta a un fichero interno en vez de al barrel `<bc>/<module>` o `<bc>/shared`. `@aurora` debe
  ser siempre `from '@aurora'` (sin subrutas; el alias no las resuelve).
- **Excepciones legítimas**: imports relativos `./…` internos al propio módulo; los
  `export * from './…'` del propio `index.ts`; los ficheros sueltos de primer nivel de `@aurora`
  backend; y cualquier sub-barrel público (carpeta con su propio `index.ts`).

### Implementa

- `backend/src/@app/o-auth/shared/index.ts` — expone `TokenRetentionService`.
- `backend/src/@bridges/iam/permission/index.ts` — barrel de consumo de un módulo de `@bridges` (la composición de superficies de `@bridges` la gobierna HR-BARRELS-002).
- `backend/src/@api/o-auth/o-auth.module.ts`, `backend/src/@api/iam/iam.module.ts` — importan los adapters por sub-barrel público.
- `scripts/harness-rules/lint-barrels.ts` — lint determinista de los anchor patterns de HR-BARRELS-004 y HR-BARRELS-002; superficies: `pnpm hr:lint-barrels` (full/staged), pre-commit staged (`.husky/pre-commit`), PostToolUse por-fichero (`.claude/hooks/lint-barrels.ts`).

### Reglas relacionadas

- **HR-BARRELS-002** — composición de superficies en `@bridges`: qué exporta el barrel de módulo y qué el sub-barrel `adapters/`. HR-BARRELS-001 gobierna la FORMA del import; la 002, el CONTENIDO de cada barrel.
- **HR-BRIDGES-001** — gobierna QUÉ se importa cross-BC (vía port en `@bridges/`); HR-BARRELS-001 gobierna la FORMA (barrel) del import legítimo, sin relevar fronteras.
- **HR-MODGRAPH-001** — la razón por la que un sub-barrel acotado (`domain/ports`) es a veces obligatorio: importar por el barrel raíz arrastraría el `AuthenticationModule` (hoja) y arriesgaría un ciclo.
- **HR-MODULES-001** — barrel-and-spread para el registro en módulos; misma filosofía del barrel como superficie pública.
- **HR-FLOWS-001** — barrel-and-spread de flows hand-written; consistente con esta convención.
- **HR-BARRELS-005** — regla sustituta activa (vía **HR-BARRELS-003** y **HR-BARRELS-004**, sustitutas intermedias ya derogadas — ver sus `### Derogación`).

### Derogación

**2026-09-01**: el frontend `@aurora` deja de ser un barrel único (`siempre from '@aurora'`) para
exponer, ADEMÁS del barrel raíz, un conjunto de sub-barrel aliases declarados en
`frontend/tsconfig.json` (change `reduce-frontend-eager-payload`), lo que hace falso el glosario y
el Caso #9 de esta regla; sustituida por **HR-BARRELS-003**, que conserva el resto del enunciado sin
cambios.

---

## HR-BARRELS-003 — Importar activos por barrel (módulo o sub-barrel público), no por deep-path

| Campo     | Valor                                                                                                                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                                                                                                                                                    |
| Severidad | `informational`                                                                                                                                                                                                              |
| Origen    | Sustituye a **HR-BARRELS-001** (`derogated` 2026-09-01): change `reduce-frontend-eager-payload`. El frontend `@aurora` deja de ser un barrel único y pasa a exponer, además del barrel raíz, un conjunto de sub-barrel aliases declarados explícitamente en `frontend/tsconfig.json` (`@aurora/components`, `@aurora/modules/health`, …). El resto del enunciado y de la matriz de casos de HR-BARRELS-001 se conserva sin cambios. Sustituida por **HR-BARRELS-004** (defecto de proceso, T-45, ver `### Derogación`). |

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
se importan directamente). Frontend: `@aurora` expone un **barrel raíz** (`from '@aurora'`) MÁS un
conjunto de **sub-barrel aliases declarados explícitamente** en `frontend/tsconfig.json`
(`@aurora/components`, `@aurora/modules/health`, …) — importar de un alias declarado es válido; un
specifier que nombra un fichero de implementación sigue prohibido y, al no estar en esa tabla,
simplemente NO RESUELVE. Y los BC bajo `app/domains/admin/apps/<bc>/<module>` y `<bc>/shared`
(cada uno con su `index.ts`).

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
| 8   | Frontend — deep-path a un fichero de otro módulo BC: `from '…/apps/iam/user/data-access/user.list-config'` | **NO**      | Importar del barrel del módulo: `…/apps/iam/user` (o `iam/shared`).            |
| 9   | Frontend — importar de un sub-barrel `@aurora` declarado en `frontend/tsconfig.json`: `from '@aurora'`, `from '@aurora/components'`, `from '@aurora/modules/health'` | SÍ          | Barrel raíz o alias declarado — ambos son superficie pública; un specifier que nombra un fichero de implementación no está en la tabla y no resuelve. |

### Anchor patterns

Un futuro guard (lint) debe vigilar — el discriminante es **fichero-de-implementación vs
carpeta-con-`index.ts`**, NO la profundidad de segmentos (una heurística por profundidad daría
falsos positivos en sub-barrels):

- **Backend**: un import bajo `@(api|app|bridges)/<bc>/<module>/…` o `@aurora/modules/<module>/…`
  cuyo destino es un FICHERO `.ts` de implementación (no una carpeta con `index.ts`). Importar de
  un sub-barrel (carpeta con `index.ts`: `ports`, `domain/ports`, `infrastructure/guards`) NO es
  violación.
- **Frontend**: un import a `app/domains/admin/apps/<bc>/<module>/<subdir>/<file>` que
  apunta a un fichero interno en vez de al barrel `<bc>/<module>` o `<bc>/shared`. `@aurora` acepta
  el barrel raíz (`from '@aurora'`) y cualquier sub-barrel alias declarado en
  `frontend/tsconfig.json`; un specifier RELATIVO que escapa a un fichero interno de `@aurora`
  bypaseando esa tabla es violación igual que un deep-path por alias.
- **Excepciones legítimas**: imports relativos `./…` internos al propio módulo; los
  `export * from './…'` del propio `index.ts`; los ficheros sueltos de primer nivel de `@aurora`
  backend; y cualquier sub-barrel público (carpeta con su propio `index.ts`).

### Implementa

- `frontend/tsconfig.json` — tabla de sub-barrel aliases declarados del `@aurora` frontend (D1 de `reduce-frontend-eager-payload`).
- `scripts/harness-rules/lint-barrels.ts` — lint determinista de los anchor patterns de HR-BARRELS-004 y HR-BARRELS-002; superficies: `pnpm hr:lint-barrels` (full/staged), pre-commit staged (`.husky/pre-commit`), PostToolUse por-fichero (`.claude/hooks/lint-barrels.ts`).

### Reglas relacionadas

- **HR-BARRELS-001** — regla derogada que esta sustituye; misma FORMA de import, solo cambia la Alcance frontend.
- **HR-BARRELS-002** — composición de superficies en `@bridges`: qué exporta el barrel de módulo y qué el sub-barrel `adapters/`. HR-BARRELS-003 gobierna la FORMA del import; la 002, el CONTENIDO de cada barrel.
- **HR-BRIDGES-001** — gobierna QUÉ se importa cross-BC (vía port en `@bridges/`); HR-BARRELS-003 gobierna la FORMA (barrel) del import legítimo, sin relevar fronteras.
- **HR-MODGRAPH-001** — la razón por la que un sub-barrel acotado (`domain/ports`) es a veces obligatorio: importar por el barrel raíz arrastraría el `AuthenticationModule` (hoja) y arriesgaría un ciclo.
- **HR-MODULES-001** — barrel-and-spread para el registro en módulos; misma filosofía del barrel como superficie pública.
- **HR-FLOWS-001** — barrel-and-spread de flows hand-written; consistente con esta convención.
- **HR-BARRELS-004** — regla sustituta, activa desde 2026-09-11 y derogada 2026-10-18 en favor de **HR-BARRELS-005** (ver `### Derogación`).

### Derogación

**2026-09-11**: en revisión se detectó que la excepción por `import()` dinámico de rutas lazy
(T-45, caso 10) se había registrado editando EN SITIO el `### Enunciado`, la matriz de
`### Casos exhaustivos` y el `### Anchor patterns` de esta regla, en vez de derogar y crear una
regla nueva — violación de la convención 7 de `catalyst-harness-rules-guard` ("cambios semánticos = derogar
+ crear con id nuevo", anti-patrón 3). Se deroga esta regla y se sustituye por **HR-BARRELS-004**,
que incorpora la excepción como caso nuevo y la declara explícitamente en su propio `### Enunciado`
para que no contradiga su propia matriz de casos.

---

## HR-BARRELS-004 — Importar activos por barrel (módulo o sub-barrel público), no por deep-path

| Campo     | Valor                                                                                                                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado    | `derogated` |
| Severidad | `informational`                                                                                                                                                                                                              |
| Origen    | Sustituye a **HR-BARRELS-003** (`derogated` 2026-09-11): defecto de proceso detectado en revisión — la excepción por `import()` dinámico de rutas lazy (T-45) se había registrado editando EN SITIO el `### Enunciado` y la matriz de `### Casos exhaustivos` de HR-BARRELS-003 en vez de derogar y crear una regla nueva (convención 7 de `catalyst-harness-rules-guard`). El resto del enunciado y de la matriz de casos de HR-BARRELS-003 se conserva sin cambios; esta regla añade el caso 10 (excepción por FORMA para `import()` dinámico) y lo declara explícitamente en el `### Enunciado`, para que el enunciado no contradiga su propia matriz de casos. Sustituida por **HR-BARRELS-005** (T-235, ver `### Derogación`). |

### Enunciado

Un activo de un módulo se importa a través de un **barrel** (`index.ts`): el del módulo
(`<alias>/<bc>/<module>`) o un **sub-barrel público** del módulo (una subcarpeta con su propio
`index.ts` que expone una superficie acotada, p.ej. `.../domain/ports`, `.../ports`,
`.../infrastructure/guards`). NUNCA por **deep-path a un fichero de implementación**
(`.../services/x.service`, `.../strategies/x.strategy`, `.../data-access/x.config`). El barrel es
la superficie pública; los ficheros internos son detalle de implementación y no deben aparecer en
el import specifier de OTRO módulo. Si el activo no está expuesto, se AÑADE al `index.ts`
correspondiente (del módulo o de un sub-barrel) y se importa por barrel.

**Excepción por FORMA — `import()` dinámico**: el specifier de un `import('...')` con literal
como target de una ruta lazy (típicamente `loadComponent`/`loadChildren` de una ruta Angular en un
`*.routes.ts`) queda EXENTO de esta regla sea cual sea su profundidad — es el límite de
code-splitting que Angular usa para emitir un chunk propio por ruta; enrutarlo por un barrel
arrastraría el módulo entero al chunk, la regresión que esta regla existe para evitar. La excepción
es de la FORMA del import (`import(...)` con literal), NUNCA del fichero: un `import ... from '...'`
ESTÁTICO al mismo target, o en el mismo `*.routes.ts` (p.ej. un resolver), sigue siendo deep-path
prohibido.

Importar de un sub-barrel acotado en vez del barrel raíz no solo es válido: a veces es
OBLIGATORIO. Ej.: los contratos de `@aurora/modules/authentication/domain/ports` (Symbols +
interfaces, cero side-effects) se importan por ese sub-barrel para NO arrastrar el
`AuthenticationModule` vía el barrel raíz, respetando HR-MODGRAPH-001 (authentication es hoja).

**Alcance.** Backend: `@api`, `@app`, `@bridges` (`[bc]/[module]`) y `@aurora`
(`@aurora/modules/<module>`, `@aurora/decorators`, …; ficheros sueltos de primer nivel sin barrel
se importan directamente). Frontend: `@aurora` expone un **barrel raíz** (`from '@aurora'`) MÁS un
conjunto de **sub-barrel aliases declarados explícitamente** en `frontend/tsconfig.json`
(`@aurora/components`, `@aurora/modules/health`, …) — importar de un alias declarado es válido; un
specifier que nombra un fichero de implementación sigue prohibido y, al no estar en esa tabla,
simplemente NO RESUELVE. Y los BC bajo `app/domains/admin/apps/<bc>/<module>` y `<bc>/shared`
(cada uno con su `index.ts`).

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
| 8   | Frontend — deep-path a un fichero de otro módulo BC: `from '…/apps/iam/user/data-access/user.list-config'` | **NO**      | Importar del barrel del módulo: `…/apps/iam/user` (o `iam/shared`).            |
| 9   | Frontend — importar de un sub-barrel `@aurora` declarado en `frontend/tsconfig.json`: `from '@aurora'`, `from '@aurora/components'`, `from '@aurora/modules/health'` | SÍ          | Barrel raíz o alias declarado — ambos son superficie pública; un specifier que nombra un fichero de implementación no está en la tabla y no resuelve. |
| 10  | Frontend — `import()` dinámico con literal como target de una ruta lazy, en un `*.routes.ts`: `loadComponent: () => import('./queue/features/queue-list.component')` | SÍ          | Excepción por FORMA (T-45): el specifier de un `import()` dinámico es el límite de code-splitting que Angular usa para emitir un chunk propio por ruta — enrutarlo por un barrel arrastraría el módulo entero al chunk, la regresión que esta regla existe para evitar. La excepción es de la FORMA del import, NUNCA del fichero: un `import ... from '...'` ESTÁTICO al mismo target, o en el mismo `*.routes.ts` (p.ej. un resolver), sigue siendo deep-path prohibido. |

### Anchor patterns

Un futuro guard (lint) debe vigilar — el discriminante es **fichero-de-implementación vs
carpeta-con-`index.ts`**, NO la profundidad de segmentos (una heurística por profundidad daría
falsos positivos en sub-barrels):

- **Backend**: un import bajo `@(api|app|bridges)/<bc>/<module>/…` o `@aurora/modules/<module>/…`
  cuyo destino es un FICHERO `.ts` de implementación (no una carpeta con `index.ts`). Importar de
  un sub-barrel (carpeta con `index.ts`: `ports`, `domain/ports`, `infrastructure/guards`) NO es
  violación.
- **Frontend**: un import a `app/domains/admin/apps/<bc>/<module>/<subdir>/<file>` que
  apunta a un fichero interno en vez de al barrel `<bc>/<module>` o `<bc>/shared`. `@aurora` acepta
  el barrel raíz (`from '@aurora'`) y cualquier sub-barrel alias declarado en
  `frontend/tsconfig.json`; un specifier RELATIVO que escapa a un fichero interno de `@aurora`
  bypaseando esa tabla es violación igual que un deep-path por alias.
- **Excepción por FORMA — `import()` dinámico (T-45, caso 10)**: un `import('...')` con literal
  (típicamente `loadComponent`/`loadChildren` de una ruta Angular en un `*.routes.ts`) queda EXENTO
  de esta regla sea cual sea su profundidad — es el límite de code-splitting que la propia regla
  protege (evitar el eager payload que un barrel de grupo arrastraría, la regresión de
  `reduce-frontend-eager-payload`). La exención es de la FORMA (`import(...)` con literal), NUNCA
  del nombre de fichero: NO se exime `*.routes.ts` en bloque — un `import ... from '...'` ESTÁTICO
  en ese mismo fichero (p.ej. un resolver importado por deep-path) sigue gobernado y reportándose.
- **Excepciones legítimas**: imports relativos `./…` internos al propio módulo; los
  `export * from './…'` del propio `index.ts`; los ficheros sueltos de primer nivel de `@aurora`
  backend; y cualquier sub-barrel público (carpeta con su propio `index.ts`).

### Implementa

- `frontend/tsconfig.json` — tabla de sub-barrel aliases declarados del `@aurora` frontend (D1 de `reduce-frontend-eager-payload`).
- `scripts/harness-rules/lint-barrels.ts` — lint determinista de los anchor patterns de HR-BARRELS-004 y HR-BARRELS-002; superficies: `pnpm hr:lint-barrels` (full/staged), pre-commit staged (`.husky/pre-commit`), PostToolUse por-fichero (`.claude/hooks/lint-barrels.ts`).

### Reglas relacionadas

- **HR-BARRELS-005** — regla sustituta activa desde 2026-10-18 (ver `### Derogación`).
- **HR-BARRELS-003** — regla derogada que esta sustituye; mismo enunciado y Alcance, solo añade la excepción por FORMA del `import()` dinámico (T-45) y la declara en el `### Enunciado` (defecto de proceso corregido: ver `### Derogación` de HR-BARRELS-003).
- **HR-BARRELS-002** — composición de superficies en `@bridges`: qué exporta el barrel de módulo y qué el sub-barrel `adapters/`. HR-BARRELS-004 gobierna la FORMA del import; la 002, el CONTENIDO de cada barrel.
- **HR-BRIDGES-001** — gobierna QUÉ se importa cross-BC (vía port en `@bridges/`); HR-BARRELS-004 gobierna la FORMA (barrel) del import legítimo, sin relevar fronteras.
- **HR-MODGRAPH-001** — la razón por la que un sub-barrel acotado (`domain/ports`) es a veces obligatorio: importar por el barrel raíz arrastraría el `AuthenticationModule` (hoja) y arriesgaría un ciclo.
- **HR-MODULES-001** — barrel-and-spread para el registro en módulos; misma filosofía del barrel como superficie pública.
- **HR-FLOWS-001** — barrel-and-spread de flows hand-written; consistente con esta convención.

### Derogación

**2026-10-18** (T-235): esta regla marcaba como violación el import por deep-path (hoja) entre
módulos del mismo BC de `@app` (335 hallazgos medidos en el repo, 333 intra-BC). Ese deep-path es
el arreglo documentado cuando un import por barrel entre módulos cierra un require circular y
NestJS arranca con un provider `undefined` (31 sitios lo aplican a propósito), y la plantilla del
schema drizzle lo emite deliberadamente: la regla señalaba el arreglo correcto. Se deroga y se
sustituye por **HR-BARRELS-005**, idéntica salvo una excepción: origen y destino bajo el mismo
`backend/src/@app/<bc>/`.

---

## HR-BARRELS-005 — Importar activos por barrel (módulo o sub-barrel público), no por deep-path

| Campo     | Valor                                                                                                                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado    | `active` |
| Severidad | `informational`                                                                                                                                                                                                              |
| Origen    | Sustituye a **HR-BARRELS-004** (`derogated` 2026-10-18, T-235): 004 marcaba como violación el import por deep-path (hoja) entre módulos del mismo BC de `@app`, que es el arreglo documentado cuando un import por barrel entre módulos cierra un require circular (NestJS arranca con un provider `undefined`) y que la plantilla del schema drizzle emite a propósito (`__bounded_context_name__-drizzle-__module_name__.schema.ts.eta`: un barrel arrastraría el grafo del módulo, posiblemente cíclico, al parser de drizzle-kit). El resto del enunciado y de la matriz de casos de HR-BARRELS-004 se conserva sin cambios; esta regla añade el caso 11 (exención por BC compartido en `@app`) y lo declara en el `### Enunciado`, en la matriz y en `### Anchor patterns`. |

### Enunciado

Un activo de un módulo se importa a través de un **barrel** (`index.ts`): el del módulo
(`<alias>/<bc>/<module>`) o un **sub-barrel público** del módulo (una subcarpeta con su propio
`index.ts` que expone una superficie acotada, p.ej. `.../domain/ports`, `.../ports`,
`.../infrastructure/guards`). NUNCA por **deep-path a un fichero de implementación**
(`.../services/x.service`, `.../strategies/x.strategy`, `.../data-access/x.config`). El barrel es
la superficie pública; los ficheros internos son detalle de implementación y no deben aparecer en
el import specifier de OTRO módulo. Si el activo no está expuesto, se AÑADE al `index.ts`
correspondiente (del módulo o de un sub-barrel) y se importa por barrel.

**Excepción por FORMA — `import()` dinámico**: el specifier de un `import('...')` con literal
como target de una ruta lazy (típicamente `loadComponent`/`loadChildren` de una ruta Angular en un
`*.routes.ts`) queda EXENTO de esta regla sea cual sea su profundidad — es el límite de
code-splitting que Angular usa para emitir un chunk propio por ruta; enrutarlo por un barrel
arrastraría el módulo entero al chunk, la regresión que esta regla existe para evitar. La excepción
es de la FORMA del import (`import(...)` con literal), NUNCA del fichero: un `import ... from '...'`
ESTÁTICO al mismo target, o en el mismo `*.routes.ts` (p.ej. un resolver), sigue siendo deep-path
prohibido.

**Excepción por BC compartido — `@app`**: un import cuyo fichero ORIGEN está bajo
`backend/src/@app/<bc>/` y cuyo destino resuelto está bajo `backend/src/@app/<bc>/` (el MISMO
`<bc>`) queda EXENTO de esta regla, sea cual sea la forma del specifier (alias `@app/...` o
relativo) y tanto en ficheros de código como en `*.spec.ts`. Dentro de un BC, un import por barrel
entre módulos suele cerrar un require circular; el deep-path (hoja) es el arreglo documentado. La
exención es solo `@app/<bc>` → `@app/<bc>`: NO alcanza a `@api/<bc>` → `@app/<bc>`, a nada hacia
`@bridges` ni `@aurora`, a imports cross-BC ni al frontend, que siguen gobernados.

Importar de un sub-barrel acotado en vez del barrel raíz no solo es válido: a veces es
OBLIGATORIO. Ej.: los contratos de `@aurora/modules/authentication/domain/ports` (Symbols +
interfaces, cero side-effects) se importan por ese sub-barrel para NO arrastrar el
`AuthenticationModule` vía el barrel raíz, respetando HR-MODGRAPH-001 (authentication es hoja).

**Alcance.** Backend: `@api`, `@app`, `@bridges` (`[bc]/[module]`) y `@aurora`
(`@aurora/modules/<module>`, `@aurora/decorators`, …; ficheros sueltos de primer nivel sin barrel
se importan directamente). Frontend: `@aurora` expone un **barrel raíz** (`from '@aurora'`) MÁS un
conjunto de **sub-barrel aliases declarados explícitamente** en `frontend/tsconfig.json`
(`@aurora/components`, `@aurora/modules/health`, …) — importar de un alias declarado es válido,
también cuando apunta a un solo fichero (un puerto que una instalación sustituye, p.ej.
`@aurora/components/data-table/services/data-table-views-store`); un specifier NO declarado que
nombra un fichero de implementación sigue prohibido y, al no estar en esa tabla, simplemente NO
RESUELVE. Y los BC bajo `app/domains/admin/apps/<bc>/<module>` y `<bc>/shared`
(cada uno con su `index.ts`).

La regla gobierna la **FORMA** del import, no su **legitimidad**: qué módulo puede importar de cuál
lo siguen gobernando HR-BRIDGES-001 (cross-BC SOLO vía un port en `@bridges/`) y HR-MODULES-001.
Usar la forma barrel NUNCA autoriza un import cross-BC que esas reglas prohíben.

Tampoco garantiza la ausencia de ciclos: dos imports con forma válida pueden cerrar un ciclo de
imports en ejecución (NG0919 en el frontend). La forma la revisa `pnpm hr:lint-barrels`; los ciclos
del frontend, `pnpm --filter aurora-front cycles`, que el `pre-commit` ejecuta y que bloquea el
commit. Cuando un barrel raíz cierra un ciclo, la salida es el sub-barrel acotado (caso 2).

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
| 8   | Frontend — deep-path a un fichero de otro módulo BC: `from '…/apps/iam/user/data-access/user.list-config'` | **NO**      | Importar del barrel del módulo: `…/apps/iam/user` (o `iam/shared`).            |
| 9   | Frontend — importar de un sub-barrel `@aurora` declarado en `frontend/tsconfig.json`: `from '@aurora'`, `from '@aurora/components'`, `from '@aurora/modules/health'` | SÍ          | Barrel raíz o alias declarado — ambos son superficie pública, también un alias declarado que apunta a un solo fichero (un puerto sustituible); un specifier no declarado que nombra un fichero de implementación no está en la tabla y no resuelve. |
| 10  | Frontend — `import()` dinámico con literal como target de una ruta lazy, en un `*.routes.ts`: `loadComponent: () => import('./queue/features/queue-list.component')` | SÍ          | Excepción por FORMA (T-45): el specifier de un `import()` dinámico es el límite de code-splitting que Angular usa para emitir un chunk propio por ruta — enrutarlo por un barrel arrastraría el módulo entero al chunk, la regresión que esta regla existe para evitar. La excepción es de la FORMA del import, NUNCA del fichero: un `import ... from '...'` ESTÁTICO al mismo target, o en el mismo `*.routes.ts` (p.ej. un resolver), sigue siendo deep-path prohibido. |
| 11  | Backend — import cuyo origen está bajo `@app/<bc>/` y cuyo destino resuelto está bajo `@app/<bc>/` (mismo BC), por alias o relativo, en código o spec: `from '@app/iam/role/application/create/iam-create-role.service.js'` desde `@app/iam/user/…` | SÍ          | Excepción por BC compartido (T-235): el deep-path (hoja) entre módulos del mismo BC es el arreglo documentado de un require circular. NO exime `@api/<bc>` → `@app/<bc>`, `@bridges`, `@aurora`, cross-BC ni frontend: siguen gobernados (casos 3, 5 y 8). |

### Anchor patterns

Un futuro guard (lint) debe vigilar — el discriminante es **fichero-de-implementación vs
carpeta-con-`index.ts`**, NO la profundidad de segmentos (una heurística por profundidad daría
falsos positivos en sub-barrels):

- **Backend**: un import bajo `@(api|app|bridges)/<bc>/<module>/…` o `@aurora/modules/<module>/…`
  cuyo destino es un FICHERO `.ts` de implementación (no una carpeta con `index.ts`). Importar de
  un sub-barrel (carpeta con `index.ts`: `ports`, `domain/ports`, `infrastructure/guards`) NO es
  violación.
- **Frontend**: un import a `app/domains/admin/apps/<bc>/<module>/<subdir>/<file>` que
  apunta a un fichero interno en vez de al barrel `<bc>/<module>` o `<bc>/shared`. `@aurora` acepta
  el barrel raíz (`from '@aurora'`) y cualquier sub-barrel alias declarado en
  `frontend/tsconfig.json`; un specifier RELATIVO que escapa a un fichero interno de `@aurora`
  bypaseando esa tabla es violación igual que un deep-path por alias.
- **Excepción por FORMA — `import()` dinámico (T-45, caso 10)**: un `import('...')` con literal
  (típicamente `loadComponent`/`loadChildren` de una ruta Angular en un `*.routes.ts`) queda EXENTO
  de esta regla sea cual sea su profundidad — es el límite de code-splitting que la propia regla
  protege (evitar el eager payload que un barrel de grupo arrastraría, la regresión de
  `reduce-frontend-eager-payload`). La exención es de la FORMA (`import(...)` con literal), NUNCA
  del nombre de fichero: NO se exime `*.routes.ts` en bloque — un `import ... from '...'` ESTÁTICO
  en ese mismo fichero (p.ej. un resolver importado por deep-path) sigue gobernado y reportándose.
- **Excepción por BC compartido — `@app` (T-235, caso 11)**: un import con origen bajo
  `backend/src/@app/<bc>/` y destino resuelto bajo `backend/src/@app/<bc>/` (mismo `<bc>`) queda
  EXENTO sea cual sea la forma del specifier (alias o relativo), en código y en `*.spec.ts`. La
  comparación es por BC de `@app`: `@api/<bc>` → `@app/<bc>`, cualquier cosa hacia `@bridges` o
  `@aurora`, y los imports cross-BC siguen gobernados.
- **Excepciones legítimas**: imports relativos `./…` internos al propio módulo; los
  `export * from './…'` del propio `index.ts`; los ficheros sueltos de primer nivel de `@aurora`
  backend; y cualquier sub-barrel público (carpeta con su propio `index.ts`).

### Implementa

- `frontend/tsconfig.json` — tabla de sub-barrel aliases declarados del `@aurora` frontend (D1 de `reduce-frontend-eager-payload`).
- `scripts/harness-rules/lint-barrels.ts` — lint determinista de los anchor patterns de HR-BARRELS-005 y HR-BARRELS-002; superficies: `pnpm hr:lint-barrels` (full/staged), pre-commit staged (`.husky/pre-commit`), PostToolUse por-fichero (`.claude/hooks/lint-barrels.ts`).

### Reglas relacionadas

- **HR-BARRELS-004** — regla derogada que esta sustituye; mismo enunciado y Alcance, solo añade la excepción por BC compartido de `@app` (T-235) y la declara en el `### Enunciado` (ver `### Derogación` de HR-BARRELS-004).
- **HR-BARRELS-003** — regla derogada, antecesora de la 004; introdujo la excepción por FORMA del `import()` dinámico (T-45, caso 10), que esta regla conserva.
- **HR-BARRELS-002** — composición de superficies en `@bridges`: qué exporta el barrel de módulo y qué el sub-barrel `adapters/`. HR-BARRELS-005 gobierna la FORMA del import; la 002, el CONTENIDO de cada barrel.
- **HR-BRIDGES-001** — gobierna QUÉ se importa cross-BC (vía port en `@bridges/`); HR-BARRELS-005 gobierna la FORMA (barrel) del import legítimo, sin relevar fronteras.
- **HR-MODGRAPH-001** — la razón por la que un sub-barrel acotado (`domain/ports`) es a veces obligatorio: importar por el barrel raíz arrastraría el `AuthenticationModule` (hoja) y arriesgaría un ciclo.
- **HR-MODULES-001** — barrel-and-spread para el registro en módulos; misma filosofía del barrel como superficie pública.
- **HR-FLOWS-001** — barrel-and-spread de flows hand-written; consistente con esta convención.

---

## HR-BARRELS-002 — @bridges: el barrel de módulo expone contratos; los adapters van en su sub-barrel

| Campo     | Valor                                                                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                                                                                                                            |
| Severidad | `blocking`                                                                                                                                                                                          |
| Origen    | Decisión de equipo (sesión 2026-06-11): estandarización de barrels de `@bridges` tras detectar 28 formas de import distintas para 9 módulos y barrels de módulo re-exportando adapters (riesgo de ciclo análogo al de `AuthenticationModule`, ver HR-MODGRAPH-001). |

### Enunciado

Un módulo de `@bridges/<bc>/<module>` tiene DOS públicos y DOS superficies separadas. El barrel del
módulo (`index.ts`) es la **superficie de consumo**: exporta SOLO contratos — ports (interfaces +
tokens Symbol) y helpers públicos (funciones sueltas sin DI ni side-effects de carga) — y NUNCA
adapters. El sub-barrel `adapters/index.ts` es la **superficie de wiring**: exporta los adapters
concretos y lo importan exclusivamente los composition roots (`@bridges/providers/*.bridge.ts`,
`@bridges/bridges.module.ts`, el `project.composition.ts` del proyecto (su `projectBridges`), los
`@api/<supplier-bc>/*.module.ts` que registran el adapter y los
`@config/<bc>/<bc>.providers.ts`, donde una instalación cambia el adapter de un puerto). El spec
de un `@bridges/providers/*.bridge.ts` (`*.bridge.spec.ts`) también puede importarlo: prueba la
factory que construye el root.
Motivo: un barrel se ejecuta ENTERO en runtime; si re-exporta adapters, el consumidor que importa
un token arrastra los services del supplier (`@app/<supplier-bc>`) a su grafo de módulos —
acoplamiento consumidor→implementación y riesgo de ciclo. Corolarios: un módulo adapter-only (sin
ports propios — porque el port que implementa vive en `@aurora`, como `iam/account`, o en OTRO
módulo de `@bridges`, como `o-auth/client` que implementa el port de `iam/client`) NO tiene
superficie de consumo y por tanto NO lleva `index.ts` de módulo; y NO existen barrels de BC
(`@bridges/<bc>/index.ts`) — la unidad de import es siempre `[bc]/[module]`.

### Casos exhaustivos

| #   | Situación                                                                                                  | ¿Permitido? | Acción correcta                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Un consumidor importa un port/token/helper puro: `from '@bridges/iam/permission'`                            | SÍ          | Forma canónica de consumo: el barrel del módulo solo contiene contratos, es seguro por construcción.                |
| 2   | Un composition root importa un adapter: `from '@bridges/iam/permission/adapters'`                            | SÍ          | Forma canónica de wiring: sub-barrel público acotado (sancionado por HR-BARRELS-001, caso 2).                       |
| 3   | Re-exportar un adapter desde el `index.ts` del módulo (`export * from './adapters'`)                        | **NO**      | Moverlo a `adapters/index.ts`. El barrel de consumo nunca arrastra implementación del supplier.                     |
| 4   | Un handler/service de `@app/<consumer>` importa de `…/adapters`                                              | **NO**      | Inyectar el port por token (HR-BRIDGES-001). Si lo que necesita es un helper puro, exponerlo en el barrel del módulo. |
| 5   | Crear o usar un barrel de BC (`@bridges/iam/index.ts`)                                                       | **NO**      | Importar del módulo concreto: `@bridges/iam/<module>` (o su `/adapters` desde un composition root).                 |
| 6   | Módulo adapter-only con `index.ts` de módulo                                                                 | **NO**      | Eliminar el `index.ts`; el wiring importa de `…/adapters` y no hay superficie de consumo que exponer.               |
| 7   | Helper público (función suelta sin DI) cuyo fichero vive bajo `adapters/`                                    | SÍ          | Re-export explícito en el `index.ts` del módulo (`export * from './adapters/validate-redirect-uri'`); no entra en `adapters/index.ts`. |
| 8   | Un adapter de `@bridges/<supplier-bc>` importa el contrato de `@bridges/<otro-bc>` por su barrel de módulo   | SÍ          | Es el seam del bridge (el supplier implementa el port del consumidor): `o-auth/client/adapters/*` importa `from '@bridges/iam/client'`. |

### Anchor patterns

Un futuro guard (lint) debe vigilar:

- Un `backend/src/@bridges/<bc>/<module>/index.ts` que contenga `export * from './adapters'` o un
  re-export de un fichero `*.adapter` — adapter filtrado a la superficie de consumo (caso 3).
- Un import `from '@bridges/<bc>/<module>/adapters'` en un fichero que NO sea
  `@bridges/providers/*.bridge.ts` (ni su `*.bridge.spec.ts`), `@bridges/bridges.module.ts`, `@api/**/*.module.ts` ni
  `@config/<bc>/<bc>.providers.ts` —
  implementación consumida fuera del wiring (caso 4).
- Un fichero `backend/src/@bridges/<bc>/index.ts` — barrel de BC prohibido (caso 5).

### Implementa

- `backend/src/@bridges/iam/permission/index.ts` — superficie de consumo (`export * from './ports'`).
- `backend/src/@bridges/iam/permission/adapters/index.ts` — superficie de wiring.
- `backend/src/@bridges/o-auth/application/index.ts` — ports + helper puro público (`validate-redirect-uri`).
- `backend/src/@bridges/iam/account/adapters/index.ts` — módulo adapter-only: sub-barrel de wiring sin barrel de módulo.
- `scripts/harness-rules/lint-barrels.ts` — lint determinista de los anchor patterns de HR-BARRELS-001 y HR-BARRELS-002; superficies: `pnpm hr:lint-barrels` (full/staged), pre-commit staged (`.husky/pre-commit`), PostToolUse por-fichero (`.claude/hooks/lint-barrels.ts`).

### Reglas relacionadas

- **HR-BARRELS-001** — gobierna la FORMA del import (barrel vs deep-path); esta regla gobierna el CONTENIDO de cada barrel de `@bridges`.
- **HR-BRIDGES-001** — la frontera cross-BC: el consumidor inyecta el port por token; esta regla garantiza que el barrel que le da el token no le cuele el adapter.
- **HR-MODGRAPH-001** — el mismo riesgo (arrastrar un módulo entero vía barrel) que motivó el sub-barrel de ports de authentication.
- **HR-PORTS-001** — los módulos adapter-only de `@bridges` implementan ports que viven en `@aurora`; por eso no tienen superficie de consumo propia.
