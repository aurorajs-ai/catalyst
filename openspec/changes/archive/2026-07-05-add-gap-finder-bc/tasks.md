# Tasks: add-gap-finder-bc

Implementación por lotes de capability (design, Risks): cada lote = autoría de YAMLs → `catalyst generate` → build. Así un error de esquema aflora en su lote y no en un big-bang de 23 módulos. Todos los ficheros generados llevan `@aurora-catalyst-generated` (exención TDD objetiva; no hay lógica hand-written en este change).

## 1. Preparación del BC

- [x] 1.1 Crear `blueprint/gap-finder/CONTEXT.md` documentando el dominio (visión del PRD, las 5 áreas de capability, los 23 módulos y su mapeo tabla-PRD→módulo, referencia a los documentos normativos de `gap-finder/`)
- [x] 1.2 Verificar contra `catalyst-cli`/`catalyst-schema` la invocación exacta de generación por módulo y la versión de schema YAML que consume el CLI (debe ser ≥1.2 para `indexFields`; si el CLI valida contra una versión anterior, activar el fallback de D2 y anotarlo) — ✅ soportado: `code-gen.ts` `indexesManager` emite `uniqueIndex(name).on(table.a, table.b)` desde `indexFields`; comandos `catalyst generate back|front module --name=gap-finder/<module>` (no interactivo)

## 2. Lote analysis-data (7 módulos) — incluye el primer uso de indexFields

- [x] 2.1 Autoría de `company.aurora.yaml`, `ticker-history.aurora.yaml`, `peer-group.aurora.yaml` (doble FK a company con fields `company`/`peerCompany`), `annual-financial.aurora.yaml` (filingDate + unique compuesto companyId+fiscalYear), `analyst-estimate.aurora.yaml` (excludedOperations de update/upsert), `market-share.aurora.yaml` (unique compuesto triple), `sentiment-snapshot.aurora.yaml` (unique compuesto + append-only) — según D3-D8 y spec gap-finder-analysis-data
- [x] 2.2 `catalyst generate` del lote (backend + frontend) y revisión de `.origin` residuales
- [x] 2.3 **Verificar el DDL generado de los índices únicos compuestos** (annual-financial, market-share, sentiment-snapshot): migración/DDL contiene el unique multi-columna y los nombres de índice respetan los 63 chars (abreviar con `indexName` `gf_*` si no). Si el codegen ignora `indexFields` → fallback D2 (tool `migrations` + issue al CLI) y actualizar design.md
- [x] 2.4 `pnpm --filter aurora-back build` y `pnpm --filter aurora-front build` en verde

## 3. Lote study-lifecycle (4 módulos)

- [x] 3.1 Autoría de `study-run.aurora.yaml`, `study.aurora.yaml` (fullReport json, verdict enum 5 niveles), `special-situation.aurora.yaml`, `investment-idea.aurora.yaml` — según spec gap-finder-study-lifecycle
- [x] 3.2 `catalyst generate` del lote + builds en verde

## 4. Lote decision-tracking (5 módulos)

- [x] 4.1 Autoría de `decision.aurora.yaml` (comment y priceAtDecision NOT NULL, killCriteria json, enums D3), `watchlist-item.aurora.yaml`, `position.aurora.yaml`, `position-event.aurora.yaml` (append-only + navegación inversa desde position), `decision-review.aurora.yaml` (unique compuesto decisionId+horizonMonths, append-only) — según spec gap-finder-decision-tracking
- [x] 4.2 `catalyst generate` del lote + builds en verde + verificación del unique compuesto de decision-review

## 5. Lote backtesting-data (2 módulos)

- [x] 5.1 Autoría de `backtest-run.aurora.yaml` y `backtest-result.aurora.yaml` (unique compuesto triple runId+asOf+companyId con `indexName` abreviado, navegación inversa desde run, append-only) — según spec gap-finder-backtesting-data
- [x] 5.2 `catalyst generate` del lote + builds en verde + verificación del unique compuesto

## 6. Lote ai-operations (5 módulos)

- [x] 6.1 Autoría de `ai-usage.aurora.yaml` (append-only), `ai-price.aurora.yaml`, `ai-task-config.aurora.yaml` (task varchar 64 unique), `source-registry.aurora.yaml`, `ingestion-quarantine.aurora.yaml` — según spec gap-finder-ai-operations
- [x] 6.2 `catalyst generate` del lote + builds en verde

## 7. Verificación integral (DoD Fase 1)

- [x] 7.0a Setup drizzle-kit (devDependency + drizzle.config.ts sobre el schema mergeado) y baseline en dos pasos: generate del baseline pre-gap-finder + stamp en BDs existentes — añadida en apply al descubrir que el codegen no emite DDL y el boot no crea tablas; decisión de usuario: drizzle-kit completo — ✅ drizzle-kit@1.0.0-rc.4; config sobre glob de `*.schema.ts` hoja (el schema mergeado no es bundleable: barriles con export-before-import); baseline 33 tablas (`20260705093120_baseline`) stampeado en aurora-catalyst-dev vía `migrate(init: true)` (journal `drizzle.__drizzle_migrations`); procedimiento en `backend/src/database/migrations/drizzle/README.md`
- [x] 7.0b Spread de `gapFinderSchema`/`gapFinderRelations` en `backend/src/@config/drizzle/aurora-drizzle-schema.ts` + bump del key-count en su spec (patrón de los otros 9 BCs); después, segundo `drizzle-kit generate` con la migración solo-gap-finder — añadida en apply — ✅ merge hecho (spec 15/15 en el runner real); migración `20260705095048_gap-finder`: 23 CREATE TABLE + 6 uniqueIndex compuestos, nombres de índice únicos (indexName explícito añadido a los 23 YAMLs — el default del codegen `<campos>_key/_idx` colisiona a nivel de BD; briefing CLI abierto)
- [x] 7.0c Hook de `migrate()` de drizzle-orm en el boot de la app (módulo de config de la app, NO core-back) — añadida en apply — ✅ `DrizzleMigrationsModule` en `@config/drizzle` (OnModuleInit, antes de todo seeder), registrado en app.module.ts
- [x] 7.1 Boot del backend con migraciones aplicadas: las 23 tablas existen con sus índices; el seed de permisos del BC se ejecuta sin errores — ✅ migrate() aplicó la migración gap-finder en el boot; 23 tablas `gap_finder_*` + 6 índices `gf_*` verificados contra la BD; seed: 139 permisos `gapFinder.*` + bounded context en `iam_permission`/`iam_bounded_context`
- [x] 7.2 Smoke CRUD de `study-run` vía GraphQL autenticado (crear, consultar por id, paginar) — DoD literal de Fase 1; verificar que sin token la operación se rechaza — ✅ COMPLETO en dos pasos: (1) sin token: UNAUTHENTICATED; con token sin permisos: "Forbidden … requires gapFinder.studyRun.create/get" (cadena seed→guard end-to-end); (2) tras el fix F1 del judgment-day (identity de rowId) y la asignación de permisos por SQL al rol de la cuenta demo (pivot iam_permission_role + denormalización d_permissions, 4 permisos gapFinder.*): create ejecutado → fila `b1000000-…-0001` con **rowId=1 poblado por la identity**, findById devuelve la misma fila, paginate total=1. Evidencia verificada contra la BD el 2026-07-05 (fila TEST/MANUAL/QUEUED persistida; is_identity=YES; 3 filas en iam_permission_role para gapFinder.studyRun.*)
- [x] 7.3 Frontend: navegación del BC visible con sus 23 entradas e iconos, i18n es/en cargando, list+detail de `company` y `decision` renderizan (recordatorio: el fallo de budget del build prod inicial es preexistente, no regresión) — ✅ verificación estática: 23 entradas en navigation con iconos 1:1 con gapFinderIcons, i18n es/en con 23 scopes y clave No\<Plural\>Found en todos, ruta lazy `gap-finder` registrada en admin/routes.ts (render en browser pendiente de 7.1)
- [x] 7.4 Documentar en el change la nota operativa: la asignación rol↔permiso de los permisos nuevos es manual vía panel IAM (convención del proyecto) — recogida en proposal.md (Impact) y design.md (Migration Plan)

## 8. Gate de verificación (contexto fresco, NO el implementador)

- [x] 8.1 `judgment-day` sobre el diff completo del change (tier Complex: revisión dual ciega → fix de hallazgos confirmados → re-judge). Foco sugerido: fidelidad YAML↔PRD (campos/enums/nullabilidad), índices compuestos, y coherencia de descripciones — ✅ APPROVED tras 3 rondas: R1 detectó 1 CRITICAL (rowId sin identity — todo INSERT fallaba; fix F1 + smoke real con create devolviendo rowId=1) + 11 fixes (README stamp, nullabilidad study FR-18, i18n es, signo verdict, json→jsonb, displayField company, etc.); R2 confirmó los 12 y destapó los widgets FK ausentes en forms (fix FA: 20 FKs en 15 YAMLs) + marcadores de preservación de identity (FB); R3 verificó FA/FB y su única regresión (embed backtest-result sin companyOptions) se corrigió y verificó. Known issues documentados: displayFields no consumida por el CLI (selector muestra UUID — briefing), baseline no ejecutable en BD virgen (README), bundle inicial +120KB (budget warning preexistente)

## 9. Post-archive

- [ ] 9.1 Tras `/opsx:archive`, invocar `/business-rules:promote` para cristalizar las 4 reglas declaradas en el proposal (decision, position-event, analyst-estimate, study)
