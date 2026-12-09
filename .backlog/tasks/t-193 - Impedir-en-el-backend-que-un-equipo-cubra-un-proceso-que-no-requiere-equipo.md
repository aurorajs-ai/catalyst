---
id: T-193
title: Impedir en el backend que un equipo cubra un proceso que no requiere equipo
status: Done
assignee: []
created_date: '2026-09-24 20:58'
updated_date: '2026-09-27 21:42'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
milestone: m-24
dependencies: []
references:
  - 'https://github.com/avvale/aurora-catalyst/pull/314'
  - 'https://github.com/avvale/aurora-catalyst/pull/338'
documentation:
  - .backlog/docs/tradichem/doc-11 - PRD_aurora_production_planning.md
priority: low
type: enhancement
ordinal: 68001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la norma del PRD (un proceso con isEquipmentRequired = false no lo cubre ningún equipo) solo vive en el formulario de equipos desde la PR #314. Se salta por dos caminos: (1) llamar a la API de equipos con esos processIds; (2) marcar como false un proceso que ya está asignado a un equipo, desde el maestro de procesos.

Evidencia: 14 asignaciones inválidas en aurora-catalyst-dev (5 balanzas, Bicono, TAM 01, mezclador bandas), cargadas en el legacy antes del filtro. Ni el backend de equipment ni el de process comprueban isEquipmentRequired. PRD doc-11, líneas 49-60, 152, 155 y 171.

Hecho cuando: el backend rechaza con 400 los caminos que se decidan cubrir. Decisión pendiente: validación 2 sola (recomendada: el camino 2 lo provoca el administrativo desde la pantalla) o validaciones 1 y 2.

Test command: pnpm --filter aurora-back test production-planning

Files to touch:
- backend/src/@app/production-planning/process/application/update/production-planning-update-process-by-id.handler.ts
- backend/src/@app/production-planning/equipment/application/create/production-planning-create-equipment.handler.ts
- backend/src/@app/production-planning/equipment/application/update/production-planning-update-equipment-by-id.handler.ts
- blueprint/production-planning/business-rules/equipment.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Decidido qué validaciones se implementan (solo la 2, o la 1 y la 2)
- [x] #2 Validación 2: cambiar isEquipmentRequired a false en un proceso asignado a algún equipo devuelve 400 y no persiste el cambio
- [x] #3 Validación 1 (si se decide): crear o editar un equipo con un processId cuyo isEquipmentRequired es false devuelve 400
- [x] #4 Regla de negocio nueva en blueprint/production-planning/business-rules/equipment.md, citada con @rule en los handlers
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
Decisión 2026-09-27 (propietario): solo la validación 2. La validación 1 queda fuera: el formulario ya filtra desde la PR #314 y no hay incidente por llamada directa a la API. Las 14 asignaciones del legacy no las corrige ninguna validación.

Evidencia (commit bebe3a958, rama task/T-193):
- #2: production-planning-update-process-by-id.handler.ts lanza BadRequestException({ statusCode: 400, message, translation: 'production-planning.error.processEquipmentRequiredInUse' }) antes de persistir si el proceso pasa de true a false y la tabla pivote equipment-process tiene alguna fila con su processId. El spec cubre los casos 1, 2, 5 y 6 de la regla y NotFound; cada test falla si se rompe su condición (rojo medido).
- #3: no aplica. La validación 1 quedó fuera por decisión del propietario.
- #4: BR-PROD-EQUIPMENT-002 en blueprint/production-planning/business-rules/equipment.md, citada con @rule en el handler; br:validate da 0 errores.
- Textos i18n en frontend/public/i18n/production-planning/{en,es}.json. Sin statusCode en el cuerpo, Apollo no publica originalError y el frontend muestra 'SomethingWentWrong' (medido en @nestjs/apollo y graphql.ts).
- Verificación: 130 tests de production-planning en verde, prettier y tsc limpios, hr:lint-barrels sin violaciones en los ficheros staged, la app arranca (sonda test/app.e2e-spec.ts).
- Revisión: /code-review medium sin hallazgos. judgment-day en 3 rondas, APROBADO.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #338
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-27 21:42
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
