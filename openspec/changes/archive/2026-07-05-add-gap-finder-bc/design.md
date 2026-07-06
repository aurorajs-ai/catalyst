# Design: add-gap-finder-bc

## Context

Fase 1 del PRD Valuation Gap Finder (v1.1). Los documentos de `gap-finder/` son la fuente normativa: `valuation-gap-tool-v2.md` §3 define el modelo SQL base y el PRD §4.7 lo amplía (identidad G1, decisión humana G4, backtesting G9, IA G5). El modelo llega en dialecto PostgreSQL crudo (SERIAL, PKs compuestas, TEXT, snake_case) y hay que traducirlo al contrato `*.aurora.yaml` de Catalyst para que el CLI genere los módulos backend (NestJS + Drizzle + GraphQL/REST) y frontend (Angular list + detail).

Estado actual: el BC `gap-finder` no existe. El proyecto tiene 20 BCs de referencia; `sap-integration` es el más reciente y sirve de patrón de estilo (descripciones ricas en español, enums UPPERCASE, excludedOperations).

## Goals / Non-Goals

**Goals:**

- 23 schemas `aurora.yaml` fieles al modelo del PRD, con la semántica documentada campo a campo (las descripciones explican el PORQUÉ; son la documentación viva del dominio para humanos y AI).
- Módulos backend + frontend generados y funcionando: migraciones aplicadas al boot, CRUD protegido por OAuth, navegación e i18n integrados.
- Preparar el terreno de fases futuras sin implementarlas: `filingDate` (backtesting point-in-time), `fullReport` json (motor de reportes), vintages append-only.

**Non-Goals:**

- Motor de cálculo, adaptadores, IA, backtesting runner, pipeline n8n, widgets (Fases 2-8, changes propios).
- Lógica hand-written de ningún tipo: si el CRUD generado no cubre algo, se anota para la fase correspondiente, no se parchea aquí.
- Enforcement runtime de invariantes (inmutabilidad de study, append-only): en Fase 1 son convención de datos declarada en reglas de negocio; el enforcement llega con el motor.

## Decisions

### D1 — Las 23 tablas son agregados Catalyst (sin híbridos)

Todas las tablas del PRD entran como módulos `aurora.yaml`, incluidas las que escribirá el motor (backtest-result, ai-usage, sentiment-snapshot). Alternativa rechazada: gestionar las tablas "de motor" con el tool `migrations` (SQL declarativo) y dejar en YAML solo las operables por humanos. Se rechaza porque ADR-001 del PRD hace a Catalyst dueño único del esquema, el CRUD generado da inspección/depuración gratis (el usuario eligió frontend completo), y dos mecanismos de esquema para un mismo BC es exactamente el drift que ADR-001 evita.

### D2 — PKs compuestas → uuid + `indexFields` (primer uso en el proyecto)

`annual-financial` (companyId, fiscalYear), `market-share` (companyId, peerGroupHash, fiscalYear), `decision-review` (decisionId, horizonMonths) y `backtest-result` (backtestRunId, asOf, companyId) llevan `id` uuid obligatorio del module shape + índice único compuesto declarado con `indexFields` (soportado por el JSON Schema aurora ≥1.2; ningún BC lo usa aún — HR-CODEGEN-001 aplica: se verifica la salida del generador para estas 4 tablas y, si el codegen no lo soporta pese al schema, fallback a unique index por SQL vía tool `migrations` + issue al CLI). `sentiment-snapshot` (scope, scopeKey, snapshotDate) e `investment-idea`/`ingestion-quarantine` siguen el mismo patrón donde el PRD declara UNIQUE compuesto.

### D3 — Discriminadores TEXT → enum UPPERCASE

Convención del proyecto verificada (iam, tools, queue-manager: opciones UPPERCASE). Dominios cerrados del PRD:

| Módulo.campo | enumOptions |
|---|---|
| decision.outcome | DISCARD, WAIT, ENTER |
| decision.waitKind | VALUATION, TIMING |
| decision.discardCategory | DEBT, MOAT, VALUATION, COMPLEXITY, SECTOR, OTHER |
| position.status | OPEN, CLOSED |
| position.exitReason | THESIS_FULFILLED, KILL_CRITERION, STOP, BETTER_OPPORTUNITY, MISTAKE_ADMITTED, LIQUIDITY_NEED |
| position-event.kind | ENTRY, ADD, TRIM, EXIT |
| watchlist-item.status | WAITING, ALERTED, CONVERTED, ARCHIVED |
| study-run.status | QUEUED, RUNNING, DONE, FAILED |
| study-run.origin | MANUAL, IDEA, SPECIAL_SITUATION, REQUARTERLY |
| study-run.currentStep | INGESTION, PEERS, CALCULATION, SENTIMENT, AI_ANALYSIS, PERSISTENCE |
| study.verdict | HIGHLY_OVERVALUED, OVERVALUED, FAIRLY_VALUED, UNDERVALUED, HIGHLY_UNDERVALUED |
| sentiment-snapshot.scope | MARKET, SECTOR, ASSET |
| special-situation.type | SPINOFF, DIVESTITURE, RESTRUCTURING, ACTIVIST_13D |
| investment-idea.action | NEW_BUY, ADD, TRIM, EXIT |
| peer-group.source | FMP_STOCK_PEERS, MANUAL, AI_RESEARCH |
| source-registry.health | HEALTHY, DEGRADED, DOWN, UNKNOWN |

Los valores lowercase del PRD (`'discard'`, `'manual'`…) son el contrato del webhook n8n (Fase 5); el mapeo lowercase↔UPPERCASE vive en esa frontera, no en el esquema. `decision-review.horizonMonths` se queda `int` (6/12/24): es cuantitativo, no categórico.

### D4 — Familias decimal

- Magnitudes financieras absolutas (revenue, ebitda, fcf, netDebt, marketCap, enterpriseValue, sharesOutstanding…): `decimal [18, 2]` — cubre trillones con céntimos.
- Múltiplos, ratios, scores y percentiles (peTtm, evEbitda, compositeScore, percentile1y…): `decimal [10, 4]`.
- Porcentajes y retornos (revenueSharePct, realizedPnlPct, alphaVsSectorPct, fwdReturn6m…): `decimal [8, 4]`.
- Precios (price, interestPriceLow/High, fairValueBear/Base/Bull…): `decimal [12, 4]` — precios por acción con 4 decimales (penny stocks).

### D5 — Topología de relaciones: FK siempre, navegación inversa solo composicional

Toda FK del PRD se declara como `type: id` + bloque `relationship` many-to-one (lado hijo). La navegación inversa (`type: relationship` one-to-many en el padre) SOLO se declara donde hay composición real que la pantalla detail aprovecha: company→tickerHistory, decision→decisionReviews, position→positionEvents, backtestRun→backtestResults. `company` es referenciada por ~10 módulos; declarar 10 navegaciones inversas engordaría su tipo GraphQL y multiplicaría el prefetch del listado (N+1 por diseño documentado) sin uso real. Alternativa rechazada: navegación inversa exhaustiva — coste sin consumidor.

`peer-group` lleva doble FK al mismo agregado (`companyId` empresa objetivo, `peerCompanyId` competidor) con `field` distintos (`company`, `peerCompany`); sin navegación inversa en company.

`decision.studyId` es FK obligatoria a study (ancla point-in-time del juicio, FR-20); `watchlist-item.decisionId` y `position.decisionId` enlazan el ciclo decisión→seguimiento.

### D6 — Append-only por `excludedOperations` (alcance real: solo operaciones bulk)

Módulos append-only por contrato del PRD: `analyst-estimate` (ADR-004), `position-event` (ADR-011), `ai-usage`, `decision-review`, `backtest-result`, `sentiment-snapshot`. Se les excluyen las operaciones de actualización **bulk** (`update`, `updateAndIncrement`, `upsert`) manteniendo create/find/paginate y delete (corrección administrativa; el borrado es lógico vía deletedAt con hasAuditing).

**Limitación del CLI descubierta en apply** (`path-allowed.ts` / `OPERATIONS_PATTERN_PATHS`): `updateById` no es excluible — no tiene patrón de exclusión en el backend y las plantillas front emiten `updateByIdMutation` incondicionalmente (solo existe gate de exclusión front para `delete`). Consecuencia asumida: el mutation por id sigue existiendo en la API generada de los módulos append-only. Es coherente con el Non-Goal de este design (el enforcement runtime de invariantes llega con el motor); el append-only en Fase 1 es convención de datos + exclusión de bulk ops + regla de negocio declarada. Gap del CLI registrado como briefing para framework mode (exclusión de `updateById` en back + gate `isOperationExcluded(schema, 'update')` en front, mismo patrón que el de `delete`).

### D7 — Naming

- BC `gap-finder`; agregados `GapFinder<Module>` (GapFinderCompany, GapFinderStudy…).
- `financials_annual` → módulo `annual-financial` (agregado GapFinderAnnualFinancial): singular natural en inglés y trazable al PRD (se anota el alias en la descripción del módulo).
- `filling_date` del PRD es un typo recurrente de `filing_date` → campo `filingDate` (anotado en la descripción para trazabilidad con el texto normativo).
- Resto: snake_case→camelCase mecánico (`peer_group_hash`→`peerGroupHash`, `n_analysts`→`analystCount` — se prefiere el nombre semántico al literal).
- Índices: BC largo (`gap_finder_`) — validar la regla de 63 caracteres; abreviatura `gf_` con `indexName` donde haga falta (p. ej. índices compuestos de backtest-result).

### D8 — Flags de módulo e i18n

`hasOAuth: true` (DoD Fase 1: todo tras auth), `hasTenant: false` (monousuario, PRD §1.3 — sin array tenantIds: no hay multi-tenancy real), `hasAuditing: true` (trazabilidad NFR-02). Icons `front:` de lucide coherentes por área (ver specs). i18n de los módulos en es/en siguiendo el patrón generado; UI en español (NFR-08).

### D9 — Verificación (sin lógica hand-written no hay TDD)

Este change no escribe lógica de negocio: la verificación es (a) `catalyst generate` limpio sin `.origin` residuales, (b) `pnpm --filter aurora-back build` + boot con migraciones aplicadas (23 tablas creadas, índices compuestos presentes en el DDL), (c) `pnpm --filter aurora-front build` (el `tsc --noEmit` del front es un no-op conocido), (d) smoke CRUD sobre `study-run` vía GraphQL autenticado (DoD literal de Fase 1). La exención TDD aplica por ser archivos `@aurora-catalyst-generated` (CLAUDE.md: nunca testear artefactos que el próximo generate pisa).

## Risks / Trade-offs

- [`indexFields` sin precedente en el proyecto] → RESUELTO en apply: el codegen emite `uniqueIndex(...).on(...)` multi-columna correctamente (verificado en annual-financial y market-share).
- [`updateById` no excluible en módulos append-only] → asumido (D6): convención de datos hasta el motor; briefing al CLI registrado.
- [23 módulos de golpe = superficie de regeneración grande] → generar y compilar por lotes por área de capability (analysis-data → study-lifecycle → decision-tracking → backtesting → ai-operations) para aislar errores de YAML pronto, en vez de un big-bang de 23.
- [Enums UPPERCASE vs valores lowercase del PRD] → decisión D3 desplaza el mapeo a la frontera n8n (Fase 5); riesgo de olvido mitigado dejándolo anotado en las descripciones de los campos enum afectados.
- [Navegaciones inversas omitidas (D5)] → si una pantalla futura las necesita, añadir una navegación a un YAML y regenerar es barato; el coste contrario (quitar N+1 ya desplegado) es mayor.
- [Nombres de índice > 63 chars con `gap_finder_` como prefijo] → checklist D7 en cada YAML con índice; `indexName` abreviado `gf_*`.

## Migration Plan

**Corregido en apply** (la versión inicial afirmaba que "el boot aplica las migraciones generadas" — falso: el codegen NO emite migraciones y `DrizzleConfigModule` solo conecta, sin sync/DDL; las tablas de los BCs existentes datan de la era Sequelize).

Mecanismo real (decidido con el usuario en apply): **drizzle-kit completo** — `drizzle-kit generate` deriva migraciones SQL versionadas del schema mergeado (journal propio) y `migrate()` de drizzle-orm las aplica en el boot. El DDL nunca se transcribe a mano: sale del mismo schema que ya emite el codegen. División de responsabilidades (decisión del usuario): la generación y evolución del esquema se delega al ORM (drizzle-kit, diff contra su journal); el tool `migrations` de plataforma (BC `tools`) queda para ALTERs puntuales fuera del ciclo del schema y para inserción/migración de datos (y el tool `procedures` para FUNCTIONS/PROCEDURES/TRIGGERS). Alternativas descartadas: SQL hand-written (riesgo de erratas y drift en 23 tablas) y push (sync sin rastro, prohibido por NFR-01 del PRD).

Piezas:

1. **Setup drizzle-kit** (devDependency compatible con drizzle-orm 1.0.0-rc.4) + `drizzle.config.ts` apuntando al schema mergeado de `@config/drizzle`.
2. **Baseline en dos pasos** aprovechando que el merge de gap-finder aún no está hecho: (a) generate del baseline con los 9 BCs actuales → se marca como aplicado (stamp del journal) en BDs que ya tienen las tablas, y crea todo en BDs vírgenes; (b) merge de `gapFinderSchema`/`gapFinderRelations` en `aurora-drizzle-schema.ts` (+ bump del key-count en su spec) → (c) segundo generate emite la migración solo-gap-finder, que corre en todas partes.
3. **`migrate()` en el boot de la app** (hook en el módulo de config de la app, NO en core-back — tocar core-back es framework mode).

Cambios futuros de YAML ⇒ regenerar módulo + `drizzle-kit generate` ⇒ ALTER automático versionado. Briefing framework mode registrado: integrar la llamada a drizzle-kit en el flujo del CLI.

Despliegue: merge → boot ejecuta la migración (23 tablas) y siembra permisos → asignación rol↔permiso manual en el panel IAM (convención del proyecto). Rollback: revertir el commit; las tablas creadas quedan huérfanas pero inertes (sin FKs entrantes desde otros BCs) y se limpian con una migración de drop si hace falta.

## Open Questions

- ¿El codegen emite `indexFields` correctamente? (se resuelve en la primera tarea del apply; fallback en D2).
- `ai-task-config.task`: ¿enum cerrado de tareas IA o varchar? El PRD no cierra el dominio de tareas (narrative, peer curation, sector thesis…) y crecerá por fases → varchar 64 + unique, se re-evalúa cuando la Fase 4 defina el catálogo de tareas.
