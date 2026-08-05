## Context

El monorepo ya tiene un gate de **frescura** para el espejo de plantillas del CLI
(`.github/workflows/cli-template-drift-check.yml`): corre `node scripts/packager/publish.mjs` y falla
si el árbol commiteado difiere de lo que el packager emite. Nada verifica que lo emitido **sirva**.

Estado actual, verificado sobre el árbol en `main`:

- `packages/cli/src/templates/backend/application/src/@api/` contiene **solo `.gitkeep`**, y
  `.../src/app.module.ts` importa **6** módulos `@api/*` inexistentes:
  `business-partner-portal`, `common`, `gap-finder`, `production-planning`, `reporting`,
  `storage-account`.
- `.../src/@bridges/bridges.module.ts` importa **5** especificadores más que el espejo no contiene
  (`@api/storage-account/...`, `@bridges/production-planning/operator-account/ports`,
  `@bridges/storage-account/{file-manager,signed-url}`, `@bridges/tools/custom-field*`).
- `scripts/packager/backend/application.mjs` limpia esos módulos con **listas de nombres a mano**
  (`cleanAppModule()`, `cleanBridgesModule()`: una pareja `removeImport` +
  `removeDecoratorProperty` por BC). Cada BC nuevo desde 2026-07-14 quedó fuera de la lista.
- El frontend NO tiene ese problema: `scripts/packager/frontend/application.mjs` deriva qué quitar de
  la señal estructural `./apps/` en los imports y cierra con una guarda
  (`FORBIDDEN_SUBSTRING = 'apps'` sobre `WIRING_FILES_TO_CHECK`) que **lanza** si un clean-step dejó
  algo atrás. El backend no tiene equivalente: emite en silencio.
- El único guardarraíl vivo hoy es un comentario `⚠️ NO PUBLICAR TODAVÍA` en `scripts/release-cli.ts`.

Restricciones del entorno que condicionan el diseño:

- `packages/cli` está **fuera** del workspace pnpm: `pnpm --filter` no lo alcanza; se instala y
  construye aparte (`pnpm --dir packages/cli install`, `pnpm cli:build`).
- El scaffold lo ensambla `catalyst new` (`packages/cli/src/generator/handlers/monorepo.handler.ts`):
  copia `templates/monorepo` + `templates/backend/application` + `templates/frontend/application`, y
  **ya ejecuta** `pnpm install` y `pnpm --filter aurora-back graphql:types`. Son tres árboles
  distintos emitidos por tres scripts distintos del packager: probar solo el espejo del monorepo NO
  habría detectado este fallo.
- El scaffold **no lleva lockfile**: su `pnpm install` resuelve contra npm real
  (`@aurorajs.dev/core-back ^2.0.0`, `@aurorajs.dev/core-front ^1.0.9`). La verificación es, por
  construcción, no hermética.
- Construir NO necesita servicios: `nest build` es `tsc`; el `graphql-codegen` del frontend lee
  `../backend/src/**/*.graphql` de disco (no un endpoint); ninguno toca base de datos ni `.env`.
- `templates/monorepo/cliter/` ships solo los catálogos de reglas — **ningún `*.aurora.yaml` de
  agregado**. No hay fixture con el que ejercitar `catalyst generate` sin inventarlo.

## Goals / Non-Goals

**Goals:**

- Que CI demuestre que el scaffold distribuido se **ensambla y construye**, no solo que está fresco.
- Llevar los clean-steps del backend a **señal estructural**, como los del frontend, para que un BC
  nuevo no exija editar el packager.
- Dar al backend una **guarda de regresión** equivalente a la del frontend: un clean-step incompleto
  aborta el packager en vez de emitir imports roto.
- Que el gate dispare **sin depender de que alguien se acuerde**.
- Retirar el aviso `⚠️ NO PUBLICAR TODAVÍA` sustituyéndolo por una comprobación real.

**Non-Goals:**

- **Arrancar** la app scaffoldeada (nada de Postgres, `.env`, migraciones ni smoke HTTP). El gate es
  de compilación.
- Ejecutar `catalyst generate` de un módulo y reconstruir (ver D6).
- Verificar los árboles `templates/{backend,frontend}/packages` que consume `catalyst add`.
- Lint, tests unitarios o e2e **dentro** del scaffold.
- Hacer hermético el install del scaffold (introducir lockfile en la plantilla es otro change).
- Cambiar el flujo de release más allá del pre-flight de D7.

## Decisions

### D1 — Verificación en dos niveles: guarda estructural rápida + build real lento

El agujero admite dos remedios de coste muy distinto y **no son excluyentes**.

| Opción | Qué hace | Coste | Qué NO detecta |
| --- | --- | --- | --- |
| A. Solo comprobación estática | test del packager que exige que todo especificador `@api/*` / `@bridges/*` de los ficheros de wiring resuelva a un fichero presente en el árbol publicado | segundos, en cada PR | cualquier rotura que no sea un import irresoluble: tipos, versiones de `core-back`, config de `tsconfig`/`nest-cli` |
| B. Solo build real | job de CI que hace `catalyst new` y construye | 10–20 min, red | nada relevante, pero es el gate caro y no puede correr en cada PR |
| **C. Ambas (recomendada)** | A en `pnpm test:packager` (ya cableado en `tooling-tests.yml`, cada PR sobre `scripts/**`) + B en job propio con disparo acotado | suma de las dos | — |

**Recomendación: C.** La clase de defecto **conocida** (import a un módulo que no viaja) se caza en
segundos y en cada PR; el build real es la red de seguridad para las clases **desconocidas**. Elegir
solo B deja el defecto conocido detectándose 15 minutos tarde y solo cuando el job dispara; elegir
solo A deja fuera exactamente el `tsc` que el proposal identifica como "lo único que habría gritado".
Defensa en profundidad con costes asimétricos: el gate barato corre siempre, el caro cuando importa.

### D2 — Ensamblar con `catalyst new` desde el CLI construido, no copiando directorios

Alternativa considerada: copiar `templates/{monorepo,backend/application,frontend/application}` a un
directorio temporal desde el propio workflow (`cp -r`), evitando construir el CLI.

Se descarta: `catalyst new` **es parte de la superficie que se quiere verificar** — resuelve
`getBaseTemplatesDir()`, ejecuta `pnpm install`, copia `templates/backend/env/.env` y corre
`graphql:types`. Un `cp -r` verificaría las plantillas pero no el ensamblador, y divergiría de él en
silencio (es la misma clase de defecto que este change combate). El job hace, por tanto:
`pnpm --dir packages/cli install --frozen-lockfile` → `pnpm cli:build` →
`node packages/cli/bin/run.js new <tmp>`.

### D3 — Construir AMBOS stacks, backend primero

Alternativa considerada: solo backend, porque el backend es el que está roto y el frontend ya tiene
guarda propia.

Se descarta. La **asimetría** es precisamente el defecto que el proposal quiere cerrar: el frontend se
arregló porque tenía guarda, el backend no. Un gate que solo mira el backend reproduce la asimetría
al revés en cuanto el frontend crezca en clean-steps. Ambos stacks se construyen en el MISMO job
(comparten el `pnpm install` del scaffold, que es el paso caro), en pasos separados y en este orden:

1. `pnpm --filter aurora-back build` (`nest build` = `tsc`; es el paso que habría gritado — falla
   antes y más barato).
2. `pnpm --filter aurora-front build` (`ng build`; su `prebuild` regenera los tipos GraphQL desde el
   SDL del backend, así que además verifica el acoplamiento entre los dos árboles).

Nota: el `package.json` del template raíz tiene `front:build` pero **no** `back:build`. El job usa
`pnpm --filter aurora-back build` directamente; añadir el script al template es opcional y no forma
parte del contrato.

### D4 — Disparo: PR con filtro de rutas + cron + `workflow_dispatch`

| Opción | Cuándo corre | Problema |
| --- | --- | --- |
| A. Cada PR | siempre | 10–20 min de CI en PRs que no tocan nada del scaffold |
| B. Solo cron | nocturno/semanal | un PR puede romper el scaffold y mergear en verde; el feedback llega horas tarde y sin PR al que atribuirlo |
| **C. PR con filtro + cron + manual (recomendada)** | PR que toca `packages/cli/src/templates/**`, `scripts/packager/**` o el propio workflow; además semanal sobre `main`; además a mano | dos superficies que mantener |

**Recomendación: C.** El filtro de rutas es efectivo *porque* el drift check ya existe: cualquier PR
que invalide el espejo está obligado a regenerarlo, y al regenerarlo toca
`packages/cli/src/templates/**` → dispara. El cron cubre lo que ningún filtro puede ver: una
publicación nueva de `@aurorajs.dev/core-back`/`core-front` rompe el scaffold **sin un solo cambio en
el repo**. `workflow_dispatch` cubre el pre-release manual. El proposal es explícito: "no puede
depender de que alguien se acuerde" — un cron no se acuerda, corre.

### D5 — Clean-steps del backend por señal estructural, con guarda

La enumeración por nombre es el defecto raíz. El frontend ya resolvió esta clase: no adivina
identificadores, deriva de la señal `./apps/` presente en los imports.

Señal estructural equivalente en el backend: el árbol publicado **no contiene** `src/@api/<bc>/`
(el directorio viaja vacío, solo `.gitkeep`) ni los subárboles de `@bridges/<bc>/` que no se copian.
Por tanto la regla no es "quita estos 12 BCs", es:

> Sobre los ficheros de wiring del árbol publicado, elimina todo import cuyo especificador **no
> resuelva** a un fichero presente en ese árbol, y con él las entradas de decorador
> (`imports`/`exports`/`providers`) que referencian los identificadores que ese import traía.

Alternativa considerada: **mantener la enumeración y añadir solo la guarda**. Más barata de
implementar y ya detendría el sangrado, pero convierte cada BC nuevo en un fallo de packager que
alguien debe arreglar a mano editando la lista — churn permanente por diseño. Se descarta: es tratar
el síntoma. (Regla del proyecto: el código existente es contexto, no ley.)

La guarda cierra el clean-step, calcada de la del frontend: tras los pasos de limpieza, si algún
fichero de wiring conserva un especificador irresoluble, el packager **lanza** nombrando el fichero y
el especificador, y `publish.mjs` aborta la publicación entera (ya es fail-fast). Para el árbol
backend `@api` es además señal absoluta: ships vacío, así que **cero** imports `@api/` pueden
sobrevivir — el análogo exacto de `FORBIDDEN_SUBSTRING = 'apps'`.

### D6 — El gate NO ejecuta `catalyst generate` (respuesta a la Open Question del proposal)

El proposal deja abierto si el criterio de "pasa" debería incluir generar un módulo y reconstruir.
**Decisión: no, en este change.** Razones concretas:

- `templates/monorepo/cliter/` **no lleva ningún `*.aurora.yaml` de agregado**: el gate tendría que
  inventarse un fixture y mantenerlo, y ese fixture se convertiría en un contrato implícito del
  scaffold que nadie declaró.
- La corrección de la salida del codegen es **otra capacidad**, con especificación propia
  (`backend-module-generator`, `frontend-module-generator`) y 2153 tests de mocha sobre las
  plantillas `.eta`.
- Duplica el tiempo del job (segundo `install` + segundo build de ambos stacks).

Quedarse en el carril de la capacidad: esta capacidad es "el scaffold que se distribuye construye".
El seam queda abierto — los pasos de build del workflow son reutilizables tal cual si más adelante se
declara un agregado de ejemplo en el scaffold; entonces será un change propio.

### D7 — El release cambia el aviso por un pre-flight barato, no por el build de 20 minutos

El bloque `⚠️ NO PUBLICAR TODAVÍA` de `scripts/release-cli.ts` se retira **cuando el gate esté
verde**, y en su lugar `release:cli` ejecuta la guarda **rápida** (D1-A, vía `pnpm test:packager`)
antes del bump de versión. Alternativa considerada: correr el ensamblaje+build completo dentro de
`release:cli`; se descarta — añade 20 minutos y dependencia de red a una operación manual, y el gate
ya cubrió el espejo commiteado en CI. `workflow_dispatch` (D4) es la vía para forzar el gate caro
antes de publicar.

### D8 — Estrategia de test y runner

Todo lo hand-written de este change vive en `scripts/packager/**` y se testea con el runner que ya
existe: **`pnpm test:packager`** (`node --test "scripts/packager/**/*.test.mjs"`), ya cableado en
`.github/workflows/tooling-tests.yml`. TDD obligatorio (rojo → verde → refactor).

Para que la lógica sea testeable sin ejecutar el packager completo, la resolución de imports y la
guarda se extraen a un módulo de `scripts/packager/lib/` (mismo patrón que `lib/code-writer.mjs` +
`lib/code-writer.test.mjs`); `backend/application.mjs` la consume. Los scripts `application.mjs` son
de ejecución top-level: sin esa extracción no hay seam de test.

El filtro de rutas del nuevo workflow se protege como ya se protege el del drift check
(`scripts/packager/drift-check-paths.test.mjs`): un test que falla si el filtro deja de cubrir una
ruta que el gate necesita observar.

Reglas de catálogo: **Business rules — ninguna** (no hay agregado ni invariante de dominio
implicado). **Harness rules — ninguna gobernante**: los `byPath` del índice apuntan a
`backend/src/**` y `frontend/src/**`, y este change toca `scripts/`, `.github/` y `packages/cli/`.
`HR-MODES-001` es `informational` y no cubre estas rutas; a efectos operativos el trabajo es
**Framework mode** (toca el generador y su packager).

Puerta de calidad: se aplica **`judgment-day`** (dual review a ciegas). El change reescribe la lógica
que decide qué código viaja en CADA scaffold publicado; ante la duda entre Medium y Complex se toma
el tier más pesado. **No** se añade tarea de `/security-review`: el diff no toca la superficie de
seguridad (sin auth/guards, sin secretos ni SOPS, sin endpoints nuevos, sin uploads, sin cripto; el
workflow nuevo no consume `secrets`).

## Risks / Trade-offs

- **Install no hermético del scaffold (sin lockfile)** → un publish nuevo de `core-back`/`core-front`
  o de cualquier transitiva puede poner el job en rojo sin culpa del PR. *Mitigación*: pasos
  nombrados para distinguir "falló el install" de "falló el build"; el cron detecta la deriva externa
  desacoplada de los PRs (es una **señal**, no ruido: si el scaffold no instala, tampoco le instala
  al consumidor); `minimumReleaseAge` del `pnpm-workspace.yaml` de la plantilla amortigua las
  publicaciones recién salidas.
- **Coste del job (10–20 min: dos installs de red + `tsc` + `ng build` AOT)** → *Mitigación*: filtro
  de rutas (D4), un solo job compartiendo el install del scaffold, backend primero para fallar barato,
  cache de pnpm como en los workflows existentes.
- **La derivación estructural podría borrar un import legítimo** (falso positivo del "no resuelve") →
  *Mitigación*: el test rápido fija el conjunto que DEBE sobrevivir (`@aurora/*`, `@nestjs/*`,
  `@bridges/*` presentes, relativos `./app.controller`, `./app.service`) además del que debe
  desaparecer; los tests van antes de la implementación (D8).
- **Presupuesto de bundle de Angular** → el `angular.json` de la plantilla tiene `initial`
  `maximumError: 2MB`; el scaffold es más pequeño que el monorepo de referencia (no lleva BCs), así
  que debería pasar. Si algún día lo excede, el job se pone rojo por presupuesto y no por tipos:
  **es un fallo legítimo** (le pasaría igual al consumidor), no una falsa alarma que haya que silenciar.
- **El cron solo ve `main`** → una rama larga puede acumular deriva; el filtro de rutas en PR la caza
  al mergear.
- **Ficheros de wiring como lista** → la guarda del frontend enumera `WIRING_FILES_TO_CHECK`; la del
  backend heredará la misma limitación (un fichero de wiring nuevo no queda cubierto hasta añadirlo).
  Se acepta por simetría y coste; el gate de build de D1-B es la red que lo cubre.
- **Retirar el aviso `⚠️`** transfiere la confianza de un comentario que un humano lee a un job que
  puede no haber corrido en el commit exacto que se publica. *Mitigación*: el pre-flight de D7 corre
  siempre en `release:cli`, y `workflow_dispatch` permite forzar el gate caro antes de publicar.

## Migration Plan

Secuencia deliberada: primero el arreglo, después el gate, y solo entonces se retira el aviso.

1. Guarda rápida + clean-steps estructurales del backend (TDD, `pnpm test:packager` verde).
2. Regenerar el espejo (`node scripts/packager/publish.mjs`) y commitear: el drift check exige que el
   espejo y el packager viajen juntos.
3. Añadir el workflow y verificarlo por `workflow_dispatch` **antes** de confiar en él.
4. Retirar el bloque `⚠️` de `scripts/release-cli.ts` y añadir el pre-flight.

Rollback: cada paso es independiente y revertible por sí solo; revertir el workflow no deja el
packager roto, y revertir el packager vuelve a un espejo que el drift check exige regenerar.

## Open Questions

Ninguna. La pregunta abierta del proposal (¿generar un módulo y reconstruir?) queda resuelta en D6.
