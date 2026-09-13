## Purpose

Esta capability ofrece una traza de auditoría de cada ejecución de la sincronización de stock
SAP→Lacrem: persiste un registro `Shipment` por intento — fecha, estado de éxito o fallo, número
de intento, y el payload enviado o la respuesta recibida según el resultado — y expone un listado
paginado y filtrable junto con el detalle de cada registro. Existe como capability propia, separada
de la lógica de sincronización (`lacrem-stock-sync`), porque el equipo de operaciones necesita
observar y diagnosticar ejecuciones pasadas desde un dashboard sin volver a disparar la integración.

## Requirements

### Requirement: Registro de ejecución (Shipment)

El sistema SHALL persistir cada ejecución de la sincronización como un agregado
`Shipment` con: identificador, fecha de ejecución, estado (`SUCCESS` | `FAIL`), número de
intento, payload enviado (opcional) y respuesta (opcional), además de los campos estándar
de Aurora (`rowId`, `createdAt`, `updatedAt`, `deletedAt`).

#### Scenario: Estructura del registro

- **WHEN** se crea un `Shipment`
- **THEN** queda almacenado con estado, fecha de ejecución, número de intento y, según el resultado, payload o respuesta

#### Scenario: Estado restringido a valores válidos

- **WHEN** se intenta persistir un `Shipment` con un estado distinto de `SUCCESS` o `FAIL`
- **THEN** la operación es rechazada por el esquema del agregado

### Requirement: Consulta paginada del histórico

El sistema SHALL exponer un listado paginado de `Shipment` que permita filtrar por estado
y por fecha de ejecución, para observabilidad del dashboard.

#### Scenario: Listado filtrado por estado

- **WHEN** se solicita el listado filtrando por estado `FAIL`
- **THEN** solo se devuelven los registros con estado `FAIL`, paginados

#### Scenario: Listado filtrado por fecha

- **WHEN** se solicita el listado filtrando por una fecha de ejecución
- **THEN** solo se devuelven los registros de esa fecha, paginados

### Requirement: Detalle de una ejecución

El sistema SHALL exponer el detalle completo de un `Shipment` por identificador,
incluyendo el payload enviado y la respuesta.

#### Scenario: Consulta de detalle existente

- **WHEN** se solicita el detalle de un `Shipment` por su identificador existente
- **THEN** se devuelve el registro completo, incluyendo payload y respuesta

#### Scenario: Detalle inexistente

- **WHEN** se solicita el detalle de un identificador que no existe
- **THEN** el sistema responde con el error de "no encontrado" correspondiente
