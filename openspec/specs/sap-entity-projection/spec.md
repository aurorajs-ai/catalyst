# sap-entity-projection Specification

## Purpose
TBD - created by archiving change add-sap-integration-bc. Update Purpose after archive.
## Requirements
### Requirement: Contrato SapEventProjector define el protocolo de proyección

El bounded context `sap-integration` SHALL exponer un puerto `SapEventProjector`
en `@bridges/sap-integration/` con cuatro métodos obligatorios: `handles` (array
de tipos de evento que el projector atiende), `fetchSpec(event)` (devuelve el
fetch-spec OData `{ service, entitySet, key, expand?, select? }` que el worker
usará para obtener el objeto), `project(raw, event)` (aplica la ACL y proyecta el
objeto en el modelo del consumidor), y `remove(key, event)` (política de borrado
del consumidor) (per HR-BRIDGES-001). El worker MUST descubrir los projectors a
través del registro de handlers (`@Handler`), sin token de inyección.

#### Scenario: Projector declara los tipos que atiende

- **WHEN** un BC consumidor implementa `SapEventProjector` con `handles: ['sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1', 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1']`
- **THEN** el worker usa ese array para enrutar solo esos tipos de evento hacia ese projector

#### Scenario: Projector declara fetchSpec para el evento

- **WHEN** el worker invoca `projector.fetchSpec(event)` para un evento de tipo `BusinessPartner.Created`
- **THEN** el projector devuelve `{ service: 'API_BUSINESS_PARTNER', entitySet: 'A_BusinessPartner', key: { BusinessPartner: event.data.BusinessPartner }, expand: ['...'] }` sin realizar ninguna llamada OData él mismo

### Requirement: El worker resuelve projectors por tipo usando el registry con fan-out

El worker del `sap-integration` BC SHALL resolver los projectors para un evento
usando `KeyedHandlerRegistry.resolveAll(event.type)`, obteniendo potencialmente
VARIOS projectors (fan-out legítimo cuando varios BCs proyectan vistas distintas
del mismo objeto SAP). El worker MUST realizar UNA SOLA llamada OData, combinando
los fetch-specs de todos los projectors interesados, y luego invocar `project(raw,
event)` en cada uno de ellos con el objeto ya traído.

#### Scenario: Un evento se despacha a exactamente un projector

- **WHEN** solo un projector declara `handles` para el tipo del evento recibido
- **THEN** el worker llama `fetchSpec` una vez, realiza un fetch OData, y llama `project(raw, event)` en ese único projector

#### Scenario: Un evento se despacha a varios projectors en fan-out con un solo fetch

- **WHEN** dos projectors de BCs distintos declaran `handles` para el mismo tipo de evento
- **THEN** el worker combina sus fetch-specs, realiza UNA SOLA llamada OData con la unión de expand/select y llama `project(raw, event)` en cada projector con el mismo objeto traído

#### Scenario: Ningún projector atiende el tipo del evento

- **WHEN** el registry devuelve un array vacío para el tipo del evento
- **THEN** el worker descarta el evento sin llamada OData ni error; el EventLog permanece en estado `received` (sin pasar a `processed`)

### Requirement: project aplica ACL con tipos canónicos, sin double-cast

El método `project(raw, event)` de cada adapter de projector SHALL usar el tipo
canónico de `@api/graphql` (o un tipo Aurora equivalente) para el DTO de destino
y MUST estrechar la respuesta OData mediante assertions localizadas o validación
runtime. MUST NOT usar el patrón `as unknown as LocalType` (per HR-ACL-001,
content-blocked).

#### Scenario: ACL mapea campo OData a campo canónico del modelo Aurora

- **WHEN** `project(raw, event)` recibe el objeto OData con `BusinessPartnerFullName`
- **THEN** lo mapea al campo canónico `name` del modelo Aurora mediante una assignment tipada, sin coerción `as unknown as`

#### Scenario: Campo OData ausente o de tipo inesperado dispara validación runtime

- **WHEN** el objeto OData recibido omite un campo declarado como obligatorio en el modelo Aurora
- **THEN** la ACL lanza un error de validación antes del upsert, no un error silencioso de undefined

### Requirement: Eventos Deleted invocan remove sin fetch OData

El worker MUST detectar eventos de tipo `Deleted` (sufijo `.Deleted.v1`) y enrutar
el procesamiento a `projector.remove(key, event)` SIN realizar ninguna llamada OData
(el objeto ya no existe en SAP → GET daría 404). La política de borrado (hard-delete,
soft-delete, flag de inactivo, log-only) es responsabilidad del adapter del BC
consumidor, no del `sap-integration` BC.

#### Scenario: Evento Deleted invoca remove sin fetch

- **WHEN** el worker procesa un evento de tipo `BusinessPartner.Deleted.v1`
- **THEN** invoca `projector.remove(key, event)` directamente, sin llamar `fetchSpec` ni ejecutar ninguna petición OData

#### Scenario: El adapter consumidor implementa su política de borrado en remove

- **WHEN** el projector de `BusinessPartner` recibe `remove('1000667', event)`
- **THEN** aplica la política elegida por el BC consumidor (p.ej. marcar como inactivo) y no realiza ninguna llamada a la API de SAP

### Requirement: Projector piloto BusinessPartner proyecta los proveedores del portal

El BC que consume `sap-integration` SHALL incluir un adapter
`BusinessPartnerPortalBusinessPartnerProjectorAdapter` que implementa `SapEventProjector`
en `@bridges/business-partner-portal/business-partner/adapters/`, con `fetchSpec` que
apunta a `API_BUSINESS_PARTNER` (`A_BusinessPartner`), ACL que mapea los campos OData
al modelo del portal y proyección idempotente de cada proveedor SAP en `IamTenant`,
`business-partner`, sus sociedades y `partner-address`, delegada en los handlers de `business-partner-portal`.
El adapter MUST vivir en `@bridges/business-partner-portal/`, registrado como provider del
módulo `business-partner-portal` y descubierto por el registro de handlers mediante `@Handler`
(per HR-BRIDGES-001).

#### Scenario: BusinessPartnerProjector procesa evento Created y proyecta el proveedor

- **WHEN** el worker invoca `businessPartnerProjector.project(raw, event)` para un evento `BusinessPartner.Created`
- **THEN** el projector mapea los campos OData al modelo del portal y proyecta el proveedor (tenant, `business-partner` y dirección) de forma idempotente; si el registro ya existe (reintento), la proyección lo sobreescribe sin error

#### Scenario: BusinessPartnerProjector procesa evento Changed y actualiza el proveedor

- **WHEN** el worker invoca `businessPartnerProjector.project(raw, event)` para un evento `BusinessPartner.Changed`
- **THEN** el projector actualiza los campos cambiados del proveedor del portal con el estado actual traído de SAP

