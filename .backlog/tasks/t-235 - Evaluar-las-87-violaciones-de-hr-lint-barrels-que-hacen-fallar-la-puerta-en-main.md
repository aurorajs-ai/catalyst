---
id: T-235
title: 'Evaluar las 87 violaciones de HR-BARRELS-004 que hr:lint-barrels avisa en main'
status: Done
assignee: []
created_date: '2026-10-02 07:10'
updated_date: '2026-10-18 20:47'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:harness'
dependencies: []
references:
  - T-176
priority: medium
type: spike
ordinal: 106001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: pnpm hr:lint-barrels sobre todo el repositorio avisa de 87 imports por deep-path (exit 2). No bloquea ninguna puerta: el cierre del despachador lo ejecuta solo sobre el diff y acepta el exit 2 como aviso (scripts/backlog/close.ts, advisoryStatuses: [2]), igual que .husky/pre-commit. Pero el aviso sobre todo el repositorio ya no distingue una violación nueva de las antiguas.
Evidencia: medido en T-176 el 2026-10-02 sobre a6a618ea3. 87 violaciones, todas HR-BARRELS-004 (severidad informational): 62 en ficheros generados ([generado]) y 25 escritos a mano. Por BC: production-planning 22, automation 21, business-partner-portal 17, iam 10, frontend 8, reporting 4, otros 5.
Hecho cuando: cada grupo tiene una decisión registrada (plantilla del generador, código a mano o la propia regla).

Test command: pnpm test:catalog

Files to touch:
- scripts/harness-rules/
- blueprint/harness-rules/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada una de las 87 violaciones queda clasificada en un grupo: plantilla .eta del generador, código escrito a mano, o falso positivo de la regla
- [x] #2 Cada grupo tiene su arreglo hecho o su propia tarea creada con la evidencia
- [x] #3 Para las 62 violaciones generadas se mide si su origen es una plantilla .eta del generador, y la decisión queda en la tarea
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
## Evidencia de los criterios (2026-10-18, commit 934729b9e)

La cifra de partida era 335, no 87. La regla no cambió desde T-176; creció el código.

- **AC #1 — clasificación de las 335.** 117 en ficheros generados y 218 escritos a mano; 333 son imports entre módulos del mismo BC. Origen de los 117 generados: 30 los emite la plantilla del schema Drizzle (FK; deep-path deliberado según su comentario, `__bounded_context_name__-drizzle-__module_name__.schema.ts.eta:76`); 5 los emite la plantilla del detalle (`__module_name__-detail.component.ts.eta:344`, graphql de la pivote); 82 son código a mano dentro de ficheros generados (21 en `#region`, 61 fuera). Las plantillas de handler solo importan servicios del propio módulo. Falso positivo de la regla: los imports `@app`→`@app` del mismo BC, el arreglo documentado de los ciclos de barrel (31 con su comentario de ciclo).
- **AC #2 — destino de cada grupo.** Regla: HR-BARRELS-004 derogada y sustituida por HR-BARRELS-005 con la excepción intra-BC de `@app` (335 → 41). Arreglado: 3 `columns.ts` de production-planning. Tareas: T-290 (25 imports `@api`→`@app` del mismo BC y 1 spec de `@aurora`) y T-291 (6 graphql de pivote del generador). Se quedan como están, por decisión del dueño: 5 specs de `iam/account` (el sub-barrel `adapters` es blocking 002-B fuera de composition roots, y el reexport en el barrel del módulo cargaría el adapter entero), `custom-field-catalog.adapter.ts` (deliberado, carga inicial) y `business-partner-portal.routes.spec.ts` (`default export`). Resultado final: 38 avisos informativos.
- **AC #3 — generadas.** De los 117: 35 salen de una plantilla `.eta` (30 Drizzle, cubiertos por HR-BARRELS-005; 5 detalle de pivote → T-291) y 82 no salen de ninguna plantilla.
- **DoD.** `pnpm test:catalog` 136/136; tests de hooks 48/48; production-planning (front) 315/315; `pnpm hr:validate` válido; pre-commit con `hr:lint-barrels` sin violaciones blocking en los ficheros staged; Prettier sin cambios en los ficheros de workspace.

Corrección a la nota anterior: T-290 cubre 24 imports `@api`→`@app` del mismo BC más 1 spec de `@aurora` (25 en total). PR: https://github.com/avvale/aurora-catalyst/pull/475

## Registro de ejecución

- **Modo:** supervisada — la etiqueta de la tarea es mode:supervised y el cambio deroga una regla del catálogo
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 4 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #475
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 20:47
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
