# Tasks — add-production-planning-bc

> Tier **Complex**: TDD ACTIVO para todo el código hand-written (handlers custom, gateway, ports, pipes/directiva/servicios frontend con lógica). Runner backend `pnpm --filter aurora-back test` (scoped al BC / fichero); runner frontend `pnpm --filter aurora-front build`. Exentos de TDD: ficheros `@aurora-catalyst-generated` y constantes sin lógica (IDs de proceso, enum de key-value) — D4/D5.
> Verificación final en contexto FRESCO: `/security-review` (superficie de seguridad tocada: JWT del socket, `OAUTH_PUBLIC_KEY_PATH`, transporte nuevo) ANTES de `judgment-day` (dual review, tier Complex) — D10.
> Business rules: import verbatim del catálogo legacy (identificadores preservados), sin `/business-rules:promote` — D9.

## 1. Conciliación de esquemas

- [x] 1.1 Restaurar en `blueprint/production-planning/production-order-position-event.aurora.yaml`: campos `accountId` (many-to-one a `IamAccount`) e `issueTypeId` (many-to-one a `issue-type`, con su doc de negocio), y la sección `additionalApis` (`finish-production` mutation, `get-events-by-account` query), conservando formato catalyst (D1)
- [x] 1.2 Restaurar en `blueprint/production-planning/production-order-position.aurora.yaml`: campo `events` (one-to-many a `production-order-position-event`), `additionalApis` `get-processes` (query) y `close` (mutation) manteniendo `get-operator-accounts`, y la nota de dominio del snapshot jsonb `equipments` (D1)
- [x] 1.3 Restaurar en `blueprint/production-planning/production-order-header.aurora.yaml`: campo `totalProcessedWeight` (int) y `createBatch` en `excludedOperations` (D1)
- [x] 1.4 Corregir la descripción de `duration`/`totalDuration` a SEGUNDOS en los 3 YAML (header, position, event), sin tocar tipo ni comportamiento (D2)
- [x] 1.5 Validar los 10 YAML editados contra el JSON schema de aurora (skill `catalyst-schema`); limpiar tokens vestigiales que ni el schema ni el CLI conocen

## 2. Generación backend (CRUD)

- [x] 2.1 Generar con `catalyst generate` los aggregates en orden de dependencia: `production-center`, `room`, `product`, `process`, `issue-type` → `equipment` → `equipment-format` → `production-order-header` → `production-order-position` (+ pivot `account-production-order-position`) → `production-order-position-event` (skill `catalyst-cli`, D3)
- [x] 2.2 Auditar el seed emitido de cada módulo antes de ejecutarlo (permisos, `roleIds: []`, identidad `row_id`, `.default('0')` en columnas numeric) (D3)
- [x] 2.3 Verificar la materialización de la relación cross-BC `accountId`/pivot `account-production-order-position` hacia `iam` en los field-schemas (baseline del generador; escalar solo una violación NUEVA de HR-BRIDGES-001 en código hand-written) (D5)
- [x] 2.4 Verificar que los scaffolds de las 5 `additionalApis` restauradas existen, compilan y quedan guardados por permiso
- [x] 2.5 Confirmar que NO se genera `equipment-production-order-position` (código muerto, exclusión explícita)
- [x] 2.6 Registrar el BC en `@config/drizzle/aurora-drizzle-schema.ts`; generar/aplicar la migración drizzle; build backend en verde

## 3. Backend custom (lógica + ports cross-BC)

- [x] 3.1 [TDD] Port de `iam` en `@bridges/iam/` (consulta de `IamAccount` por rol) + adapter en app; reutilizar los ports existentes de `@bridges/tools/key-value/` para el config del key-value (HR-BRIDGES-001, D5)
- [x] 3.2 Portar constantes sin lógica: `shared/process.ts` (IDs fijos de proceso, `INITIAL_WEIGHING_PROCESS_ID`, `PRIMARY_CONDITIONING_PROCESS_ID`) y el enum de key-value `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` (exentos de TDD, D5)
- [x] 3.3 [TDD] Implementar el handler `provision` de `production-order-header` (BR-PROD-HEADER-008: reapertura → `IN_PROGRESS`; si no → `PROVISIONED`; no tocar fechas) como `updateById` Drizzle (D4)
- [x] 3.4 [TDD] Implementar el handler `finish-production` de `production-order-position-event`: validación BR-PROD-EVENT-001, resolución server-side de position/process, `duration` en segundos, gotcha de timezone (`endAt` sin `Z`), acumulación de pesos position+header con cascada, TODO de no-atomicidad DOCUMENTADO (D4)
- [x] 3.5 [TDD] Implementar el handler `close` de `production-order-position` (`ON_HOLD→DONE`+`endDate`, guard estricto, cascada a header BR-PROD-POSITION-005/BR-PROD-HEADER-005) (D4)
- [x] 3.6 [TDD] Implementar el handler `get-processes` de `production-order-position` (BR-PROD-POSITION-006: procesos disponibles según eventos/equipos del snapshot jsonb; tipo del snapshot vía `@api/graphql` + narrowing, sin doble cast, HR-ACL-001) (D4)
- [x] 3.7 [TDD] Implementar el handler `get-operator-accounts` de `production-order-position` (lee key-value vía `@bridges/tools/key-value`, filtra `IamAccount` por rol vía `@bridges/iam`, `[]` si no configurado) (D5)
- [x] 3.8 [TDD] Implementar el controller `get-events-by-account` de `production-order-position-event` (`@CurrentAccount()` + constraint de cuenta, delega en el handler estándar) (D4)
- [x] 3.9 [TDD] e2e en `backend/test/acceptance/production-planning/` replicando el patrón legacy (guard `BadRequestException→400`), con `dPermissions.all` para endpoints `@Auth` (skill `catalyst-backend-testing`); tests scoped en verde
- [x] 3.10 [TDD] Cascada de arranque de producción en el handler `create` de `production-order-position-event`: position y header a `IN_PROGRESS` incondicional, `startDate` sellado solo si era null (BR-PROD-HEADER-001, BR-PROD-POSITION-003) + emit manual `position.updated` para el live-push (D7). Regla detectada tras el explore: vivía en ficheros legacy `@aurora-generated` personalizados a mano
- [x] 3.11 [TDD] Cascada de revert en el handler `delete` de `production-order-position-event`: guard solo-`IN_PROGRESS` (400), último evento → position a `PENDING` + `startDate=null`; sin hermanas fuera de `PENDING` → header a `PENDING` + `startDate=null` (BR-PROD-HEADER-002, BR-PROD-POSITION-004) + emit manual `position.updated` (D7)
- [x] 3.12 [TDD] Guards CANCELLED + cascadas de header en los handlers `create`/`delete` de `production-order-position`: crear sobre header `CANCELLED` → 400, crear fuerza `status=PENDING`, crear sobre `DONE` reabre el header (`PENDING`+`endDate=null`, histórico preservado) (BR-PROD-HEADER-006); borrar sobre `CANCELLED` → 400, borrar reevalúa el header con la matriz determinista de 6 casos (BR-PROD-HEADER-007)

## 4. Gateway WebSocket + push en vivo

- [x] 4.1 Instalar `@nestjs/websockets` + `@nestjs/platform-socket.io` (backend); verificar que el build no rompe (D6)
- [x] 4.2 Inspeccionar `@aurora/modules/authentication` para un verificador JWT RS256 reutilizable; si no existe, crear un port en `@aurora` + adapter en app (HR-PORTS-001, respetando HR-MODGRAPH-001) (D6)
- [x] 4.3 [TDD] Implementar el gateway `production-dashboard` (namespace `/production-dashboard`, auth JWT en `handleConnection`, room `account:<id>`, emisión `positions:initial`), estructurado con convención Catalyst y registrado por barrel-and-spread en `production-planning.module.ts` (HR-FLOWS-001, D6); CORS restringido al origen de la app (D6)
- [x] 4.4 [TDD] Cablear el push real: suscriptor a los eventos de dominio `created`/`updated` de `production-order-position` → `notifyPositionChange(accountIds)` → `positions:refresh`, sin acoplar el dominio al gateway (D7)

## 5. Generación frontend (CRUD)

- [x] 5.1 Generar los módulos frontend list+detail de los aggregates + pivot con `catalyst generate`; resolver schema-first cualquier gap (iconos lucide, `displayField`, `search-select` si el target no tiene `name`) (D3)
- [x] 5.2 Curar la navegación del BC (grupo colapsable: dashboard, planner, headers, events + submenú `master`; `production-order-position` y `equipment-format` con ruta pero sin entrada de menú; ids únicos, gateado por permiso)
- [x] 5.3 i18n: importar los JSON en/es del legacy adaptando a scopes Transloco; completar claves `No<EntityPlural>Found` y las de columnas de relación FK que el generador no siembra
- [x] 5.4 Build frontend en verde (distinguir el warning preexistente de presupuesto del bundle inicial de una regresión real)

## 6. Frontend de operario (Spartan, hand-written)

- [x] 6.1 [TDD] Pipes de dominio (`grams-to-kg`, `kilos-per-hour` con guarda ÷0, `seconds-to-hms`, `get-color-status`, `get-color-type-stop`) y directiva `kilograms-input` (guarda gramos, muestra kg, redondea al gramo) (D8)
- [x] 6.2 [TDD] Servicio socket cliente (`socket.io-client`, namespace `/production-dashboard`, auth por token, reconexión, `positions:initial`/`positions:refresh`); instalar `socket.io-client` en frontend (D6, D8)
- [x] 6.3 Re-implementar `planner` en Spartan/Tailwind: pool de operarios buscable + grid de positions filtrable (texto + centro), drag-and-drop CDK (3 casos → `create`/`deleteById` del pivot), progreso por position (D8)
- [x] 6.4 Re-implementar `production-dashboard` en Spartan: drawers (lista de lotes / detalle lote / detalle-alta evento), constraint de eventos vivos + 72h, carga por socket (D8)
- [x] 6.5 [TDD] `event-list` con contador en vivo (único timer compartido, `MM:SS`/`HH:MM:SS`, orden vivos DESC startAt → terminados DESC endAt) (D8)
- [x] 6.6 Formulario de evento glove-friendly (selección encadenada proceso→sala→equipo, equipo visible solo con match del snapshot, auto-select único) (D8)
- [x] 6.7 [TDD] Diálogos compartidos: `finish-event-flow` (orquesta peso→motivo→`finish-production`, cancela silenciosa), `finish-event-dialog` (4 motivos, `ISSUE` exige issueType/observaciones BR-PROD-EVENT-001), `weight-input-dialog` (directiva de kg) (D8)

## 7. Seeds y catálogo de reglas

- [x] 7.1 Portar/verificar el seed del BC: bounded context `ProductionPlanning` (UUID fijo), 11 `process` con IDs fijos (consumidos por `shared/process.ts`), ~60 permisos (incluidos accesos especiales), key-value `PRODUCTION_PLANNING_OPERATOR_ROLE_ID` con `value: null`; ejecutar en local y verificar idempotencia (D3) — seed portado y build verde; la ejecución local + idempotencia se verifica en el smoke 8.1 (requiere app arrancada)
- [x] 7.2 Importar verbatim los 3 ficheros `blueprint/production-planning/business-rules/*.md` (15 reglas `BR-PROD-*`, identificadores preservados, `paths:` adaptados a catalyst); ajustar `### Implementa` al código portado (D9)
- [x] 7.3 Autorar `blueprint/production-planning/CONTEXT.md` (sintetizado de dominio + reglas, patrón BPP; no existe en legacy) (D9)
- [x] 7.4 Regenerar el índice (`pnpm br:generate`) y validar (`pnpm br:validate`); confirmar las 15 reglas en `byId`

## 8. Verificación (contexto fresco)

- [ ] 8.1 Smoke manual: listados de los módulos + planner (drag-and-drop asigna/desasigna) + dashboard (snapshot inicial y refresh en vivo) sin claves i18n crudas ni errores de consola/red; con un usuario con permisos asignados (panel IAM)
- [x] 8.2 `/security-review` en contexto FRESCO sobre el diff (JWT del socket, `OAUTH_PUBLIC_KEY_PATH`, CORS, transporte nuevo, cross-BC auth); corregir hallazgos confirmados ANTES de 8.3 (D10) — ejecutado 2026-07-13: 0 hallazgos ≥0.7 (gateway, endpoints, cascadas, adapter, seeds y socket front verificados)
- [x] 8.3 `judgment-day` (dual review, tier Complex) en contexto fresco sobre el diff completo, juzgando la CALIDAD de los tests TDD (¿fallan si rompo la lógica que cubren?); corregir hallazgos confirmados (D10) — ronda 1: 3 CRITICAL confirmados (guard PENDING en provision, contrato positions:refresh, accountId server-side en create-event) corregidos con TDD; ronda 2: APPROVED, solo INFO teóricos (try/catch por cuenta en fan-out del gateway, orden emit-vs-header-update, payload array del bulk-create en subscriber, handlerMeta en provision)
