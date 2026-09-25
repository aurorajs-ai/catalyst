---
bounded_contexts:
  - production-planning
aggregates:
  - production-planning/production-order-position-event
last_updated: 2026-09-26
keywords:
  - production order position event
  - evento de producción
  - delete event
  - borrar evento
  - create event
  - crear evento
  - finish event
  - finalizar evento
  - operator dashboard
  - panel del operador
  - live positions
  - posiciones vivas
paths:
  - backend/src/@app/production-planning/production-order-position-event/**
  - backend/src/@api/production-planning/production-order-position-event/**
  - backend/src/@api/production-planning/production-dashboard/**
  - frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/**
  - frontend/src/app/domains/admin/apps/production-planning/production-dashboard/**
---

# Reglas de Production Order Position Event

> **Catálogo importado verbatim del repo legacy `aurora` (2026-07-13, change
> `add-production-planning-bc`)**: identificadores y semántica preservados; las
> secciones `### Implementa` y `### Tests` citan el código portado a catalyst.

> **Glosario**:
>
> - **Event**: actividad registrada sobre un position. Estados: `IN_PROGRESS`,
>   `DONE`. Documenta procesos productivos concretos (pesado, condicionado,
>   etc.) ejecutados sobre un lote.

> Este archivo contiene las reglas atómicas propias del evento. Las cascadas en
> las que el evento es **trigger** o **paso intermedio** viven en los
> archivos de los agregados donde se observa el invariante final, según la
> convención del catálogo.

---

## Cascadas que dispara este agregado

- **`create(event)`** → ver **BR-PROD-HEADER-001** (cascada de IN_PROGRESS al
  crear el primer evento) y **BR-PROD-POSITION-003** (sello de
  `position.startDate`); viven en
  [`production-order-header.md`](./production-order-header.md) y
  [`production-order-position.md`](./production-order-position.md).
- **`delete(event)`** → ver **BR-PROD-HEADER-002** (revert por borrado del
  último evento) y **BR-PROD-POSITION-004** (reset de `position.startDate`);
  viven en [`production-order-header.md`](./production-order-header.md) y
  [`production-order-position.md`](./production-order-position.md).
- **`finish(event)`** (transición `IN_PROGRESS → DONE`) → ver
  **BR-PROD-HEADER-003** (cascada de ON_HOLD), **BR-PROD-HEADER-004**
  (acumulación de duración) y **BR-PROD-POSITION-001** (acumulación de pesos);
  viven en [`production-order-header.md`](./production-order-header.md) y
  [`production-order-position.md`](./production-order-position.md).

---

## BR-PROD-EVENT-001 — Causa identificable obligatoria al finalizar con typeStop = ISSUE

| Campo     | Valor                                                                                |
| --------- | ------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                             |
| Severidad | `blocking`                                                                           |
| Origen    | `openspec/changes/archive/2026-05-05-persist-issue-type-on-finish-event/proposal.md` (repo legacy) |

### Enunciado

Al finalizar un evento con `typeStop = ISSUE` mediante la mutación
de finish-production, el payload MUST incluir
`issueTypeId` informado o `observations` con texto no vacío. Cuando ambos
son nulos o vacíos, el handler rechaza la operación con
`BadRequestException` antes de aplicar las cascadas posteriores
(BR-PROD-HEADER-003, BR-PROD-HEADER-004, BR-PROD-POSITION-001), de modo
que el agregado nunca queda con un evento `DONE` cuyo motivo de incidencia
sea irrecuperable. El backend ignora cómo el cliente alcanza la
combinación válida; el diálogo `finish-event-dialog` del frontend la produce
únicamente vía la opción "Otras" del selector de tipos de incidencia, que
activa el campo de observaciones.

### Casos exhaustivos

| #   | `typeStop`        | `issueTypeId` | `observations`     | Resultado                                                  | Origen UI típico                              |
| --- | ----------------- | ------------- | ------------------ | ---------------------------------------------------------- | --------------------------------------------- |
| 1   | ISSUE             | informado     | cualquiera         | aceptado, persiste `issueTypeId`, ejecuta cascadas         | tipo predefinido en el selector               |
| 2   | ISSUE             | null          | no vacío           | aceptado, `issueTypeId` queda null, ejecuta cascadas       | sentinel "Otras" del selector                 |
| 3   | ISSUE             | null          | vacío / whitespace | **rechazado** con `BadRequestException`, sin persistir     | no alcanzable hoy desde UI; defensa en backend |
| 4   | PROCESS_COMPLETED | cualquiera    | cualquiera         | aceptado, BR no aplica                                     | botón "Proceso completado"                    |
| 5   | WORK_STOP         | cualquiera    | cualquiera         | aceptado, BR no aplica                                     | botón "Parada de trabajo"                     |
| 6   | OTHER             | cualquiera    | cualquiera         | aceptado, BR no aplica (`OTHER` rama paralela del diálogo) | botón "Otro"                                  |

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts`
  — invocación de la guard `assertIssueOrFreeFormCause(payload)` como primer
  paso de `main()`, antes de cualquier mutación del flujo de cascadas; el
  método privado comprueba `typeStop === ISSUE`, evalúa `issueTypeId != null`
  y `observations.trim().length > 0`, y lanza `BadRequestException` cuando
  ambas condiciones fallan. Cita `@rule BR-PROD-EVENT-001` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.spec.ts`
  — la suite TDD cubre la matriz completa: caso 1 (issueTypeId persistido),
  caso 2 (observations no vacío sin issueTypeId), caso 3 (rechazo sin
  persistir, incluida la variante whitespace-only) y casos 4-6
  (PROCESS_COMPLETED / WORK_STOP / OTHER no aplican la guard).
- El frontend replica la restricción en
  `frontend/src/app/domains/admin/apps/production-planning/shared` (diálogo
  `finish-event-dialog`: la opción ISSUE exige issueType u observaciones),
  pero la defensa autoritativa es la del backend.

---

## BR-PROD-EVENT-002 — Alcance del panel del operador: posiciones vivas, no la seleccionada

| Campo      | Valor              |
| ---------- | ------------------ |
| Estado     | `active`           |
| Severidad  | `blocking`         |
| Origen     | retro-documentada  |
| Trigger en | production-planning/production-order-position |

### Enunciado

El panel del operador (`production-dashboard`) lista los eventos —en curso o
finalizados en las últimas 72 horas— de TODAS las posiciones vivas del
operador (las que llegan por el WebSocket del gateway, con el header en
`PROVISIONED`/`IN_PROGRESS`/`ON_HOLD` y asignadas al operador vía la relación
m2m `accounts`), no solo de la posición seleccionada. Seleccionar una
posición NO filtra la lista de eventos: únicamente fija sobre qué posición se
crea un evento nuevo. Cuando una posición sale del conjunto vivo del
operador —por ejemplo, un perfil administrativo la cierra— sus eventos
desaparecen de la lista en el siguiente refresco, porque la query de eventos
se re-ejecuta cada vez que cambia el CONJUNTO de ids vivos, no en cada
actualización de campos dentro del mismo conjunto.

### Diagrama de cascada

```
gateway WS: positions:initial / positions:refresh
  │
  ▼
socket.positions() cambia el CONJUNTO de ids (entra/sale una posición)
  │
  ▼
liveIdsKey (clave estable, ids ordenados) cambia de valor
  │
  ▼
effect() re-ejecuta refreshEvents()
  │
  ├── ids.length > 0 → query IN(ids) con ventana de 72h
  └── ids.length === 0 → events.set([]) sin query
```

### Casos exhaustivos

| # | Acción / evento                                                              | Conjunto de ids vivos       | Resultado en la lista de eventos                                    |
| - | ------------------------------------------------------------------------------ | ---------------------------- | ----------------------------------------------------------------------- |
| 1 | Entra al panel, aún sin selección                                            | {A, B}                       | eventos en curso + terminados <72h de A y B                          |
| 2 | Selecciona la posición A                                                     | {A, B} (sin cambio)          | la lista NO cambia; A solo queda fijada como destino del "nuevo evento" |
| 3 | Un perfil administrativo cierra la posición B                                | pasa de {A, B} a {A}         | los eventos de B desaparecen de la lista en el siguiente refresco      |
| 4 | Llega `positions:refresh` con los mismos ids pero campos actualizados (p.ej. `totalWeight`) | {A, B} (mismo conjunto)      | NO se relanza la query de eventos (mismo `liveIdsKey`)                |
| 5 | El operador se queda sin posiciones vivas                                    | {}                            | no se lanza ninguna query; la lista queda vacía (estado `NoEvents`)    |
| 6 | Crea, finaliza o borra un evento                                             | {A, B} (sin cambio)          | la lista se refresca explícitamente, independiente del cambio de conjunto |

### Asunciones a verificar

- **[VERIFICAR]**: `getLivePositions` (el gateway) es la única fuente de las
  posiciones vivas del operador en el panel; no existe una vía REST alterna
  que pueda desincronizarse del WebSocket.

### Implementa

- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/data-access/production-dashboard.derive.ts:13`
  — `buildDashboardEventsConstraint`: constraint `productionOrderPositionId: { in: [...] }` sobre el array de ids vivos + ventana de 72h (`DASHBOARD_DONE_WINDOW_HOURS`), y declara la relación anidada `productionOrderPosition.productionOrderHeader.product` (Query DSL) para que cada card resuelva el producto de su propia posición — sin ella el campo viaja `null` aunque el GraphQL lo seleccione.
- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/data-access/production-dashboard.derive.ts:103`
  — `formatEventPositionContext`: cada card usa la posición de SU PROPIO evento (`event.productionOrderPosition`), no la posición seleccionada en el panel.
- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/data-access/production-dashboard.service.ts:33`
  — `getEventsForPositions`, sustituye al antiguo `getEventsForPosition` (una sola posición).
- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/features/production-dashboard.component.ts:354-371`
  — `liveIds`/`liveIdsKey` (computeds sobre `socket.positions()`) + `effect()` que re-ejecuta `refreshEvents()` (línea 453) solo cuando cambia la clave del CONJUNTO (lectura de `liveIds()` dentro de `refreshEvents()` envuelta en `untracked()`, para que un push de campos no re-dispare el efecto), y que cancela la petición anterior (`eventsSubscription`) antes de lanzar la siguiente para que una respuesta tardía de un conjunto obsoleto no sobreescriba la última.
- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/features/production-dashboard.component.ts:384`
  — `selectBatch` ya no dispara `refreshEvents()`: la selección solo abre el detalle del lote y fija el destino del nuevo evento.
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/data-access/production-order-position-event.graphql.ts`
  — el fragment de evento añade `productionOrderPosition.productionOrderHeader.product` para que cada card resuelva el producto de su propia posición.
- `backend/src/@api/production-planning/production-dashboard/gateways/production-planning-production-dashboard.gateway.ts:143`
  — `getLivePositions`: única fuente del conjunto vivo (header en `PROVISIONED`/`IN_PROGRESS`/`ON_HOLD` + relación m2m `accounts`); no modificado por esta regla, solo consumido.

### Tests

- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/data-access/production-dashboard.derive.spec.ts`
  — `buildDashboardEventsConstraint` (`in` con varios ids y con un solo id, y la relación anidada `productionOrderPosition.productionOrderHeader.product`) y `formatEventPositionContext` (producto+código, solo uno presente, posición sin cargar).
- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/features/production-dashboard.component.spec.ts`
  — cubre los casos 1, 3, 4 y 5 de la tabla anterior: relanza la query al cambiar el CONJUNTO de ids, NO la relanza en un push de mismo conjunto (caso 4), limpia la lista y no consulta con conjunto vacío, y una respuesta tardía de un conjunto obsoleto no sobreescribe la última (cancelación de la suscripción anterior).

### Reglas relacionadas

- **BR-PROD-EVENT-001** — regla atómica distinta del mismo agregado (validación al finalizar con `typeStop = ISSUE`); sin relación semántica directa con el alcance del panel.
