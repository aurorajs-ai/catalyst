# Briefing — migración a documentos GraphQL estáticos (consumidor `aurora-catalyst`)

Este change del CLI cambia la FORMA de los documentos GraphQL emitidos (fragment real + spread, tipado por operación vía `TypedDocumentNode`) y hace un clean break del dinamismo runtime (`#FIELDS`/`${fields}`/`parseGqlFields`). La mayor parte del trabajo del CLI se autopropaga al regenerar los 86 módulos, PERO hay superficie hand-authored en `@aurora` (fetchers, composables, átomos, `parse-gql-fields.ts`) y en `codegen.ts` que el CLI no regenera — ese es el trabajo de este briefing.

Recordatorio operativo: el catalyst linkado corre desde `dist/`. `pnpm build` del CLI ANTES de regenerar. Verificar QUÉ catalyst resuelve el worktree del consumidor (el `dist/` del worktree CLI de este change, no el del checkout principal).

## Orden de trabajo (NO negociable)

1. Sanear las 2 colisiones de nombre de operación (§1) — ANTES de activar `documents`.
2. Añadir `documents` + `typescript-operations` (§2) y correr `graphql-codegen`; arreglar documentos hand-written que no validen (§3).
3. Clean break del dinamismo en `@aurora` + call sites (§4).
4. `pnpm build` del CLI → regenerar los 86 módulos → aceptar `.origin` (§5).
5. `npx ng build` verde (§6).

## §1. Sanear colisiones (prerrequisito)

`typescript-operations` genera un tipo por NOMBRE de operación; dos operaciones homónimas en el glob corrompen la generación.

- `frontend/src/app/domains/admin/apps/reporting/report-catalog/data-access/execute-report.graphql.ts`: hay DOS `mutation ReportingExecuteReport` — `:27` (V1, `@deprecated`) y `:52` (V2 vigente). RETIRAR o renombrar la V1; la V2 conserva el nombre. Ajustar cualquier consumidor de la V1.
- `frontend/src/app/domains/admin/apps/gap-finder/workbench/data-access/ai-costs.graphql.ts:101`: redeclara `mutation GapFinderUpdateAiTaskConfigById`, duplicando la generada en `gap-finder/ai-task-config/data-access/ai-task-config.graphql.ts:78`. ELIMINAR la redeclaración e IMPORTAR la generada (el módulo ya importa `GapFinderUpdateAiTaskConfigByIdInput`, la simetría existe).

## §2. Activar validación + tipado

`frontend/package.json` (devDependencies): añadir `@graphql-codegen/typescript-operations` (misma línea de versión ^5.x que `@graphql-codegen/typescript`). NO añadir `@graphql-typed-document-node/core` — ya está en el árbol vía `@apollo/client` ^4.2.0; el tipo `TypedDocumentNode` se importa de `@apollo/client/core`.

`frontend/codegen.ts` — añadir `documents` y el plugin `typescript-operations` al `generates` existente (preservar todo lo demás):

```ts
import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: '../backend/src/**/*.graphql',
  documents: ['src/**/*.graphql.ts'],
  generates: {
    './src/app/aurora.types.ts': {
      plugins: ['typescript', 'typescript-operations'],
      config: {
        useTypeImports: true,
        enumsAsTypes: false,
        namingConvention: { enumValues: 'keep' },
        strictScalars: true,
        defaultScalarType: 'unknown',
        scalars: {
          GraphQLString: 'string',
          GraphQLInt: 'number',
          GraphQLFloat: 'number',
          GraphQLBoolean: 'boolean',
          GraphQLISODateTime: 'string',
          GraphQLTimestamp: 'number',
          JSON: 'any',
          Any: 'any',
          Upload: 'File',
        },
      },
    },
  },
};
export default config;
```

Notas de contrato:

- Un solo `generates` para `aurora.types.ts` con AMBOS plugins: `typescript` (tipos de schema, como hoy) + `typescript-operations` (tipos por operación `<Op>Query`/`<Op>QueryVariables`/`<Op>Mutation`/`<Op>MutationVariables`). Así los documentos importan sus tipos de operación de una única fuente ya conocida.
- La validación se engancha vía `graphql:types` (ya en `prebuild`/`prestart` del `package.json`) — sin cambios de CI.
- El glob `src/**/*.graphql.ts` captura los 92 documentos (86 generados + los hand-written). `graphql-tag-pluck` extrae los `gql`; los fragments interpolados (`${<camelAggregate>Fields}`) se resuelven vía el registro global de fragments de codegen.

## §3. Auditar documentos hand-written

Tras activar `documents`, correr `pnpm graphql:types`. TODO documento que seleccione un campo inexistente en el schema ABORTA la generación — que es el objetivo del change. Revisar y arreglar los hand-written que no validen: los ~6 de `gap-finder/workbench`, `dashboard/layout/data-access/layout.graphql.ts`, `execute-report`. El bug real que motiva el change puede estar aquí escondido.

## §4. Clean break del dinamismo en `@aurora`

El CLI ya no emite `#FIELDS`/`${fields}` ni `fields` en los configs. La superficie hand-authored en `@aurora` (que el CLI NO regenera) debe alinearse:

- Borrar `frontend/src/@aurora/modules/graphql/parse-gql-fields.ts` y su re-export del barrel `modules/graphql/index.ts`.
- Los 4 query fetchers (`modules/graphql/fetchers/query-{find,get,find-by-id,paginate}.ts`): eliminar el param `fields?: string` y el `const query = fields ? parseGqlFields(statement, fields) : statement` → usar `statement` tal cual. Cambiar el genérico para INFERIR del `TypedDocumentNode` (result + variables) en `query-find.ts`, `query-get.ts` y `query-find-by-id.ts`. **`query-paginate.ts` es la EXCEPCIÓN — NO le quites el `<T>`**: `paginationQuery` no lleva fragment (su `rows` es un JSON escalar sin subselección), así que no hay nada en el documento del que inferir el tipo de fila; `queryPaginate` sigue recibiendo `<T>` a mano (hoy `queryPaginate<IamUser>`, igual después del cambio).
- Los mutation fetchers (`mutate-*.ts`): pasar de `payload: Record<string, unknown>` / `apollo.mutate<Record<string, unknown>>` a inferir `TVars`/`TData` del `TypedDocumentNode` de la mutación.
- Composables/átomos: `composables/presets/use-graphql-list.ts`, `use-graphql-detail.ts`, `use-aggregate-shell.ts`; `composables/atoms/graphql/use-graphql-paginate.ts`, `use-graphql-find-by-id.ts` — eliminar `fields`/`fields?` de las interfaces de config, firmas y forwards. Quitar `fields` de `GraphQLStatements` en `modules/graphql/graphql.types.ts`. Revisar `use-data-table.ts` y `use-pivot-membership.ts` (referencian `fields`).
- Actualizar los `.spec.ts` de los fetchers que hoy pasan `fields`.
- Migrar los 2 call sites hand-written de `parseGqlFields`:
  - `frontend/src/app/domains/admin/apps/tools/procedure/features/procedure-view.component.ts:290-291` — `refresh()` hoy hace `parseGqlFields(queryObject, fields)`; con el documento completo horneado, usar `queryObject` directo (ya lleva el fragment). Eliminar el import de `parseGqlFields` y la desestructuración de `fields`.
  - `frontend/src/app/domains/admin/apps/tools/migration/features/migration-view.component.ts:249-250` — idéntico.
  - Eliminar `PRICE_FIELDS` de `gap-finder/workbench/data-access/evolution.graphql.ts` (inerte, solo por simetría de firma).

Mantener el scaffold del CLI (`src/templates/frontend/application/src/@aurora/modules/graphql/**`) y estas copias vivas en LOCKSTEP: son el mismo código en dos sitios.

## §5. Regenerar los 86 módulos

`pnpm build` del CLI (linkado desde `dist/`). Verificar que el worktree del consumidor resuelve el catalyst de ESTE worktree CLI. Regenerar (`catalyst generate front module --name=<bc>/<mod> --force`, o el batch). Los `.origin` de `<mod>.graphql.ts` migran del `fields` string al fragment; los de `<mod>.list-config.ts` / `<mod>.detail-config.ts` pierden `fields`. Revisar y aceptar. Un segundo `--force` debe ser diff-free.

## §6. Verificar

`npx ng build` DENTRO de `frontend/` (jamás `tsc --noEmit` — verde falso; ver la nota del proyecto sobre `tsc -p --noEmit = no-op`). El `prebuild` corre `pnpm graphql:types` → valida TODOS los documentos contra el schema. No fiarse del LSP del editor en un refactor de este tamaño.

## Forma objetivo de los documentos emitidos (referencia)

```ts
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type { IamGetUsersQuery, IamGetUsersQueryVariables, /* ... */ } from 'src/app/aurora.types';

export const iamUserFields = gql`
  fragment IamUserFields on IamUser {
    id
    labelI18n
    section { id labelI18n translatedLocales }
    translatedLocales
  }
`;

export const getQuery: TypedDocumentNode<IamGetUsersQuery, IamGetUsersQueryVariables> = gql`
  query IamGetUsers ($query: QueryStatementInput $constraint: QueryStatementInput) {
    objects: iamGetUsers (query: $query constraint: $constraint) {
      id
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;
```

(`paginationQuery` sigue sin subselección; `insertMutation` y la additionalApi mutation no llevan fragment.)
