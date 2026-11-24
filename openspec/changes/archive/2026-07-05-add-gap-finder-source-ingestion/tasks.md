# Tasks: add-gap-finder-source-ingestion

Todo el código de este change es hand-written → **TDD MANDATORIO** (red→green→refactor, `superpowers:test-driven-development`). Runner: `pnpm --filter aurora-back test -- --testPathPattern=gap-finder` (scoped). Cada bloque de implementación lleva su tarea de test ANTES.

## 1. Dominio de fuentes: modelos, errores y puertos

- [x] 1.1 Tests (red): modelos canónicos — construcción de `CanonicalAnnualFinancials`/`CanonicalEstimateVintage`/`AssetProfile`/`AssetId` y de los 3 errores tipados (`SourceRateLimitedError`, `SourceNotFoundError`, `SourceDownError`) con sus discriminantes
- [x] 1.2 Implementar `sources/domain/` (models + errors) hasta verde
- [x] 1.3 Definir los puertos + Symbol tokens en `sources/infrastructure/ports/` (`SourceAdapter` base con id/capabilities/healthcheck; `FundamentalsProvider` con `asOf?`; `EstimatesProvider`; `PeersProvider`; `ProfileProvider`) — sin lógica, contrato puro (spec gap-finder-source-ports; §4.3 del PRD como referencia semántica)

## 2. Fixtures FMP (prerequisito del TDD del adaptador)

- [x] 2.1 Capturar fixtures JSON reales de FMP para el ticker de referencia: `income-statement`, `balance-sheet-statement`, `cash-flow-statement` (annual, limit 10), `analyst-estimates`, `stock-peers`, `profile`, `key-metrics`/`ratios` → `adapters/fmp/__fixtures__/` (key-scrubbed). Documentar el procedimiento de captura en `adapters/fmp/README.md` (curl + env). — **SINTÉTICAS**: el sandbox denegó el acceso a `backend/.env`; no se pudo confirmar `FMP_API_KEY`. Siguiendo la instrucción explícita de no bloquear el encargo, se generaron fixtures sintéticas con la forma documentada de FMP (10 años, AAPL), marcadas como tales en el README con procedimiento de re-captura
- [x] 2.2 Crear las fixtures corruptas sintéticas (1 por regla de cuarentena: salto >10x, año no contiguo, campo crítico ausente, magnitud implausible)

## 3. Adaptador FMP

- [x] 3.1 Tests (red): mappers puros endpoint→canónico sobre las fixtures (10 años mergeados de los 3 statements con filingDate; vintage con estimateDate; peers; profile con cik/isin); métricas derivadas calculadas cuando el wire no las trae (fórmulas spec funcional §1)
- [x] 3.2 Implementar `adapters/fmp/mappers/` hasta verde
- [x] 3.3 Tests (red): `FmpHttpClient` con HttpService mockeado — backoff exponencial ante 429 (fake timers, máx 3), timeout, mapeo tipado de fallos (429→RateLimited, 404→NotFound, red/5xx→SourceDown), FMP_API_KEY ausente ⇒ inerte sin crash de boot
- [x] 3.4 Implementar `FmpHttpClient` hasta verde
- [x] 3.5 Tests (red): `FmpAdapter` implementa los 4 puertos componiendo client+mappers; `asOf` filtra por filingDate (test específico FR-31)
- [x] 3.6 Implementar `FmpAdapter` + factory providers de los tokens hasta verde

## 4. Cuarentena e identidad

- [x] 4.1 Tests (red): `quarantine-rules` — tabla de casos válido/violación por regla (años contiguos, magnitudes, saltos >10x, campos críticos)
- [x] 4.2 Implementar `ingestion/application/quarantine-rules.ts` hasta verde
- [x] 4.3 Tests (red): `IdentityResolver` con repos mockeados — company existente por ticker se reutiliza; inexistente se crea desde profile con cik/isin/fiscalYearEnd/reportingCurrency (G1)
- [x] 4.4 Implementar `IdentityResolver` hasta verde

## 5. Servicio de ingesta y flujo REST

- [x] 5.1 Tests (red): `IngestionService` con providers y repos mockeados — flujo completo target+peers; caché 7d (skip/force); vintage SIEMPRE insert nuevo; violación → cuarentena y el dato limpio persiste; peer caído → degradado y continúa; resumen correcto (ingested/cached/quarantined/degraded)
- [x] 5.2 Implementar `IngestionService` hasta verde
- [x] 5.3 Tests (red): `IngestTickerHandler` (composite) con service mockeado — validación de payload, delegación, forma de respuesta
- [x] 5.4 Implementar handler + controller REST fino (`@Auth('gapFinder.ingestion.create')`) — el controller se cubre por review + e2e (limitación Jest+@Auth conocida)
- [x] 5.5 Registro en `gap-finder.module.ts` generado con bloque "MANUALLY MAINTAINED" (HttpModule, adapter+providers, servicios, handler, controller — patrón sap-integration) + permisos `gapFinder.ingestion.*` en el seed + fila `fmp` en sourceRegistry (seeder boot-time find-or-create `FmpSourceRegistrySeeder`: sourceRegistry es dato local del BC sin op upsert generada; fila existente NUNCA se pisa)
- [x] 5.6 e2e smoke (`backend/test/acceptance/gap-finder/ingestion.e2e-spec.ts`): sin token 401; con token sin permiso 403 (HTTP 401 con body.statusCode 403 — mapping documentado del proyecto)

## 6. Verificación integral

- [x] 6.1 `pnpm --filter aurora-back build` + suite completa del BC en verde; suite pasa OFFLINE (sin red) — 18 suites unit (74 tests) + 1 suite e2e (2 tests), build exit 0
- [x] 6.2 Smoke manual end-to-end con FMP_API_KEY real: ingestar el ticker de referencia → verificar contra BD las filas de company/annualFinancial (con filingDate)/analystEstimate/peerGroup; segundo run sin force → cached; verificar que el resumen refleja la realidad — **Evidencia (2026-07-05)**: fixtures re-capturadas de la API **stable** (los endpoints legacy /api/v3-v4 devuelven 403 para suscripciones post-2025-08-31; mappers/adapter migrados en rojo→verde); 2 fixes reales de precisión decimal (@ApplySchema rechaza ratios float completos → redondeo a escala de schema en mappers); smoke: AAPL + 9 peers → 10 companies (AAPL con cik 0000320193/isin US0378331005), 10 filas annualFinancial con filingDate+source=fmp por company (NXT 8 — histórico corto real; TBCH 0 — degradado por datos incompletos en FMP), vintages append-only (peers 20 filas por doble run), 8 peer_group FMP_STOCK_PEERS, 0 cuarentenas con datos reales; segundo POST sin force → 9 cached (cero llamadas FMP; TBCH refetch por diseño, nunca cacheado) en 1,3s. Filas dejadas en BD como evidencia. SQL de permisos: INSERT iam_permission_role (2 pivots al rol Production Planning Operator) + UPDATE d_permissions jsonb (claves 'all' y rol) de operador@fabrica1.com
- [x] 6.3 Actualizar `blueprint/gap-finder/CONTEXT.md` (estado Fase 2a) y anotar en el README del adaptador la deuda explícita: healthcheck en contrato sin runtime hasta 2b (FR-36)

## 7. Gates (contexto fresco, NO el implementador)

- [x] 7.1 `/security-review` sobre el diff (superficie: endpoint nuevo + secreto FMP_API_KEY + llamadas salientes) — ANTES del gate de tier; fixes confirmados aplicados — ✅ LIMPIO: 7 superficies trazadas (URL saliente, fuga de key en errores/fixtures, cadena auth 401/403, XSS via cuarentena, mass assignment, runner de migraciones, seeder) sin hallazgos HIGH/MEDIUM; nota de calidad trasladada al judgment-day: DTO sin class-validator
- [x] 7.2 `judgment-day` sobre el diff completo (tier Complex) — ✅ APPROVED tras 3 rondas: R1 cero CRITICAL + 7 warnings reales/verificables (dedup cuarentena, año post-hueco, validación payload, timing backoff sin pinear, isFresh ocultando parciales, guardas roic/roe, caché de peers) → 8 fixes F1-F8 (con desviación justificada: validación en composite handler, no class-validator — el repo no tiene ValidationPipe); R2 confirmó F1-F8 y destapó 3 reales (refetch perpetuo sin analistas, null→500, adds ignorados con caché) → fixes G1-G4 con reorden estructural reads-then-writes que eliminó el gate de vintages y restauró la garantía D5 por construcción; R3 limpia — solo 4 INFO documentados en D5 (alcance del claim, write-failure residual, coste cached+add, cascada hipergrowth→2b). Ambos jueces re-ejecutaron la suite en cada ronda: 94/94 unit + 2/2 e2e finales

## 8. Post-archive

- [ ] 8.1 Tras `/opsx:archive`, `/business-rules:promote` para las 3 reglas nuevas declaradas (ingestion-quarantine, company/G1, annual-financial/idempotencia+caché)
