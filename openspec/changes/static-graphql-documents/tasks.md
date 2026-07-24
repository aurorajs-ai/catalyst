## 0. Preludio

- [x] 0.1 TDD ACTIVO para todo este change (tier COMPLEX): rojo → verde → refactor. Escribir SIEMPRE el test que falla ANTES de tocar template/scaffold, verlo fallar, y solo entonces implementar. Runner acotado por fichero (CLI): `pnpm exec mocha --forbid-only "test/<ruta-del-fichero>.test.ts"`; suite completa: `pnpm exec mocha "test/**/*.test.ts"`.
- [ ] 0.2 Recordatorio operativo (afecta solo a la verificación en el consumidor, no al TDD del CLI): el catalyst linkado en `aurora-catalyst` corre desde `dist/`. Toda prueba de emisión REAL en el consumidor exige `pnpm build` del CLI ANTES (los tests de este repo renderizan desde `src/templates/**` vía el helper de test, sin build).

## 1. CLI — Fragment + spread en `graphql.ts.eta` (corazón del change)

- [x] 1.1 (RED) Nuevo test `test/codegen/frontend/graphql-fragment-emission.test.ts` que renderiza `__module_name__.graphql.ts.eta` con un fixture escalar simple y afirma:
  - existe `export const <camelAggregate>Fields = gql\`fragment <Aggregate>Fields on <Aggregate> { ... }\`` (fragment name = PascalCase de `aggregateName`).
  - NO existe `export const fields = \`...\``.
  - `getQuery`/`findByIdQuery`/`findQuery` contienen `...<Aggregate>Fields` y NO contienen `#FIELDS`.
  - `createMutation`/`updateByIdMutation`/`updateMutation`/`deleteByIdMutation`/`deleteMutation` contienen `...<Aggregate>Fields` + interpolan `${<camelAggregate>Fields}` y NO contienen `${fields}`.
  - `paginationQuery` NO hace spread (sigue con `total`/`rows`/`count`); `insertMutation` y la additionalApi mutation NO hacen spread.
- [x] 1.2 (GREEN) Reescribir en `__module_name__.graphql.ts.eta` el bloque `export const fields = \`...\`` (`:7-96`) como el body del fragment `fragment <Aggregate>Fields on <Aggregate> { ... }`, exportado como `<camelAggregate>Fields` (`DocumentNode`, `gql`). Reutilizar TAL CUAL la lógica de selección existente (escalares, m2m, one-to-one/many-to-one, renombrado `<field>I18n`, `translatedLocales` host y target) — no cambia QUÉ se selecciona. Disciplina de whitespace Eta (control lines con `-%>`).
- [x] 1.3 (GREEN) Sustituir en cada operación con cuerpo de objeto el `#FIELDS` / `${fields}` por `...<Aggregate>Fields` dentro de la selección + `${<camelAggregate>Fields}` interpolado al final del `gql` (adjunta la definición del fragment para el runtime). Operaciones afectadas: getQuery, findByIdQuery, findQuery, createMutation, updateByIdMutation, updateMutation, deleteByIdMutation, deleteMutation, additionalApi query. NO tocar paginationQuery, insertMutation, additionalApi mutation.
- [x] 1.4 (RED→GREEN) Cobertura del caso relacional/i18n: extender el test (o reusar el fixture `iam/widget-with-i18n-relations`) para afirmar que el fragment sigue conteniendo la subselección `section { ... labelI18n translatedLocales }` y el bloque one-to-one — byte-equivalente a la selección pre-change, ahora dentro del fragment.

## 2. CLI — Anotación `TypedDocumentNode` por operación

- [x] 2.1 (RED) En `test/codegen/frontend/graphql-fragment-emission.test.ts` (o fichero hermano) afirmar:
  - `getQuery` se emite como `export const getQuery: TypedDocumentNode<<Op>Query, <Op>QueryVariables> = gql\`...\`` con `<Op>` = nombre de operación PascalCase (`<Bc>Get<Modules>` etc.).
  - `createMutation` → `TypedDocumentNode<<Op>Mutation, <Op>MutationVariables>`.
  - `TypedDocumentNode` se importa de `@apollo/client/core`; los tipos `<Op>Query`/`<Op>QueryVariables`/`<Op>Mutation`/`<Op>MutationVariables` se importan del módulo generado `aurora.types.ts` (path del import manager).
- [x] 2.2 (GREEN) En el template, añadir la anotación de tipo a cada export de operación (y opcionalmente al fragment). Ampliar el import manager para importar `TypedDocumentNode` de `@apollo/client/core` y la lista de tipos de operación del path de `aurora.types.ts` (el mismo que ya conoce el proyecto). El nombre del tipo se deriva del MISMO helper de nombres que produce el nombre de operación en el `gql` (determinismo garantizado).
- [x] 2.3 (GREEN) Verificar (no-regresión) que un aggregate sin additionalApis y sin i18n emite anotaciones correctas para las 8-9 operaciones estándar, y que `insertMutation` (Boolean) recibe su `TypedDocumentNode<<Op>Mutation, ...Variables>` aunque no lleve fragment.

## 3. CLI — Configs sin `fields`

- [x] 3.1 (RED) Tests de `list-config.ts.eta` / `detail-config.ts.eta`: `<MOD>_LIST_CONFIG` / `<MOD>_DETAIL_CONFIG` NO contienen el campo `fields`; el import de `./` `.graphql` ya no importa `fields`.
- [x] 3.2 (GREEN) En ambos templates de config, eliminar `fields` del `importsArray` y del objeto config. El resto (queryPagination/getKey/…) intacto.

## 4. CLI — Scaffold de aplicación (clean break del dinamismo vestigial)

- [x] 4.1 (RED/GREEN) `src/templates/frontend/application/codegen.ts`: añadir `documents` (glob sobre los `*.graphql.ts` del frontend) y el plugin `typescript-operations` al `generates` de `aurora.types.ts`, junto al `typescript` existente (preservar scalars/`useTypeImports`/`strictScalars`/naming). Test de snapshot/aserción sobre el scaffold si existe patrón; si no, aserción textual mínima.
- [x] 4.2 Borrar `src/templates/frontend/application/src/@aurora/modules/graphql/parse-gql-fields.ts` y quitar su re-export del barrel `.../graphql/index.ts`.
- [x] 4.3 Refactor de los 4 query fetchers scaffold (`fetchers/query-{find,get,find-by-id,paginate}.ts`): eliminar el param `fields?: string` y el `const query = fields ? parseGqlFields(...) : statement`; usar `statement` tal cual; cambiar el genérico para inferir del `TypedDocumentNode` (result + variables). Los mutation fetchers (`mutate-*.ts`) pasan de `Record<string, unknown>` a inferir del documento.
- [x] 4.4 Refactor de composables/átomos scaffold: `composables/presets/use-graphql-list.ts` / `use-graphql-detail.ts` / `use-aggregate-shell.ts` y `composables/atoms/graphql/use-graphql-paginate.ts` / `use-graphql-find-by-id.ts` — eliminar `fields`/`fields?` de configs, firmas y forwards. Quitar `fields` de `GraphQLStatements` en `modules/graphql/graphql.types.ts`.
- [x] 4.5 Actualizar los `.spec.ts` scaffold de los fetchers que hoy pasan `fields` (`query-paginate.spec.ts`, `query-find.spec.ts`, `query-get.spec.ts`, `query-find-by-id.spec.ts`).

## 5. CLI — Tests que pinean la emisión actual (evolución)

- [x] 5.1 Evolucionar los tests que hacen match sobre `export const fields = \`([\s\S]*?)\`;` a la forma fragment (`fragment <Aggregate>Fields on <Aggregate> { ... }`): al menos `i18n-relation-target-embedded.test.ts`, `i18n-translated-locales-read-path.test.ts`, `one-to-one.test.ts`. Verificar también `i18n-embedded-columns.test.ts` / `i18n-relation-columns.test.ts` (si dependen del `.graphql.ts` vía el helper de typecheck).
- [x] 5.2 Actualizar el helper `test/helpers/typecheck-rendered-frontend.ts`: su ambient añade `TypedDocumentNode` (y los tipos de operación necesarios para que el render compile) y ELIMINA cualquier stub de `parseGqlFields`/`fields`. El render completo del `.graphql.ts` (fragment + operaciones anotadas) debe typecheckear en el harness.
- [x] 5.3 (candado de no-regresión) Un aggregate escalar simple: su `.graphql.ts` renderizado es coherente (fragment único, spreads correctos, cero `#FIELDS`/`${fields}`/`parseGqlFields`).

## 6. CLI — Verificación de la suite

- [x] 6.1 `pnpm exec mocha "test/**/*.test.ts"` — toda verde (baseline + tests nuevos/evolucionados).
- [x] 6.2 `pnpm test` (mocha + posttest lint) exit 0 en los ficheros tocados (dominio/templates/tests). Sin errores de lint nuevos.
- [x] 6.3 `pnpm build` del CLI (el consumidor linkado corre desde `dist/`).

## 7. Consumidor (`aurora-catalyst`) — Prerrequisito: sanear colisiones de operación (briefing)

- [ ] 7.1 `reporting/report-catalog/data-access/execute-report.graphql.ts`: retirar (o renombrar) la V1 `@deprecated` `mutation ReportingExecuteReport` (`:27`); la V2 vigente (`:52`) conserva el nombre. Ajustar consumidores de la V1 si los hay.
- [ ] 7.2 `gap-finder/workbench/data-access/ai-costs.graphql.ts:101`: eliminar la redeclaración de `mutation GapFinderUpdateAiTaskConfigById` e importar la generada de `gap-finder/ai-task-config/data-access/ai-task-config.graphql.ts:78` (el módulo ya importa `GapFinderUpdateAiTaskConfigByIdInput`).

## 8. Consumidor — Activar validación + tipado (briefing)

- [ ] 8.1 `frontend/package.json`: añadir `@graphql-codegen/typescript-operations` como devDep (misma línea de versión que `@graphql-codegen/typescript` ^5.x). `@graphql-typed-document-node/core` NO es dep nueva (ya en el árbol vía Apollo; `TypedDocumentNode` se importa de `@apollo/client/core`).
- [ ] 8.2 `frontend/codegen.ts`: añadir `documents` (glob sobre `src/**/*.graphql.ts`) y `typescript-operations` al `generates` de `aurora.types.ts` (idéntico al scaffold del CLI, tarea 4.1).
- [ ] 8.3 Correr `pnpm graphql:types` (graphql-codegen) y ARREGLAR todo documento hand-written que no valide contra el schema (los ~6 de `gap-finder/workbench`, `dashboard/layout/data-access/layout.graphql.ts`, `execute-report`). El bug real que motiva el change puede estar escondido aquí — es el objetivo destaparlo.

## 9. Consumidor — Clean break del dinamismo (briefing)

- [ ] 9.1 Borrar `frontend/src/@aurora/modules/graphql/parse-gql-fields.ts` y su re-export del barrel; aplicar en los fetchers/composables/átomos vivos el MISMO refactor que el scaffold (tareas 4.2-4.5): sin `fields?`, sin `parseGqlFields`, inferencia del `TypedDocumentNode`. Quitar `fields` de `GraphQLStatements`.
- [ ] 9.2 Migrar los 2 call sites hand-written de `parseGqlFields`: `procedure-view.component.ts:290-291` y `migration-view.component.ts:249-250` — `refresh()` apunta directo a `queryObject` del `*_DETAIL_CONFIG` (ya lleva el fragment); eliminar `parseGqlFields`/`fields`. Eliminar `PRICE_FIELDS` de `gap-finder/workbench/data-access/evolution.graphql.ts` (inerte).

## 10. Consumidor — Regen masiva (briefing)

- [ ] 10.1 GOTCHA: verificar QUÉ catalyst resuelve el consumidor-worktree ANTES de regenerar (¿el `dist/` del checkout principal del CLI o el de este worktree?). Asegurar que resuelve el `dist/` de ESTE worktree CLI (con `pnpm build` ya hecho, tarea 6.3).
- [ ] 10.2 Regenerar los 86 módulos: `catalyst generate front module --name=<bc>/<mod> --force` (o el batch equivalente). Revisar y aceptar los `.origin` de `<mod>.graphql.ts` (migran del `fields` string al fragment) y de `<mod>.list-config.ts` / `<mod>.detail-config.ts` (pierden `fields`). Un segundo `--force` debe ser diff-free.
- [ ] 10.3 Verificar compilación del frontend: `npx ng build` DENTRO de `frontend/` (jamás `tsc --noEmit`; no fiarse del LSP del editor en refactors grandes). El build corre `pnpm graphql:types` en `prebuild` → valida todos los documentos.

## 11. Gates de calidad (COMPLEX)

- [ ] 11.1 Gate de verificación: `judgment-day` (dual review) en contexto fresco sobre el diff completo (CLI + consumidor). Juzgar CALIDAD de los tests nuevos (¿fallaría cada test si rompo el fragment/anotación?). Corregir hallazgos confirmados y re-juzgar.
- [x] 11.2 Gate de seguridad: la superficie tocada NO es de seguridad (documentos GraphQL de lectura/escritura ya existentes, sin auth/secrets/endpoints nuevos) → el gate `/security-review` NO se dispara. Confirmarlo explícitamente al cerrar.

## 12. Cierre

- [x] 12.1 `openspec validate static-graphql-documents --strict` en verde.
- [ ] 12.2 Documentar en el archive-memo (al archivar): la dependencia de orden (sanear colisiones → activar `documents` → regen), el gotcha del catalyst que resuelve el worktree, y la naturaleza del change (validación en build + tipado por operación, clean break del dinamismo vestigial). PR a `main` en ambos repos (CLI y consumidor).
