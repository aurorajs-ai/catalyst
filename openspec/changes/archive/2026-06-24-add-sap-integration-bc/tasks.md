## 1. Dependencias y configuración de cola (BullMQ + Redis)

- [x] 1.1 Añadir `bullmq` y `@nestjs/bullmq` a `backend/package.json`; verificar que Redis está disponible en el entorno de desarrollo (D8: Redis confirmado en infra)
- [x] 1.2 Crear módulo de configuración de cola BullMQ (`SapQueueModule`) con la constante `SAP_SYNC_QUEUE` y conexión Redis configurable vía variables de entorno; registrar en el módulo raíz del backend

## 2. Primitivo genérico `@aurora`: `@Handler` + `KeyedHandlerRegistry` [TDD]

- [x] 2.1 **[TEST — FAILING]** Escribir el test unitario de `KeyedHandlerRegistry`: escenario de descubrimiento (provider decorado con `@Handler` es encontrado por clave), fan-out (tres providers para la misma clave devuelven tres instancias), clave vacía devuelve `[]` sin lanzar error. Runner: `pnpm --filter aurora-back test --testPathPattern=keyed-handler-registry`
- [x] 2.2 **[IMPLEMENT]** Implementar el decorator `@Handler(...keys: string[])` usando `Reflect.defineMetadata` con símbolo `HANDLER_KEYS`, y la clase `KeyedHandlerRegistry<T>` con `DiscoveryService` en `onModuleInit`; exponer desde `backend/src/@aurora/modules/handler-registry/` con barrel público. Sin imports de ningún BC ni `@app` (HR-PORTS-001 COMPLY)
- [x] 2.3 **[TEST — FAILING]** Escribir el test de compilación aislada: verificar que `@Handler` y `KeyedHandlerRegistry` compilan sin importar ningún bounded context (escenario del spec `handler-registry`)
- [x] 2.4 **[IMPLEMENT]** Garantizar el escenario de compilación aislada y añadir el módulo `HandlerRegistryModule` (con `DiscoveryModule` de `@nestjs/core`) como módulo exportable; confirmar que el barrel de `@aurora` expone los nuevos primitivos

## 3. Schema `blueprint/sap-integration/*.aurora.yaml` → `catalyst generate` [CLI-generated]

- [x] 3.1 **[CLI-generated]** Crear `blueprint/sap-integration/sap-connection.aurora.yaml`: agregado `SapConnection` con campos para config de conexión (name, baseUrl, tokenUrl, clientId, type: `PUBLIC_CLOUD|ON_PREMISE`, active). Seguir el skill `catalyst-schema` para el formato YAML
- [x] 3.2 **[CLI-generated]** Crear `blueprint/sap-integration/sap-event-log.aurora.yaml`: agregado `SapEventLog` con campos `eventId` (string, unique), `type`, `time`, `source`, `payload` (json), `status` (enum: RECEIVED/PROCESSED/DEAD_LETTERED), `attempts` (int), `lastAttemptAt`, `connectionId`. El `UNIQUE(eventId)` es la clave de idempotencia (D3)
- [x] 3.3 **[CLI-generated]** Crear `blueprint/sap-integration/sap-sync-state.aurora.yaml`: agregado `SapSyncState` con campos `connectionId`, `entityType`, `lastSyncAt`, `processedCount` (int), `failedCount` (int); clave compuesta `(connectionId, entityType)` — expresada como índices individuales (schema YAML no soporta índices compuestos declarativos; añadir UNIQUE compuesto como migración manual)
- [x] 3.4 **[CLI-generated]** Ejecutar `catalyst generate` para los tres agregados en el BC `sap-integration`; verificar que backend y frontend generan correctamente y el `sap-integration.module.ts` se actualiza

## 4. Cliente SAP: `SapConnectionPort` + adaptador Public Cloud [TDD]

- [x] 4.1 **[TEST — FAILING]** Escribir el test del adaptador Public Cloud (`SapPublicCloudAdapter`): escenario token cacheado (no llama al endpoint OAuth2), token expirado dispara refresco, 401/403 lanza error normalizado, credencial ausente lanza en bootstrap. Mockear el endpoint OAuth2. Runner: `pnpm --filter aurora-back test --testPathPattern=sap-public-cloud-adapter`
- [x] 4.2 **[IMPLEMENT]** Definir el puerto `SapConnectionPort` (interfaz con `getToken(): Promise<string>` y `getBaseUrl(): string`) en `backend/src/@app/sap-integration/infrastructure/ports/`; implementar `SapPublicCloudAdapter` con caché de token (expiración basada en `expires_in`), lógica OAuth2 Client Credentials, y validación de credencial en bootstrap vía `OnModuleInit`
- [x] 4.3 Configurar la credencial SAP (client_id + client_secret de la Communication Arrangement) en el fichero SOPS correspondiente al entorno; la credencial es **outbound** — no usar bcrypt, solo cifrado SOPS descifrable en runtime (D7). Documentar las variables de entorno necesarias
- [x] 4.4 **[TEST — FAILING]** Escribir el test del core OData (`SapClient`): escenario fetch exitoso por clave construye URL correcta, respuesta SAP con cuerpo de error OData lanza error normalizado, 429 aplica backoff y reintenta, 429 persistente hasta agotar reintentos lanza error de throttle. Usar mocks HTTP. Runner: `pnpm --filter aurora-back test --testPathPattern=sap-client`
- [x] 4.5 **[IMPLEMENT]** Implementar `SapClient`: construcción de URL OData (V2/V4) a partir de `SapFetchSpec`, ejecución HTTP con token de `SapConnectionPort`, backoff exponencial con jitter ante 429 (reintentos y intervalos configurables), throttle global de concurrencia (semáforo configurable, guía SAP ~15 llamadas síncronas), normalización de respuestas de error OData
- [x] 4.6 **[IMPLEMENT]** Implementar `mergeSpecs(specs: SapFetchSpec[]): SapFetchSpec` para combinar los fetch-specs de varios projectors (unión de `expand`/`select`); registrar `SapClient`, `SapConnectionPort` y el adaptador en el módulo del BC

## 5. Flujo de ingesta (consumidor Event Mesh + composite handler) [TDD] — HR-FLOWS-001, HR-MODULES-001

- [x] 5.1 **[TEST — FAILING]** Escribir el test del composite handler de ingesta (`SapIngestHandler`): escenario evento nuevo se persiste en EventLog con `status=received` y se encola en BullMQ, evento duplicado (mismo `eventId`) se descarta sin insertar ni encolar, fallo de persistencia en EventLog bloquea el ack del mensaje, mensaje con envelope CloudEvents inválido se descarta y no bloquea la cola. Runner: `pnpm --filter aurora-back test --testPathPattern=sap-ingest-handler`
- [x] 5.2 **[IMPLEMENT]** Implementar el composite handler `SapIngestHandler` en `backend/src/@app/sap-integration/application/consumers/`: parseo de envelope CloudEvents 1.0 (extraer `id`, `type`, `time`, `source`, `data`), persistencia append-only en `SapEventLog` con `status=received` antes del enqueue, deduplicación por `UNIQUE(eventId)` (catch de constraint → ack sin reencolar), enqueue en BullMQ, ack del mensaje tras persistencia exitosa (sin esperar al worker). Errores de parseo → log + descartar sin propagar
- [x] 5.3 **[IMPLEMENT]** Implementar el consumidor pull de SAP Event Mesh (`SapEventMeshConsumer`) en el subdir `consumers/` (extensión compatible de HR-FLOWS-001 para transportes de cola, D11); el consumidor parsea y delega al composite handler como único destino. El subdir `consumers/` es análogo a `controllers/`/`resolvers/`
- [x] 5.4 Registrar `SapIngestHandler` y `SapEventMeshConsumer` por barrel-and-spread en el `sap-integration.module.ts` generado; sin `<flow>.module.ts` dedicado ni módulo paralelo (HR-MODULES-001 COMPLY, HR-FLOWS-001 COMPLY)

## 6. Puerto `SapEventProjector` + token DI + wiring en `@bridges` — HR-BRIDGES-001, HR-BARRELS-002

- [x] 6.1 Definir la interfaz `SapEventProjector` en `backend/src/@bridges/sap-integration/` con los cuatro métodos: `handles: string[]`, `fetchSpec(event: SapEvent): SapFetchSpec`, `project(raw: unknown, event: SapEvent): Promise<void>`, `remove(key: string, event: SapEvent): Promise<void>`
- [x] 6.2 Crear el token de inyección DI `SAP_EVENT_PROJECTOR_TOKEN` en `@bridges/sap-integration/`; el barrel del módulo expone el puerto, el token y los tipos `SapEvent`/`SapFetchSpec` (HR-BRIDGES-001 COMPLY, HR-BARRELS-002 COMPLY). **No** exponer adapters desde este barrel

## 7. Projector piloto `BusinessPartnerProjector` + réplica `@app/partner` [TDD] — HR-BRIDGES-001, HR-ACL-001

- [x] 7.1 **[CLI-generated]** Crear `blueprint/partner/partner-replica.aurora.yaml`: agregado `PartnerReplica` (tabla réplica columnar) con campos mínimos confirmados contra `API_BUSINESS_PARTNER`: `businessPartner` (UNIQUE, clave SAP), `name` (BusinessPartnerFullName), `active` (!blocked&&!markedForArchiving), `addressCity`, `addressCountry`, `syncedAt`. Ejecutar `catalyst generate back module --name=partner/partner-replica` (backend-only, sin frontend)
- [x] 7.2 **[TEST — FAILING]** Escribir el test de `BusinessPartnerProjector`: escenario `project()` mapea `BusinessPartnerFullName` al campo `name` de la réplica y ejecuta upsert idempotente (si ya existe, sobreescribe sin error), campo OData ausente lanza error de validación runtime antes del upsert (HR-ACL-001 COMPLY: sin `as unknown as`), `remove('1000667', event)` aplica la política marcar-inactivo (D9), evento `Deleted` invoca `remove` sin llamada OData. Runner: `pnpm --filter aurora-back test --testPathPattern=business-partner-projector`
- [x] 7.3 **[IMPLEMENT]** Implementar `BusinessPartnerProjector` en `backend/src/@bridges/partner/` con decorator `@Handler('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1', 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1', 'sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1')`, `fetchSpec` apuntando a `API_BUSINESS_PARTNER` / `A_BusinessPartner`, ACL en `parseBusinessPartner(raw)` usando tipos canónicos y validación runtime (nunca `as unknown as` — HR-ACL-001 content-blocked), y `remove()` implementando marcar-inactivo en la réplica `PartnerReplica`
- [x] 7.4 Registrar `BusinessPartnerProjector` en `BridgesModule` como provider bajo el token `SAP_EVENT_PROJECTOR_TOKEN`; el adapter vive en `@bridges/partner/`, nunca en `@app` (HR-BRIDGES-001 COMPLY)

## 8. Worker BullMQ (`SapSyncWorker`): fan-out + fetch único + proyección [TDD]

- [x] 8.1 **[TEST — FAILING]** Escribir el test del worker `SapSyncWorker`: escenario evento no-Deleted despacha a N projectors con un único fetch OData (fan-out + `mergeSpecs`), evento Deleted invoca `remove` sin llamada OData en cada projector, ningún projector para el tipo → descarta sin fetch, proyecto exitoso actualiza `SyncState` (suma `processedCount`, actualiza `lastSyncAt`), job agotado marca EventLog como `dead-lettered` y suma `failedCount`. Mockear `KeyedHandlerRegistry`, `SapClient`, `EventLogService`, `SyncStateService`. Runner: `pnpm --filter aurora-back test --testPathPattern=sap-sync-worker`
- [x] 8.2 **[IMPLEMENT]** Implementar `SapSyncWorker extends WorkerHost` con `@Processor(SAP_SYNC_QUEUE)`: resolución de projectors vía `KeyedHandlerRegistry.resolveAll(event.type)`, detección de `isDeleted(event)` (sufijo `.Deleted.v1`), rama Delete → `remove` sin fetch, rama Created/Changed → `mergeSpecs` + un fetch OData + `project` por cada projector, `markProcessed` en `EventLogService` al final; cualquier excepción no capturada → BullMQ reintenta (upsert idempotente hace el retry inofensivo); al agotar reintentos → hook `onFailed` que marca `dead-lettered` en EventLog y suma `failedCount` en `SyncState`
- [x] 8.3 **[IMPLEMENT]** Implementar `SyncStateService` y `EventLogService` (actualizadores de estado): `markProcessed(eventId)`, `markDeadLettered(eventId)`, `updateSyncState(connectionId, entityType, success: boolean)`; conectar el hook `onFailed` del worker

## 9. Monitorización: SyncState + superficie dashboard frontend

- [x] 9.1 **[TEST — FAILING]** Escribir el test del resolver/servicio de consulta del EventLog: escenario filtro por `status=dead-lettered` devuelve solo eventos fallidos, filtro por `type` filtra exacto, filtro por rango de `time` funciona correctamente. Runner: `pnpm --filter aurora-back test --testPathPattern=event-log`
- [x] 9.2 **[IMPLEMENT]** Añadir query GraphQL `sapEventLogs(filter: SapEventLogFilter)` con filtros por `status`, `type`, rango de `time` y `connectionId`; añadir query `sapSyncStates` que devuelve el estado por `connectionId` + `entityType`; ambas accesibles desde el módulo `sap-integration`
- [x] 9.3 **[CLI-generated]** Generar el módulo frontend `sap-integration` con las vistas mínimas: lista del EventLog (con columnas `eventId`, `type`, `time`, `status`, `attempts`) y tabla de `SyncState` (columnas `entityType`, `lastSyncAt`, lag calculado, `processedCount`, `failedCount`). El pulido visual avanzado queda diferido (Non-Goal)
- [x] 9.4 Conectar las queries GraphQL al dashboard frontend; los eventos con `status=dead-lettered` deben mostrarse con indicador diferenciado (chip/badge de error). Sin UI de replay ni dead-letter management (diferido)

## 10. Wiring de módulo y registro global

- [x] 10.1 Registrar `HandlerRegistryModule` (el primitivo `@aurora`) en el módulo raíz del backend (`AppModule` o el módulo de infraestructura compartida); confirmar que `DiscoveryModule` está importado correctamente
- [x] 10.2 Registrar `SapSyncWorker`, `SapClient`, `SapConnectionPort` (con su adaptador), `SapIngestHandler`, `SapEventMeshConsumer`, `SyncStateService`, `EventLogService` por barrel-and-spread en el `sap-integration.module.ts` generado; sin shadow module ni `<flow>.module.ts` (HR-MODULES-001 COMPLY)
- [x] 10.3 Importar `SapQueueModule` (BullMQ) y `HandlerRegistryModule` en `sap-integration.module.ts`; confirmar que `BridgesModule` tiene registrado `BusinessPartnerProjector` bajo `SAP_EVENT_PROJECTOR_TOKEN` y que el token es visible para el `SapSyncWorker` vía inyección
- [x] 10.4 Smoke test de arranque: verificar que la aplicación backend arranca sin errores con la configuración SOPS descifrada; confirmar que el registry descubre `BusinessPartnerProjector` en bootstrap

## 11. Security review (gate de seguridad — contexto fresco)

- [x] 11.1 Ejecutar `/security-review` sobre el diff de este cambio en **contexto fresco** (no el implementador): el cambio toca gestión de secretos SOPS (credencial SAP outbound), configuración OAuth2 hacia SAP, y un nuevo endpoint de datos de integración. Corregir los hallazgos confirmados antes de pasar al gate de verificación final

## 12. Verificación final — `judgment-day` (cambio Complex, contexto fresco)

- [x] 12.1 Ejecutar `judgment-day` sobre el diff completo en **contexto fresco** (revisión dual ciega): verificar que la implementación cumple todos los specs (5 capabilities × sus escenarios), que los tests TDD serían letales si se rompiera la lógica (no son tautológicos), y que todas las HR citadas se honran en código (HR-FLOWS-001, HR-MODULES-001, HR-BRIDGES-001, HR-BARRELS-002, HR-ACL-001, HR-PORTS-001, HR-CODEGEN-001). Corregir hallazgos confirmados y re-juzgar hasta pasar

---

## Out of scope (no crear tareas para estos ítems)

- Adaptador on-premise SAP (diferido a fases posteriores)
- Empaquetado/instalación vía CLI (`scripts/packager` + `catalyst add`)
- UI de dead-letter y replay manual
- Coalescing de fetches en ráfagas
- Event Mesh compartido multi-cliente
- Pulido avanzado del dashboard
- Formalización de HR-FLOWS-001 para consumidores de cola como cambio de catálogo (advisory; no bloquea este slice — D11)
