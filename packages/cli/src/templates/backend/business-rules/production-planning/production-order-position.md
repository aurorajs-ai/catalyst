---
bounded_contexts:
  - production-planning
aggregates:
  - production-planning/production-order-position
last_updated: 2026-10-08
keywords:
  - production order position
  - position de orden de producción
  - lote
  - position status
  - cascada de estado del position
  - acumulación de pesos
  - weight accumulation
  - initial weighing
  - primary conditioning
paths:
  - backend/src/@app/production-planning/production-order-position/**
  - backend/src/@api/production-planning/production-order-position/**
  - backend/src/@app/production-planning/production-order-position-event/**
  - backend/src/@api/production-planning/production-order-position-event/**
  - frontend/src/app/domains/admin/apps/production-planning/production-order-position/**
---

# Reglas de Production Order Position

> **Catálogo importado verbatim del repo legacy `aurora` (2026-07-13, change
> `add-production-planning-bc`)**: identificadores y semántica preservados; las
> secciones `### Implementa` y `### Tests` citan el código portado a catalyst.

> **Glosario**:
>
> - **Position**: lote individual dentro de una orden de producción. Estados:
>   `PENDING`, `IN_PROGRESS`, `ON_HOLD`, `DONE`. Cada position agrupa los
>   eventos productivos que documentan su procesamiento.
> - **initialWeight**: peso registrado al pesar inicialmente el lote
>   (proceso `INITIAL_WEIGHING`). En el esquema catalyst el campo se llama
>   `totalWeight`.
> - **processedWeight**: peso tras condicionado primario (proceso
>   `PRIMARY_CONDITIONING`). En el esquema catalyst el campo se llama
>   `totalProcessedWeight`.

---

## Cascadas que afectan a este agregado

- ← **BR-PROD-HEADER-001** (cascada de `IN_PROGRESS` al crear el primer
  evento; vive en
  [`production-order-header.md`](./production-order-header.md)).
- ← **BR-PROD-HEADER-002** (revert a `PENDING` cuando se borra el último
  evento del position; vive en
  [`production-order-header.md`](./production-order-header.md)).
- ← **BR-PROD-HEADER-003** (cascada de `ON_HOLD` al finalizar evento; vive en
  [`production-order-header.md`](./production-order-header.md)).
- ← **BR-PROD-HEADER-004** (acumulación de duración; vive en
  [`production-order-header.md`](./production-order-header.md)).
- ← **BR-PROD-HEADER-006** (guard CANCELLED + reapertura del header al crear
  position; vive en [`production-order-header.md`](./production-order-header.md)).
- ← **BR-PROD-HEADER-007** (guard CANCELLED + reevaluación del header al
  borrar position; vive en
  [`production-order-header.md`](./production-order-header.md)).

---

## BR-PROD-POSITION-001 — Acumulación de pesos por tipo de proceso al finalizar evento

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | retro-documentada desde código existente                               |
| Trigger en | `production-planning/production-order-position-event` (transición DONE)|
| Efecto en  | `production-planning/production-order-position.{initialWeight, processedWeight}` |

### Enunciado

Cuando un evento se finaliza, el peso registrado en el evento se acumula sobre
un campo distinto del position según el `processId` del evento:

- Si el `processId` es el de **`INITIAL_WEIGHING`** (pesaje inicial), el peso
  se acumula en `position.initialWeight`.
- Si el `processId` es el de **`PRIMARY_CONDITIONING`** (condicionado
  primario), el peso se acumula en `position.processedWeight`.
- Para cualquier otro `processId`, no se acumula peso.

La operación es un incremento atómico en SQL (`COALESCE(col, 0) + delta`) dentro
de la misma transacción que cierra el evento (BR-PROD-HEADER-004): no lee el
valor previo para calcular la suma.

> **[NOTA DE MIGRACIÓN 2026-07-13 — import a catalyst]**: los campos del
> esquema catalyst se renombraron respecto al legacy manteniendo la semántica:
> `initialWeight` → `totalWeight` y `processedWeight` → `totalProcessedWeight`
> (position), y el peso del evento vive en `event.totalWeight`. La regla y su
> tabla se conservan con los nombres semánticos originales; el mapeo vive aquí
> y en el JSDoc del handler.

### Casos exhaustivos

| # | processId del evento     | initialWeight previo | processedWeight previo | Peso del evento | initialWeight tras | processedWeight tras |
| - | ------------------------ | -------------------- | ---------------------- | --------------- | ------------------ | -------------------- |
| 1 | INITIAL_WEIGHING         | null                 | null                   | 50              | 50                 | null                 |
| 2 | INITIAL_WEIGHING         | 100                  | null                   | 50              | 150                | null                 |
| 3 | PRIMARY_CONDITIONING     | 100                  | null                   | 30              | 100                | 30                   |
| 4 | PRIMARY_CONDITIONING     | 100                  | 80                     | 30              | 100                | 110                  |
| 5 | otro processId           | 100                  | 80                     | 99              | 100                | 80 (sin cambio)      |
| 6 | INITIAL_WEIGHING         | *                    | *                      | 0 o null        | **[VERIFICAR]** ¿se considera evento sin peso? | sin cambio |

### Asunciones a verificar

- **[VERIFICAR caso 6]**: si un evento se finaliza con `weight = 0` o `null`,
  ¿la suma se aplica (`initialWeight += 0`) o se salta? Confirmar con producto.
  En la implementación catalyst, `weight == null` salta la acumulación y
  `weight = 0` la aplica (suma 0).
- **[ASUNCIÓN]**: los IDs `INITIAL_WEIGHING_PROCESS_ID` y
  `PRIMARY_CONDITIONING_PROCESS_ID` son constantes hardcodeadas. Si en el
  futuro se añaden nuevos `processId` con efecto de acumulación, esta regla
  habrá que extenderla (derogar + crear nueva, no editar la tabla).

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts`
  — el método privado `buildAccumulatorDeltas` selecciona el campo según
  `processId` mediante `WEIGHT_BUCKET_BY_PROCESS` (`shared/process.ts`).
- `backend/src/@app/production-planning/shared/process.ts`
  — definición de `INITIAL_WEIGHING_PROCESS_ID`,
  `PRIMARY_CONDITIONING_PROCESS_ID` y `WEIGHT_BUCKET_BY_PROCESS`.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.spec.ts`
  — la suite TDD del handler cubre la acumulación por tipo de proceso.

### Reglas relacionadas

- **BR-PROD-HEADER-003** — cascada de estado al finalizar (mismo trigger,
  mismo handler, distinta dimensión: state machine vs derived).
- **BR-PROD-HEADER-004** — acumulación de duración (mismo trigger, mismo
  handler).
- **BR-PROD-POSITION-010** — `extiende` esta regla: al editar un evento `DONE`, aplica el delta de peso por cubo de proceso (incluido el traslado entre cubos).

---

## BR-PROD-POSITION-002 — Composición de procesos disponibles para crear evento sobre un position.

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `derogated`                                                            |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-13-complete-process-availability-filter/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-position` (consulta `get-processes`) |
| Efecto en  | composición del catálogo de procesos devuelto por la query             |

### Enunciado

El endpoint `production-planning/production-order-position/get-processes` (REST
`POST /production-planning/production-order-position/get-processes` y la query
GraphQL correspondiente) devuelve el
subconjunto del catálogo de procesos disponibles para crear un nuevo
`production-order-position-event` sobre el `productionOrderPositionId`
recibido:

- Si el position **no tiene ningún evento** (no soft-deleted) en estado
  `IN_PROGRESS` o `DONE`, sólo se devuelven los procesos cuyo `id` esté en la
  constante `PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS`
  (`INITIAL_WEIGHING_PROCESS_ID` + montaje + limpieza).
- Si el position tiene **al menos un evento** en `IN_PROGRESS` o `DONE`, se
  devuelve el catálogo completo de procesos.

La regla se basa en el **historial de eventos**, no en `position.status`. El
motivo es que `position.status` es derivado del historial (ver
[BR-PROD-HEADER-001](./production-order-header.md),
[BR-PROD-HEADER-002](./production-order-header.md),
[BR-PROD-HEADER-003](./production-order-header.md)) y depender del status
acoplaría este endpoint al state-machine de cascadas.

### Casos exhaustivos

| # | Eventos del position (no soft-deleted)                  | Catálogo devuelto                                       |
| - | ------------------------------------------------------- | ------------------------------------------------------- |
| 1 | Ninguno                                                 | Solo `PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS` (3 ids)|
| 2 | 1 evento en `IN_PROGRESS`                               | Catálogo completo                                       |
| 3 | 1 evento en `DONE`                                      | Catálogo completo                                       |
| 4 | Eventos sólo soft-deleted (`deletedAt` set)             | Solo restringido (paranoid filter excluye soft-deleted) |
| 5 | ≥1 evento `DONE` + ≥1 evento `IN_PROGRESS`              | Catálogo completo                                       |
| 6 | `productionOrderPositionId` inexistente (sin eventos)   | Solo restringido (la regla mira eventos, no la existencia del position; no se lanza 404) |

### Implementa

- Histórico (repo legacy): handler `get-processes` con consulta de eventos
  previos `status IN (IN_PROGRESS, DONE)` + `limit: 1` y catálogo completo o
  restringido según el resultado.
- `backend/src/@app/production-planning/shared/process.ts`
  — definición de la constante `PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS`.

### Tests

- Histórico (repo legacy): 8 tests unitarios sobre el handler legacy.

### Reglas relacionadas

- **BR-PROD-POSITION-001** — Acumulación de pesos por tipo de proceso al
  finalizar evento. Comparte la constante `INITIAL_WEIGHING_PROCESS_ID`
  (definida junto a `PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS` en
  `shared/process.ts`) pero opera sobre la dimensión "acumulación", no
  "composición del catálogo".
- **BR-PROD-HEADER-001 / 002 / 003** — Cascadas que mueven `position.status`.
  Esta regla deliberadamente no depende del status para no acoplarse a esas
  cascadas.

### Derogación

Derogada el 2026-05-14 a partir del cambio archivado (repo legacy) `openspec/changes/archive/2026-05-14-filter-available-processes-by-position-equipments/`. Reemplazada por **BR-PROD-POSITION-006**, que aplica un filtrado más restrictivo combinando `PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS`, procesos sin equipo requerido y procesos snapshot de los equipos asignados al position. La regla se conserva como entrada histórica; su identificador no se reutiliza.

---

## BR-PROD-POSITION-003 — Sello de `position.startDate` al crear el primer evento

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-13-close-position-and-cascade-end-date/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-position-event` (creación)       |
| Efecto en  | `production-planning/production-order-position.startDate`              |

### Enunciado

Cuando se crea un evento sobre un `production-order-position`, el sistema sella
`position.startDate = NOW()` SI y solo SI el position tenía `startDate === null`
antes de la creación. Si ya tenía valor, no se modifica.

Esta regla es hermana de [BR-PROD-HEADER-001](./production-order-header.md), que
sella `header.startDate` en el MISMO trigger. Ambos sellos ocurren en el mismo
handler (`create-production-order-position-event`) y comparten el trigger
atómico "creación del evento". El sello del position es independiente del
sello del header: cada agregado se evalúa por separado.

### Casos exhaustivos

| # | position.startDate previo | header.startDate previo | Tras crear el evento, position queda                | header queda                          |
| - | ------------------------- | ----------------------- | --------------------------------------------------- | ------------------------------------- |
| 1 | null                      | null                    | IN_PROGRESS + startDate = NOW()                     | IN_PROGRESS + startDate = NOW()       |
| 2 | null                      | NOT null                | IN_PROGRESS + startDate = NOW()                     | sin cambio                            |
| 3 | NOT null                  | NOT null                | IN_PROGRESS (status) — `startDate` no se sobrescribe| sin cambio                            |
| 4 | NOT null                  | null                    | IN_PROGRESS (status) — `startDate` no se sobrescribe| IN_PROGRESS + startDate = NOW() (BR-PROD-HEADER-001) |

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/create/production-planning-create-production-order-position-event.handler.ts`
  — spread condicional `...(position.startDate ? {} : { startDate: new Date().toISOString() })`
  dentro del update del position. Cita `@rule BR-PROD-POSITION-003` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/create/production-planning-create-production-order-position-event.handler.spec.ts`
  — suite TDD que cubre el sello del primer evento, la no-modificación en
  eventos posteriores y la independencia entre el sello del position y el del
  header.

### Reglas relacionadas

- **BR-PROD-HEADER-001** — regla simétrica para `header.startDate` (mismo trigger).
- **BR-PROD-POSITION-004** — reset inverso al borrar el último evento del position.

---

## BR-PROD-POSITION-004 — Reset de `position.startDate` al borrar el último evento

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-13-close-position-and-cascade-end-date/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-position-event` (borrado)        |
| Efecto en  | `production-planning/production-order-position.startDate`              |

### Enunciado

Cuando se borra el ÚNICO evento vivo de un position (rama revert de la cascada
[BR-PROD-HEADER-002](./production-order-header.md)), el sistema incluye
`startDate: null` en el update que transita
el position a `PENDING`. Este reset es simétrico al reset de
`header.startDate = null` que BR-PROD-HEADER-002 ya ejecuta cuando ningún
position hermano queda activo.

### Casos exhaustivos

| # | Era el único evento vivo del position | Acción aplicada                                                | position queda                          |
| - | ------------------------------------- | -------------------------------------------------------------- | --------------------------------------- |
| 1 | sí                                    | update position(status=PENDING, startDate=null)                | PENDING + startDate = null              |
| 2 | no (quedan otros eventos vivos)       | el position NO se modifica (rama early-return en el handler)   | sin cambio                              |

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/delete/production-planning-delete-production-order-position-event-by-id.handler.ts`
  — el update de la rama revert incluye `startDate: null` junto a
  `status: PENDING` (en catalyst el update parcial admite `null` de forma
  tipada, sin el cast `null as unknown as string` del legacy). Cita `@rule
  BR-PROD-POSITION-004` en su JSDoc. Ver también la nota de migración del
  filtro de hermanas en [BR-PROD-HEADER-002](./production-order-header.md).

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/delete/production-planning-delete-production-order-position-event-by-id.handler.spec.ts`
  — la suite TDD verifica que el payload del update del position incluye
  `startDate: null` además de `status: PENDING`.

### Reglas relacionadas

- **BR-PROD-HEADER-002** — regla simétrica para `header.startDate` (mismo trigger).
- **BR-PROD-POSITION-003** — sello inverso al crear el primer evento.

---

## BR-PROD-POSITION-005 — Cierre manual del position (ON_HOLD → DONE)

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-13-close-position-and-cascade-end-date/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-position` (acción `close` desde admin) |
| Efecto en  | `production-planning/production-order-position.{status, endDate}`      |
|            | `production-planning/production-order-header.{status, endDate}` (vía [BR-PROD-HEADER-005](./production-order-header.md)) |

### Enunciado

El sistema expone una operación de cierre
(mutation GraphQL + endpoint
REST `POST /production-planning/production-order-position/close`) que transita
un position a `DONE` desde la superficie admin. El guard es estricto:

- SI `position.status !== ON_HOLD`, la operación se rechaza con `400 BadRequest`
  y NO se ejecuta ninguna mutación.
- SI el position no existe, se devuelve `404 NotFound`.

Cuando el guard se satisface, el handler actualiza el position a
`{ status: DONE, endDate: NOW() }` y
acto seguido evalúa la cascada al header (ver
[BR-PROD-HEADER-005](./production-order-header.md)). En esta iteración `DONE`
es terminal: no existe reapertura del position (la reapertura opera a nivel de
header vía BR-PROD-HEADER-006).

### Diagrama de cascada

```
close(position)
  │
  ├─ guard: position existe              ── no ──▶ 404 NotFound
  ├─ guard: position.status === ON_HOLD ── no ──▶ 400 BadRequest
  ▼ sí
position.status = DONE
position.endDate = NOW()
  │
  ▼
[BR-PROD-HEADER-005] evalúa cascada al header
```

### Casos exhaustivos

| # | Estado del position al invocar `close`               | Resultado                                                       |
| - | ---------------------------------------------------- | --------------------------------------------------------------- |
| 1 | ON_HOLD                                              | position → DONE + endDate = NOW(); evalúa cascada al header     |
| 2 | IN_PROGRESS                                          | 400 BadRequest, sin mutaciones                                  |
| 3 | PENDING                                              | 400 BadRequest, sin mutaciones                                  |
| 4 | DONE (ya cerrado)                                    | 400 BadRequest, sin mutaciones (DONE es terminal en esta iteración) |
| 5 | id no existente                                      | 404 NotFound                                                    |

### Implementa

- `backend/src/@app/production-planning/production-order-position/application/close/production-planning-close-production-order-position.handler.ts`
  — guard `status === ON_HOLD`, update del position con `status: DONE` y
  `endDate: closedAt` (ISO string), y query de hermanos para evaluar la
  cascada al header. Cita `@rule BR-PROD-POSITION-005` en su JSDoc.
- `backend/src/@api/production-planning/production-order-position/controllers/production-planning-close-production-order-position.controller.ts`
  — controller REST `POST /production-planning/production-order-position/close`.
- `backend/src/@api/production-planning/production-order-position/resolvers/production-planning-close-production-order-position.resolver.ts`
  — resolver GraphQL de la mutation `close`.

### Tests

- `backend/src/@app/production-planning/production-order-position/application/close/production-planning-close-production-order-position.handler.spec.ts`
  — suite TDD: guards (IN_PROGRESS / PENDING / DONE / inexistente), happy
  path con distintas configuraciones de hermanos, `QueryStatement` exacto de
  la query de hermanos.
- `backend/test/acceptance/production-planning/production-order-position-close.e2e-spec.ts`
  — e2e HTTP REST: `400` cuando el guard rechaza, `200` en happy-path.

### Reglas relacionadas

- **BR-PROD-HEADER-005** — cascada al header tras cerrar el último position
  (efecto colateral del mismo handler).
- **BR-PROD-HEADER-003** — cascada de ON_HOLD al finalizar evento. `ON_HOLD` es
  el estado intermedio del que parte el cierre manual.

---

## BR-PROD-POSITION-006 — Composición de procesos disponibles para crear evento, filtrada por equipos asignados al position

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-14-filter-available-processes-by-position-equipments/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-position` (consulta `get-processes`) |
| Efecto en  | composición del catálogo de procesos devuelto por la query             |
| Sucede a   | `BR-PROD-POSITION-002` (derogada)                                      |

### Enunciado

El endpoint `production-planning/production-order-position/get-processes` (REST `POST /production-planning/production-order-position/get-processes` y la query GraphQL correspondiente) devuelve un subconjunto del catálogo de procesos disponibles para crear un nuevo `production-order-position-event` sobre el `productionOrderPositionId` recibido, aplicando la siguiente regla.

Variables del filtro:

- **P** = constante `PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS` (definida en `backend/src/@app/production-planning/shared/process.ts`): 3 ids hardcoded (`INITIAL_WEIGHING_PROCESS_ID`, montaje, limpieza).
- **N** = `{ process | process.isEquipmentRequired === false }`. Procesos que no requieren ningún equipo asociado.
- **E** = `unique( position.equipments[*].equipmentProcesses[*].id )`. Extraído del snapshot embebido en el campo `jsonb` del position. NO se hace lookup vivo contra el agregado `equipment`.

Ramas:

- Si el position **no tiene ningún evento** (no soft-deleted) en estado `IN_PROGRESS` o `DONE`, sólo se devuelven los procesos en `P`.
- Si el position tiene **al menos un evento** en `IN_PROGRESS` o `DONE` Y `position.equipments` es `null`, ausente o `[]`, se devuelven los procesos en `P ∪ N`.
- Si el position tiene al menos un evento en `IN_PROGRESS` o `DONE` Y `position.equipments` contiene al menos un equipo con `equipmentProcesses`, se devuelven los procesos en `P ∪ N ∪ E`.

El conjunto resultante está deduplicado: cada proceso aparece como máximo una vez aunque pertenezca a varias variables o a `equipmentProcesses` de equipos distintos.

La regla se basa en el **historial de eventos** (paranoid filter excluye soft-deleted), no en `position.status`, para no acoplarse al state-machine de cascadas (BR-PROD-HEADER-001/002/003).

### Trade-off documentado

El conjunto `E` se extrae del snapshot embebido en `position.equipments`. Si un admin edita los procesos asociados a un `equipment` DESPUÉS de asignarlo al position, esos cambios NO se reflejan en este endpoint hasta que se reasigne el equipo al position (lo que refresca el snapshot). Decisión consciente del usuario para evitar una query adicional contra `equipment` en cada llamada.

### Casos exhaustivos

| # | Eventos del position en {IN_PROGRESS, DONE} | `position.equipments` | Catálogo devuelto                              |
| - | ------------------------------------------- | --------------------- | ---------------------------------------------- |
| 1 | Ninguno                                     | irrelevante           | P (3 ids restringidos)                         |
| 2 | ≥1                                          | `null`                | P ∪ N                                          |
| 3 | ≥1                                          | `[]` (array vacío)    | P ∪ N (idéntico a null)                        |
| 4 | ≥1                                          | ausente / `undefined` | P ∪ N (idéntico a null)                        |
| 5 | ≥1                                          | 1 equipo con 1 proceso | P ∪ N ∪ {procesoEquipo}                       |
| 6 | ≥1                                          | 2 equipos con mismo proceso | P ∪ N ∪ {procesoCompartido} — dedupado    |
| 7 | ≥1                                          | 1 equipo cuyos procesos incluyen un id de P | P ∪ N ∪ E — id de P aparece una sola vez |
| 8 | Sólo soft-deleted (paranoid filter excluye) | irrelevante           | P (3 ids restringidos)                         |
| 9 | `productionOrderPositionId` inexistente     | irrelevante           | P (la regla mira eventos, no la existencia del position; no se lanza 404) |

### Implementación SQL

Para evitar dos queries (una para resolver N y otra para el filtro final), la implementación usa una sola query al catálogo de processes con cláusula compuesta:

```
WHERE
  id IN (P ∪ E)
  OR isEquipmentRequired = false
```

`P ∪ E` se computa en TS y se pasa como `IN (...)`; la rama `isEquipmentRequired = false` cubre el conjunto `N` sin resolverlo a una lista de ids.

### Implementa

- `backend/src/@app/production-planning/production-order-position/application/get-processes/production-planning-get-processes-production-order-position.handler.ts`
  — handler completo con las tres ramas: consulta de eventos previos con
  `limit: 1`, rama "sin eventos" (solo P), y cálculo de `E` + query final
  compuesta (`or: [{ id: { in: idUnion } }, { isEquipmentRequired: { eq:
  false } }]`). Tipado del snapshot jsonb con interfaces locales de narrowing
  (HR-ACL-001, sin doble cast). Cita `@rule BR-PROD-POSITION-006` en su JSDoc.
- `backend/src/@app/production-planning/shared/process.ts`
  — definición de la constante `P` (`PROCESSES_NOT_REQUIRING_PRECEDING_PROCESS`).
- `cliter/production-planning/production-order-position.aurora.yaml`
  — `description` enriquecida del campo `equipments` con el shape TypeScript
  del jsonb (`PositionEquipments`).

### Tests

- `backend/src/@app/production-planning/production-order-position/application/get-processes/production-planning-get-processes-production-order-position.handler.spec.ts`
  — suite TDD organizada por rama: sin eventos previos (P + soft-deleted +
  position inexistente), con eventos sin equipos (`null`/`[]`/`undefined`),
  con eventos y equipos (dedupe entre equipos, overlap E∩P, mezcla de estados
  de eventos).

### Reglas relacionadas

- **BR-PROD-POSITION-002** (`derogated`) — antecesora. Devolvía el catálogo completo cuando había eventos previos, sin filtrar por equipos. Esta regla la sucede aplicando el filtro `P ∪ N ∪ E`.
- **BR-PROD-POSITION-001** — Acumulación de pesos. Comparte la constante `INITIAL_WEIGHING_PROCESS_ID` (definida junto a `P` en `shared/process.ts`) pero opera sobre la dimensión "acumulación", no "composición del catálogo".
- **BR-PROD-HEADER-001 / 002 / 003** — Cascadas que mueven `position.status` y `header.status`. Esta regla deliberadamente no depende del status para no acoplarse a esas cascadas.

---

## BR-PROD-POSITION-007 — Oferta de combinaciones de equipos asignables

| Campo      | Valor                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                 |
| Severidad  | `blocking`                                                                               |
| Origen     | `openspec/changes/archive/2026-08-26-add-position-room-equipment-selectors/proposal.md`  |
| Trigger en | `production-planning/production-order-position` (asignación de recursos en el formulario) |
| Efecto en  | `production-order-position.{roomIds, equipments}`                                        |

### Enunciado

Los equipos se asignan a un position como **combinaciones equipo × formato**, restringidas
por el centro de producción del header: equipos `STATIONARY` cuyo `roomId` pertenece a las
salas seleccionadas, más equipos `MOBILE` del centro. Sin salas seleccionadas no hay oferta.
La selección es siempre subconjunto de la oferta: quitar salas elimina las combinaciones que
dejan de ser ofertables, y quitar la última sala vacía toda la selección, MOBILE incluida
(una selección invisible para el usuario no debe persistirse).

### Casos exhaustivos

| # | Estado de salas / centro                                   | Oferta / efecto sobre la selección                                              |
| - | ----------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1 | Sin salas seleccionadas                                     | Sin oferta; el selector de equipos no se muestra                                 |
| 2 | Sala X seleccionada                                         | STATIONARY de X expandido por formato + MOBILE del centro expandido por formato  |
| 3 | Equipo con 2 formatos                                       | 2 opciones distinguibles ("equipo (formato)")                                    |
| 4 | Equipo sin formatos                                         | 1 opción sin sufijo (formato `null` en el snapshot)                              |
| 5 | Se quita la sala de un STATIONARY seleccionado (queda otra) | Caen sus combinaciones; las MOBILE sobreviven                                    |
| 6 | Se quita la última sala                                     | Selección completa vacía, MOBILE incluida                                        |
| 7 | Centro no resoluble (`null`)                                | Oferta vacía, aunque exista catálogo cargado de un centro anterior               |

### Implementa

- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.ts:99` — `assignableEquipmentOptions`: composición de la oferta (STATIONARY de las salas ∪ MOBILE del centro, expansión por formato).
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.ts:135` — `retainAssignableSelection`: invariante selección ⊆ oferta.
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.ts:267` — `dialogOptionsFor`: oferta vacía sin centro resoluble (caso 7).
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/use-equipment-selection.ts:108` — effect de invalidación con guard de catálogo cargado (`equipmentOptions().length > 0`): la invalidación no se ejecuta antes de que la oferta exista, para no borrar selecciones persistidas por carrera.
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/production-order-position-list.component.ts` — `loadDialogOptions`: carga de catálogos filtrada server-side por `productionCenterId`.

La regla se aplica solo en el cliente: el backend acepta el jsonb tal cual llega. El
formulario es hoy el único productor del campo.

### Tests

- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.spec.ts` — describes `assignableEquipmentOptions` (casos 1-4 y no-oferta de STATIONARY de salas no seleccionadas), `retainAssignableSelection` (casos 5-6) y `dialogOptionsFor` (caso 7).
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/production-order-position-form-embed.component.spec.ts` — test de la carrera: la selección hidratada sobrevive con el catálogo aún vacío.

### Reglas relacionadas

- **BR-PROD-POSITION-008** — Refresco del snapshot: gobierna QUÉ se copia al confirmar la combinación que esta regla ofrece.

---

## BR-PROD-POSITION-008 — Refresco del snapshot solo en reasignación

| Campo      | Valor                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                 |
| Severidad  | `blocking`                                                                               |
| Origen     | `openspec/changes/archive/2026-08-26-add-position-room-equipment-selectors/proposal.md`  |
| Trigger en | `production-planning/production-order-position` (submit del formulario)                  |
| Efecto en  | `production-order-position.equipments` (jsonb)                                           |

### Enunciado

`equipments` es un **snapshot del momento de asignación**: cada entrada copia
`equipmentId`/`equipmentName`, el formato de la combinación y `equipmentProcesses` desde
`equipment.processes` al asignar. Una combinación que permanece seleccionada conserva sus
valores aunque el equipo cambie después; refrescar exige quitar y volver a añadir la
combinación (reasignación). Toda entrada — preservada incluida — se reescribe por
**proyección campo a campo** del contrato documentado en el YAML, descartando claves ajenas
(p. ej. el `__typename` de Apollo presente en filas legacy).

### Casos exhaustivos

| # | Operación en el formulario                                    | Resultado en el snapshot                                                        |
| - | -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1 | Añadir una combinación nueva                                   | Entrada fresca copiada del catálogo vigente                                      |
| 2 | Mantener una combinación; los procesos del equipo cambiaron    | Valores previos intactos (sin sincronización)                                    |
| 3 | Quitar y volver a añadir la misma combinación                  | Entrada refrescada con el catálogo vigente                                       |
| 4 | Editar y guardar una fila legacy con `__typename`              | Claves normalizadas al contrato; valores preservados                             |
| 5 | Guardar sin combinaciones seleccionadas                        | `[]`                                                                             |
| 6 | Combinación de un equipo sin formatos                          | `equipmentFormatId` y `equipmentFormatName` a `null`                             |

### Implementa

- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.ts:195` — `buildPositionEquipments`: composición por proyección lista-blanca (cita `@rule BR-PROD-POSITION-006`), preservación de valores de entradas que permanecen.
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.ts:236` — `initialEquipmentSelectionKeys`: hidratación de la selección en edición desde el snapshot persistido.
- `cliter/production-planning/production-order-position.aurora.yaml` — campo `equipments`: nota de dominio y shape TypeScript del contrato (`PositionEquipments`).

### Tests

- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.spec.ts` — describes `buildPositionEquipments` (casos 1-6, incluida la normalización de `__typename`) e `initialEquipmentSelectionKeys`.

### Reglas relacionadas

- **BR-PROD-POSITION-006** — consume `equipments[*].equipmentProcesses[*].id` para componer el catálogo de procesos de eventos; este snapshot es su productor.
- **BR-PROD-POSITION-007** — Oferta de combinaciones: gobierna QUÉ combinaciones pueden llegar a este snapshot.

---

## BR-PROD-POSITION-009 — Oferta de operarios asignables por el role configurado

| Campo      | Valor                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                 |
| Severidad  | `blocking`                                                                               |
| Origen     | `openspec/changes/archive/2026-08-27-add-position-operator-selector/proposal.md`         |
| Trigger en | `production-planning/production-order-position` (asignación de operarios en el formulario) |
| Efecto en  | pivot `account-production-order-position` (relación m2m `accounts`)                      |

### Enunciado

Los operarios de un position se eligen entre las cuentas IAM que tienen el role identificado
por la clave-valor `productionPlanning.operatorAccount.roleId` (tools). El backend compone la
oferta; si la clave falta, está inactiva o no hay cuentas con el role, devuelve lista vacía
sin error, el selector no se muestra y el payload omite `accountIds` (campo ausente = no
tocar el pivot). El filtro por role acota la **oferta**, no valida la entrada: un payload con
cuentas sin el role se acepta (límite conocido, declarado en el proposal del change).

### Casos exhaustivos

| # | Situación                                                       | Resultado                                                                  |
| - | ---------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1 | Clave activa con valor y cuentas con el role                     | Oferta con esas cuentas, etiqueta "nombre apellidos (username)"              |
| 2 | Clave ausente, inactiva o sin cuentas con el role                | Oferta `[]`; selector oculto; el payload omite `accountIds` (sin borrado)    |
| 3 | Primer fetch del catálogo falla (error de red)                   | El flag de memoización se resetea; la siguiente apertura del dialog reintenta |
| 4 | Edición de un position con operarios asignados                   | Selector inicializado desde la relación `accounts` (eager-load por constraint) |
| 5 | `accountIds` ausente en el update                                | Pivot intacto (semántica "no tocar")                                          |
| 6 | `accountIds` presente en create/update                           | Pivot reconciliado por diferencia de conjuntos (altas y bajas)                |
| 7 | Payload con `accountId` de una cuenta SIN el role                | Aceptado — la validación cubre la oferta, no la entrada (límite conocido)     |

### Nota de implementación

La caché del key-value (`ToolsKeyValueConfigService`) es cache-first con TTL infinito y la
mutación del panel de administración no la invalida: cambiar la clave en runtime no surte
efecto hasta reiniciar el proceso backend.

### Implementa

- `backend/src/@app/production-planning/production-order-position/application/get-operator-accounts/production-planning-get-operator-accounts-production-order-position.handler.ts:29-39` — lee la clave vía `TOOLS_KEY_VALUE_CONFIG` y delega en el puerto lector; `[]` si la clave falta o está inactiva.
- `backend/src/@bridges/production-planning/operator-account/adapters/iam-operator-account-reader.adapter.ts:28-31` — filtra cuentas con `where: { roles: { id: { eq: roleId } } }` y eager-load de `user` para las etiquetas.
- `backend/src/@app/production-planning/production-planning.seed.ts:593` — siembra de la clave `productionPlanning.operatorAccount.roleId`.
- `backend/src/@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository.ts:48-121` — hooks `createdAggregateHook`/`updatedByIdAggregateHook`: reconciliación del pivot por diferencia de conjuntos.
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.ts:305` (`operatorAccountOptions`), `:318` (`initialAccountIds`), `:334` (`accountIdsPayloadPatch` — la guarda omit-when-hidden).
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/production-order-position-list.component.ts:460` — `loadOperatorAccounts`: carga única memoizada con reset del flag en error.

### Tests

- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/data-access/production-order-position.derive.spec.ts:594` (`operatorAccountOptions`), `:655` (`initialAccountIds`), `:673` (`accountIdsPayloadPatch`, los cuadrantes catálogo × modo × selección).
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/production-order-position-list.component.spec.ts` — reintento tras error del fetch (caso 3).
- `frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/production-order-position-form-embed.component.spec.ts` — inicialización y payload en edición.

### Reglas relacionadas

- **BR-PROD-POSITION-007** — mismo patrón de oferta acotada para las combinaciones equipo × formato; los operarios son el tercer recurso del mismo dialog.
- **BR-PROD-POSITION-008** — a diferencia del snapshot de equipos, `accounts` es una relación real (pivot), no una copia: no hay semántica de "refresco".

---

## BR-PROD-POSITION-010 — Cascada por delta del peso por cubo de proceso al editar un evento DONE, incluido el traslado entre cubos al cambiar de proceso

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | openspec/changes/archive/2026-10-08-event-edit-cascade-recompute/proposal.md |
| Trigger en | `production-planning/production-order-position-event` (edición de un evento `DONE`) |
| Efecto en  | `production-planning/production-order-position.{totalWeight, totalProcessedWeight}` |
|            | `production-planning/production-order-header.{totalWeight, totalProcessedWeight}` |

### Enunciado

Al editar un evento `DONE`, su aportación de peso se retira del cubo del proceso almacenado y se suma al cubo del proceso resultante, en lote y campaña (`INITIAL_WEIGHING` alimenta `totalWeight`, `PRIMARY_CONDITIONING` alimenta `totalProcessedWeight`, cualquier otro proceso no alimenta ninguno). En el mismo cubo el efecto neto es `nuevo - antiguo`; un peso `null` cuenta como 0.

### Diagrama de cascada

```
updateById(event)  [evento DONE]
  |
  v  misma transaccion que BR-PROD-HEADER-009
bucket(processId almacenado)  --  retira  -pesoAntiguo
bucket(processId resultante)  --  suma    +pesoNuevo
  |        (mismo cubo: -antiguo + nuevo = delta neto)
  v
deltas {totalWeight?, totalProcessedWeight?, totalDuration?}  (sin ceros)
  |
  +--> position  SET col = COALESCE(col, 0) + delta
  |
  +--> header    SET col = COALESCE(col, 0) + delta
```

### Casos exhaustivos

Pesos en gramos. Cubo A = `totalWeight` (`INITIAL_WEIGHING`); cubo B = `totalProcessedWeight` (`PRIMARY_CONDITIONING`). Evento almacenado: proceso `INITIAL_WEIGHING`, peso 50000, salvo indicación.

| # | Proceso almacenado | Edición | Delta en cubo A | Delta en cubo B |
| - | ------------------ | ------- | --------------- | --------------- |
| 1 | `INITIAL_WEIGHING` | peso 60000 | +10000 | sin cambio |
| 2 | `INITIAL_WEIGHING` | proceso a `PRIMARY_CONDITIONING` | -50000 | +50000 |
| 3 | `INITIAL_WEIGHING` | proceso a `PRIMARY_CONDITIONING` y peso 52000 | -50000 | +52000 |
| 4 | otro proceso (sin cubo) | peso 60000 | sin cambio | sin cambio |
| 5 | `INITIAL_WEIGHING` | proceso a otro sin cubo | -50000 | sin cambio |
| 6 | otro proceso (sin cubo) | proceso a `PRIMARY_CONDITIONING` | sin cambio | +50000 |
| 7 | `INITIAL_WEIGHING`, peso almacenado `null` | peso 3000 | +3000 | sin cambio |
| 8 | `INITIAL_WEIGHING` | peso a `null` | -50000 | sin cambio |
| 9 | cualquiera, evento `IN_PROGRESS` | cualquier edición | sin cambio | sin cambio |
| 10 | cualquiera | mover el evento a otro lote (`productionOrderPositionId`) | rechazado: 400 `BAD_USER_INPUT`, nada cambia | rechazado |

El caso 10 no es un traslado entre lotes: `productionOrderPositionId` es `createOnly` (ver BR-PROD-EVENT-003), de modo que la cascada solo toca el lote almacenado.

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:51` — `WEIGHT_BUCKET_BY_PROCESS`: mapeo proceso a cubo (mismas constantes de `shared/process.ts` que `finish-production`).
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:67` — `accumulatorDeltas`: retira el peso antiguo de su cubo, suma el nuevo al suyo y descarta ceros.
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:193` — calcula los deltas con pesos `?? 0` y proceso almacenado vs resultante.
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:213` — aplica el mismo mapa de deltas a lote (`:213`) y campaña (`:214`).
- `backend/src/@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository.ts:133` y `backend/src/@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository.ts:57` — `incrementAccumulators` atómico con `COALESCE`.
- `cliter/production-planning/production-order-position-event.aurora.yaml:35` — `productionOrderPositionId` declarado `createOnly`.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.spec.ts` — `weight delta by process bucket` > `'moves newWeight - oldWeight inside the same bucket'` (caso 1), `'moves the weight between buckets when the process changes'` (2), `'moves the NEW weight into the new bucket and removes the OLD weight from the old one'` (3), `'contributes nothing for a process without bucket'` (4), `'subtracts the old weight when leaving a bucket for a process without bucket'` (5), `'adds the weight when entering a bucket from a process without bucket'` (6), `'counts a null stored weight as 0'` (7), `'counts a weight cleared to null as 0'` (8); `IN_PROGRESS event` > `'touches no accumulator and leaves totalDuration out of the update'` (9).
- `backend/test/acceptance/production-planning/production-order-position-event-edit-cascade.e2e-spec.ts` — `'recomputes the duration and moves duration and weight between buckets on lot and campaign'` (caso 2 contra la base real, en lote y campaña) y `'answers 400 and leaves both lots unchanged when the event is moved to another lot'` (caso 10).

### Reglas relacionadas

- **BR-PROD-POSITION-001** — `extiende`: sigue rigiendo la acumulación de peso por proceso al finalizar el evento y fija el mapeo de cubos; esta regla lo complementa al editar. No se repite aquí su tabla de casos.
- **BR-PROD-HEADER-009** — mismo handler y misma transacción: recálculo y delta de duración.
- **BR-PROD-EVENT-003** — validaciones previas y `productionOrderPositionId` de solo creación.
