---
bounded_contexts:
  - production-planning
aggregates:
  - production-planning/production-order-position-event
last_updated: 2026-10-08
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
- **`update(event)`** sobre un evento `DONE` → ver **BR-PROD-HEADER-009**
  (recálculo de duración y delta a lote y campaña) y **BR-PROD-POSITION-010**
  (delta de peso por cubo); viven en
  [`production-order-header.md`](./production-order-header.md) y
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
- `backend/src/@api/production-planning/production-dashboard/gateways/production-planning-production-dashboard.gateway.ts:189`
  — `getLivePositions`: única fuente del conjunto vivo (header en `PROVISIONED`/`IN_PROGRESS`/`ON_HOLD` + relación m2m `accounts`); no modificado por esta regla, solo consumido.

### Tests

- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/data-access/production-dashboard.derive.spec.ts`
  — `buildDashboardEventsConstraint` (`in` con varios ids y con un solo id, y la relación anidada `productionOrderPosition.productionOrderHeader.product`) y `formatEventPositionContext` (producto+código, solo uno presente, posición sin cargar).
- `frontend/src/app/domains/admin/apps/production-planning/production-dashboard/features/production-dashboard.component.spec.ts`
  — cubre los casos 1, 3, 4 y 5 de la tabla anterior: relanza la query al cambiar el CONJUNTO de ids, NO la relanza en un push de mismo conjunto (caso 4), limpia la lista y no consulta con conjunto vacío, y una respuesta tardía de un conjunto obsoleto no sobreescribe la última (cancelación de la suscripción anterior).

### Reglas relacionadas

- **BR-PROD-EVENT-001** — regla atómica distinta del mismo agregado (validación al finalizar con `typeStop = ISSUE`); sin relación semántica directa con el alcance del panel.

---

## BR-PROD-EVENT-003 — Validaciones de la edición de evento (endAt solo en DONE, endAt no anterior a startAt) y status/totalDuration de solo lectura

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | openspec/changes/archive/2026-10-08-event-edit-cascade-recompute/proposal.md |
| Trigger en | `production-planning/production-order-position-event` (edición)        |

### Enunciado

La edición de un evento valida el estado que dejaría tras aplicarse, no solo los campos enviados: un evento `IN_PROGRESS` no puede tener `endAt`, un evento `DONE` necesita `startAt` y `endAt`, y `endAt` no puede ser anterior a `startAt`; cualquier fallo responde 400 sin escribir nada. `status` y `totalDuration` son de solo lectura para el cliente (los fija el servidor), y `productionOrderPositionId` es `createOnly`: un evento no se mueve a otro lote.

### Casos exhaustivos

| # | Estado almacenado | Edición | Resultado |
| - | ----------------- | ------- | --------- |
| 1 | `IN_PROGRESS` | `endAt` no nulo | 400: un evento en curso no puede tener `endAt`; solo finalizar lo fija |
| 2 | `DONE` | `endAt` anterior al `startAt` almacenado | 400 |
| 3 | `DONE` | `startAt` posterior al `endAt` almacenado | 400 |
| 4 | `DONE` | `startAt` a `null` | 400: un evento finalizado exige ambas fechas |
| 5 | `DONE` | `endAt` a `null` | 400: idem |
| 6 | `DONE` | `endAt` igual a `startAt` | válido (duración 0) |
| 7 | cualquiera | el cliente envía `status` o `totalDuration` | 400 por contrato de solo lectura; el servidor es el único autor de ambos |
| 8 | cualquiera | el cliente envía `productionOrderPositionId` | 400 `BAD_USER_INPUT` de GraphQL: la clave se elimina del input de actualización (`createOnly`); nada cambia |
| 9 | cualquiera | falla una validación (1 a 5) | no se escribe el evento ni los acumuladores, y no se emite el refresco |
| 10 | formulario de administración, evento `IN_PROGRESS` o alta | `endAt` | deshabilitado y vacío: solo la acción de finalizar cierra un evento |
| 11 | formulario de administración, evento `DONE` | `startAt` y `endAt` | editables y obligatorios |

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:87` — `assertConsistentDates`: casos 1 a 6, sobre el estado resultante.
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:160` — fusión de payload sobre el almacenado antes de validar; la validación se invoca en `:166`.
- `cliter/production-planning/production-order-position-event.aurora.yaml:70` — `status` `readOnly`; `:180` — `totalDuration` `readOnly`; `:35` — `productionOrderPositionId` `createOnly`.
- `backend/src/@app/production-planning/production-order-position-event/domain/production-planning-production-order-position-event.field-schema.ts:29` — `createOnly` del lote; `:54` y `:124` — `readOnly` de `status` y `totalDuration` (aplicados por `@ApplySchema`).
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/features/production-order-position-event-form.component.ts:403` — `endAt` deshabilitado salvo `DONE` (también en alta); `:404` y `:405` — `startAt` y `endAt` obligatorios en `DONE`; `:407` — `productionOrderPositionId` deshabilitado en edición.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.spec.ts` — `validation of the resulting state (400, nothing written)` > `'rejects an endAt on an IN_PROGRESS event'` (1), `'rejects an endAt earlier than startAt when only endAt is submitted'` (2), `'rejects a startAt later than the stored endAt when only startAt is submitted'` (3), `'rejects a DONE event left without startAt'` (4), `'rejects a DONE event left without endAt'` (5), `'accepts an endAt equal to startAt (zero duration)'` (6), `'rejects a client-sent totalDuration (read-only contract)'` y `'rejects a client-sent status (read-only contract)'` (7).
- `backend/test/acceptance/production-planning/production-order-position-event-edit-cascade.e2e-spec.ts` — `'answers 400 and leaves event, lot and campaign unchanged when endAt precedes startAt'` (2 y 9) y `'answers 400 and leaves both lots unchanged when the event is moved to another lot'` (8).
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/features/production-order-position-event-form.component.spec.ts` — `status and duration are not form controls` > `'shows the duration as read-only text, not as an input'`, `'has no status nor totalDuration control and never saves them'` (7); `endAt rule` > `'is disabled and empty for an IN_PROGRESS event'` (10), `'is disabled and empty when creating an event, since only the finish action closes one'` (10), `'is editable for a DONE event'` (11), `'requires startAt and endAt on a DONE event'` (11), `'does not require endAt on an IN_PROGRESS event'`.

### Reglas relacionadas

- **BR-PROD-HEADER-009** y **BR-PROD-POSITION-010** — la cascada solo se ejecuta tras superar estas validaciones, y solo sobre el lote almacenado porque el evento no cambia de lote.
- **BR-PROD-EVENT-001** — la validación de incidencia de `finish-production` no cambia; esta regla cubre la edición, no la finalización.

---

## BR-PROD-EVENT-004 — Los instantes se persisten como ISO UTC (endAt de finish-production)

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | openspec/changes/archive/2026-10-08-event-edit-cascade-recompute/proposal.md |
| Trigger en | `production-planning/production-order-position-event` (finalizar evento) |
| Efecto en  | `production-planning/production-order-position-event.endAt`            |

### Enunciado

`finish-production` persiste `endAt` como un instante ISO UTC con designador `Z` (`toISOString()`), nunca formateado en la zona horaria del llamante: una cadena sin zona se almacena como si fuera UTC y desplaza el instante por el desfase del usuario. Una migración de un solo uso repara en el arranque los `end_at` ya desplazados de eventos `DONE`.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | `finish-production` con cualquier `X-Timezone` del llamante | `endAt` se guarda como `2026-07-12T10:30:00.000Z`; la zona del llamante no interviene |
| 2 | el mismo instante `endAt` respalda la duración acumulada | `durationSeconds = max(0, round((endAt - startAt) / 1000))` sin cambios (BR-PROD-HEADER-004) |
| 3 | evento `DONE` con `end_at - start_at - total_duration` de 3600 s (±1 s) | la migración reconstruye `end_at = start_at + total_duration` |
| 4 | evento `DONE` con desfase de 7200 s (±1 s) | idem |
| 5 | evento `DONE` con cualquier otro desfase, o sin `start_at`, `end_at` o `total_duration` | la migración no lo toca |
| 6 | evento que no es `DONE` | la migración no lo toca |
| 7 | fila ya reparada, o segunda ejecución | ya no coincide con el predicado: idempotente |

### Asunciones a verificar

- **[ASUNCIÓN]**: el número de filas afectadas en producción no se ha medido; el predicado se calibró sobre la base de desarrollo (6 de 6 eventos `DONE` desplazados, 4 filas de 7200 s y 2 de 7199 s). Conviene ejecutar un `SELECT count(*)` con el mismo predicado antes del despliegue.
- **[ASUNCIÓN]**: la migración no tiene paso inverso (las migraciones de Drizzle no lo tienen); reejecutarla es inocua.
- Severidad `blocking` porque romperla corrompe datos medibles (`end_at` desplazado) y, tras BR-PROD-HEADER-009, el desplazamiento se acumularía en lote y campaña en la primera edición del evento.

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts:124` — captura `endAt` una sola vez; `:137` — lo persiste con `endAt.toISOString()`.
- `backend/src/database/migrations/drizzle/20261008065726_repair-production-event-end-at-offset/migration.sql:8` — `UPDATE` de reparación con el predicado de desfase de 3600 s o 7200 s (±1 s), aplicado al arrancar.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.spec.ts` — `'closes the event inside the transaction with duration in seconds and endAt as a UTC instant whatever the caller timezone'` (casos 1 y 2).
- La migración de reparación no tiene test automatizado: es SQL de un solo uso, verificado contra la base de datos de desarrollo (casos 3 a 7 sin test linkeable).

### Reglas relacionadas

- **BR-PROD-HEADER-004** — la fórmula de la duración no cambia; esta regla fija solo el formato persistido de `endAt`.
- **BR-PROD-HEADER-009** — recalcula la duración desde las fechas, por lo que depende de que `end_at` sea correcto.
