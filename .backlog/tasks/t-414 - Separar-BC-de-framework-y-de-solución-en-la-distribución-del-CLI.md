---
id: T-414
title: Separar BC de framework y de solución en la distribución del CLI
status: To Do
assignee: []
created_date: '2026-11-16T22:55:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:cli
dependencies: []
priority: medium
type: spike
ordinal: 286001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: todos los paquetes (framework y solución) se publican dentro de `@aurorajs.dev/catalyst-cli`. Un cambio en una solución de un solo cliente (production-planning, business-partner-portal) solo llega a su proyecto con un release del CLI, y el código de cada cliente queda en npm público.

Evidencia: 2026-11-16, al actualizar tradichem-production-planning a 3.1.2 (publicado el 2026-11-12) faltaban los cambios de production-planning del 13 al 16 de noviembre. `packages/cli/src/templates/` contiene 803 ficheros de production-planning. `npm view @aurorajs.dev/catalyst-cli` responde sin autenticación.

Planteamiento de partida: las soluciones viven en catalyst mientras el cliente paga la cuota de mantenimiento, se entregan solo a su proyecto por un canal privado, y pasan a ser del proyecto cuando el contrato termina. Alternativa a evaluar: la solución vive desde el principio en el repositorio del proyecto.

Hecho cuando: hay una decisión de diseño cerrada vía /openspec-explore, con el canal privado elegido y medido.

Test command: pnpm --dir packages/cli test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Criterio escrito para clasificar un BC como framework o solución, con la clasificación de los paquetes de cliter/packages decidida por el responsable
- [ ] #2 Canal privado de entrega de una solución elegido entre las opciones (repositorio de catalyst con etiqueta, repositorio por solución, npm privado), con el acceso desde el CI del proyecto medido
- [ ] #3 Ciclo de vida definido: alta de una solución, entrega a su proyecto y salida de catalyst al terminar el contrato
- [ ] #4 Coste en el CI de catalyst por cada solución mantenida, medido
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
