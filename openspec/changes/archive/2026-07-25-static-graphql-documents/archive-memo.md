# Archive Memo: static-graphql-documents

**Archived:** 2026-07-25

## What Modules Will See On Regeneration

After this change is archived, modules regenerated through the catalyst CLI will observe the following updates:

### Frontend GraphQL Document Emission (`*.graphql.ts`)

1. **Fragment replaces the `fields` string.** `<module>.graphql.ts` now emits one named fragment `fragment <Aggregate>Fields on <Aggregate> { ... }`, exported as `export const <camelAggregate>Fields = gql\`...\``, instead of `export const fields = \`...\``. The selection is byte-equivalent to the old string (own scalars, m2m/one-to-one/many-to-one subselections, embedded-i18n `<field>I18n` renaming, `translatedLocales`) — only the container changed.
2. **Object-body operations spread the fragment.** `getQuery`, `findByIdQuery`, `findQuery`, `createMutation`, `updateByIdMutation`, `updateMutation`, `deleteByIdMutation`, `deleteMutation`, and every additionalApi query now do `...<Aggregate>Fields` inside their selection and interpolate `${<camelAggregate>Fields}` at the end of the `gql` template (attaches the fragment definition for the Apollo runtime). `paginationQuery`, `insertMutation`, and additionalApi mutations are unaffected (no object body, no fragment).
3. **Every document is a `TypedDocumentNode`.** Each operation const (and the fragment const) is now annotated `TypedDocumentNode<<Op>Query|Mutation, <Op>QueryVariables|MutationVariables>`, importing `TypedDocumentNode` from `@apollo/client/core` and the operation types from `aurora.types.ts`.
4. **Configs drop `fields`.** `<MOD>_LIST_CONFIG`/`<MOD>_DETAIL_CONFIG` no longer carry a `fields` property nor import it from the `.graphql` module.
5. **`excludedOperations` now gates the FULL frontend surface**, not just the document: `<module>.graphql.ts` mutation exports, `list-config`/`detail-config` mutation properties, routes (`<mod>/new`, `<mod>/edit/:id` + i18n variants), and list/actions-cell UI affordances (New button, Edit button/dropdown entry, `onRequestEdit`/`onEdit()`) are all omitted per-verb when the corresponding operation is excluded. `useGraphqlList`/`useGraphqlDetail`'s `mutationCreateObject`/`mutationUpdateObject`/`mutationDeleteObjectById` are optional; `useAggregateShell.save()` throws a descriptive error instead of crashing on `undefined` if invoked for an excluded operation.
6. **One-to-one subfield blocks** now live inside the fragment instead of the `fields` string (byte-equivalent selection).
7. **Async search refetch (`on<Rel>Search`)** no longer passes a `fields` argument to `queryPaginate` — it keeps its explicit `<TargetAggregate>` generic (the one documented exception, since `paginationQuery` carries no fragment to infer from).

### Application Scaffold (`codegen.ts`, fetchers, composables)

- The scaffolded `codegen.ts` now configures a `documents` glob over `src/**/*.graphql.ts` and adds `@graphql-codegen/typescript-operations` alongside `typescript` in the `aurora.types.ts` generation target.
- `parse-gql-fields.ts` is **removed** from the scaffold, along with its barrel re-export.
- The four query fetchers (`queryFind`, `queryGet`, `queryFindById`, `queryPaginate`) no longer accept a `fields?: string` parameter. `queryFind`/`queryGet`/`queryFindById` infer result/variables types from the passed `TypedDocumentNode`; `queryPaginate` is the documented exception and keeps an explicit `<T>` generic for the row type (its `rows` field is an untyped JSON scalar).
- Mutation fetchers are typed from the document instead of `Record<string, unknown>`.
- `useGraphqlList`/`useGraphqlDetail`/`useAggregateShell` and the `use-graphql-paginate`/`use-graphql-find-by-id` atoms drop `fields`/`fields?` from their configs and forwards. `GraphQLStatements.fields` is removed from `graphql.types.ts`.

## Migration Executed in the Consumer (`aurora-catalyst`)

Order dependency (mandatory, and easy to get backwards): **sanear colisiones de nombre de operación → activar `documents`/`typescript-operations` → regenerar los módulos.** Activating `documents` before the 2 hand-written name collisions were fixed would have corrupted the codegen output; regenerating before `documents` was active would not have surfaced any of the drift below.

- **Consumer worktree resolves the CLI's `dist/`, not the linked catalyst.** Before any real emission verification, confirm WHICH catalyst binary the consumer worktree resolves — the checkout's linked `catalyst` or this CLI worktree's own `dist/`. Verified by invoking `node <cli-worktree-path>/bin/run.js` directly rather than the linked `catalyst`; `pnpm build` in the CLI worktree must run first (dev entry loads commands from `dist/`, not `src/`).
- **71 base modules regenerated** (+8 pivots derived = ~79 directories) via `--force --no-review`, in 3 passes: initial batch, re-regen after a template fix (`D6`), re-regen of the 4 modules that gained new `excludedOperations`.
- **2 pre-existing operation-name collisions saneadas** before activating `documents`: `reporting/report-catalog/data-access/execute-report.graphql.ts` (retired the deprecated V1 `mutation ReportingExecuteReport`); `gap-finder/workbench/data-access/ai-costs.graphql.ts` (removed a redeclaration of `mutation GapFinderUpdateAiTaskConfigById`, imported the generated one instead).
- **2 hand-written GraphQL documents corrected** during `pnpm graphql:types` hardening: `@aurora/modules/authentication/data-access/authentication.graphql.ts` — `oAuthCreateImpersonalizeCredentials` had no backend counterpart; `iamForgotPasswordUser`/`iamResetPasswordUser` used the wrong input type and collided in name with the generated `iam/user` additionalApi.
- **`excludedOperations` gaps closed in the YAML** to match real backend capability (discovered by the new end-to-end gating, R1.6): `iam/user` (`create`), `iam/account` (`createBatch`), `northwind/shipment` (`create`+`updateById`+`deleteById` — the list component already had a manual "MANUALLY MAINTAINED — creación deshabilitada" hand-fix the YAML never declared), `o-auth/access-token` and `o-auth/refresh-token` (`create`+`updateById`).

## DIVERGENCIAS INTENCIONALES vivas (re-proponen `.origin` en cada regen futuro)

Estos ficheros divergen A PROPÓSITO de lo que el template generaría — cualquier regen futuro volverá a proponer un `.origin` con el contenido "correcto" del template; el remedio correcto es **rechazar** ese `.origin`, no aceptarlo:

1. **`iam/user.graphql.ts`** — el fragment `IamUserFields` selecciona todos los escalares del schema, incluido `password` (bcrypt hash). Recortado manualmente (comentario `// SECURITY` in-file) — nunca debe viajar al frontend.
2. **`iam/account.graphql.ts`** — el bloque anidado `user { ... }` incluía `password`, `twoFactorAuthenticationSecret`, `rememberToken`. Recortados manualmente (mismo comentario `// SECURITY`).
3. **`o-auth/refresh-token.graphql.ts`** — el bloque anidado `accessToken { ... }` incluía `token` (el propio access token). Recortado manualmente; el resto de la relación (no sensible) se conserva.
4. **`shipment-list.component.ts` / `shipment-detail.component.ts` / `shipment-form.component.ts`** (`northwind/shipment`) — "MANUALLY MAINTAINED" ("Ver" en vez de acciones de edición): preexistente al change, ahora consistente con el `excludedOperations` recién declarado en el YAML.
5. **`sap-sync-state-detail.component.ts`** (`sap-integration`) — read-only por diseño (marca de agua de sincronización sin `form()`/validadores/submit); revertido al patrón read-only tras una regresión de D8.6.

## FOLLOW-UPS pendientes (para futuros changes)

1. **`additionalApi` shapes bespoke.** El template genérico (`query`/`constraint` + `Update<Mod>ByIdInput` + fragment completo) no cubre firmas reales distintas. Se retiraron sin reemplazo (sin consumidor): `iam/tag` (submit-custom-field-values), `production-planning/production-order-header` (provision), `production-planning/production-order-position` (close). Soporte CLI para additionalApis con forma bespoke queda pendiente (extensión de template, change futuro).
2. **Flag declarativo de campo sensible en el schema.** Evitaría las 3 divergencias de seguridad de arriba en origen: el codegen nunca seleccionaría `password`/`twoFactorAuthenticationSecret`/`rememberToken`/`token` si el YAML los marcara `sensitive: true` (o similar), en vez de depender de un recorte manual repetido en cada regen.
3. **Enmascarado server-side de `twoFactorAuthenticationSecret`/`rememberToken` (backend, PRIORITARIO).** Hoy estos campos viajan íntegros en cualquier `iam.user.get` — el recorte del punto 2 solo protege al frontend generado, no a cualquier otro cliente del GraphQL API.
4. **Confirmar intención de negocio** de exponer el propio token en las admin views de `o-auth/access-token`/`refresh-token` (hoy no se exponen; verificar si algún flujo de soporte/debug los necesita bajo un permiso reforzado).
5. **`generateFrontRoutes` bypassa `.origin`.** El code-writer de rutas (ts-morph, mutación directa) resucitó rutas deliberadamente eliminadas en 2 ficheros durante el `--force` masivo de este change (`iam.routes.ts`, `business-partner-portal.routes.ts`) — revertidos a `HEAD`. Gotcha preexistente, no introducido por este change; pendiente auditar un gating `.origin`-like para `generateFrontRoutes`.
6. **Inyección `Router` muerta** en el patrón view-mode + `updateById` excluido (cosmético, sin impacto funcional; latente en los módulos con `updateById` excluido).
7. **Diálogo inerte cuando `create`+`updateById` están ambos excluidos** en `detailMode: dialog` (el diálogo se emite pero nunca se abre desde ningún affordance — caso extremo, no observado en ningún módulo real todavía).
8. **El guard de colisión de nombre de operación (`validateOperationNameCollision`) no cubre `additionalApi` names** — solo cubre el caso degenerado `opCreate`/`opInsert` cuando `moduleName`/`moduleNames` colapsan en PascalCase. Las colisiones de `additionalApi` siguen siendo responsabilidad manual del autor del YAML.
9. **Fragment vacío en aggregate degenerado** (un aggregate sin properties propias emitiría un fragment sin campos) — caso teórico no encontrado en los 71 módulos regenerados; sin fixture de regresión dedicado.

## Testing and Validation

- CLI test suite: **2069 tests passing** tras R1.1-R1.4 (sin regresiones); suite completa evolucionada (tests que pineaban `export const fields = ...` migrados a la forma fragment).
- Consumer: `pnpm graphql:types` (graphql-codegen) verde tras R1+R2+D8; `npx ng build` verde (0 errores TS; único warning preexistente: initial bundle budget); `npx ng test` sobre specs `@aurora` tocados verde (21+6 tests).
- Quality gate: `judgment-day` (dual review, contexto fresco) — **APPROVED** tras revisión final + re-juicio; 2 hallazgos confirmados en la primera pasada, ambos fixeados antes del re-juicio.
- Security gate: NOT triggered — la superficie tocada son documentos GraphQL de lectura/escritura ya existentes, sin auth/secrets/endpoints nuevos (confirmado explícitamente en 11.2).
- `openspec validate --strict`: passing.

## Spec Changes

This change **adds** a new capability and **modifies** two requirements in an existing one:

- `openspec/specs/frontend-graphql-documents/spec.md` — **NEW capability**: fragment-per-aggregate + spread, `TypedDocumentNode` per operation, build-time validation via `documents`+`typescript-operations`, clean break of `parseGqlFields`/`fields`, and end-to-end `excludedOperations` gating.
- `openspec/specs/frontend-module-generator/spec.md` — **MODIFIED**: "One-to-one relations projected as GraphQL subfield blocks" (subselection now lives inside the fragment, not the `fields` string) and "Async search refetch flow" (`queryPaginate` call drops the `fields` argument, keeps its explicit generic).

All delta specs have been merged into the main specs as part of the archive process.
