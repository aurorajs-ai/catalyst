---
id: T-320
title: >-
  Indicador de salud de la carga: ocupación por cola y global, con histórico
  horario
status: Done
assignee: []
created_date: 2026-10-28 10:28
updated_date: '2026-10-30T17:04:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:queue-manager
milestone: m-29
dependencies: []
references:
  - T-161
  - T-162
priority: medium
type: feature
ordinal: 195001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: no hay forma sencilla de saber cuándo escalar la concurrencia de los workers de BullMQ o las instancias de PM2. Hoy solo se ve el contador waiting de cada cola en el Queue Manager.
Evidencia: T-161 midió la capacidad con concurrencia 1 (86 400 / L documentos al día por cola) y propuso la ocupación como criterio de escalado: ocupación = Σ(fin − inicio de los trabajos terminados en la hora) / (3600 s × concurrencia × workers activos). Escalar a partir de 0,7.
Hecho cuando: un widget del dashboard muestra la ocupación de 0 a 100 (verde a rojo) por cola y una global, y cada hora queda una foto persistida para ver el histórico.

Puntos de diseño a resolver en /opsx:explore:
- Al 100 % la aguja satura: hace falta un segundo dato de cola pendiente (waiting y tiempo para vaciarla).
- La global es la peor cola (cuello de botella), nunca la media.
- Cada cola conserva solo 1000 trabajos completados: la foto horaria debe acumular por trabajo, no leer al final de la hora.
- Relación con @sentry/nestjs (aún no instalado): verificar qué instrumenta de BullMQ antes de repartir responsabilidades.
- Artefactos nuevos previstos (tabla de histórico, scheduler, categoría de métrica de sistema): pasan por la puerta de artefactos.

Test command: pnpm --filter aurora-back test src/@app/queue-manager/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La ocupación de cada cola en la última hora se calcula con los tiempos reales de los trabajos de BullMQ, sin estimar la latencia
- [x] #2 Un indicador global muestra la cola con mayor ocupación y la nombra
- [x] #3 El indicador distingue una cola saturada que se vacía de una que acumula retraso
- [x] #4 Cada hora se persiste una foto por cola y el widget muestra su histórico
- [x] #5 El reparto de responsabilidades con Sentry está decidido y escrito en el diseño
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios de aceptación (rama task/T-320, cambio OpenSpec add-queue-load-health-indicator):
- #1: la ocupación suma `finishedOn − processedOn` de cada trabajo terminado, leído de Redis por el adaptador `bull-board-queue-inspector.adapter.ts`. Funciones: `queue-manager-summarize-finished-jobs.function.ts:31` y `queue-manager-compute-occupancy.function.ts:15`. El barrido acumula cada 5 minutos (`queue-manager-load-sweep.scheduler.ts:18`, patrón `*/5 * * * *`), así que el límite de 1000 trabajos retenidos no pierde datos de la hora.
- #2: `queue-manager-pick-worst-queue.function.ts:7` elige la cola con mayor ocupación; el widget `queue-load.widget.ts` muestra su nombre, su estado, lo pendiente y el tiempo para vaciarla (spec `queue-load.widget.spec.ts`).
- #3: `queue-manager-compute-pending-trend.function.ts:21` calcula si lo pendiente crece; el estado de carga y `timeToDrainMs` separan una cola saturada que se vacía de una que acumula retraso (diseño D4).
- #4: el barrido persiste una fila por cola cada 5 minutos en `queue_manager_queue_load_snapshot`; el repositorio la agrega por hora con `date_trunc('hour', ...)` (`queue-manager-drizzle-queue-load-snapshot.repository.ts:96-108`) y el widget `queue-load-history.widget.ts` muestra el histórico de 1, 7, 15 y 30 días. La granularidad persistida es más fina que la horaria pedida; la lectura es horaria.
- #5: decisión D9 en `openspec/changes/add-queue-load-health-indicator/design.md:283`.
Puertas: tests acotados en verde (backend 150 + e2e 9; frontend 81 + 129), Prettier y lint de barrels sin hallazgos de la rama, conformidad (opus) y /security-review sin hallazgos, judgment-day APPROVED en la ronda 1.

PR: https://github.com/avvale/aurora-catalyst/pull/586

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #586
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-30T16:04:00Z

---

PR mergeado: tarea completada.

---

created: 2026-10-30T16:29:00Z

---

Done escrito a mano revertido a In Progress: la rama task/T-320 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-10-30T17:04:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
