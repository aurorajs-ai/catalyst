---
id: T-161
title: 'Validar pronto el volumen: colas, listado y archivado'
status: Done
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-28 10:44'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-21
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 39001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (sección 7) avisa de que el alto volumen exige validar pronto colas, archivado y rendimiento del listado.
Evidencia: PRD IAG7 sección 7, riesgo de volumetría. IAG7 no ha dado todavía una cifra de facturas al mes.
Hecho cuando: una carga sintética con el volumen mensual acordado pasa por ingesta, extracción simulada y listado, y los tiempos quedan medidos.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La cifra de facturas al mes y el pico diario están acordados con IAG7 y escritos en esta tarea
- [x] #2 El listado con ese volumen responde con filtros y paginación en un tiempo medido y aceptado
- [x] #3 Las colas procesan el pico diario sin acumular retraso, con el OCR simulado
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
Volumen acordado con IAG7 (2026-10-20): unas 5000 facturas al mes, con un pico de 500 facturas al día.

## Medición de volumen (2026-10-28)

Banco de carga en `backend/test/load/` (`pnpm --filter aurora-back test:load`), contra una copia `aurora-catalyst-dev_load` y un Redis desechable en 6390. Máquina: Apple M3 Max, Postgres 14.10. Resultados JSON en `backend/test/load/results/` (ignorados por git).

### Criterio #2 — listado (p50 / p95 en ms, consulta igual que el frontend, 30 ejecuciones por escenario, con ANALYZE tras sembrar)

| Escenario | 5000 facturas | 60 000 facturas (un año) |
|---|---|---|
| Página por defecto | 9 / 10 | 13 / 15 |
| Filtro por estado | 10 / 12 | 35 / 37 |
| Filtro por sociedad | 9 / 10 | 14 / 16 |
| Rango de fechas | 8 / 9 | 9 / 10 |
| Rango de importes | 10 / 14 | 12 / 15 |
| Búsqueda de texto libre | 160 / 175 | 1610 / 1693 |
| Página profunda | 98 / 131 | 1409 / 1561 |

Aceptado por el responsable (2026-10-28). Con el volumen mensual todo responde por debajo de 200 ms. Problemas medidos para T-162: la búsqueda de texto libre y la página profunda crecen de forma lineal con las filas y superan 1,4 s con el volumen de un año (el archivado copia y no borra filas).

### Criterio #3 — colas (pico de 500 documentos de golpe, OCR simulado 2 s, paso 2 simulado 3 s, concurrencia 1 por cola)

- El pico se vacía en 25,5 min (19,6 documentos/min), con 0 fallos.
- Extracción: 500 trabajos, proceso p50 2072 ms. Paso 2: 500 trabajos, proceso p50 3049 ms. Procesado: 500 trabajos, proceso p50 54 ms.
- La sobrecarga propia es de unos 70 ms por documento; el resto es la latencia del proveedor.
- Envío y archivado: 0 trabajos, porque los NIF simulados no casan con ningún proveedor y las facturas van a revisión; además el producto enlaza adaptadores vacíos.
- Capacidad con concurrencia 1: 86 400 / L documentos al día por cola. Con 500 al día no se acumula retraso mientras L < ~120 s (ocupación 0,7). Señal para escalar: el contador `waiting` del Queue Manager no vuelve a 0 antes del siguiente pico. Escalar primero la concurrencia (workers limitados por E/S), no las instancias de PM2.
- Pendiente fuera de esta tarea: medir la latencia real de Azure y Anthropic con facturas de IAG7.

## Registro de ejecución

- **Modo:** supervisada — la tarea lo declaraba y el criterio #2 necesitaba la aceptación del responsable
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #554
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-28 10:44
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
