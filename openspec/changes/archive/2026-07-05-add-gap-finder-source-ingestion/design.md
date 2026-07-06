# Design: add-gap-finder-source-ingestion

## Context

Fase 2a del PRD (gap-finder/PRD §Fase 2, §4.3 NORMATIVO). La Fase 1 dejó los 23 módulos CRUD; este change añade la primera lógica de dominio hand-written del BC. Grounding verificado en exploración: `sap-integration` es el precedente estructural exacto (sistema externo HTTP + escritura en réplicas locales); `@nestjs/axios` HttpService es el único patrón de HTTP saliente del repo; los tests existentes mockean HttpService con RxJS `of()` y no existe precedente de fixtures JSON (lo introducimos); `@Cron` + advisory lock existe (northwind) pero no se necesita en 2a.

## Goals / Non-Goals

**Goals:**

- Contratos §4.3 fieles en semántica: capacidades, modelos canónicos, `asOf` point-in-time, errores tipados, adaptadores sin acceso a BD.
- Ingesta end-to-end: `POST` (ticker) → identidad G1 → 10y financieros + vintage estimates + peer group semilla → respuesta con resumen (ingerido/cacheado/cuarentenado/peers degradados).
- Cuarentena ruidosa G3: reglas de plausibilidad en la frontera, payload íntegro persistido, nunca descarte silencioso.
- TDD estricto: el diseño de puertos hace todo testeable sin red (fixtures + mocks de HttpService).

**Non-Goals:**

- FRED, FX/divisa G2, prueba del patrón nueva-fuente (change 2b).
- Healthchecks runtime del sourceRegistry, crons de refresco, fallback primary/secondary entre fuentes (FR-36 completo llega con más de una fuente).
- Orquestación n8n (Fase 5) y UI de lanzamiento (Fase 8) — aquí solo el contrato REST que consumirán.
- Sentimiento, situaciones especiales, ideas (fases 6-7).

## Decisions

### D1 — Puertos intra-BC, patrón sap-integration (NO @bridges, NO @aurora)

Interfaces + Symbol tokens en `@app/gap-finder/sources/infrastructure/ports/`; adaptadores en `infrastructure/adapters/fmp/`. `@bridges` queda descartado (es para puertos cross-BC y ningún otro BC consume fuentes financieras); `@aurora` descartado (Solution mode, sin segundo consumidor). Precedente literal: `SapConnectionPort` + `SAP_CONNECTION_PORT = Symbol(...)`.

Estructura objetivo:

```
@app/gap-finder/
├── sources/                          # capacidad: hablar con fuentes
│   ├── domain/                       # modelos canónicos + errores tipados
│   │   ├── models/  (CanonicalAnnualFinancials, CanonicalEstimateVintage, AssetProfile, AssetId)
│   │   └── errors/  (SourceRateLimitedError, SourceNotFoundError, SourceDownError)
│   ├── infrastructure/
│   │   ├── ports/   (source-adapter.port.ts, fundamentals-provider.port.ts, estimates…, peers…, profile…)
│   │   └── adapters/fmp/  (fmp.adapter.ts, fmp-http.client.ts, mappers/)
├── ingestion/                        # capacidad: orquestar la entrada
│   ├── application/  (ingest-ticker.handler.ts [composite], ingestion.service.ts,
│   │                  identity-resolver.service.ts, quarantine-rules.ts)
└── (23 módulos CRUD generados de Fase 1, intactos)
```

### D2 — Contratos §4.3: fieles en semántica, adaptados en sintaxis

Las firmas del PRD (TypeScript "de paquete") se adaptan al idioma NestJS del repo: interfaces con token por capacidad, `capabilities: Capability[]` como const union, `healthcheck()` presente en el contrato base pero SIN cablear a runtime en 2a (FR-36 runtime es non-goal; el contrato lo exige ya para no romperlo después). Regla dura preservada: los adaptadores devuelven modelos canónicos normalizados (unidades, fechas ISO, `fillingDate→filingDate`) y NO escriben en BD — la ingesta es quien persiste. `asOf` se implementa en el contrato y el adaptador FMP lo honra filtrando por `filingDate` cuando la fuente lo da (el backtesting de 3b depende de esto; test específico).

### D3 — FMP: un solo http client interno con resiliencia, mappers puros por endpoint

`FmpHttpClient` (interno del adaptador): base URL + API key por env (`ConfigService.getOrThrow` gated — patrón all-or-none de sap-integration: si `FMP_API_KEY` no está, el adaptador queda inerte y el registro lo marca no disponible, no revienta el boot), reintentos con backoff exponencial ante 429/5xx (máx 3, patrón SapClient), timeout explícito. Los mappers (`mappers/fmp-income-statement.mapper.ts`…) son funciones puras endpoint→modelo canónico: el grueso del TDD vive aquí con fixtures JSON reales.

Endpoints v1 (los del pipeline del PRD): `income-statement`, `balance-sheet-statement`, `cash-flow-statement` (limit=10, annual), `analyst-estimates`, `stock-peers`, `profile`, `key-metrics`/`ratios` para métricas derivadas que el YAML de Fase 1 ya modela.

### D4 — Fixtures JSON por endpoint (nuevo precedente en el repo)

`backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/__fixtures__/<endpoint>.json` — respuestas reales de FMP capturadas una vez (ticker de referencia AAPL o similar), anonimizadas de la key. Tests de mapper consumen el JSON directamente; tests del adaptador mockean HttpService devolviendo la fixture vía `of()` (patrón existente del repo). Una fixture corrupta adicional por regla de cuarentena (magnitudes implausibles, año faltante) para los tests de G3. NO se llama a la API viva en tests, nunca.

### D5 — Ingesta: orquestación secuencial con degradación por peer

`IngestionService.ingestTicker(ticker, opts)`: (1) `IdentityResolver` — busca company por ticker; si no existe, crea la ficha desde `profile` (name, sector, industry, country, cik, isin, fiscalYearEnd, reportingCurrency — G1); (2) fundamentals 10y → upsert por (companyId, fiscalYear) respetando el unique de Fase 1; (3) estimates → INSERT append-only con estimateDate=hoy (ADR-004 — NUNCA upsert); (4) peers semilla → `peerGroup` con source FMP_STOCK_PEERS; (5) cada peer repite (1)-(3) en secuencia; un peer que falla persistentemente se anota como degradado y se continúa (FR-18). Sin transacción global, y la unidad por empresa está estructurada **LECTURAS-luego-ESCRITURAS**: todas las llamadas a la fuente (fundamentals + estimates — la parte frágil) se resuelven ANTES de la primera escritura, así que un fallo de fuente a mitad de empresa no persiste NADA — la ingesta parcial es imposible por construcción, no por gate (decisión de la ronda 2 del gate; sustituye al gate de vintages que además provocaba refetch perpetuo en companies legítimamente sin cobertura de analistas, p.ej. micro-caps como ONDS). Reintento re-aprovecha caché.

Caché 7 días: fresh = `max(ingestedAt)` de los financieros del company < 7 días (basta con los financieros: con lecturas-antes-de-escrituras una company persistida está completa por construcción; cero vintages puede ser un estado legítimo); sin `force` → skip con flag `cached` en el resumen, y con el target cacheado tampoco se consulta la lista de peers (sus links ya existen de la ingesta que pobló la caché) SALVO que vengan `peerOverrides` explícitos — una instrucción del usuario se honra siempre (los adds se ingieren y enlazan como MANUAL). El TTL como constante del servicio (no key-value tool: sin consumidor real del tool aún y el valor viene del PRD).

**Alcance del reorden (INFO de la ronda 3 del gate — decisiones conscientes, no defectos):** (a) la garantía "cero writes ante fallo" cubre fallos de FUENTE (el caso dominante); la company row del IdentityResolver se crea antes de la fase READ (inocua: idempotente, sin efecto en la caché) y un fallo de ESCRITURA entre financieros y vintages (caída de DB a mitad) aún puede dejar estado parcial oculto 7 días — clase mitigada al cerrar los vectores conocidos de rechazo (redondeo a escala de schema en los mappers) y aceptada como riesgo residual raro; (b) target cacheado + `peerOverrides` paga una llamada FMP `stock-peers` evitable — aceptado por coherencia semántica (los `remove` y la dedup de `add` necesitan la lista fuente); (c) un step-change legítimo >10x (adquisición real) cuarentena la cola de la serie contra el baseline pre-salto — lectura estricta de G3 "ruidoso"; el flujo de reparación humana (re-insertar filas cuarentenadas tras revisión) es candidato natural a 2b.

### D6 — Cuarentena G3: reglas puras, persistencia ruidosa

`quarantine-rules.ts`: funciones puras `(canonical) → RuleViolation | null` — años contiguos, revenue/ebitda de magnitud plausible, salto >10x interanual sospechoso, campos críticos presentes. La ingesta valida ANTES de persistir; violación → fila en `ingestionQuarantine` (source, payload completo, ruleViolated) y el dato NO entra en las tablas buenas; la respuesta del endpoint reporta el conteo cuarentenado. Zod NO se añade como dependencia: las reglas de dominio son código testeable normal y la validación estructural del wire la hace el mapper tipado (decisión YAGNI; si 2b la necesita, se re-evalúa).

### D7 — Flujo REST según HR-FLOWS-001

`IngestTickerHandler` (composite, en `ingestion/application/`) + controller REST fino en `@api/gap-finder/ingestion/controllers/` → `POST /api/gap-finder/ingestion/ingest` con `@Auth('gapFinder.ingestion.create')`, body `{ ticker, force?, peerOverrides? }`, respuesta 200 síncrona con resumen (la ejecución asíncrona con `study_run` llega en Fase 5 — la ingesta de un ticker+4 peers cabe en un request; si el tiempo lo desmiente, el contrato ya devuelve resumen y se convierte en 202 sin romper firma). Permisos nuevos vía seed del BC (mismo mecanismo de Fase 1; asignación rol↔permiso manual, convención del proyecto).

### D8 — Registro en el módulo generado (HR-CODEGEN-001)

Todas las piezas hand-written se registran en `gap-finder.module.ts` generado con el bloque-comentario "MANUALLY MAINTAINED — re-apply after regen" listándolas (patrón literal de `sap-integration.module.ts`): HttpModule, adapter FMP + su provider de puerto (factory `useExisting`), IngestionService, IdentityResolver, IngestTickerHandler, controller. Seed de FMP en `sourceRegistry` (code `fmp`, capabilities, isActive true, health UNKNOWN).

### D9 — Test strategy (TDD MANDATORIO — código 100% hand-written)

Runner scoped: `cd backend && npx jest --testPathPatterns=gap-finder` (OJO: `pnpm --filter aurora-back test -- --testPathPattern=X` NO funciona — pnpm inyecta el `--` literal a Jest, y Jest 30 renombró la flag a `--testPathPatterns` en plural; `pnpm --filter aurora-back test --testPathPatterns=X` también vale). Red→green→refactor por pieza:

- **Mappers FMP**: fixture JSON → modelo canónico (los tests más valiosos: forma real del wire).
- **FmpHttpClient**: mock HttpService — backoff ante 429 (fake timers), errores tipados por status, key ausente ⇒ inerte.
- **Quarantine rules**: tabla de casos válido/violación por regla.
- **IdentityResolver / IngestionService**: repos mockeados — G1 (crea vs reutiliza company), caché (skip/force), vintage append (nunca update), degradación por peer, cuarentena desvía y no persiste.
- **Handler/controller**: handler directo con service mockeado (limitación Jest+@Auth conocida: el controller se cubre por review + smoke e2e).
- **Smoke e2e** (`backend/test/acceptance/gap-finder/`): endpoint sin token 401, con token sin permiso 403 (el CRUD generado de Fase 1 ya probó la cadena; aquí se repite para el permiso nuevo).

## Risks / Trade-offs

- [FMP puede cambiar el shape del wire] → los mappers son la única frontera que lo conoce; fixtures versionadas hacen el breakage visible en CI, y errores de mapper → cuarentena, no crash.
- [Ingesta síncrona puede exceder timeouts con muchos peers] → unidad atómica por empresa + caché hacen el reintento barato; contrato de respuesta ya es resumen (migrable a 202/`study_run` en Fase 5 sin romper firma). Límite de peers por request documentado en el contrato.
- [Sin transacción global] → decisión consciente (D5): empresas completas o nada por empresa; el pipeline de n8n (Fase 5) reintenta por diseño.
- [`healthcheck()` en contrato pero sin runtime] → riesgo de contrato muerto tipo `displayFields`; mitigación: el seed marca health UNKNOWN y el spec de 2b (FR-36) lo cablea — anotado como deuda explícita, no promesa silenciosa.
- [Primer precedente de fixtures HTTP] → carpeta `__fixtures__` documentada en el README del adaptador; captura reproducible (script curl documentado, key por env, nunca commiteada).
- [Rate limit de FMP en desarrollo manual] → la caché de 7 días protege; `force` es explícito.

## Migration Plan

Sin cambios de esquema. Despliegue: merge → boot registra las piezas nuevas y siembra permisos `gapFinder.ingestion.*` + fila `fmp` en sourceRegistry → `FMP_API_KEY` en el env del entorno (sin key: adaptador inerte, endpoint responde 503 SourceDown — degradación documentada). Rollback: revertir commit; sin residuo (las tablas son de Fase 1).

## Open Questions

- ¿`key-metrics`/`ratios` de FMP traen todos los derivados que el YAML de `annualFinancial` modela (roic, roe, márgenes) o algunos se calculan? → se resuelve con la primera fixture real; si falta alguno, se calcula en el mapper (fórmulas §1 del spec funcional, puras y testeables).
- Ticker de referencia para fixtures (¿AAPL — estable y completo — o uno del dominio del piloto como ONDS del PRD?) → decidir al capturar; irrelevante para el diseño.
