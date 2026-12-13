---
id: T-491
title: Enlazar los pasos de proceso con las acciones guiadas
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-12T19:50:20Z'
updated_date: '2026-12-13T16:51:37Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:processes
milestone: m-38
dependencies: []
documentation:
  - .backlog/docs/doc-18 - Capa-ontológica-objetos-reglas-acciones-y-procesos.md
priority: medium
type: enhancement
ordinal: 364001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un paso de proceso nombra una pantalla (`screen: fiscal.tax`) y la acción guiada nombra la misma pantalla con otro identificador (`route: /fiscal/tax`). El paso tampoco dice si el usuario crea o abre. El proceso no puede ser una secuencia de acciones, que es lo que necesita la capa ontológica.

Evidencia: medido el 2026-12-12 en catalyst. 32 de 41 pasos coinciden con una acción en la misma ruta, por ejemplo `configure-tax` en `blueprint/fiscal/processes.yaml` frente a `create-tax` en `blueprint/fiscal/actions.yaml`. 9 pasos no tienen acción: automation.state-machine-state, automation.rules-engine-entity, automation.rules-engine-field, automation.rules-engine-operator, automation.rules-engine-action-type, business-partner-portal.extraction-field, sap-integration.sap-pull-record, tools.custom-field-entity y tools.custom-field-option.

Hecho cuando: cada paso de proceso referencia el id de una acción de actions.yaml y deja de nombrar la pantalla. Los 9 pasos sin acción tienen una acción `open` nueva. El cambio llega a las apps con el upgrade, a través de la plantilla del CLI.

Test command: pnpm test:processes

Files to touch:
- scripts/processes/
- scripts/manual/
- packages/cli/src/templates/monorepo/scripts/processes/
- packages/cli/src/templates/monorepo/scripts/manual/
- packages/cli/src/templates/monorepo/.claude/skills/catalyst-processes-guard/
- packages/cli/src/templates/monorepo/.claude/commands/processes/
- packages/cli/src/templates/monorepo/docs/processes/
- .claude/skills/catalyst-processes-guard/
- .claude/commands/processes/
- docs/processes/
- blueprint/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un paso de proceso declara 'action: <id>' y ya no acepta 'screen'
- [ ] #2 processes:validate falla si un paso referencia un id que no existe en el actions.yaml de su BC
- [ ] #3 Los 9 pasos sin acción tienen una acción 'open' nueva en el actions.yaml de su BC, con etiqueta en cada idioma
- [ ] #4 Todos los processes.yaml de catalyst están migrados y pasan processes:validate y manual:compile
- [ ] #5 La skill catalyst-processes-guard, los comandos /processes:* y docs/processes describen el paso como referencia a una acción
- [ ] #6 La plantilla del CLI lleva el mismo cambio, así que una app lo recibe con el upgrade, y el upgrade indica cómo migrar sus processes.yaml
- [ ] #7 Procesos y reglas de negocio de processes revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con catalyst-docs-from-spec (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
