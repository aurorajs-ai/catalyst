---
id: T-447
title: >-
  La búsqueda del manual envía las secciones de la pantalla actual aunque la
  pregunta no la nombre
status: Done
assignee: []
created_date: '2026-11-24T12:02:00Z'
updated_date: '2026-11-24T13:08:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:tools
milestone: m-30
dependencies:
  - T-446
references:
  - T-446
priority: low
type: bug
ordinal: 321001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando el usuario pregunta desde una pantalla sin nombrarla («¿Cómo borro uno?», «¿Qué se hace aquí?»), la búsqueda del manual no envía las secciones de esa pantalla. La ruta solo reordena los aciertos léxicos (openScreenFirst en manual-search.handler.ts): una sección de la pantalla que no comparte palabras con la pregunta nunca llega al modelo. El modelo cita entonces otra pantalla o declara NOT_FOUND.

Evidencia: ejecución real del 2026-11-24 en T-446 (results/assistant-contract-2026-11-24T11-58-51.465Z.json, git-ignored). here-delete-tenant: iam.tenant.editar-o-eliminar-un-tenant no se envía y el modelo cita iam.account.eliminar-una-cuenta. here-what-country: common.country.intro no se envía y el modelo declara NOT_FOUND. Las dos fallan en la capa retrieval.

Hecho cuando: con ruta, la búsqueda envía al modelo las secciones de la pantalla actual aunque la pregunta no comparta palabras con ellas, y here-delete-tenant y here-what-country pasan en una ejecución real.

Test command: pnpm --filter aurora-back test src/@aurora/modules/manual/application/manual-search.handler.spec.ts

Files to touch:
- backend/src/@aurora/modules/manual/application/manual-search.handler.ts
- backend/test/assistant-contract/README.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con ruta, la búsqueda envía al menos una sección de la pantalla actual aunque ningún término de la pregunta coincida con ella, con un test que falla sin el cambio — manual-search.handler.spec.ts: 'sends the sections of the open screen the query does not match…' y '…when no word of the query matches the manual' fallaron antes de la implementación
- [x] #2 Sin ruta, el orden de la búsqueda no cambia — handler: route ? openScreenFirst(…) : permitted; spec 'keeps the order of relevance without a route'
- [x] #3 La recuperación envía al modelo las secciones esperadas de todas las preguntas con el límite de producción (MAX_ASSISTANT_SECTIONS = 10), y here-delete-tenant pasa en una ejecución real — dos ejecuciones reales (results/assistant-contract-2026-11-24T12-22-54.779Z.json y 12-27-21.440Z.json): recuperación 100 %, here-delete-tenant pasa. here-what-country y here-create-role fallan en la generación (el modelo no sabe qué pantalla está abierta): pasan a T-448
- [x] #4 El README de la batería quita la nota de los dos fallos de recuperación de los here-* — sustituida por el estado actual: recuperación con 10 candidatos, fallos de generación y límite de las pantallas con 10 secciones o más
- [x] #5 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios (el único proceso es set-up-custom-field; ninguna regla cubre qué secciones envía la búsqueda; BR-TOOLS-ASSISTANT-USAGE-002/004 siguen válidas porque las secciones añadidas pasan por el lector con permisos)
- [x] #6 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios (04-asistente no cita pasos ni etiquetas que el cambio afecte)
- [x] #7 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios (in-app-user-manual describe la búsqueda sin ruta de la paleta y el panel, que no cambia; ninguna acción del desarrollador cambia)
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
## Registro de ejecución

- **Modo:** supervisada — la ejecución real de la batería necesita la clave de API y una persona
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra (dos ejecuciones reales de la batería y la decisión del orden de la pantalla abierta)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #775
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-24T13:08:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
