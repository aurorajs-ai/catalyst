## Why

Una aplicación creada con `catalyst new` no compila, y nada en CI lo detecta. Los dos gates que
existen (`test:packager` y `cli-template-drift-check.yml`) comparan el espejo de plantillas con una
regeneración de sí mismo: prueban **frescura**, no que lo emitido **sirva**. El CLI 2.0.0 publicado
lleva ese andamiaje roto, igual que la 1.1.3.

Medido el 2026-10-01 sobre `origin/main` (`193fa4fad`), ensamblando con el `catalyst new` construido
y compilando sin tocar nada:

| Unidad                                      | Resultado                                                                                                  |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Backend de `new`                            | `nest build`: **223 errores** en 9 ficheros                                                                |
| Frontend de `new`                           | no llega a compilar: el `prebuild` (graphql-codegen) falla por 3 tipos OAuth que solo trae el paquete identity |
| Backend de `new` + `add back identity`      | `nest build`: **206 errores**                                                                              |
| Frontend de `new` + `add front identity`    | `ng build`: **22 errores** (la plantilla pide `@aurorajs.dev/core-front ^1.0.9`; 1.x no exporta el Query DSL) |

Los 223 errores del backend de `new` salen de cuatro sitios, todos ficheros que nombran bounded
contexts que el andamiaje no distribuye:

- `src/@config/drizzle/aurora-drizzle-schema.ts` (116) y `aurora-field-schemas.ts` (79): los
  agregadores a los que `catalyst generate` añade entradas (`registerBcInDrizzleAggregation`,
  `registerModuleInFieldSchemaRegistry`, `upsertCrossBcRelationEntry`) y que el empaquetador copia
  tal cual, con las entradas de la aplicación de referencia dentro.
- `src/@bridges/bridges.module.ts` (14) y `src/app.module.ts` (5): los únicos que el empaquetador
  limpia, con listas de nombres de BC escritas a mano que ya no cubren `storage-account`,
  `business-partner-portal`, `production-planning`, `reporting`, `common` ni los identificadores que
  traía el barrel `@bridges/providers`.
- `src/@config/storage-account`, `src/@config/business-partner-portal` y `src/@bridges/storage-account`
  (9): subárboles de BC que el glob de copia no excluye porque excluye por nombre.

Una simulación del arreglo en un directorio temporal (podar esos cuatro sitios) deja el backend de
`new` en **0 errores** y su grafo carga con `node -e "await import('./dist/src/app.module.js')"`. Sobre
esa base, `add identity` deja **6 errores**, de tres defectos que no son del empaquetador de la
aplicación: `o-auth` importa `@bridges/tools/key-value/ports` y `ToolsKeyValueTypeEnum` y ningún
paquete distribuye `tools`; `wireBridgesModule` escribe un import a `@bridges/iam/index.js`, un barrel
que el paquete `iam` no lleva; y el paquete `iam` incluye un adapter de un port de
`production-planning`, BC que el CLI no distribuye. Con esos tres corregidos (también simulado) el
backend de `new` + identity compila y carga su grafo, y el frontend de `new` + identity compila con
`core-front ^2.0.1`.

Además, `catalyst add` no tiene modo no interactivo: sin TTY aborta en el menú
(`ExitPromptError`), así que hoy ningún job de CI puede ejecutarlo.

## What Changes

- **Job de CI que ensambla y construye.** En cada PR que toque el empaquetador o lo que leen
  `catalyst new` y `catalyst add`, un job construye el CLI, ensambla con `catalyst new`, compila el
  backend y carga su grafo; después ejecuta `catalyst add back identity` y
  `catalyst add front identity` y compila los dos stacks. Falla si cualquier paso falla.
- **Limpieza del backend por estructura, no por nombres.** El empaquetador de la aplicación deriva
  qué no viaja del árbol real (los BC son los directorios de `backend/src/@app/`) y poda de los
  ficheros de composición cada import que deja de resolver, junto con sus usos. Desaparecen las listas
  de nombres de `cleanAppModule()`, `cleanBridgesModule()` y del glob de copia.
- **El paquete identity compila.** Se empaqueta el BC `tools` como tercer miembro de identity
  (`o-auth` depende de él); el paquete `iam` deja de llevar el adapter del port de
  `production-planning`; `wireBridgesModule` importa los tokens desde los barrels que el paquete
  `iam` sí distribuye.
- **`catalyst add <scope> [package]`.** Con el paquete nombrado, no hay menú: es lo que permite
  ejecutarlo en CI.
- **Suelo de `core-front` en la plantilla:** `^2.0.1`, la primera versión publicada que exporta el
  Query DSL que importan las fuentes copiadas. El de `core-back` (`^4.4.0`) ya es la última publicada.
- **Ninguna función del empaquetador ignora en silencio un elemento que debía quitar.** Las funciones
  de `scripts/packager/lib/code-writer.mjs` que reciben un elemento con nombre lanzan si no lo
  encuentran, nombrando fichero y elemento.
- **Se retira el aviso `NO PUBLICAR TODAVÍA`** de la cabecera de `scripts/release-cli.ts`.
- **Se retira la lista `KNOWN_UNRESOLVABLE`** de `scripts/packager/backend/application-template-imports.test.mjs`:
  aceptaba como línea base los imports rotos que este cambio elimina.

## Capabilities

### New Capabilities

- `scaffold-build-verification`: las unidades que distribuye el CLI (backend de `catalyst new`; los
  dos stacks de `catalyst new` + identity) compilan sin ediciones a mano, y CI lo comprueba; el
  empaquetador decide qué no viaja a partir de la estructura y los imports reales, y aborta en voz
  alta cuando no encuentra lo que debía quitar.

### Modified Capabilities

- `package-installer-cli`: identity gana el miembro `tools`; el cableado de `bridges.module.ts`
  importa los tokens de `iam` desde los barrels que el paquete distribuye; `catalyst add` acepta el
  paquete como argumento y entonces no pregunta.

## Business rules affected

None.

## Harness rules applicable

- **HR-ARTIFACTS-001** COMPLY — el espejo `packages/cli/src/templates/{backend,frontend,monorepo}`
  sigue versionado con su puerta de deriva; el cambio lo regenera con `node scripts/packager/publish.mjs`.
- **HR-BRIDGES-002** COMPLY — ningún adapter cambia de sitio. El empaquetador solo deja de distribuir
  un adapter del lado proveedor (`@bridges/iam/account/adapters/iam-operator-account-reader.adapter.ts`)
  cuando el BC consumidor de su port no se distribuye.

## Impact

- **Código**: `scripts/packager/backend/application.mjs`, `scripts/packager/backend/iam.mjs`,
  `scripts/packager/backend/tools.mjs` (nuevo publicador, misma forma que `iam.mjs`),
  `scripts/packager/frontend/application.mjs`, `scripts/packager/lib/`;
  `packages/cli/src/commands/add/index.ts`, `packages/cli/src/generator/domain/config.ts`,
  `packages/cli/src/generator/packages/package-helpers.ts`; el espejo regenerado;
  `scripts/release-cli.ts`.
- **CI**: un workflow nuevo, `.github/workflows/scaffold-build-check.yml`. Instala de npm (el
  andamiaje no lleva lockfile) y compila un NestJS y un Angular; no necesita base de datos ni
  secretos.
- **Superficie pública del CLI**: `catalyst add back identity` también copia el BC `tools`.
  `catalyst add <scope>` sin paquete se comporta como hoy.
- **Fuera de alcance**: arrancar la aplicación (lo cubre T-225), ejecutar `catalyst generate` dentro
  del gate, y los paquetes `hub` y `dashboard`.
