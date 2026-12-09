## Why

Desarrollar procesos contra datos de SAP usando SAP como backend es lento y caro: todo cambio que pasa por ABAP/equipo SAP multiplica coste y plazo. Necesitamos desarrollar sobre datos de SAP **sin sufrir esos impedimentos**. La solución es una **réplica local viva** de los datos de SAP, alimentada por los eventos de negocio que S/4 emite (Change Data Capture), detrás de una Anti-Corruption Layer, más un **plano de control** que gestione y vigile esa sincronización.

Ya existe una integración SAP bespoke en el código (Northwind, vía SAP Datasphere): es la prueba de que el patrón hace falta. Este bounded context lo **generaliza** en un módulo reutilizable, dirigido por eventos e instalable en cualquier proyecto.

## What Changes

- Nuevo bounded context **`sap-integration`** (backend + frontend). Se desarrolla una vez y se distribuye vía CLI (`scripts/packager` + `catalyst add`) — la instalabilidad como tal queda fuera de este slice (ver Impact), pero el BC se diseña autocontenido para soportarla.
- **Cliente SAP** (dentro del BC): core OData + puerto `SapConnectionPort` + **adaptador Public Cloud** (OAuth2 Client Credentials vía Communication Arrangement; reintentos con backoff ante 429; throttle global de ritmo hacia SAP).
- **Ingesta dirigida por eventos**: consumidor (pull) de una cola de **SAP Event Mesh** + **inbox/EventLog** append-only con **idempotencia por `id`** de CloudEvent + **cola interna BullMQ** (reintentos, dead-letter).
- **Dispatch por tipo de evento** a `SapEventProjector` (puerto cross-BC en `@bridges`): el `sap-integration` BC **orquesta y monitoriza** (no conoce el negocio SAP); cada BC consumidor **proyecta su vista** (declara fetch-spec + ACL + upsert). Soporta **fan-out** (un evento → varios projectors, un solo fetch).
- **Primitivo de dispatch genérico** en `@aurora`: `@Handler(clave)` + `KeyedHandlerRegistry<T>` (descubre vía `DiscoveryService` y resuelve instancias por clave, con fan-out; agnóstico de interfaz y de nº de métodos). El BC lo consume; el contrato `SapEventProjector` (específico de SAP) se queda en el BC.
- **Projector piloto de `BusinessPartner`** + su tabla réplica columnar (en un BC consumidor).
- **Monitorización mínima** (`SyncState`): último sync, lag, contadores, errores — superficie de dashboard en frontend.

**Fuera de este slice (fases posteriores):** adaptador on-premise, empaquetado/instalación vía CLI (`packager` + `catalyst add`), UI de dead-letter y replay, coalescing de fetches, Event Mesh compartido multi-cliente, pulido del dashboard.

## Capabilities

### New Capabilities
- `sap-connectivity`: cliente OData saliente hacia SAP — `SapConnectionPort` + adaptador Public Cloud (OAuth2 Client Credentials), construcción de peticiones OData, 429/backoff, throttle y normalización de errores.
- `sap-event-ingestion`: recepción de eventos de SAP Event Mesh (consumidor pull), inbox/EventLog append-only, deduplicación por `id` de CloudEvent, encolado en BullMQ y dispatch por tipo.
- `sap-entity-projection`: contrato `SapEventProjector` (fetch-spec + `project` + `remove`), registry con dispatch por tipo y fan-out, y projector piloto de `BusinessPartner` con su réplica.
- `sap-integration-monitoring`: estado de sincronización por tipo/conexión (`SyncState`) y vistas mínimas de monitorización (EventLog + estado).
- `handler-registry`: primitivo genérico de framework en `@aurora` — decorator `@Handler(clave)` + `KeyedHandlerRegistry<T>` que descubre (vía `DiscoveryService`) y resuelve handlers por clave, con fan-out; agnóstico de interfaz (mono o multi-método). Consumido por `sap-event-ingestion` / `sap-entity-projection`.

### Modified Capabilities
- None — bounded context nuevo; no cambia el comportamiento (a nivel de spec) de ninguna capability existente.

## Business rules affected

None.

El bounded context es nuevo y no toca ninguna regla existente. Las reglas `BR-NORTHWIND-SHIPMENT-001/002/003` pertenecen a otra solución (Northwind / SAP Datasphere) y permanecen intactas; son *prior art* que este BC generaliza, no reglas que se deroguen ni extiendan. Este slice no declara reglas de negocio nuevas: las invariantes de este BC son técnicas/arquitectónicas (gobernadas por Harness Rules), y las reglas de dominio sobre los datos replicados vivirán en los BCs consumidores, fuera de este alcance.

## Harness rules applicable

- **HR-FLOWS-001** (blocking) — **COMPLY**. El flujo de ingesta hand-written usa un único composite handler (el dispatch por tipo vive en un solo sitio) y se registra por barrel-and-spread en el `<bc>.module.ts` generado. Nota: el transporte de entrada es un **consumidor de cola de mensajes**, no un controller REST ni un resolver GraphQL — un transporte que los casos exhaustivos de la regla no enumeran. Se trata como **extensión compatible** de la convención (se honra el principio del composite handler + barrel-and-spread + no shadow module), no como violación.
- **HR-MODULES-001** (blocking) — **COMPLY**. El flujo se registra por barrel-and-spread en el `<bc>.module.ts` generado; sin `<flow>.module.ts` dedicado, sin módulo paralelo.
- **HR-BRIDGES-001** (blocking) — **COMPLY**. El puerto `SapEventProjector` + su token viven en `@bridges/sap-integration/`; los adapters de los BCs consumidores (p.ej. Partner) en `@bridges/partner/`, cableados por `BridgesModule`. Nunca en `@app`.
- **HR-BARRELS-002** (blocking) — **COMPLY**. El barrel de módulo de `@bridges` expone contratos (puerto + token); los adapters van en su sub-barrel.
- **HR-BARRELS-001** (informational) — **COMPLY**. Imports por barrel/sub-barrel público, no por deep-path.
- **HR-ACL-001** (blocking) — **COMPLY**. La ACL de los projectors consume el tipo canónico (`@api/graphql` para DTOs GraphQL) y estrecha las respuestas OData con assertions localizadas / validación runtime; nunca `as unknown as`.
- **HR-CODEGEN-001** (blocking) — **COMPLY**. Los agregados generados por el CLI (Integration/Connection, EventLog, SyncState) se editan directamente y `.origin` reconcilia; las dependencias cross-layer se resuelven por puertos, no por módulos paralelos.
- **HR-MODES-001** (informational) — **COMPLY**. Es trabajo de framework mode (BC reutilizable e instalable); la generalización es deliberada y apropiada, no un atajo de solution mode.
- **HR-PORTS-001** (blocking) — **COMPLY**. El primitivo de dispatch genérico (`handler-registry`) vive en `@aurora` y NO depende de app ni de ningún BC: es agnóstico de dominio, no hay inversión `@aurora → app`. Los consumidores (worker del BC, projectors) lo usan; `@aurora` nunca conoce SAP.

Ningún VIOLATE de regla `blocking` → la generación de la propuesta no se detiene.

## Impact

- **Código nuevo (backend):**
  - `@app/sap-integration/` — agregados generados por CLI (Integration/Connection config, EventLog, SyncState) + flujo hand-written de ingesta (consumidor Event Mesh + composite handler) + cliente SAP (core OData + `SapConnectionPort` + adaptador Public Cloud).
  - `@bridges/sap-integration/` — puerto `SapEventProjector` + token + registry de dispatch.
  - `@bridges/partner/` — adaptador projector de `BusinessPartner` (fetch-spec + ACL + upsert).
  - `@app/partner/` — agregado réplica columnar de `BusinessPartner`.
  - `@aurora/...` — primitivo genérico de dispatch (`@Handler` + `KeyedHandlerRegistry`, discovery-based, fan-out), consumido por el flujo de ingesta. Consecuencia de ubicarlo en `@aurora`: pasa a ser **baseline de framework** que los proyectos destino deben tener (aceptado al elegir esta opción frente a alojarlo dentro del BC).
- **Código nuevo (frontend):** módulo `sap-integration` — dashboard mínimo de monitorización (EventLog + SyncState) y CRUD de configuración de conexiones.
- **Schema:** nuevos `blueprint/sap-integration/*.aurora.yaml` (fuente de los agregados generados).
- **Dependencias nuevas:** **BullMQ + Redis**. Verificado que **no están** hoy en `aurora-catalyst` backend (sí existían en el proyecto *legacy* `aurora/`, que es distinto). La disponibilidad de Redis en la infra se confirma en `design.md`.
- **Precondiciones externas (SAP-side, configuración, sin ABAP):** SAP Event Mesh provisionado con una cola suscrita por tipo + un service key para Aurora; acceso OData a S/4 vía OAuth2 Client Credentials (Communication Arrangement). El secret es outbound → cifrado en SOPS.
- **Prior art no modificado:** la integración bespoke de Northwind (`@app/northwind/...`, SAP Datasphere) — este BC generaliza su patrón; sus reglas no se tocan.
- **Diferido (fuera de alcance):** adaptador on-premise, empaquetado/instalación CLI (`packager` + `catalyst add`), dead-letter UI/replay, coalescing, Event Mesh compartido, pulido del dashboard.
