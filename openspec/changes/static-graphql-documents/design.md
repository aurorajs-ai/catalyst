## Context

Grounded contra el código real del CLI (este repo) y el consumidor `aurora-catalyst` (worktree hermano):

- **Template maestro** — `src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta` (293 líneas). Construye `export const fields = \`...\`` (`:7-96`) con toda la selección: escalares, subselección m2m (`:10-34`), one-to-one/many-to-one con navAlias (`:35-89`), renombrado embedded-i18n `<field>I18n` vía `it.i18nEmbedded.getI18nSelectionName(...)`, y `translatedLocales` (host `:90-95` y target de relación `:29,84`). Las 3 queries con cuerpo de objeto (`getQuery :127`, `findByIdQuery :148`, `findQuery :165`) llevan el placeholder literal `#FIELDS`; `paginationQuery :99-113` NO tiene subselección (`rows` es escalar JSON). Las 6 mutations con cuerpo (`createMutation :177`, `updateByIdMutation :201`, `updateMutation :217`, `deleteByIdMutation :235`, `deleteMutation :249`) y la additionalApi query (`:268`) interpolan `${fields}` a module-load. `insertMutation`, `deleteMutation`… — perdón: `insertMutation :182` y la additionalApi mutation `:280` NO tienen cuerpo de objeto (devuelven Boolean/Any).
- **Nombre del tipo GraphQL** — `it.schema.aggregateName` (p. ej. `IamUser`), definido en el SDL `backend/@api/.../graphql/*.graphql.eta:13` (`type <%= it.schema.aggregateName %>`). Es globalmente único por aggregate → base natural del nombre de fragment.
- **Composición runtime** — `src/templates/frontend/application/src/@aurora/modules/graphql/parse-gql-fields.ts` (scaffold): `parseGqlFields(doc, fields)` hace `source.replace('#FIELDS', fields)` y re-`gql`. Su nota F4 documenta que la variante Sequelize (override por `attributes`) ya se borró — el dinamismo restante es vestigial.
- **Fetchers** — `.../fetchers/query-{find,get,find-by-id,paginate}.ts` con firma `<T>(statement, key, fields?, variables?)` y `const query = fields ? parseGqlFields(statement, fields) : statement`. Mutaciones `mutate-{create,update,delete-by-id,…}.ts` SIN genérico (`payload: Record<string, unknown>`, `apollo.mutate<Record<string, unknown>>`). Existen como scaffold en el CLI Y como copia viva hand-authored en `@aurora` del consumidor — ambos hand-editados, ninguno regenera.
- **Threading de `fields`** — `list-config.ts.eta`/`detail-config.ts.eta` importan `fields` y lo meten en `<MOD>_LIST_CONFIG`/`<MOD>_DETAIL_CONFIG`; `useGraphqlList`/`useGraphqlDetail` (presets) lo leen y lo pasan a los átomos `useGraphqlPaginate`/`useGraphqlFindById`, que lo pasan al fetcher. `useAggregateShell`, `use-data-table`, `use-pivot-membership` y `graphql.types.ts` (`GraphQLStatements.fields: string`) también lo referencian.
- **codegen.ts del consumidor** — `frontend/codegen.ts` (y su scaffold `src/templates/frontend/application/codegen.ts`, byte-idénticos): solo `plugins: ['typescript']` → `src/app/aurora.types.ts`. Wiring: `graphql:types` corre vía hooks `prebuild`/`prestart` del `package.json` del frontend. Deps codegen actuales: `@graphql-codegen/cli` ^6.2.1, `@graphql-codegen/typescript` ^5.0.9. Stack Apollo: `@apollo/client` ^4.2.0, `apollo-angular` ^14.1.0. `@graphql-typed-document-node/core@3.2.0` YA está en el árbol (dep transitiva de Apollo Client v4).
- **Colisiones de operación (hand-written, consumidor)** — `reporting/report-catalog/data-access/execute-report.graphql.ts` declara `mutation ReportingExecuteReport` DOS veces (`:27` V1 `@deprecated`, `:52` V2 vigente); `gap-finder/workbench/data-access/ai-costs.graphql.ts:101` redeclara `mutation GapFinderUpdateAiTaskConfigById`, duplicando la generada en `gap-finder/ai-task-config/data-access/ai-task-config.graphql.ts:78`.
- **Call sites hand-written de `parseGqlFields`** — `procedure-view.component.ts:290-291` y `migration-view.component.ts:249-250` (ambos `refresh()` con el `fields` estático de su `*_DETAIL_CONFIG`). `gap-finder/workbench/data-access/evolution.graphql.ts:27` exporta `PRICE_FIELDS` inerte por simetría de firma — muere con el clean break.

Input de este diseño: las 3 decisiones cerradas con el usuario (D1-D3 abajo) y el grounding verificado del prompt.

## Goals / Non-Goals

**Goals:**

- Que cada operación GraphQL emitida se VALIDE contra el schema en build (cerrar la clase de bug "campo inexistente que pasa todos los builds").
- Que cada operación gane TIPO por operación: los 4 query fetchers infieren `TData`/`TVars` del documento; las mutaciones dejan de ser `Record<string, unknown>`.
- Sustituir la composición runtime (`#FIELDS`/`${fields}`) por un fragment GraphQL real analizable estáticamente, sin cambiar QUÉ campos se seleccionan (byte-equivalente en la selección).
- Clean break del dinamismo vestigial: fuera `parseGqlFields`, `fields?`, `fields` en configs/composables/átomos.

**Non-Goals:**

- `paginationQuery` — `rows` es escalar JSON sin subselección; no lleva fragment ni cambia.
- La capa de wire de query (Query DSL: `where`/`relations`/`order`) — intacta.
- El schema backend y los YAMLs — el fragment selecciona lo mismo que hoy.
- Migrar la firma flexible a alguna forma de selección parcial por caller — nadie la usa; se elimina, no se generaliza (YAGNI).

## Decisions

### D1. Fragment GraphQL real por aggregate + spread — CERRADA con el usuario

El template emite UNA vez, por aggregate:

```ts
export const <camelAggregate>Fields = gql`
  fragment <Aggregate>Fields on <Aggregate> {
    <la MISMA selección que hoy construye `fields`>
  }
`;
```

- **Nombre de fragment**: `<Aggregate>Fields` (PascalCase de `it.schema.aggregateName`, p. ej. `IamUserFields`). `aggregateName` es globalmente único → el fragment name es globalmente único, requisito de `typescript-operations` (que mantiene un registro de fragments GLOBAL: dos fragments homónimos corrompen la generación).
- **Nombre del export const**: `<camelCase aggregateName>Fields` (p. ej. `iamUserFields`), un `DocumentNode`. Sustituye a `export const fields` (clean break del string). Es único por módulo (no colisiona en el barrel `export * from './data-access'`).
- **Spread + interpolación runtime**: cada operación con cuerpo de objeto emite `...<Aggregate>Fields` DENTRO de la selección y ADJUNTA la definición del fragment interpolando el documento del fragment al final:

  ```ts
  export const getQuery = gql`
    query <Bc>Get<Modules> ($query: QueryStatementInput $constraint: QueryStatementInput) {
      objects: <bc>Get<Modules> (query: $query constraint: $constraint) {
        id
        ...<Aggregate>Fields
      }
    }
    ${<camelAggregate>Fields}
  `;
  ```

  La interpolación `${<camelAggregate>Fields}` es de un DOCUMENTO gql (no de un string): graphql-tag-pluck la resuelve estáticamente (patrón canónico de colocación de fragments de Apollo), y en RUNTIME adjunta la definición del fragment al documento de la operación (Apollo la exige para enviarla por el wire). El build la valida vía el registro global de fragments de graphql-codegen; el runtime la resuelve vía la interpolación. Ambos caminos cubiertos, sin `#FIELDS` ni `parseGqlFields`.
- **Operaciones que hacen spread**: `getQuery`, `findByIdQuery`, `findQuery`, `createMutation`, `updateByIdMutation`, `updateMutation`, `deleteByIdMutation`, `deleteMutation`, y la additionalApi query. NO hacen spread: `paginationQuery` (sin subselección), `insertMutation` y la additionalApi mutation (devuelven Boolean/Any). El gate de emisión del fragment: se emite si el aggregate emitiría cualquier operación con cuerpo de objeto (en la práctica, siempre que hay properties — el mismo gate que hoy produce el `fields` string).

### D2. Plugins de codegen: `typescript` + `typescript-operations`, con anotación `TypedDocumentNode` por el CLI — decisión de implementación (el prompt la delegó)

**Elegido**: mantener `@graphql-codegen/typescript` (schema → `aurora.types.ts`, sin cambios) y AÑADIR `@graphql-codegen/typescript-operations` sobre un glob `documents`. `typescript-operations` genera, por cada operación hallada en los documentos, `type <Op>Query`/`type <Op>QueryVariables` (y `<Op>Mutation`/`...Variables`) — la validación contra schema es intrínseca (una operación con un campo inexistente aborta la generación). El CLI ANOTA cada documento que emite con `TypedDocumentNode<<Op>Result, <Op>Variables>`, importando los tipos de operación del fichero generado y `TypedDocumentNode` de `@apollo/client/core` (re-export de `@graphql-typed-document-node/core`, ya en el árbol — sin dep nueva). Como `TypedDocumentNode<R,V>` añade solo campos phantom OPCIONALES sobre `DocumentNode`, un `gql\`...\`` es asignable a la variable anotada SIN cast.

**Por qué NO `typescript-typed-document-node`**: ese plugin GENERA consts `<Op>Document: TypedDocumentNode` que tendrías que importar en vez del `gql` co-locado — duplica los documentos y rompe la arquitectura "el CLI emite el documento en el `<mod>.graphql.ts`". Con la anotación por el CLI, el mismo `gql` emitido ES el `TypedDocumentNode`, sin duplicación.

**Por qué NO `client-preset`**: `client-preset` está diseñado para el flujo "escribe `graphql(\`...\`)` inline e importa documentos tipados de una carpeta `gql/` generada", con fragment-masking por defecto (obligaría `useFragment` para desenmascarar — incompatible con "las columnas/celdas leen `row.<field>` directo"). Aurora EMITE `gql`-tagged consts consumidos por fetchers co-locados; retrofitear a client-preset exigiría reescribir cómo cada fetcher/resolver importa documentos (blast radius enorme) y pelea con el principio "el CLI emite el documento". Descartado por fit arquitectónico, no por capacidad.

**Salida de `typescript-operations`**: en el MISMO fichero versionado que hoy, `src/app/aurora.types.ts` (un solo `generates` con `plugins: ['typescript', 'typescript-operations']`), para que los documentos importen los tipos de operación de una única fuente ya conocida por el proyecto. `aurora.types.ts` se regenera en cada build (hooks `prebuild`/`prestart`), así que la validación se engancha sin tocar CI.

### D3. Clean break del dinamismo vestigial — CERRADA con el usuario

Se ELIMINA, en lockstep CLI-scaffold ↔ consumidor-@aurora:

- `parse-gql-fields.ts` (fichero) y su re-export del barrel `@aurora/modules/graphql/index.ts`.
- El param `fields?: string` de `queryFind`/`queryGet`/`queryFindById`/`queryPaginate` y su `const query = fields ? parseGqlFields(...) : statement` → el fetcher usa el `statement` tal cual.
- `fields` de `<MOD>_LIST_CONFIG`/`<MOD>_DETAIL_CONFIG` (templates de config) y su import.
- `fields`/`fields?` de `useGraphqlList`/`useGraphqlDetail` (configs de preset), `useGraphqlPaginate`/`useGraphqlFindById` (átomos), `useAggregateShell`, y `GraphQLStatements.fields` en `graphql.types.ts`.
- El `#FIELDS` de las 3 queries y el `${fields}` de las 6 mutations + additionalApi query (sustituidos por `...<Aggregate>Fields` + interpolación del fragment, D1).

3 de los 4 query fetchers (`queryFind`/`queryGet`/`queryFindById`) cambian su genérico de `<T>(...)` a inferir del documento. **Firma objetivo (decisión de implementación, se afina en el consumidor)**: el fetcher recibe un `TypedDocumentNode<TData, TVars>` y devuelve el campo aliaseado conocido (`object`/`objects`/etc.) de `TData`, inferido — el caller ya NO pasa `<T>` a mano. `queryPaginate` es la EXCEPCIÓN explícita: `paginationQuery` no lleva fragment (su `rows` es un JSON escalar sin subselección, ver D1), así que no hay nada en el documento del que inferir el tipo de fila — sigue recibiendo `<T>` a mano (hoy `queryPaginate<IamUser>`, mañana igual). Las mutaciones pasan de `Record<string, unknown>` a inferir `TVars`/`TData` del `TypedDocumentNode`. El detalle exacto de los genéricos es implementación del consumidor (briefing); el contrato es "inferencia desde el documento donde el documento lo permite".

Los 2 call sites hand-written (`procedure-view`, `migration-view`) hoy hacen `parseGqlFields(queryObject, fields)` para expandir `#FIELDS`. Con el documento completo horneado, `refresh()` apunta directo a `queryObject` (ya lleva el fragment). `PRICE_FIELDS` de `evolution.graphql.ts` muere.

### D4. Prerrequisito NO negociable: sanear 2 colisiones de nombre de operación — decisión de implementación derivada de D2

`typescript-operations` genera un tipo por NOMBRE de operación; dos operaciones homónimas en el glob `documents` corrompen la generación (tipos redefinidos / colisión). Antes de activar `documents` en el consumidor:

- `execute-report.graphql.ts`: retirar la V1 `@deprecated` (`:27`, `mutation ReportingExecuteReport`) o renombrarla; la V2 vigente (`:52`) se queda con el nombre.
- `ai-costs.graphql.ts:101`: eliminar la redeclaración de `mutation GapFinderUpdateAiTaskConfigById` e IMPORTAR la generada de `ai-task-config.graphql.ts:78` (ya importa `GapFinderUpdateAiTaskConfigByIdInput` del mismo módulo — la simetría existe).

Es tarea del consumidor (documentos hand-written), no del generador. El generador garantiza unicidad global vía el naming `<Bc><Op><Module(s)>` **salvo un caso degenerado que SÍ debe guardarse en el propio generador**: si `toPascalCase(moduleName) === toPascalCase(moduleNames)` (plural invariante o error de copy-paste en el YAML), `opCreate` (`<Bc>Create<ModPascal>`) y `opInsert` (`<Bc>Create<ModsPascal>`) colapsan al MISMO literal — corrompiendo el registro global de `typescript-operations` igual que las colisiones hand-written de arriba. `validateOperationNameCollision` (`src/generator/handlers/front.handler.ts`) es un guard fail-fast que corre en `generateFrontModule` ANTES de emitir cualquier fichero (mismo hoisting que `validateGridMultiNotInDialog`): aborta nombrando `<bc>/<module>` y el remedio (declarar un `moduleNames` cuyo PascalCase difiera de `moduleName`). Las colisiones descritas en esta sección siguen siendo artefactos hand-written que el glob destapa; el guard cubre el caso adicional propio del generador.

### D5. Auditoría de los documentos hand-written bajo el glob

El glob `documents` valida los ~92 `*.graphql.ts`, incluidos los ~6 hand-written de `gap-finder/workbench`, `dashboard/layout/data-access/layout.graphql.ts` y `execute-report`. Cualquiera con un campo inexistente aborta el build — que es el objetivo. Task explícita: tras activar `documents`, correr `graphql-codegen` y arreglar TODO documento que no valide (el bug real que motiva el change puede estar escondido en varios). El glob recomendado excluye tipos/fixtures no-operación si hiciera falta, pero por defecto `src/**/*.graphql.ts` captura documentos gql.

## Risks / Trade-offs

- **[graphql-tag-pluck y la interpolación `${fragment}`]** → Es el patrón canónico de colocación de fragments de Apollo; graphql-codegen lo resuelve vía su registro global de fragments (build) y Apollo adjunta la definición (runtime). Mitigación: la verificación end-to-end (correr `graphql-codegen` real + `npx ng build` en el consumidor) es parte de las tasks; si por versión el pluck no resolviera una interpolación cross-referencia, el fragment vive en el MISMO fichero que sus operaciones (resolución local garantizada).
- **[Clean break de superficie amplia hand-authored]** → El `fields`/`parseGqlFields` atraviesa fetchers + composables + átomos + configs + `graphql.types.ts` en DOS copias (scaffold CLI y @aurora consumidor). Mitigación: el briefing enumera cada fichero; se cambian en lockstep; el `npx ng build` del consumidor es el juez (no el LSP del editor en refactors grandes).
- **[Regen masiva de 86 módulos]** → Los `.origin` de `<mod>.graphql.ts` migran del `fields` string al fragment. Mitigación: `catalyst origin` review; un segundo `--force` debe ser diff-free. GOTCHA real: verificar QUÉ catalyst resuelve el consumidor-worktree (¿el `dist/` del checkout principal o el del worktree CLI?) ANTES de regenerar — task explícita.
- **[Dep nueva de plugin]** → `@graphql-codegen/typescript-operations` como devDep del frontend. `@graphql-typed-document-node/core` NO es dep nueva (ya en el árbol vía Apollo; se importa `TypedDocumentNode` de `@apollo/client/core`).
- **[Tests del CLI que pinean `export const fields`]** → Evolucionan a la forma fragment. Mitigación: task explícita; el helper `typecheck-rendered-frontend` gana ambient de `TypedDocumentNode` y pierde el de `parseGqlFields`.

## Migration Plan

1. **CLI (este change, TDD)**: fragment + spread + anotación `TypedDocumentNode` en `graphql.ts.eta`; clean break del `fields` string, `#FIELDS`, `${fields}`; `list-config`/`detail-config` sin `fields`; scaffold: `codegen.ts` (+`documents`/`typescript-operations`), fetchers/composables/átomos sin `fields?`, borrar `parse-gql-fields.ts`. Evolucionar tests que pinean la emisión; ambient del helper. Suite verde → `pnpm build`.
2. **Consumidor (`aurora-catalyst`, cross-repo, briefing)**: sanear las 2 colisiones (D4) → `package.json` (+devDep) + `codegen.ts` (+`documents`/`typescript-operations`) → correr `graphql-codegen`, arreglar documentos hand-written que no validen (D5) → borrar `parse-gql-fields.ts` + refactor fetchers/composables/átomos → migrar los 2 call sites → verificar QUÉ catalyst resuelve el worktree → regenerar los 86 módulos + aceptar `.origin` → `npx ng build` verde.

**Rollback**: restaurar el `fields` string + `#FIELDS`/`${fields}` + `parseGqlFields` en template y scaffold, y quitar `documents`/`typescript-operations` de `codegen.ts`. Como el fragment selecciona byte-equivalente a lo que hoy selecciona `fields`, el runtime es idéntico; el único cambio observable es la validación en build (que es el objetivo).

## Open Questions

- Ninguna abierta que cambie el contrato o la superficie pública. La elección de plugins (D2), el mecanismo de fragment+interpolación (D1) y la firma objetivo de los fetchers (D3) quedan fijadas como decisiones de implementación. La firma exacta de los genéricos de fetcher se afina en el consumidor bajo el contrato "inferir del documento".
