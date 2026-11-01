---
id: T-348
title: Paso de cobertura de procesos en /manual:write y /manual:release
status: To Do
assignee: []
created_date: '2026-11-01T00:39:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:manual
milestone: m-30
dependencies:
  - T-347
priority: medium
type: enhancement
ordinal: 218001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `/manual:write` lanza un sub-agente por módulo con solo la evidencia de ese módulo. Un proceso que recorre varias pantallas (por ejemplo, aprovisionar una campaña en planificación de producción para que la vean los operarios) queda repartido en capítulos sueltos, y nadie comprueba que el proceso completo esté explicado. Si falta, no queda declarado en ningún sitio: el informe del sub-agente solo recoge textos sin traducir, posibles defectos y mensajes no vistos.

Evidencia: `.claude/commands/manual/write.md` paso 3 (un sub-agente por módulo con su porción del dossier); `.claude/skills/catalyst-user-manual/SKILL.md` sección «Findings go to the report, not into the chapter» (sin categoría para procesos). Detectado en la sesión de T-347.

Hecho cuando: `/manual:write` y `/manual:release` terminan con un paso de cobertura que cruza los procesos del PRD alineado con las secciones escritas y lista en el PR los procesos sin cubrir, sin crear un tipo de capítulo nuevo.

Test command: pnpm test:manual

Files to touch:
- .claude/commands/manual/write.md
- .claude/commands/manual/release.md
- .claude/skills/catalyst-user-manual/SKILL.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `/manual:write` tiene un paso final de cobertura: el orquestador lista los procesos del PRD alineado (etapa 1) y, para cada uno, la sección del manual que lo cubre o «sin cubrir»
- [ ] #2 `/manual:release` aplica el mismo paso a los procesos afectados por las tareas del rango de versiones
- [ ] #3 Los procesos sin cubrir aparecen en una lista «Procesos sin cubrir» del cuerpo del PR, para que el responsable decida
- [ ] #4 Un proceso que recorre varias pantallas se explica en el capítulo de la pantalla donde empieza, con enlaces a las secciones de las demás pantallas; el skill recoge esta regla
- [ ] #5 No se crea un tipo de capítulo ni de fichero nuevo; el registro de skills queda al día tras editar el skill
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
