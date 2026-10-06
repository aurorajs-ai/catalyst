# Production Planning

## Purpose

Planificación y ejecución de fabricación en planta: campañas de producción (`production-order-header`),
lotes individuales dentro de cada campaña (`production-order-position`), y el diario de eventos que
documenta cada actividad productiva realizada sobre un lote (`production-order-position-event`).
Complementa el ciclo con catálogos maestros (centros de producción, salas, productos, procesos, tipos
de equipo, tipos de incidencia) y un dashboard de operario en tiempo real vía WebSocket.

**Casos de uso principales:**

- Planificación de campañas: crear una cabecera de orden, asignar producto y centro de producción,
  aprovisionarla cuando los recursos están listos.
- Gestión de lotes (`positions`): asignar operarios (planner con drag-and-drop), asignar salas y
  equipos, registrar el progreso.
- Diario de planta (`events`): cada operario registra actividades concretas (pesada inicial,
  compactado, granulado, tamizado, mezclado, molienda, acondicionamiento, limpieza, montaje) con
  inicio/fin, peso resultante y motivo de parada.
- Dashboard en tiempo real: vista de operario con lista de lotes activos, contador en vivo de eventos
  abiertos y notificación push cuando cambia el estado de un lote.
- Trazabilidad y reporting: duración acumulada, pesos acumulados por etapa (pesaje inicial vs
  condicionado primario), motivos de parada/incidencia por lote.

## Modules

| Module | Aggregate | Responsibility |
| --- | --- | --- |
| `production-center` | ProductionPlanningProductionCenter | Catálogo maestro de centros de producción (plantas/naves). Raíz de la jerarquía física: sala → equipo. |
| `room` | ProductionPlanningRoom | Salas dentro de un centro de producción. Asignables a `equipment` y a `production-order-position` (array `roomIds`). |
| `product` | ProductionPlanningProduct | Catálogo de productos fabricables. Referenciado por `production-order-header.productId`. |
| `process` | ProductionPlanningProcess | Catálogo de procesos productivos (pesada inicial, compactar, granular, tamizar, mezclar, moler, acondicionamiento primario/secundario, limpieza, montaje). Flags `isWeightRequired`/`isEquipmentRequired` determinan requisitos de UI y de la regla de disponibilidad BR-PROD-POSITION-006. IDs fijos sembrados (ver `shared/process.ts`). |
| `issue-type` | ProductionPlanningIssueType | Catálogo de tipos de incidencia. Referenciado por `production-order-position-event.issueTypeId` cuando `typeStop = ISSUE` (BR-PROD-EVENT-001). |
| `equipment` | ProductionPlanningEquipment | Equipos de planta (móviles o fijos), asignados a un `production-center` y opcionalmente a una `room`. Array `processes` (ids) declara qué procesos puede ejecutar. |
| `equipment-format` | ProductionPlanningEquipmentFormat | Accesorios/variantes de configuración de un `equipment` (p.ej. tamaño de malla de un tamiz). Sin ruta de menú propia (embebido en el detalle de `equipment`). |
| `production-order-header` | ProductionPlanningProductionOrderHeader | Cabecera de campaña de producción. Estados `PENDING → PROVISIONED/IN_PROGRESS → ON_HOLD → DONE`, más `CANCELLED`. Agrupa `positions`. Acumula `totalDuration`, `totalProcessedWeight`. |
| `production-order-position` | ProductionPlanningProductionOrderPosition | Lote individual dentro de una campaña. Estados `PENDING → IN_PROGRESS → ON_HOLD → DONE`. Snapshot jsonb `equipments` (congelado al asignar, no vive). M2M con `iam/account` (operarios) vía el pivot `account-production-order-position`. One-to-many con `events`. |
| `account-production-order-position` | ProductionPlanningAccountProductionOrderPosition | Pivot real (no CLI scaffold vacío) que asigna operarios (`IamAccount`) a un `position`; base del planner drag-and-drop. |
| `production-order-position-event` | ProductionPlanningProductionOrderPositionEvent | Diario de eventos: una fila por actividad productiva sobre un `position`. Estados `IN_PROGRESS → DONE`. Cross-BC `accountId` (operario, `iam`), `processId`, `roomId`, `equipmentId`, `issueTypeId` (todos many-to-one internos salvo `accountId`). |

> `equipment-production-order-position` (huérfano en el legacy, sin YAML de origen ni rutas que lo
> referencien) **NO se porta** — código muerto, exclusión deliberada de este change.

## Entity Relationships

```
production-center (1) ──< room (N)
production-center (1) ──< equipment (N) ──< equipment-format (N)
room (1) ──< equipment (N, opcional)

product (1) ──< production-order-header (N)
production-center (1) ──< production-order-header (N)

production-order-header (1) ──< production-order-position (N)
production-order-position (N) >──< iam/account (N)   [pivot: account-production-order-position]
production-order-position (1) ──< production-order-position-event (N)

process (1) ──< production-order-position-event (N)
room (1) ──< production-order-position-event (N, opcional)
equipment (1) ──< production-order-position-event (N, opcional)
issue-type (1) ──< production-order-position-event (N, opcional, solo typeStop=ISSUE)
iam/account (1) ──< production-order-position-event (N, opcional — operario que ejecuta el evento)

production-order-position.equipments (jsonb, snapshot) ── copiado de equipment.processes al asignar
```

## Key Business Rules

Catálogo completo con casos exhaustivos, diagramas de cascada e implementación en
`cliter/production-planning/business-rules/`. Resumen aquí para orientación rápida (ver también
`docs/business-rules/README.md`).

### Ciclo de estado del header (`production-order-header.md`)

- **BR-PROD-HEADER-001**: crear el primer evento de un position sube `position.status` y
  `header.status` a `IN_PROGRESS` incondicionalmente; `startDate` se sella solo si era `null`.
- **BR-PROD-HEADER-002** (`proposed`, gap producto↔código): revert a `PENDING` al borrar el último
  evento — documentada como intención, no implementada por el handler de eventos (sí lo está la
  versión equivalente vía borrado de position, BR-PROD-HEADER-007).
- **BR-PROD-HEADER-003**: finalizar un evento pasa el position a `ON_HOLD`; si ningún position del
  header queda `IN_PROGRESS`, el header también pasa a `ON_HOLD`.
- **BR-PROD-HEADER-004**: acumulación (read-modify-write, no atómica, TODO documentado) de
  `duration` en segundos sobre `position.duration` y `header.totalDuration` al finalizar evento.
- **BR-PROD-HEADER-005**: cerrar el último position no-terminal de un header lo pasa a
  `DONE` + `endDate = NOW()` (sobrescribe siempre).
- **BR-PROD-HEADER-006**: crear un position sobre un header `DONE` lo reabre a `PENDING` +
  `endDate = null` (preserva acumulados); guard `CANCELLED` rechaza con 400.
- **BR-PROD-HEADER-007**: borrar un position reevalúa el header con una matriz de 6 casos sobre el
  status de las hermanas vivas; guard `CANCELLED` rechaza con 400.
- **BR-PROD-HEADER-008**: `provision` decide `targetStatus` según existan positions `DONE`
  históricos (`IN_PROGRESS` si sí, `PROVISIONED` si no) — cierra el ciclo de reapertura.

### Position (`production-order-position.md`)

- **BR-PROD-POSITION-001**: acumulación de pesos por tipo de proceso al finalizar evento
  (`INITIAL_WEIGHING_PROCESS_ID` → `initialWeight`, `PRIMARY_CONDITIONING_PROCESS_ID` →
  `processedWeight`).
- **BR-PROD-POSITION-002** (`derogated`, sucedida por 006).
- **BR-PROD-POSITION-003 / 004**: sello/reset simétrico de `position.startDate` al crear/borrar el
  primer/último evento (hermanas de BR-PROD-HEADER-001/002).
- **BR-PROD-POSITION-005**: cierre manual `ON_HOLD → DONE` (guard estricto, dispara BR-PROD-HEADER-005).
- **BR-PROD-POSITION-006**: `get-processes` filtra el catálogo disponible por historial de eventos
  (paranoid) y por el snapshot `equipments` del position — `P ∪ N ∪ E` (constantes + procesos sin
  equipo requerido + procesos de los equipos snapshot).

### Event (`production-order-position-event.md`)

- **BR-PROD-EVENT-001**: al finalizar con `typeStop = ISSUE`, exige `issueTypeId` informado **o**
  `observations` no vacío; si ambos faltan, `400 BadRequest` antes de cualquier cascada.

## Dependencies

### Uses (imports from)

- **iam/account**: operario asignado a un `position` (pivot `account-production-order-position`,
  M2M) y operario que ejecuta un `event` (`accountId`, many-to-one). Consumido vía port en
  `@bridges/iam/` (HR-BRIDGES-002), nunca `@app/production-planning → @app/iam` directo.
- **tools/key-value**: config runtime `productionPlanning.operatorAccount.roleId` (rol IAM cuyos
  miembros aparecen en `get-operator-accounts`), vía `@bridges/tools/key-value/` (reutiliza los
  ports establecidos por `business-partner-portal`).
- **@aurora/modules/authentication**: verificación JWT RS256 del socket del gateway
  `production-dashboard` (handshake), en vez de reimplementar validación manual.

### Used by (potential consumers)

- Módulos de reporting/analytics sobre duración y peso acumulados por campaña/lote.
- Futuro: notificaciones de incidencia (`typeStop = ISSUE`) hacia sistemas externos.

## Technical Notes

### Aggregate Roots

- `ProductionPlanningProductionOrderHeader` — raíz de campaña.
- `ProductionPlanningProductionOrderPosition` — raíz de lote (subordinado a header).
- `ProductionPlanningProductionOrderPositionEvent` — raíz de evento (subordinado a position).
- `ProductionPlanningProductionCenter` / `Room` / `Product` / `Process` / `IssueType` / `Equipment` /
  `EquipmentFormat` — catálogos maestros independientes.

### Unidades

- `duration` / `totalDuration` (header, position, event): **segundos**, no minutos. Calculado como
  `Math.round((endAt - startAt) / 1000)`; corregido en la descripción del YAML durante este change
  (D2), sin cambio de tipo ni comportamiento.
- Pesos (`totalWeight`, `totalProcessedWeight`, `totalEstimatedWeight`): unidad mínima (gramos);
  el frontend de operario los presenta en kilogramos vía el pipe `grams-to-kg` y la directiva
  `kilograms-input` (redondeo al gramo).

### Snapshot `production-order-position.equipments` (jsonb)

Congela `equipment.processes` (con nombre y flags) en el momento de asignar el equipo al position.
NO se resincroniza si el `equipment` cambia sus procesos después — trade-off consciente para evitar
una query adicional en cada `get-processes` (ver BR-PROD-POSITION-006). Reasignar el equipo refresca
el snapshot.

### Realtime — gateway `production-dashboard`

Primer gateway WebSocket del repo (namespace `/production-dashboard`). Auth JWT RS256 en un
middleware de namespace (`afterInit`/`server.use`), ANTES de aceptar la conexión: un token
ausente o inválido se rechaza con `next(new Error('unauthorized'))`, que el cliente recibe como
`connect_error` con mensaje `unauthorized` (distinguible de cualquier otra desconexión). Con
token válido, `handleConnection` une el socket a la sala `account:<id>` y emite
`positions:initial`; la query del snapshot va envuelta en try/catch — si falla, se loguea con el
account id y se desconecta ese socket sin que la promesa de `handleConnection` rechace.

El push en vivo refresca TODAS las cuentas con socket abierto (rooms `account:<id>` de
`server.adapter.rooms`) ante cualquiera de estos eventos de dominio: `productionOrderPosition`
`created`/`updated`/`deleted`; `accountProductionOrderPosition` `created`/`deleted` (individual y
masivo); `productionOrderHeader` `updated`/`deleted`. Para cada cuenta conectada recalcula sus
positions activas con la misma query del snapshot inicial y emite `positions:refresh` con el
array completo; una cuenta sin socket no genera consulta, y el fallo de una cuenta no impide el
refresco de las demás (try/catch por cuenta, con log). `provision` emite
`productionOrderHeader.updated` tras su transición de estado, y así dispara el refresco; `close`,
`finish-production` y el `delete` de position-event emiten `productionOrderPosition.updated` en
un `finally` DESPUÉS de su cascada de header (mismo patrón que `create`), para que el refresco
nunca lea un header pre-cascada.

En el cliente, `ProductionDashboardSocketService` lee el token de `TokenStore` en cada intento de
conexión (`auth` como callback, no un objeto estático) y, ante un `connect_error` con mensaje
`unauthorized`, delega en `SessionRecoveryCoordinatorService.recoverForOperation` una vez por
intento: `retry` reconecta con el token refrescado, `terminate` detiene el socket; un segundo
rechazo `unauthorized` consecutivo tras un `retry` detiene el socket sin pedir otra recuperación.

### Excluded Operations

Catálogos maestros (`production-center`, `room`, `product`, `equipment`, `equipment-format`,
`issue-type`): excluyen `count`, `createBatch` (salvo `process`, que además excluye `createBatch`
para producción pero sí lo declara para catálogo — ver YAML), `delete`, `getRaw`, `max`, `min`,
`sum`, `update`, `updateAndIncrement`, `upsert` — simplicidad de catálogo, sin update libre.

`production-order-header`: excluye además `delete`/`update` libre (solo `provision` vía
`additionalApi`); `createBatch` explícitamente excluido (D1) porque nunca se usó en legacy.

`production-order-position` / `production-order-position-event`: excluyen `delete`/`update` libre
(mutaciones solo vía `additionalApis`: `close`/`get-processes`/`get-operator-accounts` y
`finish-production`/`get-events-by-account` respectivamente).

`account-production-order-position` (pivot): excluye `update`/`upsert` — solo `create`/`delete`
(asignar/desasignar operario), más `get` estándar para el planner.

### Security

- OAuth habilitado en todos los módulos (`hasOAuth: true`).
- Auditing habilitado (`hasAuditing: true`).
- Sin multi-tenancy (`hasTenant: false`).
- Gateway `production-dashboard`: CORS restringido al origen de la app; JWT verificado en el
  handshake antes de unir la sala `account:<id>`.

## Future Considerations

1. **Atomicidad de la acumulación de pesos/duración** (`finish-production`): hoy read-modify-write
   sin lock (TODO heredado, documentado en el código, fuera de alcance de este change).
2. **BR-PROD-HEADER-002**: cascada de revert al borrar el último evento — documentada como
   `proposed`, no implementada; considerar si el gap producto↔código debe cerrarse.
3. **Refresco del snapshot `equipments`**: evaluar invalidación automática si `equipment.processes`
   cambia después de la asignación, en vez de requerir reasignación manual.
4. **Notificaciones de incidencia**: alertas cuando un evento finaliza con `typeStop = ISSUE`.
