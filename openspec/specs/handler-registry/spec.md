# handler-registry Specification

## Purpose
TBD - created by archiving change add-sap-integration-bc. Update Purpose after archive.
## Requirements
### Requirement: Decorator @Handler registra un provider por clave

El módulo `@aurora` SHALL exponer un decorator `@Handler(key: string)` que marca a
cualquier clase provider como handler para la clave indicada. El decorator MUST ser
agnóstico de dominio: no importa ningún bounded context ni ninguna interfaz de
negocio específica (per HR-PORTS-001).

#### Scenario: Provider decorado con @Handler es descubierto por la clave declarada

- **WHEN** una clase está decorada con `@Handler('sap.BusinessPartner')` y está registrada en el módulo NestJS
- **THEN** el `KeyedHandlerRegistry` la incluye en el resultado de `resolveAll('sap.BusinessPartner')` después del bootstrap

#### Scenario: Un mismo provider puede declarar múltiples claves

- **WHEN** una clase está decorada con `@Handler('sap.BusinessPartner')` y `@Handler('sap.Supplier')` (dos decorators apilados)
- **THEN** el registry la incluye al llamar `resolveAll('sap.BusinessPartner')` Y al llamar `resolveAll('sap.Supplier')`

### Requirement: KeyedHandlerRegistry descubre handlers en bootstrap

El `KeyedHandlerRegistry<T>` SHALL usar `DiscoveryService` de NestJS para escanear
todos los providers del módulo en el hook `onModuleInit` y construir un índice
interno `Map<string, T[]>` de clave → lista de instancias. El scan MUST completarse
antes de que el módulo esté listo para servir peticiones.

#### Scenario: Bootstrap con providers registrados

- **WHEN** el módulo arranca y existen providers decorados con `@Handler`
- **THEN** el registry indexa cada provider bajo su clave antes de que `onModuleInit` resuelva, y la instancia es inyectable directamente

#### Scenario: Bootstrap sin ningún handler registrado

- **WHEN** el módulo arranca y ningún provider tiene el decorator `@Handler`
- **THEN** el registry inicializa con un índice vacío y no lanza error

### Requirement: resolveAll devuelve todas las instancias para una clave (fan-out)

El método `resolveAll(key: string): T[]` SHALL devolver un array con TODAS las
instancias de handlers registradas bajo esa clave. El registry MUST devolver las
instancias ya resueltas (DI), no clases ni factories — el CALLER orquesta qué
métodos invocar y en qué orden, ya que el registry es agnóstico de la interfaz de
los handlers (per HR-PORTS-001).

#### Scenario: Varios handlers registrados para la misma clave

- **WHEN** tres providers distintos están decorados con `@Handler('order.created')`
- **THEN** `resolveAll('order.created')` devuelve un array de exactamente 3 instancias, una por provider

#### Scenario: Exactamente un handler registrado para la clave

- **WHEN** un solo provider está decorado con `@Handler('payment.received')`
- **THEN** `resolveAll('payment.received')` devuelve un array de exactamente 1 instancia

#### Scenario: Ningún handler registrado para la clave solicitada

- **WHEN** se llama `resolveAll('key.inexistente')` y ningún provider está decorado con esa clave
- **THEN** el método devuelve un array vacío `[]` sin lanzar excepción

### Requirement: El primitivo no introduce dependencia sobre app ni BC

El módulo `@aurora` que expone `@Handler` y `KeyedHandlerRegistry` SHALL compilar
sin importar ningún bounded context, ningún módulo de `@app`, ni ninguna interfaz
de negocio (per HR-PORTS-001). Los BCs consumidores importan `@aurora`; `@aurora`
nunca importa a sus consumidores.

#### Scenario: Instalación en proyecto sin BCs consumidores

- **WHEN** el módulo `@aurora` se compila de forma aislada sin ningún bounded context importado
- **THEN** la compilación de `@Handler` y `KeyedHandlerRegistry` tiene éxito sin errores de tipo ni de módulo

