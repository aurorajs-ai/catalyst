# Tasks: add-gap-finder-study-pipeline

Cambio Complex, mixto backend+frontend. **TDD MANDATORIO** (red→green→refactor) para todo lo hand-written; excluidos los ficheros CLI-generados del `study-run` (`@aurora-catalyst-generated`). Backend primero (API), luego frontend.

Runners: backend `cd backend && npx jest --testPathPatterns=gap-finder` (la forma `pnpm --` no va con Jest 30); frontend `pnpm --filter aurora-front test` scopeado al fichero. Gotcha: los resolvers `@Auth`-decorados NO se unit-testean con ts-jest (arrastran ESM) — se testea el composite handler directo; resolver/permiso por e2e smoke + code-review (reference `jest_auth_esm_limitation`).

## 1. Contrato del flujo (dominio + GraphQL) — backend

- [x] 1.1 `pipeline/domain/pipeline.types.ts`: input canónico transport-agnostic `LaunchStudyRequest {ticker, origin, note?, force?, peerOverrides?{add?,remove?}, idempotencyKey?}` + tipos de respuesta `LaunchStudyResponse {runId, status, existingRecentStudy}`, `ExistingRecentStudy {studyId, studyDate, verdict}`, `ValidateTickerResult {valid, name?, exchange?, currency?}`, `PeersPreviewResult {peers:[{ticker}]}`. Sin framework (capa dominio). (Tipos puros — sin test dedicado; los ejercen 2.x/3.x.)
- [x] 1.2 `@api/gap-finder/pipeline/graphql/gap-finder-pipeline.graphql`: inputs/outputs GraphQL (`GapFinderLaunchStudyInput`, `GapFinderLaunchStudyResponse`, `GapFinderExistingRecentStudy`, `GapFinderValidateTickerResult`, `GapFinderPeersPreviewResult`) + la mutación/queries. Regenerar `@api/graphql` + `aurora.types` por codegen y verificar que los tipos existen (HR-ACL-001: el resolver importará estos, no interfaces locales).

## 2. Composite handler — gate de arranque (TDD)

- [x] 2.1 Tests (red) `launch-study.handler.spec.ts` con providers/handlers mockeados — gate síncrono: `assertValidInput` (ticker vacío, origin fuera del enum, body null-guard → 400); ticker desconocido (`ProfileProvider` 404) → 422 y NO crea run; fuente down/rate-limited → 503 sin run; dedupe < 30d + `!force` → SKIPPED con `existingRecentStudy` y SIN crear run; borde EXACTO de 30 días → procede; `force=true` ignora el dedupe; sin company/sin estudio previo → procede; al proceder crea `study_run` en QUEUED y devuelve `{runId, status:'QUEUED'}`.
- [x] 2.2 Implementar el gate de `LaunchStudyHandler.main` (validación → dedupe vía `company` get + `GapFinderGetStudiesHandler` orden studyDate desc → create `study_run`) hasta verde. Consume `ProfileProvider`, handlers generados de `company`/`study`/`study-run`.

## 3. Composite handler — pipeline fire-and-forget (TDD)

- [x] 3.1 Tests (red): la respuesta se devuelve ANTES de que el pipeline complete (disparo no await-eado); `runPipeline` transiciona `currentStep` en orden INGESTION→CALCULATION→PERSISTENCE y termina DONE + `studyId` + `finishedAt`; NUNCA escribe PEERS/SENTIMENT/AI_ANALYSIS; fallo en un paso → FAILED + `error` + `finishedAt`, run NO queda RUNNING; el `.catch` no re-lanza. Mockear `IngestionService.ingestTicker` y `ComputeStudyHandler.main`.
- [x] 3.2 Implementar el disparo `setImmediate(runPipeline)` + `runPipeline` (transiciones vía `GapFinderUpdateStudyRunByIdHandler`, encadenado ingesta→compute) hasta verde.

## 4. Operaciones de lectura: validate + peers-preview (TDD)

- [x] 4.1 Tests (red): `validateTicker` mapea el perfil a `{valid:true, name, exchange, currency}` y un ticker desconocido a `{valid:false}` (es una lectura — sin run); `peersPreview` mapea `PeersProvider.getPeers` a `{peers:[{ticker}]}` (excluyendo el propio ticker).
- [x] 4.2 Implementar `validateTicker`/`peersPreview` en el composite handler hasta verde.

## 5. Transporte + registro + permisos — backend

- [x] 5.1 Resolvers finos en `@api/gap-finder/pipeline/resolvers/` (launch `@Auth('gapFinder.pipeline.create')`; validate/peers `@Auth('gapFinder.pipeline.access')`) — parsean y llaman `composite.main`/ops; input desde `@api/graphql` (HR-ACL-001). `index.ts` barrel: `GapFinderPipelineApiResolvers`. Barrel `@app/.../pipeline/index.ts`: `GapFinderPipelineServices`/`GapFinderPipelineHandlers`.
- [x] 5.2 Registro en `gap-finder.module.ts` (bloque MANUALLY MAINTAINED, barrel-and-spread — HR-FLOWS-001/HR-CODEGEN-001): esparcir los arrays del flujo en `providers`/`controllers`/`resolvers`. Permisos `gapFinder.pipeline.access` + `gapFinder.pipeline.create` en `gap-finder.seed.ts` (`roleIds: []`, `boundedContextId` del BC — patrón de engine).
- [x] 5.3 e2e smoke `backend/test/acceptance/gap-finder/pipeline.e2e-spec.ts`: launch/validate/peers sin token → 401; con token sin permiso → 403 (patrón `dPermissions.all`).

## 6. Frontend — data-access (TDD donde hay lógica)

- [x] 6.1 `workbench/data-access/launch.graphql.ts`: mutación `gapFinderLaunchStudy` + queries `gapFinderValidateTicker`/`gapFinderPeersPreview` (fields alineados con los tipos regenerados). Reutilizar `gapFinderFindStudyRunById` (superficie generada) para el polling.
- [x] 6.2 Tests (red) del derive puro `deriveStepperState(run)` — mapeo D4 en todos los estados: QUEUED, RUNNING por cada `currentStep`, DONE, FAILED, y los pasos de capacidad futura (Sentimiento/Informe) siempre en estado honesto, nunca active/done-con-trabajo; barra agregada sobre pasos reales.
- [x] 6.3 Implementar `deriveStepperState` + tipos hasta verde.
- [x] 6.4 Tests (red) de la lógica de polling: para en DONE/FAILED, no cuelga el loading al fallar (usar `finalize`, reference `rxjs_finalize_for_loading`), guard de timeout máximo → estado error. Implementar el fetcher/polling en la página hasta verde.

## 7. Frontend — componentes de vista

- [x] 7.1 `ui/launch-form/launch-form.component.ts` (tonto): input ticker, indicador de validez ✓/✗, aviso ámbar de estudio reciente (+ "Ver informe" → `/report/:id` + relanzar con force), chips de peers editables (tachado+tooltip+restaurar, "+ añadir"), textarea "Nota de origen", botones Lanzar/Cancelar. Inputs/outputs por D8. Verificar contra el catálogo de componentes (`catalyst-component-catalog`) y disponibilidad `hlm-*` en el registry del MCP.
- [x] 7.2 `ui/pipeline-stepper/pipeline-stepper.component.ts` (tonto): 6 pasos con estados done/active/pending/future-capability, `hlm-progress` agregada, confirmación verde + botón "Ver informe" al completar. Consume el `StepperState` derivado.
- [x] 7.3 `features/launch/launch.page.ts`: `WorkbenchPageHeader` (icono `lucideRocket`) + `listContainerClass('standalone')` + grid `minmax(380px,520px) 1fr`; cablea validate (debounced), peers-preview (al pasar a válido), launch mutation y polling; sin `WorkbenchPageShell`. Breadcrumb del workbench.

## 8. Frontend — routing, nav, iconos, i18n

- [x] 8.1 Ruta `launch` en `workbench.routes.ts` (sin resolver). Ítem "Lanzar estudio" en `workbench.navigation.ts` (`lucideRocket`, permiso `gapFinder.pipeline.create`), antes de "Informe". Icono en `workbench-icons.providers.ts`.
- [x] 8.2 i18n `gap-finder` es+en: claves `gap-finder.launch.*` + `navigation` del ítem. Sin claves faltantes.

## 9. Verificación integral

- [x] 9.1 Backend: build + suite del BC en verde, offline. Frontend: `pnpm --filter aurora-front build` (no fiarse del tsc raíz — reference `frontend_tsc_noemit_noop`).
- [ ] 9.2 Smoke manual end-to-end (con `pnpm dev:wt`): validar un ticker real (✓ + name/exchange/currency); lanzar → `study_run` avanza INGESTION→CALCULATION→PERSISTENCE→DONE por polling, stepper refleja el progreso real, "Ver informe" abre el estudio; relanzar el mismo ticker < 30d sin force → aviso ámbar + no encola; con force → segundo run + segundo study. Documentar evidencia. **DIFERIDA post-archive** (requiere backend+BD vivos; el usuario la ejecutará sobre main tras el merge — archivado con este warning explícito).
- [x] 9.3 Actualizar `blueprint/gap-finder/CONTEXT.md` (estado V2 / pipeline).

## 10. Gates (contexto fresco, NO el implementador)

- [x] 10.1 `/security-review` sobre el diff (superficie: mutación + 2 queries nuevas con `@Auth`, permisos nuevos, egress FMP reutilizado) — fixes confirmados ANTES del gate de tier.
- [x] 10.2 `judgment-day` (tier Complex, blind dual review → fix → re-judge). Foco sugerido: correctitud del gate de dedupe (borde de 30 días, force, sin-company), que la respuesta no bloquee (fire-and-forget real), semántica de fallo (nada queda RUNNING salvo por crash — D5 documentado), mapeo honesto de pasos (no fake-progress), calidad de tests (cero tautológicos; ¿fallaría el test si rompo la lógica?), y no-duplicación de dispatch entre resolver y handler (HR-FLOWS-001).

## 11. Post-archive

- [ ] 11.1 Tras `/opsx:archive`, `/business-rules:promote` para las reglas nuevas declaradas en el proposal (dedupe FR-15, gate de existencia del ticker, study_run=ejecución) — crea el scaffold en `blueprint/gap-finder/business-rules/study-run.md` con `state=proposed` y `[VERIFICAR]`; completar el cuerpo a mano.
