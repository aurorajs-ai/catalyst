## Why

Una aplicación creada con `catalyst new` no compila, y nada en CI lo detecta. Los dos gates que
existen (`test:packager` y `cli-template-drift-check.yml`) comparan el espejo de plantillas con una
regeneración de sí mismo: prueban **frescura**, no que lo emitido **sirva**. `pnpm test:packager`
pasa 266 de 266 tests con el andamiaje roto.

Medido el 2026-10-02 sobre `origin/main` (`a6a618ea3`; el espejo regenerado con
`node scripts/packager/publish.mjs` no cambia ningún fichero), ensamblando con el `catalyst new`
construido en el worktree y compilando sin tocar nada:

| Unidad                                 | Resultado                                                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Backend de `new`                       | `nest build`: **237 errores** en 9 ficheros; el grafo no carga                                                  |
| Frontend de `new`                      | no llega a compilar: el `prebuild` (graphql-codegen) falla por 3 tipos OAuth que solo trae el paquete identity  |
| Backend de `new` + `add identity`      | `nest build`: **200 errores**, todos en ficheros de la plantilla de la aplicación                               |
| Frontend de `new` + `add identity`     | `ng build`: **22 errores** (la plantilla pide `@aurorajs.dev/core-front ^1.0.9`, que resuelve 1.1.0 sin el Query DSL) |

`catalyst add identity < /dev/null` termina con código 0: el comando ya corre sin TTY.

Los 237 errores del backend de `new` salen de cuatro sitios, todos ficheros que nombran bounded
contexts que el andamiaje no distribuye:

- `src/@config/drizzle/aurora-drizzle-schema.ts` (119) y `aurora-field-schemas.ts` (90): los
  agregadores a los que `catalyst generate` añade entradas (`registerBcInDrizzleAggregation`,
  `registerModuleInFieldSchemaRegistry`, `upsertCrossBcRelationEntry`) y que el empaquetador copia
  tal cual, con las entradas de la aplicación de referencia dentro.
- `src/@bridges/bridges.module.ts` (14) y `src/app.module.ts` (5): los únicos que el empaquetador
  limpia, con listas de nombres de BC escritas a mano que no cubren `storage-account`,
  `business-partner-portal`, `production-planning`, `reporting` ni `common`, y que dejan sin import
  los identificadores que traía el barrel `@bridges/providers`.
- `src/@config/storage-account`, `src/@config/business-partner-portal` y `src/@bridges/storage-account`
  (9): subárboles de BC que el glob de copia no excluye porque excluye por nombre. Por la misma
  razón viaja `src/@bridges/production-planning`, que no da error pero es código de un BC.

Una simulación del arreglo sobre una copia del ensamblaje (podar esos sitios y quitar los subárboles
de BC) deja el backend de `new` en **0 errores** y su grafo carga con
`node -e "await import('./dist/src/app.module.js')"`. Sobre esa base, `catalyst add identity` deja
**1 error**: el paquete `iam` distribuye `iam-operator-account-reader.adapter.ts`, el adapter de un
port de `production-planning`, que solo compila hoy porque la plantilla de la aplicación lleva
`@bridges/production-planning` por error. Quitado ese adapter (simulado), el backend de `new` +
identity compila y carga su grafo, y el frontend de `new` + identity compila con
`core-front ^2.0.1` (la versión `latest` de npm; la 2.0.0 nunca se publicó).

## What Changes

- **Job de CI que ensambla y construye.** En cada PR que toque el empaquetador o lo que leen
  `catalyst new` y `catalyst add`, un job construye el CLI, ensambla con `catalyst new`, compila el
  backend y carga su grafo; después ejecuta `catalyst add identity` y compila los dos stacks. Falla
  si cualquier paso falla.
- **Limpieza del backend por estructura, no por nombres.** El empaquetador de la aplicación deriva
  qué no viaja del árbol real (los BC son los directorios de `backend/src/@app/`) y poda de los
  ficheros de composición cada import que deja de resolver, junto con sus usos. Desaparecen las listas
  de nombres de `cleanAppModule()`, `cleanBridgesModule()` y del glob de copia.
- **El paquete `iam` no distribuye adapters de ports de BCs que el CLI no distribuye.** Hoy es uno:
  el adapter del port de `production-planning`.
- **Suelo de `core-front` en la plantilla:** `^2.0.1`, la primera versión publicada que exporta el
  Query DSL que importan las fuentes copiadas.
- **Ninguna función del empaquetador ignora en silencio un elemento que debía quitar.** Las funciones
  de `scripts/packager/lib/code-writer.mjs` que reciben un elemento con nombre lanzan si no lo
  encuentran, nombrando fichero y elemento.
- **Se retira el aviso `NO PUBLICAR TODAVÍA`** de la cabecera de `scripts/release-cli.ts`.
- **Se retira la lista `KNOWN_UNRESOLVABLE`** de `scripts/packager/backend/application-template-imports.test.mjs`:
  acepta como línea base diez imports rotos que este cambio elimina.

## Capabilities

### New Capabilities

- `scaffold-build-verification`: las unidades que distribuye el CLI (backend de `catalyst new`; los
  dos stacks de `catalyst new` + identity) compilan sin ediciones a mano, y CI lo comprueba; el
  empaquetador decide qué no viaja a partir de la estructura y los imports reales, y aborta en voz
  alta cuando no encuentra lo que debía quitar.

### Modified Capabilities

Ninguna.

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
  `scripts/packager/frontend/application.mjs`, `scripts/packager/lib/`; el espejo regenerado;
  `scripts/release-cli.ts`. En `packages/cli/src/` solo cambia el espejo regenerado.
- **CI**: un workflow nuevo, `.github/workflows/scaffold-build-check.yml`. Instala de npm (el
  andamiaje no lleva lockfile) y compila un NestJS y un Angular; no necesita base de datos ni
  secretos.
- **Superficie pública del CLI**: ninguna. `catalyst add identity` deja de copiar un adapter que no
  compila sin `production-planning`.
- **Fuera de alcance**: arrancar la aplicación (lo cubre T-225), compilar el frontend de `new` sin
  identity, ejecutar `catalyst generate` dentro del gate, y los paquetes `hub` y `dashboard`, que el
  catálogo de `catalyst add` no ofrece.
