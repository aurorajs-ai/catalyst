## Context

`catalyst new` (`packages/cli/src/generator/handlers/monorepo.handler.ts`) copia tres árboles del
espejo —`templates/monorepo`, `templates/backend/application`, `templates/frontend/application`—,
ejecuta `pnpm install`, copia `templates/backend/env/.env` y genera los tipos GraphQL del backend.
`catalyst add [PACKAGE]` (`packages/cli/src/commands/add/index.ts`,
`generator/handlers/add-package.handler.ts`) instala cada mitad que declara el paquete en el catálogo
único `PACKAGES` (`generator/domain/config.ts`), backend primero; con el paquete nombrado no abre
ningún menú. `identity` declara `members: ['iam', 'o-auth', 'tools']`. Cada árbol lo emite un
publicador distinto de `scripts/packager/`.

Medición del 2026-10-02 (`a6a618ea3`), con el CLI construido en el worktree, el espejo fresco
(`publish.mjs` no cambia ningún fichero) y sin ninguna edición a mano:

| Unidad                              | Resultado            | Dónde                                                                                                                                                                                                   |
| ----------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend de `new`                    | 237 errores          | `aurora-drizzle-schema.ts` 119 (imports de 15 BCs + cascada en `crossBcRelations` y `auroraDrizzleRelations`), `aurora-field-schemas.ts` 90, `bridges.module.ts` 14, `app.module.ts` 5, subárboles `@config/storage-account`, `@config/business-partner-portal` y `@bridges/storage-account` 9 |
| Frontend de `new`                   | el `prebuild` falla  | `@aurora/modules/authentication` usa `OAuthCreateTokenInput`, `OAuthRevokeTokenInput`, `OAuthCreateImpersonateTokenInput`, que solo llegan con identity                                                  |
| Backend de `new` + `add identity`   | 200 errores          | los mismos ficheros de la plantilla de la aplicación; ninguno de `iam`, `o-auth` ni `tools`                                                                                                              |
| Frontend de `new` + `add identity`  | 22 errores           | 19 símbolos del Query DSL ausentes en `core-front` 1.1.0 + 3 `@ts-expect-error` sin uso                                                                                                                  |

Simulación del arreglo sobre copias del mismo ensamblaje, para comprobar que la lista de defectos
está completa y no hay una segunda capa detrás:

1. Quitar `@bridges/production-planning`, `@bridges/storage-account`, `@config/storage-account` y
   `@config/business-partner-portal`, vaciar los dos agregadores y podar `bridges.module.ts` y
   `app.module.ts` → backend de `new` en 0 errores y su grafo carga. Con `catalyst add tools` encima,
   también 0 y carga.
2. Sobre el paso 1, `catalyst add identity` → 1 error: `iam-operator-account-reader.adapter.ts`
   importa `@bridges/production-planning/operator-account/ports/index.js`.
3. Quitar ese adapter, su línea en el barrel `@bridges/iam/account/adapters/index.ts` y sus tres
   entradas en `@api/iam/iam.module.ts` → backend en 0 errores y su grafo carga.
4. Frontend de `new` + identity con `core-front ^2.0.1` → `ng build` correcto, con aviso de
   presupuesto: 1,90 MB iniciales frente a un aviso en 1,6 MB y un error en 2 MB.

Funciones de `scripts/packager/lib/code-writer.mjs` que ignoran en silencio un elemento con nombre
que no encuentran: `removeDecoratorProperty`, `changeProviderUseClass`, `removeCallExpressionArgument`,
`removeProviderFromArray`, `removeObjectProperty`, `removeArrayItemsByValue`,
`removeSpreadAssignmentsFromObjectLiteral`, `removeObjectItemsByPropertyValue` y
`removeBcEntriesFromNavObject`. `removeImport` y `removeImportWithLeadingComment` ya lanzan. La
única llamada viva que cae en el camino silencioso es `removeObjectProperty(…, 'msEntraId')` de
`cleanEnvironments()` (`scripts/packager/frontend/application.mjs`), que recorre
`environment.ts`, `environment.prod.ts`, `environment.local.ts` y `environment.dev.ts`; la propiedad
solo existe en `environment.ts` y `environment.local.ts`.

El test `scripts/packager/backend/application-template-imports.test.mjs` comprueba que los imports
de los ficheros de composición resuelven, pero acepta diez imports rotos en `KNOWN_UNRESOLVABLE` y
deja fuera los agregadores de `@config/drizzle`. Es la razón por la que `test:packager` está verde con
el andamiaje roto.

Restricciones:

- `packages/cli` no es miembro del workspace: se instala con `pnpm --dir packages/cli install` y se
  construye con `pnpm cli:build`; `pnpm --filter` no lo alcanza.
- El andamiaje no lleva lockfile: su `pnpm install` resuelve contra npm.
- Compilar no necesita servicios: `nest build` es `tsc`, y el `graphql-codegen` del frontend lee los
  `.graphql` del backend de disco.

## Goals / Non-Goals

**Goals:**

- El backend de `catalyst new` compila y su grafo carga (criterio 1).
- Los dos stacks de `catalyst new` + `catalyst add identity` compilan (criterio 2, decisión del
  propietario del 2026-10-01: opción 1).
- Un job de CI lo comprueba en cada PR que toque el empaquetador o lo que leen `new` y `add`
  (criterio 3).
- La limpieza del backend se decide desde la estructura y los imports reales (criterio 4).
- Ninguna función del empaquetador ignora un elemento que debía quitar (criterio 5).
- Sin aviso `NO PUBLICAR TODAVÍA` (criterio 6).

**Non-Goals:**

- Arrancar la aplicación (Postgres, migraciones, DI de NestJS en arranque): es T-225.
- Compilar el frontend de `new` sin identity: su módulo de autenticación consume tipos OAuth que solo
  trae identity. Mover identity a la base del andamiaje (opción 2) cambia el contrato de generación y
  quedó descartado.
- Compilar `new` + `catalyst add tools` en el gate: la simulación no le encuentra ningún defecto
  propio, y no hay incidente detrás.
- Ejecutar `catalyst generate` dentro del gate: no hay incidente detrás.
- Los paquetes `hub` y `dashboard`, que el catálogo `PACKAGES` no ofrece.
- Hacer hermético el install del andamiaje.
- Lint o tests dentro del andamiaje.

## Decisions

### D1 — Qué unidades compilan, y en qué orden se verifican

Decisión del propietario (opción 1): el backend de `new` solo, y los dos stacks de `new` + identity.
El job reutiliza un único ensamblaje:

1. `catalyst new <tmp>/app`
2. `pnpm --filter aurora-back build` y carga del grafo (`node -e "await import('./dist/src/app.module.js')"`
   desde `backend/`) — criterio 1.
3. `catalyst add identity` (instala las dos mitades, backend primero).
4. `pnpm --filter aurora-back build` y `pnpm --filter aurora-front build` — criterio 2.

El backend va antes que el frontend porque falla antes y más barato, y porque el `prebuild` del
frontend lee los `.graphql` del backend.

### D2 — Ensamblar con el CLI construido, no copiando directorios

`catalyst new` y `catalyst add` son parte de lo que se verifica: resuelven las plantillas, instalan,
cablean y regeneran tipos. Un `cp -r` comprobaría las plantillas y divergiría del ensamblador sin
avisar. El job hace `pnpm --dir packages/cli install --frozen-lockfile` → `pnpm cli:build` →
`node packages/cli/bin/run.js …`, con la entrada estándar cerrada (`< /dev/null`) para que un menú
que se abriera por error haga fallar el paso en vez de colgarlo.

### D3 — Limpieza del backend de la aplicación: estructura e imports reales

El defecto raíz es enumerar BCs a mano: cada BC nuevo deja un import roto. La regla tiene tres
partes, ninguna con un nombre de BC escrito:

- **R1 — copia.** Un BC es un directorio de `backend/src/@app/`. La aplicación no distribuye ninguno,
  así que no se copian `src/@app/**`, `src/@api/**` ni, para cada BC, `src/@bridges/<bc>/**` y
  `src/@config/<bc>/**`. Tampoco `src/@bridges/providers/**`: ese barrel lo escriben los instaladores
  de paquete. Sustituye las líneas `!src/@bridges/<nombre>` del glob de `copyApplication()`.
  `!src/@config/bullmq` se queda: excluye una dependencia npm, no un BC. Las re-exportaciones de
  `src/@config/index.ts` hacia subárboles excluidos las poda R2.
- **R2 — ficheros de composición.** En `src/app.module.ts`, `src/@bridges/bridges.module.ts`,
  `src/@config/drizzle/aurora-drizzle-schema.ts`, `src/@config/drizzle/aurora-field-schemas.ts` y en
  todo barrel (`index.ts` de solo re-exportaciones), cada nombre importado que ya no resuelve a una
  declaración del árbol publicado se poda: su import (o su `export … from`) y cada miembro del
  array u objeto literal de nivel superior que lo usa (elemento de `imports`/`providers`/`exports`,
  spread, propiedad). Un identificador usado en esas posiciones sin ninguna declaración ni import
  (hoy `iamTenantWriterBridge`, `iamAccountProvisionerBridge`, `productionPlanningOperatorAccountReaderBridge`,
  `toolsKeyValueSeederBridge`, `TOOLS_KEY_VALUE_SEEDER` y otros en `bridges.module.ts`) se poda igual.
  Un uso en cualquier otra posición —tipo, argumento, cuerpo de función— **lanza** nombrando fichero e
  identificador: significa que ese fichero es código de un BC, y el arreglo va en R1, no en una poda
  más agresiva. Las declaraciones se conservan aunque queden vacías (`auroraDrizzleSchema = {}`,
  `auroraDrizzleRelations`, `crossBcRelations`, `auroraFieldSchemas = {}`): son los anclajes de
  `registerBcInDrizzleAggregation`, `upsertCrossBcRelationEntry` y
  `registerModuleInFieldSchemaRegistry`.
- **R3 — relaciones cruzadas.** Las entradas de `crossBcRelations` no importan nada: nombran tablas
  (`r.iamAccount`). Se quita cada entrada que nombra una tabla que ya no aporta ningún spread
  superviviente de `auroraDrizzleSchema` (resuelto con el type checker de ts-morph, no por prefijo de
  nombre).

La lista de ficheros de composición es una lista de **papeles** estables, no de BCs, y es la misma
técnica que ya usa el frontend (`WIRING_FILES_TO_CHECK`). `cleanAppModule()` y `cleanBridgesModule()`
pierden sus listas; `cleanSharedModule()`, `cleanAuthenticationModule()` y `cleanAuthGuard()` no
nombran BCs y no cambian.

Alternativas descartadas:

- *Podar todo import que no resuelva, sin R1.* Los ports de `@bridges/production-planning` resuelven
  dentro de la plantilla, así que viajarían, y el adapter del paquete `iam` (D4) seguiría compilando
  contra código de un BC que nadie instala.
- *Reescribir los dos agregadores con una forma vacía fija.* Duplica a mano la forma que el generador
  ancla y borraría sin avisar cualquier entrada que no sea de un BC.

### D4 — El paquete `iam` no lleva adapters de ports de BCs que el CLI no distribuye

Un BC distribuido es uno con publicador propio en `scripts/packager/backend/` (hoy
`authorization-code`, `hub`, `iam`, `o-auth`, `queue-manager` y `tools`); se descubre con el mismo
glob que usa `publish.mjs`. `iam.mjs` deja de copiar el fichero que importa `@bridges/<bc>` de un BC
no distribuido (hoy solo `iam-operator-account-reader.adapter.ts` y su spec, port de
`production-planning`) y aplica R2 a `@api/iam/iam.module.ts` y a los barrels. Cada fichero que
descarta se registra por nombre en la salida del publicador. HR-BRIDGES-002 sitúa ese adapter en
`@bridges/<proveedor>/`; existe porque existe el consumidor, y solo viaja con él.

Este defecto aparece al aplicar R1: hoy el adapter compila solo porque la plantilla de la aplicación
lleva `@bridges/production-planning`. Medido en la simulación (paso 2 del contexto).

### D5 — Suelo de `core-front` en la plantilla del frontend

`editPackageJson()` de `scripts/packager/frontend/application.mjs` fija hoy `'^1.0.9'`, que resuelve
1.1.0: sin el Query DSL que importan las fuentes copiadas (22 errores medidos). Pasa a `'^2.0.1'`, la
primera versión publicada que lo exporta (2.0.0 no se publicó). El suelo de `core-back` (`'^4.5.0'`)
resuelve 4.5.1, la última publicada, y compila: no cambia.

### D6 — Funciones del empaquetador que no callan (criterio 5)

Las nueve funciones de `code-writer.mjs` que reciben un elemento con nombre lanzan cuando no lo
encuentran, con un mensaje que nombra el fichero y el elemento, igual que `removeImport`.
`removeBcEntriesFromNavObject` recorre varios arrays; lanza solo si un nombre pedido no aparece en
ninguno. `publish.mjs` ya aborta al primer publicador que sale con error. Las funciones que quitan
por patrón (`removeAppsImports`, `removeAppsReferencingElements`) no reciben un elemento con nombre y
no cambian.

La única llamada viva que cae en el camino silencioso se corrige en su origen: `cleanEnvironments()`
quita `msEntraId` solo de `environment.ts` y `environment.local.ts`, que son los que la tienen.

Los tests que hoy fijan el no-op (`is a no-op for spreads not in the list` y equivalentes en
`code-writer.test.mjs`) pasan a fijar que lanza.

### D7 — Disparo del job: PR con filtro de rutas

```yaml
on:
  pull_request:
    paths:
      - 'scripts/packager/**'
      - 'packages/cli/src/templates/backend/**'
      - 'packages/cli/src/templates/frontend/**'
      - 'packages/cli/src/templates/monorepo/**'
      - 'packages/cli/src/commands/new/**'
      - 'packages/cli/src/commands/add/**'
      - 'packages/cli/src/generator/handlers/**'
      - 'packages/cli/src/generator/packages/**'
      - 'packages/cli/src/generator/domain/config.ts'
      - '.github/workflows/scaffold-build-check.yml'
```

Cubre todo lo que leen `new` y `add` (filtro aceptado por el propietario el 2026-10-01). De
`packages/cli/src/templates/` deja fuera `codegen/`, `ai/` y `pipeline/`: ni `new` ni `add` los leen,
y `codegen/` (las plantillas `.eta`) tiene su propia suite. Un PR que cambie `backend/` o `frontend/`
de forma que afecte al espejo está obligado por el drift check a regenerarlo, y al hacerlo toca
`packages/cli/src/templates/**` y dispara este job.

Descartados por no tener incidente detrás:

- **Ejecución programada (cron).** No hay un solo caso medido de una publicación de `core-back` o
  `core-front` que rompa el andamiaje sin cambios en el repositorio; el defecto real de dependencias
  es el contrario (un suelo que se queda atrás), y ese lo caza el filtro de rutas en el PR que lo
  cambia.
- **`workflow_dispatch`.** El job ya corre en el PR que cambia lo publicado.
- **Test que vigila el filtro de rutas** (como `drift-check-paths.test.mjs`). Aquí el filtro es una
  lista corta de rutas del propio CLI; no hay incidente.

### D8 — Release: se quita el aviso, sin pre-flight nuevo

El bloque `⚠️ NO PUBLICAR TODAVÍA` desaparece. No se añade un paso nuevo a `release:cli`: el job de
D7 corre en el PR que cambia el andamiaje.

### D9 — Estrategia de test y runners

TDD obligatorio (rojo → verde → refactor) en todo lo escrito a mano:

- Empaquetador: `pnpm test:packager` (`node --test "scripts/packager/**/*.test.mjs"`); acotado a un
  fichero con `node --test <fichero>.test.mjs`. La lógica de R1–R3 y la de D4 viven en un módulo de
  `scripts/packager/lib/` con su test al lado (patrón de `code-writer.mjs`), porque los publicadores son
  scripts de ejecución top-level sin costura de test.
- Test sobre el espejo: `application-template-imports.test.mjs` pierde `KNOWN_UNRESOLVABLE` y pasa a
  recorrer todo `src/` de la plantilla de la aplicación, y además el árbol que ve identity (aplicación +
  `iam` + `o-auth` + `tools`). Es el test rojo de D3 y D4: hoy falla, y pasa a verde al regenerar el
  espejo.

### D10 — Puertas de calidad

Tier Complex: `judgment-day` con dos jueces a ciegas, más `/code-review high` porque el espejo
regenerado vive en `packages/cli/src/templates/`. Toca lo que
viaja en el paquete `iam` (un adapter de `@bridges/iam/account`), superficie de autorización, así
que lleva `/security-review` antes del juicio final.

## Risks / Trade-offs

- **Install no hermético.** El job resuelve contra npm; una publicación rota de una dependencia lo
  pone en rojo sin culpa del PR. Es una señal real (al consumidor le pasaría igual), y los pasos con
  nombre separan "falló el install" de "falló el build".
- **Duración del job.** No medida en CI. Un solo ensamblaje sirve a las dos unidades y el backend
  falla antes que el frontend.
- **R2 lanza ante una forma de composición nueva.** Es intencionado: el fallo nombra el fichero y el
  identificador, y el arreglo es ampliar R1 o la lista de papeles, no silenciarlo.
- **Presupuesto de Angular.** 1,90 MB iniciales frente a un error en 2 MB (medido en la simulación).
  Si se supera, el job falla, y es un fallo legítimo: al consumidor le pasaría igual.

## Migration Plan

1. Workflow de D7, subido antes de cualquier arreglo: su ejecución en rojo sobre el andamiaje actual
   (falla en el paso de build del backend de `new`) es la prueba de que el gate falla cuando no
   compila.
2. Funciones del empaquetador que lanzan (D6).
3. Limpieza estructural de la aplicación (D3).
4. Poda del paquete `iam` (D4) y suelo de `core-front` (D5).
5. Regenerar el espejo con `node scripts/packager/publish.mjs` y comprobar que el drift check queda
   limpio. Se repite antes de cada push que toque el empaquetador o `backend/`/`frontend/`.
6. Quitar el aviso de `scripts/release-cli.ts` (D8).

Rollback: revertir el workflow no toca el empaquetador; revertir el empaquetador vuelve a un espejo
que el drift check obliga a regenerar.

## Open Questions

Ninguna.
