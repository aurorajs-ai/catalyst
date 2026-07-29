## Why

Hoy los documentos GraphQL que el CLI emite para el frontend NO se validan contra el schema en build, y su tipado por operación es manual o inexistente. Dos causas concretas:

1. **El `codegen.ts` del consumidor solo corre el plugin `typescript`** (schema → `src/app/aurora.types.ts`), SIN `documents`. Ninguna de las ~92 operaciones GraphQL del frontend se compila contra el schema: un campo inexistente en una subselección pasa TODOS los builds y solo revienta en runtime (bug real ya mordido).
2. **Los documentos emitidos usan composición NO analizable estáticamente.** Las queries llevan un placeholder `#FIELDS` (`__module_name__.graphql.ts.eta:127,148,165`) que `parseGqlFields` sustituye en RUNTIME; las mutaciones interpolan `${fields}` (`:177,201,217,235,249,268`) a module-load. Un `gql` con interpolación de string es opaco para `graphql-tag-pluck` — graphql-codegen no puede extraerlo ni validarlo.

Además el dinamismo del `#FIELDS`/`fields?` es **vestigial**: TODOS los callers pasan siempre el mismo `fields` estático de su módulo. La variante Sequelize (override por `attributes`) se eliminó como dead code (nota F4 en `parse-gql-fields.ts`). Se mantiene una firma flexible que nadie ejercita, a cambio de perder la analizabilidad estática.

El resultado: el `fields` string (`export const fields = \`...\``) es a la vez el mecanismo de composición runtime Y la única fuente de la selección — pero no es un fragment GraphQL real, así que ni se valida ni tipa.

## What Changes

- **Fragment GraphQL real por aggregate.** El template `__module_name__.graphql.ts.eta` emite `fragment <Aggregate>Fields on <Aggregate>` UNA vez (con la misma selección que hoy construye el `fields` string: escalares, subselecciones de relación, renombrado embedded-i18n `<field>I18n`, `translatedLocales`), y cada operación con cuerpo de objeto hace spread `...<Aggregate>Fields`. Clean break del `export const fields` string.
- **Tipado COMPLETO por operación en este mismo change.** El `codegen.ts` del consumidor añade `documents` + el plugin `typescript-operations` (validación en build + tipos `<Op>Query`/`<Op>QueryVariables` y `<Op>Mutation`/`...Variables` por operación). Cada documento emitido pasa a anotarse como `TypedDocumentNode<OpResult, OpVariables>`. Los 4 query fetchers infieren tipos del documento (dejan de recibir `<T>` manual) y las mutaciones ganan tipado por primera vez (hoy `Record<string, unknown>` sin genérico).
- **Clean break del dinamismo vestigial.** Se eliminan: `parseGqlFields`, el param `fields?` de los 4 query fetchers, `fields` de list-config/detail-config y de los composables/átomos (`useGraphqlList`/`useGraphqlDetail`/`useAggregateShell`, `useGraphqlPaginate`/`useGraphqlFindById`), el `#FIELDS` de las 3 queries y la interpolación `${fields}` de las 6 mutations + additionalApi query. Se migran los 2 call sites hand-written de `parseGqlFields` (procedure-view, migration-view) a apuntar al documento completo horneado.
- **Prerrequisito: sanear 2 colisiones de nombre de operación** (typescript-operations genera un tipo por nombre; colisión = generación corrupta) antes de activar `documents`.

Sin cambios en el schema backend ni en el YAML: el schema es la fuente de verdad, y el fragment selecciona exactamente lo que hoy selecciona el `fields` string.

## Capabilities

### New Capabilities

- `frontend-graphql-documents`: contrato de FORMA y ANALIZABILIDAD ESTÁTICA de los documentos GraphQL emitidos — fragment-por-aggregate + spread en cada operación, validación en build vía `documents` + `typescript-operations` en el `codegen.ts` del consumidor, tipado por operación vía `TypedDocumentNode`, y la eliminación de la composición runtime (`#FIELDS`/`${fields}`/`parseGqlFields`). Es una preocupación NUEVA y transversal: hoy NINGUNA capability describe cómo se moldean los documentos para poder validarlos y tiparlos. Meterla dentro de `frontend-module-generator` (3402 líneas de emisión de módulo) enterraría una garantía de build-time en detalle de emisión.

### Modified Capabilities

- `frontend-module-generator`: dos requirements MODIFIED — (1) "One-to-one relations projected as GraphQL subfield blocks": la subselección one-to-one que hoy vive "dentro del `fields` constant de `<module>.graphql.ts`" pasa a vivir dentro del fragment `<Aggregate>Fields` (selección byte-equivalente); (2) "Async search refetch flow": la llamada `queryPaginate<TargetAggregate>(..., LIST_CONFIG.fields, ...)` del handler `on<Rel>Search` deja de pasar el argumento `fields` y el genérico `<TargetAggregate>` (infiere del documento). La ELIMINACIÓN del campo `fields` de los objetos config y de los composables/átomos la gobierna el requirement "Runtime field composition is removed" de la nueva capability `frontend-graphql-documents` (es transversal a la superficie hand-authored + generada).

## Impact

- **Templates (CLI, este repo)**: `frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta` (fragment + spread; clean break del `fields` string y de `#FIELDS`/`${fields}`); `__module_name__.list-config.ts.eta` y `__module_name__.detail-config.ts.eta` (dejan de importar/emitir `fields`). Los pivots reutilizan el mismo `graphql.ts.eta` (front.handler.ts:346-406) — se benefician sin trabajo extra.
- **Scaffold de aplicación (CLI, este repo)**: `src/templates/frontend/application/codegen.ts` (añadir `documents` + `typescript-operations`); los fetchers y composables scaffold (`src/templates/frontend/application/src/@aurora/modules/graphql/fetchers/*`, `.../composables/**`) y `parse-gql-fields.ts` cambian en SYNC con el consumidor (ambos hand-authored, ninguno regenera). El clean break borra `parse-gql-fields.ts` del scaffold.
- **Tests (CLI)**: los tests que pinean `export const fields = \`...\`` / `#FIELDS` / `${fields}` evolucionan a la forma fragment+spread (`i18n-relation-target-embedded`, `i18n-translated-locales-read-path`, `i18n-embedded-columns`, `i18n-relation-columns`, `one-to-one`, y el helper `typecheck-rendered-frontend` — su ambient añade `TypedDocumentNode` y elimina `parseGqlFields`). Tests nuevos: emisión de fragment, spread, anotación `TypedDocumentNode`.
- **Consumidor (`aurora-catalyst`, cross-repo, briefing)**: `frontend/codegen.ts` (+`documents`/`typescript-operations`), `frontend/package.json` (devDeps del plugin), sanear las 2 colisiones (`execute-report.graphql.ts`, `ai-costs.graphql.ts`), auditar los ~6 documentos hand-written para que validen, borrar `parse-gql-fields.ts` + refactor de los ~4 fetchers/2 composables/2 átomos, migrar los 2 call sites (procedure-view, migration-view), regenerar los 86 módulos y aceptar `.origin`. El catalyst linkado corre desde `dist/` — `pnpm build` del CLI antes de regenerar.
- **Fuera de alcance**: `paginationQuery` (su `rows` es escalar JSON, sin subselección — no lleva fragment); la capa de wire de query (Query DSL); el schema backend / los YAMLs; el plugin `typescript-typed-document-node` (se descarta — generaría consts `<Op>Document` duplicados que la arquitectura no consume, ver design.md D2) y `client-preset` (incompatible con "el CLI EMITE los documentos", ver design.md D2).
