# Tasks: add-gap-finder-engine

Todo hand-written → **TDD MANDATORIO** (red→green→refactor). Runner scoped: `cd backend && npx jest --testPathPatterns=gap-finder` (la forma pnpm con `--` no funciona con Jest 30). Golden values calculados A MANO en los tests — nunca recomputar la fórmula de la implementación (lección del gate de 2a).

## 1. Modelos y parámetros del motor

- [x] 1.1 Tests (red): `engine-parameters` — la unidad exporta ENGINE_VERSION y todos los parámetros (pesos que suman 1, umbrales, k, regla de deuda, constantes DCF); tipos de `EngineInput`/`EngineResult`/`GapBreakdown` construibles
- [x] 1.2 Implementar `engine/domain/engine-parameters.ts` + `engine/domain/models/` hasta verde (cero imports de NestJS/BD en todo `engine/domain/` — pin estructural en test si es barato)

## 2. Calculators del baremo (§4)

- [x] 2.1 Tests (red): gaps por múltiplo vs mediana (mediana con pares e impares, a mano); ajuste por crecimiento con k conocido; penalización por deuda en su umbral exacto; redistribución de pesos con 1 y 2 múltiplos no computables; NOT_RATED con < 2; los 5 cubos en los bordes EXACTOS ±0.10/±0.30; CAGR 10/5/3 con ventanas incompletas
- [x] 2.2 Implementar `calculators/baremo.ts` (y helpers de estadística: mediana, CAGR) hasta verde

## 3. Rango justo y DCF inverso (§5)

- [x] 3.1 Tests (red): bear/base/bull con valores a mano (bull gated por calidad: con y sin ROIC/CAGR sobre mediana); sin estimates → rango null con razón y score intacto; DCF inverso: bisección converge a una solución conocida a mano, tolerancia/iteraciones fijadas por el test, plausibilidad en sus 3 niveles
- [x] 3.2 Implementar `calculators/fair-value.ts` + `calculators/inverse-dcf.ts` hasta verde

## 4. Cuota, deuda relativa, track record, delta

- [x] 4.1 Tests (red): cuota 5y con composición variable por año (peer sin dato un año); serie ND/EBITDA vs mediana; track record con vintages cumplidos (desviación y sesgo a mano) y con < 2 evaluables → insufficientData + haircut 0; delta con cada causa aislada (solo precio / solo fundamentales / hash distinto → comparabilidad rota) y primer estudio → null con razón
- [x] 4.2 Implementar `calculators/market-share.ts`, `relative-debt.ts`, `estimates-track-record.ts`, `study-delta.ts` hasta verde

## 5. Golden datasets (candado de regresión del DoD)

- [x] 5.1 Construir las 3 fixtures de `EngineInput` congeladas: (a) large-cap completa desde los datos reales de AAPL en BD dev (exportar y congelar), (b) sintética sin beneficios (EBITDA/net income negativos → redistribución), (c) sintética micro-cap sin estimates (rango null) — con su `EngineResult` esperado calculado y revisado
- [x] 5.2 Tests golden: cada fixture → resultado EXACTO; documentar en el README del engine que cambiar fórmula o parámetro exige regenerar el golden Y bump de ENGINE_VERSION en el mismo commit

## 6. Assembler (la semántica asOfDate)

- [x] 6.1 Tests (red): ensamblado completo con repos/provider mockeados; filtro `filingDate ≤ asOfDate` con filings a ambos lados (DoD literal); exclusión + conteo de filingDate null en modo asOf; vintages por estimateDate; asOfDate sin marketSnapshot → rechazo; sin asOfDate → snapshot del ProfileProvider; peerGroupHash estable ante orden e sensible a composición
- [x] 6.2 Implementar `application/engine-input.assembler.ts` hasta verde

## 7. Flow: composite handler + persistencia + REST

- [x] 7.1 Tests (red): `ComputeStudyHandler` con assembler/calculators/handlers-CRUD mockeados — validación del payload (patrón assertValidInput de 2a, incluido el null-guard aprendido); live compute persiste study nuevo (NUNCA update — BR-GAPFINDER-004) con engineVersion y fullReport cuantitativo + market_share; asOfDate NO persiste; NOT_RATED → 422 sin persistir; company inexistente → 404 accionable; referencias absolutas null + flag
- [x] 7.2 Implementar handler + controller REST fino (`@Auth('gapFinder.engine.create')`) hasta verde
- [x] 7.3 Registro en `gap-finder.module.ts` (bloque MANUALLY MAINTAINED, patrón del BC) + permisos `gapFinder.engine.access/create` en el seed
- [x] 7.4 e2e smoke (`backend/test/acceptance/gap-finder/engine.e2e-spec.ts`): sin token 401; con token sin permiso 403

## 8. Verificación integral

- [x] 8.1 Build + suite completa del BC en verde, offline
- [x] 8.2 Smoke manual end-to-end sobre los datos reales: `POST /engine/compute {ticker: AAPL}` → study persistido con veredicto y fullReport consultable por el CRUD de Fase 1; market_share poblada con su hash; segundo compute → segundo study (snapshots acumulan, delta poblado con atribución); compute con asOfDate + marketSnapshot manual → resultado sin study nuevo. Verificar contra BD y documentar evidencia
- [x] 8.3 Actualizar `blueprint/gap-finder/CONTEXT.md` (estado Fase 3) y README del engine (parámetros, versionado, procedimiento del golden)

## 9. Gates (contexto fresco, NO el implementador)

- [x] 9.1 `/security-review` sobre el diff (superficie: endpoint nuevo) — fixes confirmados antes del gate de tier
- [x] 9.2 `judgment-day` (tier Complex). Foco sugerido: fidelidad fórmulas↔spec §4-§7 (verificación matemática independiente de los golden values), bordes de la redistribución y NOT_RATED, semántica asOfDate sin fugas del presente, calidad de tests (golden a mano, cero tautológicos), inmutabilidad del study

## 10. Post-archive

- [ ] 10.1 Tras `/opsx:archive`, `/business-rules:promote` para las 3 reglas nuevas (determinismo/engineVersion, comparabilidad por peerGroupHash, sentimiento ortogonal)
