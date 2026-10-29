---
id: T-320
title: >-
  Indicador de salud de la carga: ocupación por cola y global, con histórico
  horario
status: In Progress
assignee: []
created_date: 2026-10-28 10:28
updated_date: '2026-10-29T16:36:00Z'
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
- [ ] #1 La ocupación de cada cola en la última hora se calcula con los tiempos reales de los trabajos de BullMQ, sin estimar la latencia
- [ ] #2 Un indicador global muestra la cola con mayor ocupación y la nombra
- [ ] #3 El indicador distingue una cola saturada que se vacía de una que acumula retraso
- [ ] #4 Cada hora se persiste una foto por cola y el widget muestra su histórico
- [ ] #5 El reparto de responsabilidades con Sentry está decidido y escrito en el diseño
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
