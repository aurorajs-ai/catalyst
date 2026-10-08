---
bounded_contexts:
  - production-planning
aggregates:
  - production-planning/production-order-header
  - production-planning/production-order-position
  - production-planning/production-order-position-event
last_updated: 2026-10-08
keywords:
  - production order header
  - cabecera de orden de producción
  - cascada de IN_PROGRESS al crear evento
  - in-progress cascade on event creation
  - revert PENDING al borrar evento
  - revert cascade on event delete
  - startDate header
paths:
  - backend/src/@app/production-planning/production-order-header/**
  - backend/src/@api/production-planning/production-order-header/**
  - backend/src/@app/production-planning/production-order-position/**
  - backend/src/@api/production-planning/production-order-position/**
  - backend/src/@app/production-planning/production-order-position-event/**
  - backend/src/@api/production-planning/production-order-position-event/**
  - frontend/src/app/domains/admin/apps/production-planning/production-order-header/**
  - frontend/src/app/domains/admin/apps/production-planning/production-order-position/**
  - frontend/src/app/domains/admin/apps/production-planning/production-order-position-event/**
---

# Reglas de Production Order Header

> **Catálogo importado verbatim del repo legacy `aurora` (2026-07-13, change
> `add-production-planning-bc`)**: identificadores y semántica preservados; las
> secciones `### Implementa` y `### Tests` citan el código portado a catalyst
> (handlers Drizzle en `@app/<bc>/<module>/application/<op>/`, no los handlers
> CQRS legacy de `@api`).

> **Glosario**:
>
> - **Header**: cabecera de la orden de producción. Agrupa positions (lotes
>   individuales).
> - **Position**: lote individual dentro de una orden. Tiene su propio ciclo
>   de estados.
> - **Event**: actividad registrada sobre un position (proceso productivo
>   concreto: pesado, condicionado, etc.). Tiene estados `IN_PROGRESS` y
>   `DONE`.
> - **startDate del header**: fecha en que la orden empezó a producirse.
>   Inicialmente `null`; se establece en cuanto el primer evento entra en
>   producción.

> **Estados de cada agregado** (referenciados a lo largo de este archivo):
>
> | Agregado | Estados                                                     |
> | -------- | ----------------------------------------------------------- |
> | Event    | `IN_PROGRESS`, `DONE`                                       |
> | Position | `PENDING`, `IN_PROGRESS`, `ON_HOLD`, `DONE`                 |
> | Header   | `PENDING`, `PROVISIONED`, `CANCELLED`, `IN_PROGRESS`, `ON_HOLD`, `DONE` |

---

## BR-PROD-HEADER-001 — Cascada de IN_PROGRESS al crear el primer evento

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | retro-documentada desde código existente                               |
| Trigger en | `production-planning/production-order-position-event` (creación)       |
| Efecto en  | `production-planning/production-order-position.{status, startDate}`    |
|            | `production-planning/production-order-header.{status, startDate}`      |

> **[CORREGIDO 2026-05-14 vía change `reopen-campaign-on-position-creation`]**:
> el enunciado anterior describía la cascada de `header.status` como
> condicionada por `header.startDate === null`. En realidad el código aplica
> `header.status = IN_PROGRESS` de forma **incondicional** al crear un evento.
> Sólo el campo `header.startDate` se condiciona (se establece a NOW() únicamente
> si era `null`, para no sobrescribir histórico). La misma corrección aplica al
> nivel del position: `position.status = IN_PROGRESS` siempre, `position.startDate`
> se sella sólo si era `null`. Esta corrección documental no implica cambio de
> comportamiento ni derogación de la regla; el código no se ha modificado.

### Enunciado

Cuando se crea un evento sobre un position:

- El `position` pasa **siempre** a `status = IN_PROGRESS`. El campo
  `position.startDate` se establece a `NOW()` únicamente si era `null` (no se
  sobrescribe histórico).
- El `header` asociado pasa **siempre** a `status = IN_PROGRESS`. El campo
  `header.startDate` se establece a `NOW()` únicamente si era `null` (no se
  sobrescribe histórico).

Esta cascada es la entrada-en-producción del position y del header. Cuando se
combina con la cascada de re-apertura definida por
[BR-PROD-HEADER-006](#) (re-apertura al añadir position sobre header `DONE`),
permite que un header previamente cerrado vuelva a `IN_PROGRESS` al crearse
el primer evento del position re-añadido, preservando el `startDate`
histórico de la primera apertura.

### Diagrama de cascada

```
create(event)
  │
  ▼
position.status = IN_PROGRESS   ← incondicional
position.startDate = NOW()      ← sólo si era null
  │
  ▼
header.status = IN_PROGRESS     ← incondicional
header.startDate = NOW()        ← sólo si era null
```

### Casos exhaustivos

| # | Estado position antes | header.startDate antes | Tras crear evento, position queda  | Tras crear evento, header queda                          |
| - | --------------------- | ---------------------- | ---------------------------------- | --------------------------------------------------------- |
| 1 | PENDING               | null                   | IN_PROGRESS + startDate=NOW()      | IN_PROGRESS + startDate = NOW()                           |
| 2 | PENDING               | NOT null               | IN_PROGRESS + startDate preservado | IN_PROGRESS + startDate preservado                        |
| 3 | IN_PROGRESS           | NOT null               | IN_PROGRESS (sin cambio de status, startDate preservado) | IN_PROGRESS (sin cambio efectivo)        |
| 4 | ON_HOLD               | NOT null               | **[VERIFICAR]** El código aplica IN_PROGRESS; confirmar UX | **[VERIFICAR]** Idem                  |
| 5 | DONE                  | NOT null               | **[VERIFICAR]** El handler no bloquea; operativamente puede no tener sentido | **[VERIFICAR]** Idem    |

### Asunciones a verificar

- **[VERIFICAR caso 4]**: si un position está en `ON_HOLD` (porque previamente
  todos sus eventos se finalizaron pero no se ha cerrado la orden), ¿al crear
  un nuevo evento vuelve a `IN_PROGRESS`? El handler actualiza siempre, pero
  no he confirmado si la pre-validación admite la creación con position en
  `ON_HOLD`.
- **[VERIFICAR caso 5]**: ¿se permite crear eventos sobre un position en
  `DONE`? El handler no parece bloquearlo, pero operativamente puede no tener
  sentido.

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/create/production-planning-create-production-order-position-event.handler.ts`
  — el handler ejecuta la cascada tras persistir el evento: position →
  `IN_PROGRESS` con sello condicional de `startDate` (spread
  `...(position.startDate ? {} : { startDate: ... })`), y a continuación
  header → `IN_PROGRESS` con el mismo sello condicional. Cita `@rule
  BR-PROD-HEADER-001` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/create/production-planning-create-production-order-position-event.handler.spec.ts`
  — suite TDD que cubre los casos 1, 2 y 3 de la tabla (cascada incondicional
  de status + sello condicional de `startDate` en position y header).

### Reglas relacionadas

- **BR-PROD-HEADER-002** — cascada inversa (revert al borrar el último
  evento). Implementada en catalyst en el delete handler del evento.
- **BR-PROD-HEADER-003** — cascada al **finalizar** evento (transición
  `IN_PROGRESS → DONE`), que pasa el position a `ON_HOLD` y potencialmente el
  header a `ON_HOLD`.
- **BR-PROD-POSITION-003** — regla hermana: sello de `position.startDate` en
  el mismo trigger (vive en `production-order-position.md`).

---

## BR-PROD-HEADER-002 — Revert por borrado del último evento

| Campo      | Valor                                                                       |
| ---------- | --------------------------------------------------------------------------- |
| Estado     | `active`                                                                    |
| Severidad  | `blocking`                                                                  |
| Origen     | propuesta de producto (operativa); implementada por OpenSpec change `revert-cascade-on-event-delete` |
| Trigger en | `production-planning/production-order-position-event` (borrado)            |
| Efecto en  | `production-planning/production-order-position.{status}`                    |
|            | `production-planning/production-order-header.{status, startDate}`           |

### Enunciado

El borrado de un evento solo se permite cuando éste está en estado
`IN_PROGRESS`; intentar borrar un evento `DONE` debe rechazarse con
`400 BadRequest`.

Cuando se borra un evento `IN_PROGRESS` que era el único asociado a un
position, ese position pasa a `PENDING`. Como consecuencia, si tras esa
transición todos los positions del header asociado están en `PENDING` o
`CANCELLED` (ninguno en `IN_PROGRESS`, `ON_HOLD` o `DONE`), el header
pasa a `PENDING` y su `startDate` se establece a `null`.

### Diagrama de cascada

```
delete(event)
  │
  ├─ guard: event.status === IN_PROGRESS ── no ──▶ 400 BadRequest
  ▼ sí
event.deletedAt = NOW()
  │
  ▼
count(events vivos del position) === 0 ?
  │
  ▼ sí
position.status = PENDING
  │
  ▼
count(positions del header
      con status NOT IN ('PENDING','CANCELLED')) === 0 ?
  │
  ▼ sí
header.status = PENDING
header.startDate = null
```

### Casos exhaustivos

| # | Estado evento | Era el único del position | Hermanas del position             | Acción | Position queda | Header queda                  |
| - | ------------- | ------------------------- | --------------------------------- | ------ | -------------- | ----------------------------- |
| 1 | IN_PROGRESS   | sí                        | todas PENDING                     | borrar | PENDING        | PENDING + `startDate = null`  |
| 2 | IN_PROGRESS   | sí                        | ≥1 en IN_PROGRESS, ON_HOLD o DONE | borrar | PENDING        | sin cambio                    |
| 3 | IN_PROGRESS   | no (quedan eventos vivos) | *                                 | borrar | sin cambio     | sin cambio                    |
| 4 | DONE          | *                         | *                                 | borrar | **rechazado**  | **rechazado** (400 BadRequest)|

> **Nota sobre `CANCELLED`**: la implementación legacy filtraba hermanas con
> `status NOT IN ('PENDING','CANCELLED')` de forma _future-proof_. Hoy
> `production-order-position` solo admite los estados `PENDING`,
> `IN_PROGRESS`, `ON_HOLD` y `DONE` (ver
> `cliter/production-planning/production-order-position.aurora.yaml`),
> por lo que la rama `CANCELLED` quedaba inactiva.
>
> **[NOTA DE MIGRACIÓN 2026-07-13 — import a catalyst]**: la implementación
> catalyst usa `status: { ne: PENDING }` en lugar del `NOT IN (PENDING,
> CANCELLED)` legacy, porque `CANCELLED` no existe en el enum del position y
> la columna enum de Postgres rechazaría el valor fantasma. La semántica
> contra el enum vigente es idéntica; si en el futuro se extiende el enum del
> position con estados que no deban bloquear el revert, habrá que revisar el
> filtro (derogar + crear nueva regla).

### Decisiones cerradas

- **Solo se pueden borrar eventos `IN_PROGRESS`**. Borrar un evento `DONE`
  exigiría reversiones complejas sobre `position.duration`,
  `header.totalDuration` y pesos acumulados (BR-PROD-HEADER-004,
  BR-PROD-POSITION-001) que no se contemplan aquí. Se rechaza con
  `400 BadRequest`.
- **Hermanas que cuentan como "todas en PENDING"**: hoy solo `PENDING`.
  Cualquier hermana en `IN_PROGRESS`, `ON_HOLD` o `DONE` bloquea el revert
  global del header (ver nota de migración sobre el filtro).
- **Header en estados ≠ `IN_PROGRESS` con todas sus positions en
  `PENDING`/`CANCELLED`** tras la cascada: no debería ocurrir en operación
  normal (es una inconsistencia previa). Si llegara a darse, la cascada
  se aplica silenciosamente (header → `PENDING` + `startDate = null`),
  dejando el header coherente con sus positions.
- **Concurrencia**: producción es de baja concurrencia; no se atomiza el
  conteo. El read-modify-write se hace sin lock.
- **`startDate = null` vía comando**: el update parcial de catalyst admite
  `startDate: null` para limpiar el campo (verificado).

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/delete/production-planning-delete-production-order-position-event-by-id.handler.ts`
  — el handler ejecuta el flujo en tres pasos:
  1. **Guard**: rechaza con `BadRequestException` si
     `event.status !== IN_PROGRESS`.
  2. Tras el soft-delete, consulta eventos vivos del position; si 0,
     actualiza el position a `{ status: PENDING, startDate: null }`.
  3. Si el position pasó a `PENDING`, consulta positions del header con
     `status: { ne: PENDING }`; si 0, actualiza el header a
     `{ status: PENDING, startDate: null }`.
  Cita `@rule BR-PROD-HEADER-002` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/delete/production-planning-delete-production-order-position-event-by-id.handler.spec.ts`
  — suite TDD que cubre los 4 casos de la tabla + edge cases con hermanas en
  `IN_PROGRESS`/`ON_HOLD`.

### Reglas relacionadas

- **BR-PROD-HEADER-001** — cascada simétrica al crear el primer evento.
  Implementada. Esta regla (002) es su inversa.
- **BR-PROD-HEADER-003** — cascada al finalizar evento. Define la
  transición `IN_PROGRESS → DONE` y complementa el extremo opuesto del
  ciclo de un evento.
- **BR-PROD-POSITION-004** — regla hermana: reset de `position.startDate` en
  el mismo trigger (vive en `production-order-position.md`).

---

## BR-PROD-HEADER-003 — Cascada al finalizar evento (transición a DONE)

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | retro-documentada desde código existente                               |
| Trigger en | `production-planning/production-order-position-event` (transición DONE)|
| Efecto en  | `production-planning/production-order-position-event.{status}`         |
|            | `production-planning/production-order-position.{status}`               |
|            | `production-planning/production-order-header.{status}`                 |

### Enunciado

Cuando se finaliza un evento (transición de `IN_PROGRESS` a `DONE`), el evento
pasa a `DONE` y el position al que pertenece pasa a `ON_HOLD`. Si tras esta
transición ningún position del header asociado está en `IN_PROGRESS`, el
header pasa también a `ON_HOLD`.

### Diagrama de cascada

```
finish(event)
  │
  ▼
event.status = DONE
  │
  ▼
position.status = ON_HOLD
  │
  ▼
count(positions del header con status === IN_PROGRESS) === 0 ?
  │
  ▼ sí
header.status = ON_HOLD
```

### Casos exhaustivos

| # | Eventos del position antes | Estado position antes | Hermanas del position           | Acción          | Position queda | Header queda                  |
| - | -------------------------- | --------------------- | ------------------------------- | --------------- | -------------- | ----------------------------- |
| 1 | 1× IN_PROGRESS             | IN_PROGRESS           | todas en estados ≠ IN_PROGRESS  | finaliza único  | ON_HOLD        | ON_HOLD                       |
| 2 | 1× IN_PROGRESS             | IN_PROGRESS           | ≥1 hermana en IN_PROGRESS       | finaliza único  | ON_HOLD        | sin cambio (sigue IN_PROGRESS) |
| 3 | 1× IN_PROGRESS + 1× DONE   | IN_PROGRESS           | *                               | finaliza el IN_PROGRESS | ON_HOLD | depende de hermanas         |
| 4 | 2+ × IN_PROGRESS           | IN_PROGRESS           | *                               | finaliza uno    | **[VERIFICAR]** ¿ON_HOLD aunque queden IN_PROGRESS? | **[VERIFICAR]** |

### Asunciones a verificar

- **[VERIFICAR caso 4]**: el handler actualiza `position.status = ON_HOLD` sin
  consultar si quedan eventos `IN_PROGRESS` en el position. Esto sugiere que un
  position con varios eventos finalizando no-secuencialmente pasaría a
  `ON_HOLD` aunque le queden eventos abiertos. Confirmar con producto si es
  comportamiento intencional o un bug latente.

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts`
  — handler que orquesta la transición (flujo de 7 pasos): evento → `DONE`
  (paso 3), position → `ON_HOLD` (pasos 5-6), y query de positions con
  `status: IN_PROGRESS`; si el array está vacío, header → `ON_HOLD` (paso 7).

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.spec.ts`
  — suite TDD del flujo completo (casos 1-3 de la tabla, cascada de estado +
  acumulaciones).

### Reglas relacionadas

- **BR-PROD-HEADER-001** — cascada simétrica al crear evento (transición
  `PENDING/ON_HOLD → IN_PROGRESS`). 003 es la simétrica al finalizar.
- **BR-PROD-POSITION-001** — acumulación de pesos por tipo de proceso al
  finalizar (efecto colateral del mismo handler).
- **BR-PROD-HEADER-004** — acumulación de duración (efecto colateral del
  mismo handler).

---

## BR-PROD-HEADER-004 — Acumulación de duración en position y header al finalizar evento

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | retro-documentada desde código existente                               |
| Trigger en | `production-planning/production-order-position-event` (transición DONE)|
| Efecto en  | `production-planning/production-order-position.duration`               |
|            | `production-planning/production-order-header.totalDuration`            |

### Enunciado

Cuando un evento se finaliza, la duración de la actividad (en segundos) se
acumula sobre `position.duration` y sobre `header.totalDuration`. La
operación es un incremento atómico (`COALESCE(col, 0) + delta`, una sola
sentencia por fila) dentro de la misma transacción que cierra el evento, pasa
el position a `ON_HOLD` y aplica la cascada al header: todo se confirma o se
revierte junto. El handler no lee el total previo para calcular la suma.

### Casos exhaustivos

| # | position.duration previa | header.totalDuration previa | Duración del evento | position queda | header queda |
| - | ------------------------- | --------------------------- | ------------------- | -------------- | ------------- |
| 1 | null                      | null                        | 120 s               | 120 s          | 120 s         |
| 2 | 300 s                     | 1200 s                      | 60 s                | 360 s          | 1260 s        |
| 3 | 0                         | 0                           | 0                   | 0              | 0             |

### Asunciones a verificar

- **[ASUNCIÓN]**: dos finalizaciones concurrentes sobre el mismo position/header
  no pierden ninguna acumulación, porque cada una incrementa en SQL en lugar de
  escribir un total leído antes. Un fallo a mitad del flujo no deja el evento en
  `DONE` con totales parciales: la transacción lo revierte todo y no se emite el
  aviso de actualización en vivo.

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.ts`
  — cálculo de `durationSeconds` (server-side, `Math.round((endAt - startAt) /
  1000)`) e incremento atómico (`incrementAccumulators`) sobre
  `position.totalDuration` y `header.totalDuration`, dentro de una única
  transacción (campos renombrados respecto al legacy: `duration` →
  `totalDuration` a nivel position).

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/finish-production/production-planning-finish-production-production-order-position-event.handler.spec.ts`
  — la suite TDD del handler cubre la acumulación de duración.

### Reglas relacionadas

- **BR-PROD-HEADER-003** — cascada de estado al finalizar (mismo trigger).
- **BR-PROD-POSITION-001** — acumulación de pesos (mismo trigger).
- **BR-PROD-HEADER-009** — `extiende` esta regla: al editar un evento `DONE`, recalcula la duración y aplica el delta sobre position y header en una transacción.

---

## BR-PROD-HEADER-005 — Cascada de DONE al header al cerrar el último position

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-13-close-position-and-cascade-end-date/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-position` (acción `close` desde admin) |
| Efecto en  | `production-planning/production-order-header.{status, endDate}`        |

### Enunciado

Tras el cierre exitoso de un position (ver
[BR-PROD-POSITION-005](./production-order-position.md)), el sistema consulta
los positions hermanos del mismo `productionOrderHeaderId` cuyo estado esté en
`(PENDING, IN_PROGRESS, ON_HOLD)`, excluyendo el position recién cerrado por
`id`. SI el conteo es CERO (todos los hermanos están en estado terminal:
`DONE` o, future-proof, `CANCELLED`), el sistema ejecuta la cascada al header:

1. `header.status = DONE`
2. `header.endDate = NOW()` — **sobrescribe siempre**, incluso si el campo ya
   tenía valor.

SI hay al menos un hermano no-terminal, el header NO se modifica.

### Diagrama de cascada

```
[BR-PROD-POSITION-005] cierra position
  │
  ▼
query(siblings con status IN (PENDING, IN_PROGRESS, ON_HOLD) AND id != position.id)
  │
  ▼
count === 0 ?
  │
  ▼ sí
header.status = DONE
header.endDate = NOW()  ← sobreescribe siempre
```

### Casos exhaustivos

| # | Hermanos del position recién cerrado                | Header queda                                  |
| - | --------------------------------------------------- | --------------------------------------------- |
| 1 | Sin hermanos                                        | DONE + endDate = NOW()                        |
| 2 | ≥1 hermano IN_PROGRESS                              | sin cambio                                    |
| 3 | ≥1 hermano ON_HOLD                                  | sin cambio                                    |
| 4 | ≥1 hermano PENDING                                  | sin cambio                                    |
| 5 | Todos los hermanos DONE                             | DONE + endDate = NOW() (cascada se dispara)   |
| 6 | header.endDate ya tenía valor previo + caso 5 ó 1   | DONE + endDate = NOW() (valor previo sobrescrito) |

### Implementa

- `backend/src/@app/production-planning/production-order-position/application/close/production-planning-close-production-order-position.handler.ts`
  — query de hermanos con `id: { ne: id }` + `status: { in: [PENDING,
  IN_PROGRESS, ON_HOLD] }`; si vacío, actualiza el header a `{ status: DONE,
  endDate: closedAt }` (el mismo `closedAt` del position). Cita `@rule
  BR-PROD-HEADER-005` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-position/application/close/production-planning-close-production-order-position.handler.spec.ts`
  — suite TDD que cubre los 6 casos exhaustivos, incluida la verificación
  `position.endDate === header.endDate`.
- `backend/test/acceptance/production-planning/production-order-position-close.e2e-spec.ts`
  — e2e HTTP REST del endpoint `close` (guard → 400, happy-path → 200).

### Reglas relacionadas

- **BR-PROD-POSITION-005** — cierre del position que dispara esta cascada.
- **BR-PROD-HEADER-001** — regla simétrica para `header.startDate` (cascada al
  ABRIR la campaña con el primer evento). Esta es la cascada al CERRAR.
- **BR-PROD-HEADER-004** — acumulación de duración. `header.totalDuration` NO
  se recalcula como `endDate - startDate` al editar/sobrescribir fechas; es
  decisión consciente.

---

## BR-PROD-HEADER-006 — Re-apertura del header al crear position sobre campaña DONE + guard CANCELLED en creación

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-14-reopen-campaign-on-position-creation/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-position` (creación)             |
| Efecto en  | `production-planning/production-order-header.{status, endDate}`        |

### Enunciado

Al crear un `production-order-position` sobre un header existente:

- **Guard CANCELLED**: si `header.status === CANCELLED`, el sistema rechaza la operación con `400 BadRequest` y mensaje "No se permite crear lotes sobre una campaña cancelada". El guard se evalúa ANTES de persistir el position, de modo que el position huérfano nunca se persiste.
- **Cascada de re-apertura**: si `header.status === DONE` al momento de crear el position, el sistema actualiza el header a `{ status: PENDING, endDate: null }` tras crear el position. Se preservan `startDate`, `totalDuration`, `totalWeight` y `totalProcessedWeight` del header (sólo se reescriben los dos campos del payload).

En cualquier otro estado del header (`PENDING`, `PROVISIONED`, `IN_PROGRESS`, `ON_HOLD`), el header no se modifica al crear el position.

La transición posterior `PENDING → IN_PROGRESS` la dispara [BR-PROD-HEADER-001](#br-prod-header-001--cascada-de-in_progress-al-crear-el-primer-evento) (corregida) cuando se cree el primer evento del position re-añadido. Como BR-PROD-HEADER-001 aplica `status = IN_PROGRESS` de forma incondicional y sólo condiciona `startDate` a `null`, la composición preserva el `startDate` histórico de la primera apertura.

### Diagrama de cascada

```
create(position)
  │
  ├─ load(header)
  ├─ guard: header.status === CANCELLED ── sí ──▶ 400 BadRequest (no se persiste nada)
  ▼ no
create(position, status=PENDING)
  │
  ▼
header.status === DONE ?
  │
  ▼ sí
update header:
  status = PENDING,
  endDate = null,
  (startDate, totalDuration, totalWeight, totalProcessedWeight preservados)
```

### Casos exhaustivos

| # | `header.status` antes | Acción                | Position creado | `header` tras la creación                           |
| - | --------------------- | --------------------- | --------------- | --------------------------------------------------- |
| 1 | PENDING               | crear position        | sí (PENDING)    | sin cambio                                          |
| 2 | PROVISIONED           | crear position        | sí (PENDING)    | sin cambio                                          |
| 3 | IN_PROGRESS           | crear position        | sí (PENDING)    | sin cambio                                          |
| 4 | ON_HOLD               | crear position        | sí (PENDING)    | sin cambio                                          |
| 5 | **DONE**              | **crear position**    | sí (PENDING)    | `status = PENDING`, `endDate = null`, resto preservado |
| 6 | **CANCELLED**         | **crear position**    | **rechazado**   | **rechazado** (400 BadRequest)                      |

### Idempotencia

La cascada es idempotente: dos creaciones consecutivas sobre el mismo header `DONE` producen el mismo estado final (header `PENDING` con `endDate = null`). La primera creación dispara la cascada; la segunda ya encuentra el header en `PENDING` y NO la dispara (la rama del caso 5 solo se activa cuando `header.status === DONE`).

### Implementa

- `backend/src/@app/production-planning/production-order-position/application/create/production-planning-create-production-order-position.handler.ts`
  — lectura del header, guard CANCELLED, creación del position con
  `status: PENDING` forzado server-side, y cascada de re-apertura si el header
  era `DONE`. Cita `@rule BR-PROD-HEADER-006` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-position/application/create/production-planning-create-production-order-position.handler.spec.ts`
  — suite TDD: guard CANCELLED (mensaje exacto + orden de evaluación previo a
  persistir), cascada DONE (payload exacto `{status: PENDING, endDate: null}`
  sin acumulados), estados no terminales sin cascada, idempotencia.

### Reglas relacionadas

- **BR-PROD-HEADER-001** (active, corregida) — al crear el primer evento del position re-añadido, sube el header de `PENDING` a `IN_PROGRESS` de forma incondicional, preservando `startDate`. Componente esencial del ciclo de reapertura.
- **BR-PROD-HEADER-005** — cascada simétrica de cierre (`close último position → DONE + endDate=NOW`). Esta regla (006) deshace ese cierre cuando se añade un position al header cerrado.
- **BR-PROD-HEADER-007** — guard `CANCELLED` para borrado de position. Misma defensa, distinto handler.
- **BR-PROD-HEADER-008** — al provisionar una campaña reabierta que conserva positions DONE históricos, sube directamente a `IN_PROGRESS` en lugar de degradar a `PROVISIONED`. Cierra el ciclo de reapertura.

---

## BR-PROD-HEADER-007 — Reevaluación del header tras borrar position + guard CANCELLED en borrado

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-14-reevaluate-header-status-on-position-changes/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-position` (borrado)              |
| Efecto en  | `production-planning/production-order-header.{status, startDate, endDate}` |

### Enunciado

Al borrar un `production-order-position` sobre un header existente:

- **Guard CANCELLED**: si `header.status === CANCELLED`, el sistema rechaza la operación con `400 BadRequest` y mensaje "No se permite borrar lotes de una campaña cancelada". Simétrico al guard de creación de [BR-PROD-HEADER-006](#br-prod-header-006--re-apertura-del-header-al-crear-position-sobre-campaña-done--guard-cancelled-en-creación).
- **Cascada de reevaluación**: tras el borrado exitoso, el sistema consulta las hermanas vivas restantes (paranoid filter excluye el position recién borrado y cualquier soft-deleted previo) y aplica una matriz determinista sobre el conjunto de status de las hermanas. El header pasa al estado derivado y sus fechas se ajustan según corresponda.

Los acumulados (`totalDuration`, `totalWeight`, `totalProcessedWeight`) se preservan en todos los casos.

### Diagrama de cascada

```
delete(position)
  │
  ├─ load(position) y load(header)
  ├─ guard: header.status === CANCELLED ── sí ──▶ 400 BadRequest
  ▼ no
soft-delete del position
  │
  ▼
load siblings (status de las hermanas vivas; paranoid excluye al borrado)
  │
  ▼
aplicar matriz de 6 casos sobre el Set de status:
  - vacío                                    → PENDING + startDate=null + endDate=null
  - has(IN_PROGRESS)                         → IN_PROGRESS + endDate=null (startDate preservado)
  - has(ON_HOLD) sin IN_PROGRESS             → ON_HOLD + endDate=null (startDate preservado)
  - has(DONE) ∧ has(PENDING) sin activos     → ON_HOLD + endDate=null (startDate preservado)
  - todas DONE                               → DONE + endDate=NOW (startDate preservado)
  - todas PENDING                            → PENDING + startDate=null + endDate=null
  │
  ▼
update header(...)
  (totalDuration, totalWeight, totalProcessedWeight preservados)
```

### Casos exhaustivos

| # | Hermanas vivas restantes                                | `header.status` | `header.startDate` | `header.endDate` |
| - | ------------------------------------------------------- | --------------- | ------------------ | ---------------- |
| 1 | (vacío) — era el último position                        | PENDING         | `null`             | `null`           |
| 2 | Todas en `DONE`                                         | DONE            | preservado         | `NOW()`          |
| 3 | Todas en `PENDING`                                      | PENDING         | `null`             | `null`           |
| 4 | Mezcla `DONE` + `PENDING` (sin `IN_PROGRESS`, sin `ON_HOLD`) | ON_HOLD     | preservado         | `null`           |
| 5 | ≥1 en `IN_PROGRESS` (cualquier mezcla)                  | IN_PROGRESS     | preservado         | `null`           |
| 6 | ≥1 en `ON_HOLD` y ninguna en `IN_PROGRESS`              | ON_HOLD         | preservado         | `null`           |

**Precedencia del cómputo** (orden de evaluación sobre el Set de status, importante para tests):

1. `length === 0` → caso 1.
2. `has(IN_PROGRESS)` → caso 5 (prevalece sobre todo).
3. `has(ON_HOLD)` (sin `IN_PROGRESS`) → caso 6 (prevalece sobre mezcla DONE+PENDING).
4. `has(DONE) && has(PENDING)` → caso 4.
5. Sólo `DONE` → caso 2.
6. Sólo `PENDING` → caso 3.

### Semántica unificada

El caso 4 (hermanas `{DONE, PENDING}`) resuelve a `ON_HOLD`, NO a `IN_PROGRESS`. Esto es coherente con [BR-PROD-HEADER-003](#br-prod-header-003--cascada-al-finalizar-evento-transición-a-done): `IN_PROGRESS` requiere al menos un position en `IN_PROGRESS`. Sin positions activos, el header refleja pausa aunque tenga trabajo previo (`DONE`) y trabajo pendiente (`PENDING`). Las dos rutas posibles para llegar a `{DONE, PENDING}` (finalizar último evento vía BR-003 o borrar último position no-DONE vía esta regla) convergen en el mismo `header.status = ON_HOLD`.

### Implementa

- `backend/src/@app/production-planning/production-order-position/application/delete/production-planning-delete-production-order-position-by-id.handler.ts`
  — handler con guard CANCELLED + soft-delete + consulta de hermanas + update
  del header; el método privado `computeHeaderCascade()` implementa el
  algoritmo de precedencia sobre el Set de status. Cita `@rule
  BR-PROD-HEADER-007` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-position/application/delete/production-planning-delete-production-order-position-by-id.handler.spec.ts`
  — suite TDD: guard CANCELLED, matriz de 6 casos con sub-casos de
  precedencia, preservación de acumulados, orden de operaciones.

### Reglas relacionadas

- **BR-PROD-HEADER-002** — revert por borrado del último evento. Caso 3 de esta regla (todas hermanas en `PENDING`) replica el mismo efecto sobre el header (`PENDING + startDate=null`), pero con trigger distinto (borrado de position vs borrado de evento).
- **BR-PROD-HEADER-003** — cascada al finalizar evento. Comparte la semántica "sin positions IN_PROGRESS → ON_HOLD". El caso 4 de esta regla converge en el mismo `header.status`.
- **BR-PROD-HEADER-005** — cierre manual del último position → `DONE + endDate=NOW`. El caso 2 de esta regla converge en el mismo efecto cuando todas las hermanas restantes son `DONE`.
- **BR-PROD-HEADER-006** — guard `CANCELLED` para creación de position. Mismo guard, distinto handler.

---

## BR-PROD-HEADER-008 — Provision con `targetStatus` parametrizado por positions DONE históricos

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | `openspec/changes/archive/2026-05-14-reevaluate-header-status-on-position-changes/proposal.md` (repo legacy) |
| Trigger en | `production-planning/production-order-header` (acción `provision`)     |
| Efecto en  | `production-planning/production-order-header.{status}`                 |

### Enunciado

Al aprovisionar un `production-order-header`, el sistema determina el `targetStatus` en función de si existe al menos un `production-order-position` en estado `DONE` asociado:

- Si NO existe ningún position en `DONE` para el header → `targetStatus = PROVISIONED` (comportamiento legacy).
- Si existe AL MENOS un position en `DONE` para el header → `targetStatus = IN_PROGRESS`. La campaña ya fue iniciada en el pasado (típicamente porque fue reabierta vía [BR-PROD-HEADER-006](#br-prod-header-006--re-apertura-del-header-al-crear-position-sobre-campaña-done--guard-cancelled-en-creación)); bajarla a `PROVISIONED` sería un retroceso semántico.

`header.startDate` y `header.endDate` se preservan en ambas ramas (no se tocan). Los acumulados (`totalDuration`, `totalWeight`, `totalProcessedWeight`) tampoco se modifican durante la provision.

El guard preexistente "sólo headers en `PENDING` pueden provisionarse" se mantiene: intentar provisionar un header en otro estado se rechaza con `400 BadRequest` y la consulta de positions `DONE` ni siquiera se ejecuta (el guard evalúa antes).

> **[NOTA DE MIGRACIÓN 2026-07-13]**: en catalyst el guard de estado PENDING
> vive en la capa de dominio/handler estándar; el handler `provision` portado
> resuelve el `targetStatus` con la misma consulta `limit: 1` de positions
> `DONE`, y el update parcial de catalyst preserva fechas y acumulados
> simplemente omitiéndolos del payload (sin el patrón de VOs `undefined` del
> legacy Sequelize).

### Diagrama de cascada

```
provision(header)
  │
  ├─ load(header) ── no existe ──▶ 404 NotFound
  ▼
query positions WHERE productionOrderHeaderId = id AND status = DONE LIMIT 1
  │
  ▼
length >= 1 ?
  │
  ├─ sí ──▶ targetStatus = IN_PROGRESS
  └─ no ──▶ targetStatus = PROVISIONED
  │
  ▼
update header(status = targetStatus)
  (startDate, endDate, totalDuration, totalWeight, totalProcessedWeight preservados)
```

### Casos exhaustivos

| # | `header.status` antes | Positions en `DONE` asociados | Resultado                                                |
| - | --------------------- | ----------------------------- | -------------------------------------------------------- |
| 1 | PENDING               | 0                             | `header.status = PROVISIONED`, fechas y acumulados preservados |
| 2 | PENDING               | ≥1                            | `header.status = IN_PROGRESS`, fechas y acumulados preservados |
| 3 | PROVISIONED           | irrelevante                   | `400 BadRequest` "Only PENDING production orders can be provisioned" (consulta de positions DONE NO se ejecuta) |
| 4 | IN_PROGRESS           | irrelevante                   | `400 BadRequest` (mismo guard)                          |
| 5 | ON_HOLD               | irrelevante                   | `400 BadRequest` (mismo guard)                          |
| 6 | DONE                  | irrelevante                   | `400 BadRequest` (mismo guard)                          |
| 7 | CANCELLED             | irrelevante                   | `400 BadRequest` (mismo guard)                          |

### Composición con BR-PROD-HEADER-006 (reapertura)

El escenario típico de uso del caso 2 es:

1. Una campaña termina (`DONE`) tras cerrar todos sus lotes (BR-PROD-HEADER-005).
2. Se añade un nuevo lote a la campaña ya terminada → BR-PROD-HEADER-006 reabre el header a `PENDING` preservando `startDate` histórico, acumulados y los positions `DONE` previos.
3. El operario provisiona la campaña reabierta → esta regla detecta los positions `DONE` históricos y sube directamente a `IN_PROGRESS`, sin pasar por `PROVISIONED`.

Sin esta regla, el paso 3 degradaría una campaña que ya tenía trabajo histórico a `PROVISIONED`, lo que sería incorrecto operativamente.

### Implementa

- `backend/src/@app/production-planning/production-order-header/application/provision/production-planning-provision-production-order-header.handler.ts`
  — load del header (404 si no existe), consulta de positions `DONE` con
  `limit: 1`, decisión de `targetStatus` y update parcial `{ id, status:
  targetStatus }` (fechas y acumulados preservados por omisión). Cita `@rule
  BR-PROD-HEADER-008` en su JSDoc.

### Tests

- `backend/src/@app/production-planning/production-order-header/application/provision/production-planning-provision-production-order-header.handler.spec.ts`
  — suite TDD: `targetStatus` según positions DONE (0 → `PROVISIONED`, ≥1 →
  `IN_PROGRESS`, `QueryStatement` exacto con `limit: 1`) y casos de guard.

### Reglas relacionadas

- **BR-PROD-HEADER-006** — reapertura del header al añadir position sobre campaña `DONE`. Esta regla (008) cierra el ciclo: cuando el usuario reabre una campaña y luego la provisiona, va directo a `IN_PROGRESS` en lugar de degradar a `PROVISIONED`.
- **BR-PROD-HEADER-001** — sube el header a `IN_PROGRESS` al crear el primer evento. Esta regla (008) y la 001 son rutas distintas para alcanzar `IN_PROGRESS` desde `PENDING`: 008 sin crear evento (basta con tener positions DONE históricos), 001 con creación de evento (basta con el primer trigger productivo).

---

## BR-PROD-HEADER-009 — Recálculo de la duración y cascada por delta a lote y campaña al editar un evento DONE, atómica y en una transacción

| Campo      | Valor                                                                  |
| ---------- | ---------------------------------------------------------------------- |
| Estado     | `active`                                                               |
| Severidad  | `blocking`                                                             |
| Origen     | openspec/changes/archive/2026-10-08-event-edit-cascade-recompute/proposal.md |
| Trigger en | `production-planning/production-order-position-event` (edición de un evento `DONE`) |
| Efecto en  | `production-planning/production-order-position.totalDuration`          |
|            | `production-planning/production-order-header.totalDuration`            |

### Enunciado

Al editar un evento `DONE`, el servidor recalcula `totalDuration` a partir de las fechas resultantes (`startAt`, `endAt`) y suma la diferencia con la duración almacenada sobre el lote y la campaña. El evento y las dos acumulaciones se confirman o se revierten juntos en una única transacción, y el incremento es atómico (`COALESCE(col, 0) + delta`), de modo que un acumulador `NULL` no se queda en `NULL`.

### Diagrama de cascada

```
updateById(event)  [evento DONE]
  |
  v  transaccion unica
SELECT ... FOR UPDATE del evento (serializa ediciones concurrentes)
  |
  v
valida el estado resultante (BR-PROD-EVENT-003); si falla -> 400, nada escrito
  |
  v
newDuration = round((endAt - startAt) / 1000)
  |
  v
UPDATE event (totalDuration = newDuration)
  |
  v  deltaDuration = newDuration - (totalDuration previo ?? 0)
  |  (delta 0 y sin delta de peso -> no hay incremento)
  +--> position.totalDuration = COALESCE(.., 0) + delta
  |
  +--> header.totalDuration   = COALESCE(.., 0) + delta
  |
  v  commit
emit productionPlanning.productionOrderPosition.updated (refresco del panel)
```

### Casos exhaustivos

| # | Estado del evento | Edición | Duración previa | Duración nueva | Delta sobre position y header |
| - | ----------------- | ------- | --------------- | -------------- | ----------------------------- |
| 1 | `DONE` | `endAt` 10 min más tarde | 3600 s | 4200 s | +600 s en ambos |
| 2 | `DONE` | solo `startAt` 10 min antes (`endAt` almacenado) | 3600 s | 4200 s | +600 s en ambos |
| 3 | `DONE` | `endAt` igual a `startAt` | 3600 s | 0 s | -3600 s en ambos |
| 4 | `DONE` | `totalDuration` almacenado `null`, edición sin cambio de fechas | `null` (cuenta como 0) | 3600 s | +3600 s en ambos |
| 5 | `DONE` | `endAt` con 600 ms de más | 3600 s | 3601 s (redondeo a segundos) | +1 s en ambos |
| 6 | `DONE` | edición sin efecto sobre duración ni peso (p. ej. solo `observations`) | 3600 s | 3600 s | 0: no se emite ningún incremento |
| 7 | `DONE` | cambio de duración y de peso a la vez | 3600 s | 4200 s | una única sentencia por agregado con `totalDuration` y el cubo de peso (ver BR-PROD-POSITION-010) |
| 8 | `DONE` | acumulador del lote o campaña `NULL` | cualquiera | cualquiera | el delta pasa a ser el valor (`COALESCE`) |
| 9 | `IN_PROGRESS` | cualquier edición válida | n/a | n/a | sin cascada: no se toca ningún acumulador y `totalDuration` no entra en el update |
| 10 | `DONE` | falla la validación (BR-PROD-EVENT-003) | n/a | n/a | 400; ni evento ni acumuladores cambian; no se emite el refresco |
| 11 | `DONE` | falla cualquier escritura de la transacción | n/a | n/a | se revierte todo (evento, lote y campaña); no se emite el refresco |
| 12 | `DONE` | dos ediciones concurrentes del mismo evento | n/a | n/a | se serializan por el bloqueo de fila; cada una parte del estado ya confirmado por la anterior |
| 13 | cualquiera | el id no existe | n/a | n/a | 404; nada escrito |

### Asunciones a verificar

- **[ASUNCIÓN]**: la edición no corrige acumulaciones erróneas previas; solo mantiene el invariante "acumulador = suma de los eventos `DONE`" a partir de su estado almacenado. La migración de reparación de BR-PROD-EVENT-004 existe para que un `end_at` desplazado no se cuele en el primer delta.
- **[ASUNCIÓN]**: `finish-production` también incrementa en SQL dentro de una transacción (BR-PROD-HEADER-004). Una edición simultánea a un finish sobre el mismo lote no pierde ninguna de las dos sumas.

### Implementa

- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:140` — abre la transacción única y enhebra `tx` en `handlerMeta.repositoryOptions`.
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:147` — lectura bloqueada del evento (`findByIdForUpdate`).
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:59` — `durationSeconds`: `round((endAt - startAt) / 1000)`.
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:170` — recálculo de `newDuration` solo para eventos `DONE`.
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:67` — `accumulatorDeltas`: delta de duración y de peso, descartando ceros.
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:206` — aplica los deltas a lote (`:213`) y campaña (`:214`) dentro de `tx`.
- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.ts:227` — emite `productionPlanning.productionOrderPosition.updated` tras el commit.
- `backend/src/@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.repository.ts:52` — `findByIdForUpdate` (`SELECT ... FOR UPDATE`).
- `backend/src/@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository.ts:133` — `incrementAccumulators` del lote.
- `backend/src/@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.repository.ts:57` — `incrementAccumulators` de la campaña.

### Tests

- `backend/src/@app/production-planning/production-order-position-event/application/update/production-planning-update-production-order-position-event-by-id.handler.spec.ts`
  - `transaction threading` > `'runs the locked read, the event update and the position lookup on the transaction'` (caso 11, hilo de `tx`) y `'answers 404 and writes nothing when the event does not exist'` (caso 13).
  - `duration recompute and delta` > `'recomputes the duration from the resulting dates and cascades the delta'` (caso 1), `'recomputes from a stored endAt when only startAt is submitted'` (caso 2), `'counts a null previous duration as 0'` (caso 4), `'rounds the duration to whole seconds'` (caso 5), `'combines duration and weight deltas in ONE map per aggregate'` (caso 7), `'issues no increment when every delta is zero'` (caso 6).
  - `IN_PROGRESS event` > `'touches no accumulator and leaves totalDuration out of the update'` (caso 9).
  - `validation of the resulting state (400, nothing written)` > `'accepts an endAt equal to startAt (zero duration)'` (caso 3).
  - `position updated event` > `'emits once, with the position id, only after the transaction committed'`, `'does not emit when validation rejects the edit'` (caso 10) y `'does not emit when a write fails and the transaction rolls back'` (caso 11).
- `backend/test/acceptance/production-planning/production-order-position-event-edit-cascade.e2e-spec.ts`
  - `'recomputes the duration and moves duration and weight between buckets on lot and campaign'` — caso 1 contra la base de datos real, incluido que la lectura previa de `updateById` no se bloquea con el lock de la fila.
  - `'answers 400 and leaves event, lot and campaign unchanged when endAt precedes startAt'` — caso 10.
- `backend/test/acceptance/production-planning/production-order-accumulator-increment.e2e-spec.ts`
  - `'a null accumulator plus a delta equals the delta (COALESCE)'` (caso 8), `'several columns move together, negative deltas included'`, `'an empty map and zero deltas issue no write'`, `'a zero delta alongside a real one only moves the real column'`, `'a write inside a transaction that rolls back leaves the row unchanged'` (caso 11).
  - `event repository findByIdForUpdate` > `'returns the row, or undefined when it does not exist'`, `'joins the caller transaction: it sees an uncommitted change made earlier in it'`, `'holds a row lock until the transaction ends (FOR UPDATE)'` (caso 12).

### Reglas relacionadas

- **BR-PROD-HEADER-004** — `extiende`: sigue rigiendo la acumulación de duración al finalizar el evento; esta regla la complementa al editar (recálculo y delta). No se repite aquí su tabla de casos.
- **BR-PROD-POSITION-010** — mismo handler y misma transacción: el delta de peso por cubo de proceso.
- **BR-PROD-EVENT-003** — validaciones previas a la cascada.
- **BR-PROD-EVENT-004** — la reparación de `end_at` evita que un desplazamiento heredado se acumule en el primer delta.
- **BR-PROD-HEADER-003** — la edición no cambia estados de lote ni de campaña.
