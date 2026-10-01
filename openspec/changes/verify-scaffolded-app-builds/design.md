## Context

`catalyst new` (`packages/cli/src/generator/handlers/monorepo.handler.ts`) copia tres árboles del
espejo —`templates/monorepo`, `templates/backend/application`, `templates/frontend/application`—,
ejecuta `pnpm install`, copia `templates/backend/env/.env` y genera los tipos GraphQL del backend.
`catalyst add <scope>` copia los árboles de `templates/{backend,frontend}/packages/<miembro>` del
paquete elegido y ejecuta su instalador (`generator/packages/installers/identity.ts` y
`front/identity.ts`). Cada árbol lo emite un publicador distinto de `scripts/packager/`.

Medición del 2026-10-01 (`193fa4fad`), con el CLI construido en un directorio temporal, sin ninguna
edición a mano:

| Unidad                                   | Resultado                       | Dónde                                                                                                                                                                                     |
| ---------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend de `new`                         | 223 errores                     | `aurora-drizzle-schema.ts` 116 (15 imports rotos + cascada en `crossBcRelations`), `aurora-field-schemas.ts` 79, `bridges.module.ts` 14, `app.module.ts` 5, subárboles `storage-account` y `business-partner-portal` de `@config`/`@bridges` 9 |
| Frontend de `new`                        | el `prebuild` falla             | `@aurora/modules/authentication` usa `OAuthCreateTokenInput`, `OAuthRevokeTokenInput`, `OAuthCreateImpersonateTokenInput`, que solo llegan con identity                                    |
| Backend de `new` + `add back identity`   | 206 errores                     | los mismos agregadores, más `@bridges/tools/key-value/ports` (×3), `ToolsKeyValueTypeEnum`, `@bridges/iam/index.js`                                                                         |
| Frontend de `new` + `add front identity` | 22 errores                      | 19 símbolos del Query DSL ausentes en `core-front` 1.1.0 + 3 `@ts-expect-error` sin uso                                                                                                     |

Simulación del arreglo en el mismo directorio temporal, para comprobar que la lista de defectos está
completa y no hay una segunda capa detrás:

1. Podar los cuatro sitios del backend → backend de `new` en 0 errores y su grafo carga.
2. Sobre eso, `add identity` → 6 errores: los 4 de `tools`, `@bridges/iam/index.js` y
   `iam-operator-account-reader.adapter.ts`, que importa un port de `production-planning`.
3. Copiar el BC `tools`, quitar ese adapter (y su entrada en `iam.module.ts` y en su barrel) y apuntar
   `wireBridgesModule` a los barrels reales → backend en 0 errores y su grafo carga.
4. Frontend de `new` + identity con `core-front ^2.0.1` → `ng build` correcto (aviso de presupuesto:
   1,79 MB frente a un aviso de 1,6 MB y un error de 2 MB).

Funciones de `scripts/packager/lib/code-writer.mjs` que ignoran en silencio un elemento que no
encuentran, medidas con una cuña que registra cada llamada sin efecto durante un `publish.mjs` real:
`removeObjectProperty(environment, 'msEntraId')` sobre `environment.dev.ts` y `environment.prod.ts`
(la propiedad sí existe en `environment.ts` y `environment.local.ts`). Ninguna otra llamada actual cae
en el camino silencioso, pero nueve funciones lo tienen: `removeDecoratorProperty`,
`changeProviderUseClass`, `removeCallExpressionArgument`, `removeProviderFromArray`,
`removeObjectProperty`, `removeArrayItemsByValue`, `removeSpreadAssignmentsFromObjectLiteral`,
`removeObjectItemsByPropertyValue` y `removeBcEntriesFromNavObject`. `removeImport` y
`removeImportWithLeadingComment` ya lanzan.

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
- Los dos stacks de `catalyst new` + `catalyst add {back,front} identity` compilan (criterio 2,
  decisión del propietario: opción 1).
- Un job de CI lo comprueba en cada PR que toque el empaquetador o lo que leen `new` y `add`
  (criterio 3).
- La limpieza del backend se decide desde la estructura y los imports reales (criterio 4).
- Ninguna función del empaquetador ignora un elemento que debía quitar (criterio 5).
- Sin aviso `NO PUBLICAR TODAVÍA` (criterio 6).

**Non-Goals:**

- Arrancar la aplicación (Postgres, migraciones, DI de NestJS en arranque): es T-225. El BC `tools`
  viaja con identity para que `o-auth` compile; registrar `ToolsModule` y los bridges de key-value
  para que arranque es trabajo de T-225.
- Compilar el frontend de `new` sin identity: su módulo de autenticación consume tipos OAuth que solo
  trae identity. Mover identity a la base del andamiaje (opción 2) cambia el contrato de generación y
  quedó descartado.
- Ejecutar `catalyst generate` dentro del gate: no hay incidente detrás.
- Los paquetes `hub` y `dashboard`, que ningún menú alcanza.
- Hacer hermético el install del andamiaje.
- Lint o tests dentro del andamiaje.

## Decisions

### D1 — Qué unidades compilan, y en qué orden se verifican

Decisión del propietario (opción 1): el backend de `new` solo, y los dos stacks de `new` + identity.
El job reutiliza un único ensamblaje:

1. `catalyst new <tmp>/app`
2. `pnpm --filter aurora-back build` y carga del grafo (`node -e "await import('./dist/src/app.module.js')"`
   desde `backend/`) — criterio 1.
3. `catalyst add back identity` y `catalyst add front identity`.
4. `pnpm --filter aurora-back build` y `pnpm --filter aurora-front build` — criterio 2.

El backend va antes que el frontend porque falla antes y más barato, y porque el `prebuild` del
frontend lee los `.graphql` del backend.

### D2 — Ensamblar con el CLI construido, no copiando directorios

`catalyst new` y `catalyst add` son parte de lo que se verifica: resuelven las plantillas, instalan,
cablean y regeneran tipos. Un `cp -r` comprobaría las plantillas y divergiría del ensamblador sin
avisar. El job hace `pnpm --dir packages/cli install --frozen-lockfile` → `pnpm cli:build` →
`node packages/cli/bin/run.js …`.

### D3 — Limpieza del backend de la aplicación: estructura e imports reales

El defecto raíz es enumerar BCs a mano: cada BC nuevo deja un import roto. La regla nueva tiene tres
partes, ninguna con un nombre de BC escrito:

- **R1 — copia.** Un BC es un directorio de `backend/src/@app/`. La aplicación no distribuye ninguno,
  así que no se copian `src/@app/**`, `src/@api/**` ni, para cada BC, `src/@bridges/<bc>/**` y
  `src/@config/<bc>/**`. Tampoco `src/@bridges/providers/**`: ese barrel lo escriben los instaladores
  de paquete (`authBridgesProvidersBarrel`). Sustituye las líneas `!src/@bridges/<nombre>` del glob de
  `copyApplication()`. `!src/@config/bullmq` se queda: excluye una dependencia npm, no un BC.
- **R2 — ficheros de composición.** En `src/app.module.ts`, `src/@bridges/bridges.module.ts`,
  `src/@config/drizzle/aurora-drizzle-schema.ts`, `src/@config/drizzle/aurora-field-schemas.ts` y en
  todo barrel (`index.ts` de solo re-exportaciones), cada nombre importado que ya no resuelve a una
  declaración del árbol publicado se poda: su import (o su `export … from`) y cada miembro del
  array u objeto literal de nivel superior que lo usa (elemento de `imports`/`providers`/`exports`,
  spread, propiedad). Un uso en cualquier otra posición —tipo, argumento, cuerpo de función— **lanza**
  nombrando fichero e identificador: significa que ese fichero es código de un BC, y el arreglo va en
  R1, no en una poda más agresiva. Las declaraciones se conservan aunque queden vacías
  (`auroraDrizzleSchema = {}`, `auroraDrizzleRelations = {}`, `crossBcRelations`,
  `auroraFieldSchemas = {}`): son los anclajes de `registerBcInDrizzleAggregation`,
  `upsertCrossBcRelationEntry` y `registerModuleInFieldSchemaRegistry`.
- **R3 — relaciones cruzadas.** Las entradas de `crossBcRelations` no importan nada: nombran tablas
  (`r.iamAccount`). Se quita cada entrada que nombra una tabla que ya no aporta ningún spread
  superviviente de `auroraDrizzleSchema` (resuelto con el type checker de ts-morph, no por prefijo de
  nombre).

La lista de ficheros de composición es una lista de **papeles** estables, no de BCs, y es la misma
técnica que ya usa el frontend (`WIRING_FILES_TO_CHECK`). `cleanAppModule()` y `cleanBridgesModule()`
pierden sus listas; `cleanSharedModule()`, `cleanAuthenticationModule()` y `cleanAuthGuard()` no
nombran BCs y no cambian.

Alternativas descartadas:

- *Podar todo import que no resuelva, sin R1* (el diseño anterior de este cambio). Medido: los ports de
  `@bridges/production-planning` resuelven, así que viajarían y `BridgesModule` seguiría exportando un
  token sin proveedor; y los ficheros de `@config/storage-account` habría que podarlos hasta dejar un
  array vacío de un BC inexistente o lanzar.
- *Reescribir los dos agregadores con una forma vacía fija.* Duplica a mano la forma que el generador
  ancla y borraría sin avisar cualquier entrada que no sea de un BC.

### D4 — Lo que necesita identity para compilar

- **`tools` viaja como miembro de identity.** `o-auth` importa el port de key-value de `tools` y su
  enum GraphQL, y `tools` importa de `@bridges/iam`: ninguno compila sin el otro. Nuevo publicador
  `scripts/packager/backend/tools.mjs` con la forma de `iam.mjs` (copia `@app/tools`, `@api/tools`,
  `@bridges/tools`), y `members: ['iam', 'o-auth', 'tools']` en la entrada `identity` de
  `BACK_PACKAGES`. Se empaqueta el BC entero: el BC es la unidad que se distribuye, y recortar solo
  key-value obligaría a podar `tools.module.ts`, `tools.relations.ts` y `tools.seed.ts`. Alternativa
  descartada: un paquete `tools` aparte en el menú — `new` + identity seguiría sin compilar salvo que
  el usuario supiera añadir `tools` antes.
- **El paquete `iam` no lleva adapters de ports de BCs que el CLI no distribuye.** Un BC distribuido es
  uno con publicador propio en `scripts/packager/backend/` (hoy `authorization-code`, `hub`, `iam`,
  `o-auth`, `queue-manager` y, con este cambio, `tools`); se descubre con el mismo glob que usa
  `publish.mjs`. `iam.mjs` deja de copiar el fichero que importa `@bridges/<bc>` de un BC no
  distribuido (hoy solo `iam-operator-account-reader.adapter.ts` y su spec, port de
  `production-planning`) y aplica R2 a `@api/iam/iam.module.ts` y a los barrels. Cada fichero que
  descarta se registra por nombre en la salida del publicador. HR-BRIDGES-002 sitúa ese adapter en
  `@bridges/<proveedor>/`; existe porque existe el consumidor, y solo viaja con él.
- **`wireBridgesModule` importa los tokens de `iam` desde los barrels que el paquete distribuye:**
  `@bridges/iam/bounded-context/index.js`, `@bridges/iam/client/index.js`,
  `@bridges/iam/permission/index.js`. `@bridges/iam/index.js` no existe en el paquete. El spec vigente
  de `package-installer-cli` y su test (`package-helpers.bridges.test.ts`) fijan hoy ese especificador
  inexistente; cambian los dos.

### D5 — `catalyst add <scope> [package]`

Argumento posicional opcional después del ámbito, validado contra los `packageFolder` de
`BACK_PACKAGES`/`FRONT_PACKAGES`. Con él no se abre el menú; sin él, el comportamiento actual. Un
paquete que no existe en ese ámbito falla antes de copiar nada y lista los válidos. Se elige
posicional, no `--package`, porque el paquete es lo que el comando añade: `catalyst add back identity`
se lee como lo que hace. La documentación de `packages/cli/docs/add.md` la regenera `oclif readme` en
el `prepack`.

### D6 — Funciones del empaquetador que no callan (criterio 5)

Las nueve funciones de `code-writer.mjs` que reciben un elemento con nombre lanzan cuando no lo
encuentran, con un mensaje que nombra el fichero y el elemento, igual que `removeImport`.
`removeBcEntriesFromNavObject` recorre varios arrays; lanza solo si un nombre pedido no aparece en
ninguno. `publish.mjs` ya aborta al primer publicador que sale con error. Las funciones que quitan
por patrón (`removeAppsImports`, `removeAppsReferencingElements`) no reciben un elemento con nombre y
no cambian.

La única llamada viva que cae en el camino silencioso se corrige en su origen: `cleanEnvironments()`
de `scripts/packager/frontend/application.mjs` quita `msEntraId` solo de `environment.ts` y
`environment.local.ts`, que son los que la tienen.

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

Cubre todo lo que leen `new` y `add`. De `packages/cli/src/templates/` deja fuera `codegen/`, `ai/` y
`pipeline/`: ni `new` ni `add` los leen, y `codegen/` (las plantillas `.eta`) tiene su propia suite.
Un PR que cambie `backend/` o `frontend/` de forma que afecte al espejo está obligado por el drift
check a regenerarlo, y al hacerlo toca `packages/cli/src/templates/**` y dispara este job.

Descartados por no tener incidente detrás:

- **Ejecución programada (cron).** El argumento era que una publicación nueva de `core-back` o
  `core-front` puede romper el andamiaje sin cambios en el repositorio. No hay un solo caso medido: el
  defecto real de dependencias es el contrario (un suelo que se queda atrás, `^1.0.9`), y ese lo caza
  el filtro de rutas en el PR que lo cambia.
- **`workflow_dispatch`.** Solo servía para forzar el gate antes de publicar; el job ya corre en el PR
  que cambia lo publicado.
- **Test que vigila el filtro de rutas** (como `drift-check-paths.test.mjs`). Ese test existe porque
  `copyMonorepo()` copia más de veinte raíces y el filtro del drift check se quedó corto (incidente
  real). Aquí el filtro es una lista corta de rutas del propio CLI; no hay incidente.

### D8 — Release: se quita el aviso, sin pre-flight nuevo

El bloque `⚠️ NO PUBLICAR TODAVÍA` desaparece. No se añade un paso nuevo a `release:cli`: el job de
D7 corre en el PR que cambia el andamiaje, y ninguna publicación rota ha ocurrido con un gate en pie.

### D9 — Estrategia de test y runners

TDD obligatorio (rojo → verde → refactor) en todo lo escrito a mano:

- Empaquetador: `pnpm test:packager` (`node --test "scripts/packager/**/*.test.mjs"`); acotado a un
  fichero con `node --test <fichero>.test.mjs`. La lógica de R2/R3 y la de D4 viven en un módulo de
  `scripts/packager/lib/` con su test al lado (patrón de `code-writer.mjs`), porque los publicadores son
  scripts de ejecución top-level sin costura de test.
- Test sobre el espejo: `application-template-imports.test.mjs` pierde `KNOWN_UNRESOLVABLE` y pasa a
  recorrer todo `src/` de la plantilla de la aplicación, y además el árbol que ve identity (aplicación +
  `iam` + `o-auth` + `tools`). Es el test rojo de D3 y D4: hoy falla, y pasa a verde al regenerar el
  espejo.
- CLI: mocha, acotado a un fichero:
  `OCLIF_TEST_ROOT="$PWD/packages/cli" pnpm --dir packages/cli exec mocha --forbid-only <test>`.
  Requiere `pnpm --dir packages/cli install` una vez por worktree. Suite completa: `pnpm cli:test`.

### D10 — Puertas de calidad

Tier Complex: `judgment-day` con dos jueces a ciegas, más `/code-review high` porque el diff toca
`packages/`. Toca la superficie de seguridad —el cableado de `bridges.module.ts` que instala identity
(`CREDENTIAL_VERIFIER`, `ACCOUNT_LOADER`) y lo que viaja en el paquete `iam`—, así que lleva
`/security-review` antes del juicio final.

## Risks / Trade-offs

- **Install no hermético.** El job resuelve contra npm; una publicación rota de una dependencia lo
  pone en rojo sin culpa del PR. Es una señal real (al consumidor le pasaría igual), y los pasos con
  nombre separan "falló el install" de "falló el build".
- **Duración del job.** No medida en CI. Un solo ensamblaje sirve a las dos unidades y el backend
  falla antes que el frontend.
- **R2 lanza ante una forma de composición nueva.** Es intencionado: el fallo nombra el fichero y el
  identificador, y el arreglo es ampliar R1 o la lista de papeles, no silenciarlo.
- **Identity compila pero no arranca.** `ToolsModule` no se registra en `AppModule` y los bridges de
  key-value no se cablean: queda para T-225, que depende de esta tarea.
- **Presupuesto de Angular.** 1,79 MB inicial frente a un error en 2 MB. Si se supera, el job falla, y
  es un fallo legítimo: al consumidor le pasaría igual.

## Migration Plan

1. Workflow de D7, subido antes de cualquier arreglo: su ejecución en rojo sobre el andamiaje actual
   (falla en el paso de build del backend de `new`) es la prueba de que el gate falla cuando no
   compila.
2. Funciones del empaquetador que lanzan (D6).
3. Limpieza estructural de la aplicación (D3).
4. Identity: publicador de `tools`, miembros, poda del paquete `iam`, `wireBridgesModule` (D4).
5. `catalyst add <scope> [package]` (D5) y suelo de `core-front` en
   `scripts/packager/frontend/application.mjs`.
6. Regenerar el espejo con `node scripts/packager/publish.mjs` y comprobar que el drift check queda
   limpio. Se repite antes de cada push que toque el empaquetador o `backend/`/`frontend/`.
7. Quitar el aviso de `scripts/release-cli.ts` (D8).

Rollback: revertir el workflow no toca el empaquetador; revertir el empaquetador vuelve a un espejo
que el drift check obliga a regenerar.

## Open Questions

Ninguna.
