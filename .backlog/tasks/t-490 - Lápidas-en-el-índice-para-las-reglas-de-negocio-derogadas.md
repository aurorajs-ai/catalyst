---
id: T-490
title: Lápidas en el índice para las reglas de negocio derogadas
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-12T19:28:18Z'
updated_date: '2026-12-12T20:05:41Z'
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
- [ ] #1 Las reglas derogadas salen de los ficheros de agregado y quedan como lápida en blueprint/business-rules-index.json con id, fecha, cambio que deroga y sucesora
- [ ] #2 Un id derogado nunca se reutiliza: br:validate falla si una regla nueva toma el id de una lápida
- [ ] #3 br:validate:citations resuelve una cita @rule a un id derogado contra su lápida
- [ ] #4 /business-rules:promote deroga creando la lápida, no conservando la regla en el fichero
- [ ] #5 format.md y la skill catalyst-business-rules-guard describen la lápida como la convención vigente
- [ ] #6 La plantilla del CLI lleva el mismo cambio, así que una app lo recibe con el upgrade
- [ ] #7 Procesos y reglas de negocio de business-rules revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
