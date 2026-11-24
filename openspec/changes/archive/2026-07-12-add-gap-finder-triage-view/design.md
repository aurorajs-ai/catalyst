# Design — add-gap-finder-triage-view

## Context

V1 «Bandeja de triaje» es una vista de workbench que consume infraestructura ya construida: `WorkbenchPageHeader`, `listContainerClass`, el patrón `usePaginatedDataTable`/`useGraphqlList`, el actions-cell dropdown (`HlmDropdownMenuImports`), y el derive puro `deriveDebtTrafficLight`. Los calques directos son `workbench/features/report-selector` y `workbench/features/evolution-selector` (listas curadas de workbench que reutilizan configs de otros módulos por barrel). Lo genuinamente nuevo de esta change: (1) tres campos de esquema + su regeneración, (2) el derive del pre-screen (join por ticker + último study + degradación), (3) el flujo de descarte sobre la update generada, (4) el cross-link con query-params a V2.

Fuentes verificadas: `blueprint/gap-finder/investment-idea.aurora.yaml`, `blueprint/gap-finder/study.aurora.yaml` (campos del pre-screen), `frontend/.../workbench/features/launch/launch.page.ts`, `frontend/.../workbench/ui/debt-traffic-light/debt.derive.ts`, `backend/src/@app/gap-finder/gap-finder.seed.ts` (permisos), `design_handoff_valuation_gap_finder/README.md` §V1 + `capturas/01-v1-bandeja-triaje.png`.

## Decisions

### D1 — Delta de esquema: tres campos nullable en `investment-idea`

Se añaden, en orden de campo tras `isStudied` y ANTES de `createdAt` (convención `catalyst-schema`: `id → rowId → … campos … → createdAt → updatedAt → deletedAt`):

```yaml
  - name: discardCategory
    type: enum
    enumOptions:
      - TOO_EXPENSIVE
      - DONT_UNDERSTAND_BUSINESS
      - WEAK_MOAT
      - EXCESSIVE_DEBT
      - MACRO_TIMING
    nullable: true
    description: |
      Motivo del descarte de la idea durante el triaje, de una taxonomía cerrada.
      TOO_EXPENSIVE: valoración demasiado exigente para el retorno esperado.
      DONT_UNDERSTAND_BUSINESS: fuera del círculo de competencia del analista.
      WEAK_MOAT: ventaja competitiva insuficiente o erosionándose.
      EXCESSIVE_DEBT: apalancamiento que descarta la idea sin más análisis.
      MACRO_TIMING: tesis válida pero el momento macro/sectorial no acompaña.
      NULL mientras la idea no se ha descartado. Valores UPPERCASE por convención
      del BC (D3); un descarte NO es una decision (BR-GAPFINDER-001 intacta): es
      una anotación a nivel de idea que alimenta el post-mortem del coste de omisión.
  - name: discardComment
    type: text
    nullable: true
    description: |
      Justificación libre del descarte, obligatoria en la UI al descartar (regla de
      aplicación). Da contexto al post-mortem: por qué se soltó la idea y qué habría
      que ver para reconsiderarla. NULL mientras la idea no se ha descartado.
  - name: discardedAt
    type: dateTime
    nullable: true
    description: |
      Timestamp del descarte. NULL = idea NO descartada; NOT NULL = idea descartada.
      Es el discriminador del estado de descarte (no se usa un boolean redundante).
      La idea descartada se conserva (borrado lógico reservado a deletedAt): el
      histórico de descartes es insumo del post-mortem (¿qué descartes acabaron
      funcionando?). Restaurar = volver los tres campos a NULL.
```

Los tres nullable: una idea nace sin descartar. El estado «descartada» se lee por `discardedAt IS NOT NULL` (no se añade boolean redundante). `excludedOperations` NO cambia (`upsert`/aggregations siguen excluidas; `update`/`updateById` presentes — verificado).

### D2 — Plan de regeneración + auditoría de `.origin` (HR-CODEGEN-001)

Primera regeneración del programa. Secuencia (locked decision):

1. Editar la YAML (D1).
2. `catalyst generate back module --name=gap-finder/investment-idea --force` (ejecuta `pnpm back:graphql:types` → nuevo enum `GapFinderInvestmentIdeaDiscardCategoryEnum` en el schema GraphQL y en los tipos).
3. `catalyst generate front module --name=gap-finder/investment-idea --force` (regenera columnas/form/graphql/i18n del CRUD + `frontend/src/app/aurora.types.ts`).
4. `catalyst origin list --json` → **auditar TODOS los `.origin`**. Estado actual verificado: **no hay ningún `.origin` bajo `backend/src/**/gap-finder`** y los ficheros generados no están hand-modificados, así que `--force` NO debería sidelinar nada salvo divergencia real de template.
   - **Riesgo del seed (memoria del proyecto: el `.origin` del seed puede colapsar permisos)**: `gap-finder.seed.ts` es BC-level, no module-level; un regen **de módulo** NO debería tocarlo, y además NO se añade permiso. Si aun así apareciera un `.origin` del seed, `catalyst origin diff` DEBE confirmar que (a) no se cae ningún permiso de `investmentIdea`, (b) `roleIds: []` se preserva, (c) la identidad `row_id` no se altera. En la menor duda: `reject` y conservar el seed actual.
   - Para cada `.origin` de código generado: `accept` si es mejora de template limpia; si contiene lógica de usuario, reconciliar (no hay lógica hand-written en el CRUD generado de `investment-idea` hoy).

Los ficheros generados de `investment-idea` (back + front) son `@aurora-catalyst-generated`, editables y regenerables — NO se crea módulo paralelo (HR-MODULES-001).

### D3 — Camino de datos del pre-screen (join por ticker, SIN fetch por idea)

`investment-idea.ticker` es texto plano, **NO FK a `company`** (decisión de dominio: la idea llega antes de que exista la empresa). No hay relación GraphQL que recorrer, así que el pre-screen se ensambla explícitamente. **Enfoque elegido (Opción A, frontend-assembly)** — 3 queries generadas batcheadas, join en un derive puro:

1. `gapFinderPaginateInvestmentIdeas` con `where: { isStudied: false, deletedAt: null }` (base del inbox; las descartadas se muestran de-enfatizadas — ver D6).
2. Recoger los `ticker` distintos → `gapFinderPaginateCompanies` con `where: { ticker: { in: [...] } }` → mapa `ticker → { companyId }`. (`company.ticker` es único — BR-GAPFINDER-006.)
3. Recoger los `companyId` → `gapFinderPaginateStudies` con `where: { companyId: { in: [...] } }`, `order: [['studyDate','DESC']]`, `fields` acotados a `companyId, studyDate, peTtm, fcfYield, netDebtEbitda, peerMedianNetDebtEbitda`. Un **derive puro** toma el PRIMER study por `companyId` (el más reciente) del resultado ordenado.

El join final (`idea → company → último study`) vive en un **derive puro unit-testable** (`triage.derive.ts`, patrón de `launch-stepper.derive.ts`/`debt.derive.ts`), que produce por idea un `TriagePrescreen`:
- ticker con company y study → `{ peTtm, fcfYield, debt: deriveDebtTrafficLight(netDebtEbitda, peerMedianNetDebtEbitda) }`.
- ticker sin company O sin study → **`{ status: 'no-data' }`** → la celda renderiza el chip **«— sin dato»** (fondo `--muted`), NUNCA un cero.

No es N+1: 3 queries totales con `in` batcheado, acotadas por el número de ideas pendientes (herramienta personal, volumen pequeño). El semáforo de deuda REUTILIZA `deriveDebtTrafficLight` tal cual (importado por ruta relativa desde `workbench/ui/debt-traffic-light/`).

**Gotcha eager-load** (memoria `graphql_fields_vs_sequelize_include`): NO aplica aquí porque no recorremos relaciones — cada query pide campos escalares de su propio agregado; no hay `constraint.include` que pasar.

**Alternativa B (descartada para v1, documentada)**: una query de backend hand-written `gapFinderTriageInbox` que haga el join server-side en un round-trip. Más limpia en red, pero añade un flujo hand-written (HR-FLOWS-001 pasaría a gobernar), una lectura nueva y más superficie a revisar. Para el volumen de una herramienta personal, la Opción A es suficiente y mantiene la change frontend + YAML/regen, alineada con `report-selector` (que reutiliza `STUDY_LIST_CONFIG` por barrel). Si el volumen creciera, migrar a B es un follow-up aislado.

### D4 — Mecanismo de descarte: diálogo (no panel inline)

El diseño §V1 muestra un panel inline bajo la fila. Se sustituye por un **diálogo** (`hlm-dialog`) con: select de categoría (obligatorio, 5 opciones) + `textarea` de comentario (obligatorio) + **Confirmar** (deshabilitado hasta que categoría Y comentario estén completos) + **Cancelar**.

Razón: `au-data-table` (TanStack) en este proyecto NO tiene hoy un slot de expansión de fila en uso; introducirlo sería infra de tabla net-new (coste alto, YAGNI — HR-MODES-001). El diálogo es el patrón ya establecido para acciones de fila (los CRUD usan `hlm-alert-dialog` para el borrado); un diálogo de formulario es su extensión natural. Misma arquitectura de información que el panel del diseño (categoría + comentario + gate de Confirmar), menor coste. Se documenta la desviación.

Al Confirmar: `gapFinderUpdateInvestmentIdeaById({ id, discardCategory, discardComment, discardedAt: <now ISO> })`. **Restaurar** (acción de menú en filas descartadas): update con los tres campos a `null`. Ambas reutilizan la mutación generada — sin endpoint ni permiso nuevos (`gapFinder.investmentIdea.update`).

### D5 — Cross-link «Estudiar» → V2 + semántica de `isStudied`

La acción «Estudiar» del dropdown:
1. Marca la idea `isStudied = true` vía `gapFinderUpdateInvestmentIdeaById({ id, isStudied: true })`.
2. Navega a `/gap-finder/workbench/launch?ticker=<ticker>&origin=IDEA`.

`launch.page.ts` HOY no lee query-params (verificado: usa un `Subject` de input manual y hardcodea `GapFinderStudyRunOriginEnum.MANUAL` en `onLaunch`). Se añade: lectura de `route.snapshot.queryParamMap` en el constructor — si viene `ticker`, se siembra (`this.tickerInput$.next(ticker)` para disparar la validación en vivo) y se guarda el `origin` en una señal (default `MANUAL`, `IDEA` si `origin=IDEA`) que `onLaunch` pasa a `launchStudy`. Cambio pequeño y hand-written → TDD.

**Semántica de `isStudied` (decisión honesta, locked #4)**: la YAML define `isStudied` como «procesada por el triaje lanzando su estudio (o descartada conscientemente)»; el inbox filtra `isStudied = false`. Se marca `isStudied = true` **al pulsar «Estudiar»** (la idea ha sido triada: el analista decidió que merece estudio). Así sale del inbox de pendientes de inmediato y se conserva (histórico → post-mortem).

- **Tradeoff**: si el analista cancela en V2, la idea queda marcada `isStudied = true` sin que se haya creado un `study`. Es aceptable: `isStudied` significa «procesada por el triaje», no «tiene study»; la fila se conserva para el post-mortem; y el pre-screen ya distingue «tiene study» de forma independiente (join en D3).
- **Refinamiento futuro (out of scope)**: que el pipeline, al completar un estudio con `origin=IDEA`, reconcilie `isStudied` sobre la idea correspondiente — requiere ligar `study_run` a la idea, trabajo de backend fuera de v1.

No se toca BR-GAPFINDER-016/017/018: el gate de validación de ticker y el dedupe FR-15 siguen ejecutándose en la `launch.page`/backend de V2 sin cambios.

### D6 — Estado de las filas, contador y orden

- **Filtro base del listado**: `isStudied = false AND deletedAt = null`. Las **descartadas** (`discardedAt` NOT NULL) SÍ se muestran, de-enfatizadas (opacidad ~.55) + chip «Descartada · <categoría>» junto al ticker + acción «Restaurar» en el menú. Las estudiadas (`isStudied = true`) salen del inbox.
- **Contador de cabecera** «N pendientes · triaje estimado ~X min»: `N = count(isStudied = false AND discardedAt = null AND deletedAt = null)` (el `total` de la paginación filtrada, o un `computed` sobre las filas); `X = round(N × MINUTOS_POR_IDEA)`, con `MINUTOS_POR_IDEA` una **constante de UI documentada** (≈1,5 min/idea; heurística de UX, NO regla de negocio — calibrada contra la captura: 5 pendientes ≈ 7 min). Se declara como constante local con comentario, no como dato persistido.
- **Orden / «Prioridad»**: el diseño §V1 muestra una columna «Prioridad» (número + microbarra). **Se OMITE**: `investment-idea` no tiene campo de prioridad y el PRD no define su fuente — fabricar el número sería inventar señal (HR-MODES-001, principio de degradación honesta del BC). Como **orden por defecto honesto** se usa `capturedAt DESC` (frescura de la señal — coherente con la descripción de `capturedAt` en la YAML), documentado como ORDEN, no como «prioridad». Si en el futuro se define una prioridad real (p.ej. derivada del `action` NEW_BUY o del track record del inversor), se añade como change propia.

### D7 — Estructura de la vista (calque de report-selector)

`frontend/.../apps/gap-finder/workbench/features/triage/`:
- `triage.page.ts` — `default export`, standalone, `host: { class: 'block' }`; `provideIcons({ lucideInbox, lucideSearch, lucideTrash2, lucideMoreHorizontal, ... })`, `provideTranslocoScope('gap-finder')`; `containerClass = listContainerClass('standalone')`; `WorkbenchPageHeader [icon]="lucideInbox"`; `usePaginatedDataTable`/`useGraphqlList`; `useBreadcrumbs([{ translation: 'navigation.ValuationGapFinder' }, { translation: 'navigation.Triage' }])`. SIN `WorkbenchPageShell`.
- `triage.columns.ts` — columnas curadas: `actions` (sticky-left, PRIMERA, `flexRenderComponent(TriageActionsCell)`), Idea (ticker mono + divisa + nombre muted), Origen (badge source + `capturedAt` mono), Pre-screen (PER · FCF yield · semáforo de deuda, celdas que consumen el `TriagePrescreen` derivado). SIN columna Prioridad (D6).
- `triage-actions-cell.component.ts` — dropdown: «Estudiar» (lucideSearch/lupa) · separador · «Descartar…» (destructivo, lucideTrash2); en filas descartadas: «Restaurar». `injectFlexRenderContext` para la fila; outputs a la página.
- `triage-discard-dialog.component.ts` — `hlm-dialog` (D4).
- `triage.resolver.ts` — `ResolveFn` que siembra la paginación de ideas (patrón de `investment-idea.resolvers.ts`).
- `triage.derive.ts` + `triage.derive.spec.ts` — el derive puro del pre-screen (D3).
- `triage.graphql.ts` / reuso por barrel — `INVESTMENT_IDEA_LIST_CONFIG` (del módulo `investment-idea`), `COMPANY_LIST_CONFIG`, `STUDY_LIST_CONFIG` (por barrel de módulo, HR-BARRELS-001).

Navegación: item «Bandeja de triaje» en `workbench.navigation.ts` (`permission: 'gapFinder.investmentIdea.access'`, `url: '/gap-finder/workbench/triage'`, `icon: 'lucideInbox'`); ruta `triage` en `workbench.routes.ts` (antes de cualquier `:id`); icono `lucideInbox` en `workbench-icons.providers.ts` (si no está ya registrado — grep antes para evitar TS2783).

## Test strategy

Runner frontend: `pnpm --filter aurora-front test -- <fichero>`. TDD (red→green→refactor) sobre la lógica hand-written; se EXCLUYE el código `@aurora-catalyst-generated` (se testea a nivel de template `.eta` en Framework mode, no aquí):

- `triage.derive.ts` — join idea→company→study, selección del último study por `companyId`, degradación a «no-data» (sin company / sin study), reutilización de `deriveDebtTrafficLight`. **Test-first**, es la pieza de mayor riesgo.
- Contador: `deriveTriageCounter(count)` puro (N pendientes → minutos), constante documentada.
- `launch.page` query-params: seeding de ticker + `origin=IDEA` desde `queryParamMap` (test del comportamiento, no del framework).
- Componentes (`triage-actions-cell`, `triage-discard-dialog`): tests de comportamiento donde aporten (gate de Confirmar deshabilitado hasta completar; emisión de outputs), no tautológicos.

## Risks

- **Regeneración (D2)**: el riesgo real es un `.origin` del seed que colapse permisos. Mitigado: regen de módulo (no BC), sin permiso nuevo, auditoría obligatoria con `reject` por defecto en caso de duda.
- **`isStudied` optimista (D5)**: cancelar en V2 deja la idea fuera del inbox; aceptado y documentado, con refinamiento futuro.
- **Volumen del pre-screen (D3)**: 3 queries con `in`; si el número de ideas pendientes creciera mucho, migrar a la Alternativa B (backend join). Follow-up aislado.
