# production-planning-production-flows Specification

## Purpose
TBD - created by archiving change add-production-planning-bc. Update Purpose after archive.
## Requirements
### Requirement: Aprovisionamiento de header con detección de reapertura
El handler `provision` de `production-order-header` SHALL transicionar un header en `PENDING` a `PROVISIONED`, salvo que existan positions históricos en estado `DONE` (campaña reabierta), en cuyo caso el estado objetivo SHALL ser `IN_PROGRESS` (BR-PROD-HEADER-008). No SHALL modificar `startDate` ni `endDate`. El patrón factory legacy con VOs `undefinable` se reescribe como un `updateById` de Drizzle con los campos concretos.

#### Scenario: Header sin historial se aprovisiona a PROVISIONED
- **WHEN** se aprovisiona un header en `PENDING` sin positions en `DONE`
- **THEN** el header pasa a `PROVISIONED` y sus fechas no cambian

#### Scenario: Header reabierto se aprovisiona a IN_PROGRESS
- **WHEN** se aprovisiona un header en `PENDING` que tiene al menos un position en `DONE`
- **THEN** el header pasa a `IN_PROGRESS` (evitando el retroceso semántico)

### Requirement: Finalización de evento con validación de incidencia y acumulación de pesos
El handler `finish-production` de `production-order-position-event` SHALL cerrar un evento resolviendo `positionId`/`processId` server-side, calcular `duration` en segundos server-side, y acumular peso y duración en el position y en el header con cascada de estado. SHALL rechazar con `BadRequestException` cuando `typeStop=ISSUE` y no venga `issueTypeId` ni `observations` no vacío (BR-PROD-EVENT-001). El `endAt` se formatea SIN sufijo `Z` en la timezone del cliente (el VO `Timestamp` reinterpreta el string como ya-en-esa-timezone; pasar ISO+Z duplicaría el offset). El TODO heredado de no-atomicidad del read-modify-write SHALL portarse documentado, no arreglarse.

#### Scenario: Incidencia sin motivo se rechaza
- **WHEN** se finaliza un evento con `typeStop=ISSUE`, sin `issueTypeId` y con `observations` vacío
- **THEN** el handler responde `BadRequestException` (400) y no cierra el evento

#### Scenario: Cierre acumula peso y duración
- **WHEN** se finaliza correctamente un evento de pesada inicial con peso y `endAt`
- **THEN** el evento pasa a `DONE` con `duration` en segundos, y el peso se suma a `position.initialWeight`/`processedWeight` (según el proceso) y al header, transicionando el position a `ON_HOLD`

### Requirement: Cierre manual de position con cascada a header
El handler `close` de `production-order-position` SHALL transicionar un position de `ON_HOLD` a `DONE` fijando `endDate`, rechazando con `BadRequestException` cualquier otro estado de origen (BR-PROD-POSITION-005). SHALL cascadear el header a `DONE` con `endDate` cuando no queden positions hermanos en estado no-terminal (BR-PROD-HEADER-005).

#### Scenario: Cierre desde estado no válido se rechaza
- **WHEN** se invoca `close` sobre un position que no está en `ON_HOLD`
- **THEN** el handler responde `BadRequestException` (400)

#### Scenario: Último position cierra el header
- **WHEN** se cierra el último position no-terminal de un header
- **THEN** el header pasa a `DONE` con su `endDate` fijado

### Requirement: Cálculo de procesos disponibles para un position
El handler `get-processes` de `production-order-position` SHALL devolver los procesos disponibles para crear un evento nuevo (BR-PROD-POSITION-006): sin eventos previos, solo procesos que no requieren proceso previo; con eventos y sin equipos asignados, además los que no requieren equipo; con equipos asignados, además los procesos del snapshot jsonb `position.equipments[*].equipmentProcesses[*].id`. El tipo del snapshot SHALL resolverse desde el tipo canónico de `@api/graphql` con narrowing validado, no con doble cast (HR-ACL-001).

#### Scenario: Position sin eventos ofrece solo procesos iniciales
- **WHEN** se piden los procesos de un position sin eventos previos
- **THEN** la respuesta contiene solo los procesos que no requieren proceso previo

### Requirement: Consulta de cuentas de operario vía key-value cross-BC
El handler `get-operator-accounts` de `production-order-position` SHALL leer el key-value `productionPlanning.operatorAccount.roleId` a través del port de `tools/key-value` en `@bridges/`, y filtrar `IamAccount` por ese rol a través de un port de `iam` en `@bridges/` (HR-BRIDGES-001), devolviendo `[]` cuando el key-value no esté configurado.

#### Scenario: Key-value sin configurar devuelve lista vacía
- **WHEN** se piden las cuentas de operario y el key-value `productionPlanning.operatorAccount.roleId` es null
- **THEN** el handler devuelve una lista vacía sin error

#### Scenario: La dependencia cross-BC pasa por bridges
- **WHEN** se revisa el handler `get-operator-accounts`
- **THEN** consume `iam` y `tools` vía `@bridges/` y no importa directamente desde `@app/iam` ni `@app/tools`

### Requirement: Consulta de eventos del operario autenticado
El controller `get-events-by-account` de `production-order-position-event` SHALL filtrar los eventos por el operario autenticado usando `@CurrentAccount()` y su constraint de cuenta, delegando en el handler estándar generado sin lógica de negocio propia más allá del wiring de auth.

#### Scenario: Solo devuelve eventos del operario en sesión
- **WHEN** un operario autenticado invoca `get-events-by-account`
- **THEN** la respuesta contiene solo eventos asociados a su cuenta

