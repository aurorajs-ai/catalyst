---
id: T-490
title: Lápidas en el índice para las reglas de negocio derogadas
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-12T19:28:18Z'
updated_date: '2026-12-13T14:35:02Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:business-rules
dependencies: []
documentation:
  - .backlog/docs/doc-18 - Capa-ontológica-objetos-reglas-acciones-y-procesos.md
priority: medium
type: enhancement
ordinal: 363001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: las reglas derogadas se quedan enteras en el fichero de su agregado. Quien lee el catálogo (persona o agente) lee casi la mitad en historia que ya no está en vigor, y las sucesoras repiten el título de la regla anterior.

Evidencia: en catalyst, 125 de 370 reglas están derogadas y ocupan 1,5 MB de 3,6 MB (43 %), medido el 2026-12-12. Hay cadenas largas, por ejemplo BR-BPP-SUPPLIER-DOCUMENT 013 → 015 → 018 → 023 → 024 → 025 → 027.

Hecho cuando: una regla derogada deja de estar en el fichero de su agregado y queda como lápida en el índice (id, fecha, cambio que la derogó y sucesora). El id sigue reservado y las citas @rule a ids derogados siguen resolviendo. El texto completo queda en git y en el cambio archivado de «Origen». El cambio llega a las apps con el upgrade, a través de la plantilla del CLI.

Test command: pnpm test:catalog

Files to touch:
- scripts/_catalog-runtime/
- scripts/business-rules/
- packages/cli/src/templates/monorepo/scripts/_catalog-runtime/
- packages/cli/src/templates/monorepo/scripts/business-rules/
- .claude/skills/catalyst-business-rules-guard/
- .claude/commands/business-rules/
- blueprint/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Las reglas derogadas salen de los ficheros de agregado y quedan como lápida en blueprint/business-rules-index.json con id, fecha, cambio que deroga y sucesora
- [x] #2 Un id derogado nunca se reutiliza: br:validate falla si una regla nueva toma el id de una lápida
- [x] #3 br:validate:citations resuelve una cita @rule a un id derogado contra su lápida
- [x] #4 /business-rules:promote deroga creando la lápida, no conservando la regla en el fichero
- [x] #5 format.md y la skill catalyst-business-rules-guard describen la lápida como la convención vigente
- [x] #6 La plantilla del CLI lleva el mismo cambio, así que una app lo recibe con el upgrade
- [x] #7 Procesos y reglas de negocio de business-rules revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencias (rama task/T-490):
- AC1: 125 reglas derogadas movidas a 7 ficheros blueprint/<bc>/business-rules/_tombstones.md; el índice las lleva en byId con tombstone {date, change, successors}. Contadores 370/245/125/0/43 iguales antes y después; byId idéntico; catálogo de 3,68 MB a 2,15 MB.
- AC2: br:validate falla si una regla toma un id de lápida (tombstone-checks.test.ts y prueba de extremo a extremo con exit 1).
- AC3: validate-citations resuelve contra byId con lápidas (validate-citations.test.ts); huérfanas 2 antes y 2 después.
- AC4: promote deroga quitando la sección y añadiendo la fila (promote.test.ts).
- AC5: format.md («Lápidas de reglas derogadas»), SKILL.md, workflow.md, comandos y docs/business-rules.
- AC6: plantilla del CLI regenerada con publish.mjs; espejo byte a byte; test:packager 548/548.
- AC7: sin cambios. br:check --branch: 0 reglas impactadas; processes:validate y manual:compile en verde.
- AC8: pendiente tras la fusión y el archivado (catalyst-docs-from-spec vive en el repo docs).
- Verificación: conformidad de la especificación completa; judgment-day con dos jueces APROBADO tras una ronda de correcciones (8741dab91); /code-review high sin hallazgos nuevos. Avisos teóricos sin incidente no corregidos: encabezado con guion simple en la migración; prefijo no deducible en un agregado sin reglas vivas (el error es visible y dice cómo declararlo).
- Pruebas: test:catalog 183/183, test:hooks 223/223, test:processes 27/27, test:packager 548/548.

PR #847 abierta contra main: https://github.com/aurorajs-ai/catalyst/pull/847

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #847

Archivado: openspec/changes/archive/2026-12-13-move-derogated-business-rules-to-tombstones; specs sincronizadas (nueva business-rules-catalog, scaffold-harness-runtime modificada). PR del archivado: https://github.com/aurorajs-ai/catalyst/pull/848
/business-rules:promote: sin cambios (la propuesta no declara acciones sobre reglas).

AC8: actualizada — PR de docs https://github.com/aurorajs-ai/docs/pull/39 (catalyst-docs-from-spec, modo A). 8 páginas EN/ES: maintain-business-rules, install-and-upgrade-packages, business-rule-anatomy, business-rules-architecture. pnpm build y check:links en verde.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-13T13:55:04Z

---

PR mergeado: tarea completada.

---

created: 2026-12-13T14:06:08Z

---

Done escrito a mano revertido a In Progress: la rama task/T-490 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-12-13T14:35:02Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
