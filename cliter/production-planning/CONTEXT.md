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

El recorrido del usuario entre pantallas (preparar los maestros, planificar una campaña, registrar la
producción de un lote) está declarado en `processes.yaml`; el manual de usuario lo explica en
`manual/`.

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
| `production-order-header` | ProductionPlanningProductionOrderHeader | Cabecera de campaña de producción. Estados `PENDING`, `PROVISIONED`, `IN_PROGRESS`, `ON_HOLD`, `DONE` y `CANCELLED` (ninguna pantalla ni handler propio lo asigna; solo lo leen las guardas de BR-PROD-HEADER-006 y BR-PROD-HEADER-007). Las transiciones las fijan BR-PROD-HEADER-001, -003, -005, -006, -007 y -008. Agrupa `positions`. Acumula `totalDuration`, `totalProcessedWeight`. |
| `production-order-position` | ProductionPlanningProductionOrderPosition | Lote individual dentro de una campaña. Estados `PENDING`, `IN_PROGRESS`, `ON_HOLD` y `DONE`; las transiciones las fijan BR-PROD-HEADER-001, -002, -003 y BR-PROD-POSITION-005. Snapshot jsonb `equipments` (congelado al asignar, no vive). M2M con `iam/account` (operarios) vía el pivot `account-production-order-position`. One-to-many con `events`. |
| `account-production-order-position` | ProductionPlanningAccountProductionOrderPosition | Pivot real (no CLI scaffold vacío) que asigna operarios (`IamAccount`) a un `position`; base del planner drag-and-drop. |
| `production-order-position-event` | ProductionPlanningProductionOrderPositionEvent | Diario de eventos: una fila por actividad productiva sobre un `position`. Estados `IN_PROGRESS` y `DONE` (el paso a `DONE` lo hace `finish-production`, BR-PROD-HEADER-003). Cross-BC `accountId` (operario, `iam`), `processId`, `roomId`, `equipmentId`, `issueTypeId` (todos many-to-one internos salvo `accountId`). |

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

## Dependencies

### Uses (imports from)

- **iam/account**: operario asignado a un `position` (pivot `account-production-order-position`,
  M2M) y operario que ejecuta un `event` (`accountId`, many-to-one). La relación se tipa con
  `IamAccountFieldSchema` (`@app/iam/account/domain`) y `IamAccountDto` (`@api/iam/account`), importados por
  los field-schemas y DTOs generados; la lectura de operarios por rol pasa por el port
  `@bridges/production-planning/operator-account/`, que `@bridges` implementa con `iam`.
- **tools/key-value**: config runtime `productionPlanning.operatorAccount.roleId` (rol IAM cuyos
  miembros aparecen en `get-operator-accounts`, BR-PROD-POSITION-009), vía `@bridges/tools/key-value/`.
- **reporting**: el cubo `production-performance` se registra con `ReportEngineModule.forFeature`
  (ver Technical Notes, «Informes»).
- **@aurora/modules/authentication**: verificación JWT RS256 del socket del gateway
  `production-dashboard` (handshake), en vez de reimplementar validación manual.

### Used by

Ningún otro bounded context importa `@app/production-planning`, `@api/production-planning` ni
`@bridges/production-planning` (medido sobre `backend/src`; solo lo cablean `app.module.ts` y la
configuración de Drizzle). El port de lectura `@bridges/production-planning/operator-account/` lo
implementa la capa de composición `@bridges` con `iam`.

## Technical Notes

### Aggregate Roots

- `ProductionPlanningProductionOrderHeader` — raíz de campaña.
- `ProductionPlanningProductionOrderPosition` — raíz de lote (subordinado a header).
- `ProductionPlanningProductionOrderPositionEvent` — raíz de evento (subordinado a position).
- `ProductionPlanningProductionCenter` / `Room` / `Product` / `Process` / `IssueType` / `Equipment` /
  `EquipmentFormat` — catálogos maestros independientes.

### Unidades

- `duration` / `totalDuration` (header, position, event): **segundos**, no minutos. Calculado como
  `Math.round((endAt - startAt) / 1000)`.
- Pesos (`totalWeight`, `totalProcessedWeight`, `totalEstimatedWeight`): unidad mínima (gramos);
  el frontend de operario los presenta en kilogramos vía el pipe `grams-to-kg` y la directiva
  `kilograms-input` (redondeo al gramo).

### Snapshot `production-order-position.equipments` (jsonb)

Congela `equipment.processes` (con nombre y flags) en el momento de asignar el equipo al position
(BR-PROD-POSITION-008). Evita una query adicional en cada `get-processes` (BR-PROD-POSITION-006).

### Códigos

`production-order-header.code` (`YYYY/NNNN`, contador anual) y `production-order-position.code`
(código del header + `/` + ordinal) los asignan triggers de base de datos, no el handler
(`backend/src/database/procedures/production_planning_set_production_order_*_code/`).

### Informes

`shared/cubes/production-performance.cube.ts` declara el cubo `reporting.production-planning.production-performance`
(categoría «Producción»): dimensiones producto, lote, usuario, equipo y proceso; medidas kilos, horas y
kg/h bruto (razón de las dos sumas). Lo registra `ReportEngineModule.forFeature` y declara tres informes de
sistema. Requiere el permiso de lectura de eventos de producción. El kg/h neto (sin limpieza ni montaje) no
está construido.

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

Los diez YAML excluyen `count`, `getRaw`, `max`, `min`, `sum`, `updateAndIncrement` y `upsert`, y el código lo
respeta. `createBatch` está excluido en todos salvo `process` y `production-order-position` (que exponen
`create-processes` y `create-production-order-positions`); el pivot `account-production-order-position`
(derivado de `accounts` en `production-order-position`) expone `create` y `delete`, individuales y masivos.

Los diez YAML excluyen también `delete` y `update`, que son las operaciones masivas: `update-*-by-id` y
`delete-*-by-id` siguen expuestos y las pantallas los usan. Las acciones propias son `provision` en `production-order-header`; `close`,
`get-processes` y `get-operator-accounts` en `production-order-position`; `finish-production` y
`get-events-by-account` en `production-order-position-event`.

### Security

- OAuth habilitado en todos los módulos (`hasOAuth: true`).
- Auditing habilitado (`hasAuditing: true`).
- Sin multi-tenancy (`hasTenant: false`).
- Gateway `production-dashboard`: CORS restringido al origen de la app; JWT verificado en el
  handshake antes de unir la sala `account:<id>`.

## Future Considerations

1. **Refresco del snapshot `equipments`**: evaluar invalidación automática si `equipment.processes`
   cambia después de la asignación, en vez de requerir reasignación manual (BR-PROD-POSITION-008).
2. **Notificaciones de incidencia**: alertas cuando un evento finaliza con `typeStop = ISSUE`.
