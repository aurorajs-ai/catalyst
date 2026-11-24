---
bounded_contexts:
  - queue-manager
aggregates:
  - queue-manager/queue-load-snapshot
last_updated: 2026-10-30
keywords:
  - ocupación de cola
  - queue occupancy
  - estado de carga
  - load state
  - huecos de trabajo
  - worker slots
  - cola pendiente
  - pending backlog
  - cuello de botella
  - bottleneck
  - peor cola
  - worst queue
paths:
  - blueprint/queue-manager/queue-load-snapshot.module.yaml
  - backend/src/@app/queue-manager/queue-load-snapshot/shared/
  - backend/src/@app/queue-manager/shared/services/queue-manager-load-sweep.service.ts
  - backend/src/@app/queue-manager/shared/services/queue-manager-get-queue-load.service.ts
---

# Reglas de QueueManagerQueueLoadSnapshot

---

## BR-QUEUE-MANAGER-QUEUE-LOAD-SNAPSHOT-001 — La ocupación de una cola es su tiempo de trabajo real sobre sus huecos, y su estado sale de la ocupación y de la tendencia de lo pendiente

| Campo     | Valor                                                                              |
| --------- | ---------------------------------------------------------------------------------- |
| Estado    | `active`                                                                           |
| Severidad | `informational`                                                                    |
| Origen    | `openspec/changes/archive/2026-10-30-add-queue-load-health-indicator/proposal.md`  |

### Enunciado

La ocupación de una cola en la última hora es la suma de `finishedOn − processedOn` de sus trabajos terminados (completados y fallidos) dividida por su capacidad, en las 12 últimas filas de 5 minutos. La capacidad de cada fila es huecos × duración de la fila, y los huecos son la concurrencia declarada de la cola × los workers conectados. El estado es `RELAXED` por debajo de 0,7; desde 0,7 es `SATURATED` si lo pendiente (waiting + prioritized) creció respecto a la fila de 60 minutos antes, y `BUSY` si no creció; es `NO_WORKERS` si la última fila no tiene huecos o la ventana no tiene capacidad.

### Casos exhaustivos

| #   | Situación                                                              | Ocupación          | Estado        |
| --- | ---------------------------------------------------------------------- | ------------------ | ------------- |
| 1   | La cola no tiene filas                                                 | `null`             | `null`        |
| 2   | La última fila tiene 0 huecos (ningún worker conectado)                | la de la ventana   | `NO_WORKERS`  |
| 3   | Ninguna fila de la ventana tiene capacidad                             | `null`             | `NO_WORKERS`  |
| 4   | Ocupación < 0,7, crezca o no lo pendiente                              | numérica           | `RELAXED`     |
| 5   | Ocupación ≥ 0,7 y lo pendiente no crece (igual o menor)                | numérica           | `BUSY`        |
| 6   | Ocupación ≥ 0,7 y lo pendiente crece                                   | numérica           | `SATURATED`   |
| 7   | Ocupación ≥ 0,7 sin fila de referencia a 60 minutos (primera hora o hueco) | numérica       | `BUSY`        |
| 8   | Menos de 12 filas (la cola es nueva)                                   | sobre las que hay  | según 4 a 7   |

El umbral 0,7 es fijo y no se configura. La ocupación puede superar 1 y no se recorta.

### Implementa

- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-summarize-finished-jobs.function.ts:20` — tiempo de un trabajo: `finishedOn − processedOn`.
- `backend/src/@app/queue-manager/shared/services/queue-manager-load-sweep.service.ts:63` — huecos = concurrencia declarada × workers; capacidad = huecos × duración de la fila (`:91`).
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-compute-occupancy.function.ts:15` — tiempo de trabajo sobre capacidad en las 12 últimas filas.
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-compute-pending-trend.function.ts:21` — lo pendiente frente a la fila de 60 minutos antes.
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-compute-load-state.function.ts:19` — clasifica el estado.
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/queue-load.constants.ts:2` — umbral 0,7.

### Tests

- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-compute-occupancy.function.spec.ts:'is busy time over capacity: 2520 s over 12 buckets of 1 slot is 0.7'`
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-compute-occupancy.function.spec.ts:'is null when there is no capacity (no workers), never a division by zero'`
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-compute-load-state.function.spec.ts:'tells a draining full queue (50 -> 30) from an accumulating one (50 -> 90)'`
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-compute-load-state.function.spec.ts:'is NO_WORKERS when the latest row has no slots, even with capacity in older rows'`
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-compute-pending-trend.function.spec.ts:'does not grow without a reference row (first hour or a gap)'`
- `backend/src/@app/queue-manager/shared/services/queue-manager-load-sweep.service.spec.ts:'computes slots as declared concurrency x workers and capacity as slots x duration'`

---

## BR-QUEUE-MANAGER-QUEUE-LOAD-SNAPSHOT-002 — El indicador global de carga es la cola con mayor ocupación, con su nombre, nunca la media

| Campo     | Valor                                                                              |
| --------- | ---------------------------------------------------------------------------------- |
| Estado    | `active`                                                                           |
| Severidad | `informational`                                                                    |
| Origen    | `openspec/changes/archive/2026-10-30-add-queue-load-health-indicator/proposal.md`  |

### Enunciado

El indicador global es la cola con mayor ocupación numérica (el cuello de botella) y se muestra con su nombre. Un empate lo gana la cola con más pendiente. Las colas sin ocupación numérica no compiten. Nunca se calcula una media de las colas.

### Casos exhaustivos

| #   | Situación                                                  | Indicador global                     |
| --- | ---------------------------------------------------------- | ------------------------------------ |
| 1   | Una cola tiene la mayor ocupación                          | Esa cola, con su nombre              |
| 2   | Nueve colas ociosas y una al 90 %                          | La cola al 90 %, no la media (9 %)   |
| 3   | Dos colas empatan en ocupación                             | La de más pendiente                  |
| 4   | Una cola tiene ocupación `null`                            | No compite                           |
| 5   | Ninguna cola tiene ocupación numérica                      | `null` (sin indicador global)        |

### Implementa

- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-pick-worst-queue.function.ts:7` — elige la peor cola.
- `backend/src/@app/queue-manager/shared/services/queue-manager-get-queue-load.service.ts:54` — devuelve la peor cola como `worst` junto a la lista.

### Tests

- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-pick-worst-queue.function.spec.ts:'is the maximum, never the average (nine idle queues and one at 90 %)'`
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-pick-worst-queue.function.spec.ts:'breaks a tie by the larger pending'`
- `backend/src/@app/queue-manager/queue-load-snapshot/shared/functions/queue-manager-pick-worst-queue.function.spec.ts:'is null when no queue has a numeric occupancy'`
