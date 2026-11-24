# Proposal: add-gap-finder-study-pipeline

## Why

Las fases previas dejaron las piezas del estudio funcionando por separado: la **ingesta** (`IngestionService.ingestTicker` — target + peers + FX en una llamada síncrona) y el **motor** (`ComputeStudyHandler.main` — compute live que persiste un `study` nuevo). Pero no hay forma de LANZAR un estudio como una operación única, observable y a prueba de doble gasto: hoy un analista tendría que llamar a dos endpoints en orden y no vería el progreso.

La V2 "Lanzar estudio" del PRD (design handoff §V2) es la puerta de entrada del producto: un formulario que valida el ticker en vivo, propone peers editables, avisa si ya hay un estudio reciente, y al lanzar muestra un pipeline con progreso real. Detrás necesita un **orquestador** que encadene ingesta → cálculo → persistencia sobre la tabla `study_run` (hoy scaffold vacío: nada la escribe), con dedupe FR-15 como gate duro para no re-gastar FMP/tokens.

El contrato normativo del pipeline vive en `gap-finder/pipeline-estudio-n8n.md`. Cuando llegue n8n (Fase 5) invocará estas mismas piezas o reemplazará el disparador; el frontend ya codifica contra la forma del contrato.

## What Changes

- **Orquestador backend-native** (`@app/gap-finder/pipeline/` — flujo de protocolo hand-written, HR-FLOWS-001): un composite handler `LaunchStudyHandler` que, ante una petición `{ticker, origin, note?, force?, peerOverrides?, idempotencyKey?}`, ejecuta síncronamente el gate de arranque (validación + dedupe + creación del `study_run` en `QUEUED`), responde de inmediato (semántica 202: `{runId, status, existingRecentStudy}`), y dispara el pipeline en background del MISMO proceso (fire-and-forget, sin bloquear la respuesta).
- **Validación de ticker en vivo contra FMP** (`ProfileProvider.getProfile`, ya existente en `sources/`): un ticker desconocido → 422, NO se crea run. No es un chequeo contra la tabla local `company`.
- **Dedupe FR-15 como gate duro**: si el último `study` del ticker es de < 30 días y `force=false` → se responde con `existingRecentStudy {studyId, studyDate, verdict}` y NO se encola (evita gasto accidental). Simplificación honesta v1: la condición "sin earnings entre medias" del contrato NO se evalúa (no existe aún fuente de earnings calendar) — se documenta como pendiente, no se finge.
- **Orquestación por `study_run` + polling, SIN colas** (ADR-007): el orquestador crea la fila `QUEUED`, transiciona a `RUNNING` actualizando `currentStep`, y termina en `DONE` + `studyId` o `FAILED` + `error`. El frontend hace polling sobre el `study_run` vía la superficie Aurora generada (`gapFinderFindStudyRunById`).
- **Vista V2 "Lanzar estudio"** (frontend, workbench): dos tarjetas — formulario (ticker con validación en vivo, aviso de estudio reciente, chips de peers editables, nota de origen, Lanzar/Cancelar) y `PipelineStepper` vertical de 6 pasos con progreso REAL desde el polling (no simulación 1s/paso). Ítem de nav "Lanzar estudio" (`lucideRocket`).
- **Transporte GraphQL** (consumo del frontend, patrón Apollo del proyecto): mutación `gapFinderLaunchStudy` + queries `gapFinderValidateTicker` y `gapFinderPeersPreview`, todas `@Auth`. El transporte REST/webhook del contrato n8n es Fase 5 (fuera de alcance); el composite handler es transport-agnostic, así que añadirlo luego es barrel-and-spread.
- **Permisos nuevos** `gapFinder.pipeline.access` (reads: validate + peers-preview) y `gapFinder.pipeline.create` (launch), sembrados como los de engine/backtest (`roleIds: []`).
- **TDD estricto**: orquestador (transiciones de paso, gate de dedupe, semántica de fallo), validate/peers-preview, y en frontend el mapeo de estado del stepper + la lógica de polling + la validación del formulario.

### Declaración consciente de enmienda a ADR-010 (n8n como orquestador único)

El PRD/ADR-010 preveía n8n como orquestador del pipeline. Esta fase adopta deliberadamente la **Opción C: orquestador backend-native que IMPLEMENTA el contrato normativo n8n** (`pipeline-estudio-n8n.md`), en lugar de esperar a n8n. Motivo: la V2 necesita el pipeline funcionando end-to-end YA, y la lógica de encadenado (ingesta → cálculo → persistencia) es código versionado y testeable que no debe vivir en nodos Code de n8n (el propio contrato §6 ya saca el motor de n8n por esa razón). Consecuencia: cuando llegue n8n (Fase 5) actuará como DISPARADOR (webhook → el mismo composite handler) o reemplazará el trigger, no como dueño de la lógica. Esto no deroga ADR-010; lo enmienda: n8n pasa de "orquestador" a "disparador/transporte" del orquestador backend. Registrado en `## Decisions` del design (D1).

**Fuera de alcance**: V1 triaje (Fase/cambio siguiente); la condición de dedupe "earnings entre medias" (no hay fuente de earnings calendar aún); la infraestructura n8n y su webhook REST (Fase 5); la ejecución REAL de los pasos SENTIMENT y AI_ANALYSIS (no existen las capas — se tratan honestamente, ver design D4); la persistencia/enforcement del `idempotencyKey` (v1 no añade columna — ver design D6); un janitor/cron que barra runs `RUNNING` huérfanos tras un crash (follow-up, design D5).

## Capabilities

### New Capabilities

- `study-pipeline`: el orquestador backend-native del estudio — gate de arranque (validación live FMP + dedupe FR-15), creación y transición del `study_run`, ejecución fire-and-forget del encadenado ingesta→cálculo→persistencia con `currentStep` observable, semántica de fallo, y las tres operaciones GraphQL (launch/validate/peers-preview) protegidas.
- `study-pipeline-launch-view`: la vista V2 del workbench — formulario de lanzamiento (validación en vivo, aviso de estudio reciente, peers editables, nota), `PipelineStepper` con progreso real por polling, mapeo honesto de los 6 pasos visuales al estado del `study_run`, y el ítem de navegación.

### Modified Capabilities

_None_ — ni la ingesta (Fase 2a) ni el motor (Fase 3) cambian sus requisitos; el orquestador los CONSUME por sus piezas ya publicadas (`IngestionService`, `ComputeStudyHandler`).

## Business rules affected

- **BR-GAPFINDER-004** (`gap-finder/study`, snapshot inmutable) — `mantiene`: el pipeline persiste el estudio llamando a `ComputeStudyHandler`, que SIEMPRE crea un study nuevo, jamás edita uno existente; el relaunch con `force=true` produce OTRO snapshot, no reescribe el previo.
- **BR-GAPFINDER-013** (`gap-finder/study`, si existe una regla de comparabilidad/estudio previo) — `mantiene`: el dedupe LEE el último estudio para decidir, no lo altera.

### Nuevas

- BR-GAPFINDER en `gap-finder/study-run` — Dedupe de estudio reciente (FR-15): si existe un `study` del ticker con `studyDate` de < 30 días y `force=false`, el pipeline NO encola un run nuevo y responde con el estudio existente; `force=true` lo ignora y lanza igualmente. (La condición "sin earnings entre medias" queda pendiente de la fuente de earnings — v1 gatea solo por los 30 días.)
- BR-GAPFINDER en `gap-finder/study-run` — Gate de existencia del ticker: un ticker que la fuente (FMP `/profile/{ticker}`) no reconoce ⇒ 422 y NO se crea `study_run`; la validación es contra la fuente externa en vivo, no contra la tabla local `company`.
- BR-GAPFINDER en `gap-finder/study-run` — El `study_run` refleja EJECUCIÓN, no resultado: `studyId` solo se rellena en la transición a `DONE` (paso PERSISTENCE); un run `FAILED` o en curso lo deja NULL; `origin` es obligatorio (MANUAL para lanzamientos desde la vista).

## Harness rules applicable

- **HR-FLOWS-001** (blocking) — COMPLY: el flujo `pipeline/` sigue barrel-and-spread (subdirs `resolvers/`/`graphql/` + `index.ts` que esparce sus arrays en el `gap-finder.module.ts` generado) con UN único composite handler `LaunchStudyHandler`; el dispatch (validate/dedupe/launch) vive solo en el handler, no en el resolver. NO hay `pipeline.module.ts` ni `imports: [PipelineModule]`.
- **HR-CODEGEN-001** (blocking) — COMPLY: se editan los bloques MANUALLY MAINTAINED del `gap-finder.module.ts` generado y del `gap-finder.seed.ts` (patrón ya establecido por engine/ingestion/backtest); se regeneran `@api/graphql` + `aurora.types` desde los `*.graphql` del flujo por codegen. Sin shadow module.
- **HR-MODULES-001** (blocking) — COMPLY: sin módulos paralelos; registro por barrel-and-spread en el módulo generado.
- **HR-ACL-001** (blocking) — COMPLY: el input GraphQL del flujo es el tipo canónico de `@api/graphql` (regenerado de los `*.graphql`); el input canónico transport-agnostic vive en `pipeline/domain/pipeline.types.ts`; sin `as unknown as`.
- **HR-BARRELS-001 / HR-BARRELS-002** (informational) — COMPLY: barrels del nuevo dir con el cuidado de ciclos ya conocido (import a hoja donde haga falta).
- **HR-MODES-001** (informational) — COMPLY: Solution mode — el orquestador CONSUME `IngestionService` y `ComputeStudyHandler` ya existentes; no propone generador nuevo ni toca la CLI.
- **HR-BRIDGES-001, HR-PORTS-001, HR-MODGRAPH-001** — no gobiernan: todo es intra-BC (`gap-finder`); el acceso a FMP es por los ports de `sources/` ya existentes (`ProfileProvider`, `PeersProvider`), sin dependencia cross-BC.

## Impact

- **Nuevo código** (hand-written, TDD):
  - Backend: `backend/src/@app/gap-finder/pipeline/` (domain: `pipeline.types.ts` input canónico + tipos de respuesta; application: `launch-study.handler.ts` composite + ejecución background). API: `backend/src/@api/gap-finder/pipeline/` (resolvers GraphQL + fragmentos `*.graphql`, subdirs canónicos + barrel).
  - Frontend: `workbench/features/launch/launch.page.ts`, `workbench/ui/launch-form/`, `workbench/ui/pipeline-stepper/` (+ derive puro del estado del stepper), `workbench/data-access/launch.graphql.ts` + fetchers/polling + tipos.
- **Editado**: `gap-finder.module.ts` (registro MANUALLY MAINTAINED del flujo), `gap-finder.seed.ts` (permisos `gapFinder.pipeline.access/create`), `workbench.routes.ts` (ruta `launch`), `workbench.navigation.ts` (ítem "Lanzar estudio"), `workbench-icons.providers.ts` (lucideRocket), i18n `gap-finder` es+en, `blueprint/gap-finder/CONTEXT.md` (estado V2).
- **Base de datos**: sin cambios de esquema — el orquestador escribe en `study_run` (tabla scaffold de Fase 1) por sus handlers CRUD generados, y en `study`/`market_share` a través de `ComputeStudyHandler`. NO se añade la columna `idempotencyKey` (v1, ver design D6).
- **Dependencias**: ninguna nueva.
- **Seguridad**: 1 mutación + 2 queries GraphQL nuevas, todas `@Auth` con permisos nuevos (`roleIds: []`); reutiliza el egress FMP ya gateado (`ProfileProvider`/`PeersProvider`, sin secretos nuevos). El gate `/security-review` aplica (superficie: endpoints nuevos + permisos nuevos + egress externo).
