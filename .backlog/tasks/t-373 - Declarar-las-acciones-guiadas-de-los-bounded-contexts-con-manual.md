---
id: T-373
title: Declarar las acciones guiadas de los bounded contexts con manual
status: In Progress
assignee: []
created_date: '2026-11-06T22:49:00Z'
updated_date: '2026-11-08T08:26:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:automation
  - bc:business-partner-portal
  - bc:common
  - bc:dashboard
  - bc:fiscal
  - bc:hub
  - bc:iam
  - bc:northwind
  - bc:o-auth
  - bc:production-planning
  - bc:queue-manager
  - bc:reporting
  - bc:sap-integration
  - bc:tools
milestone: m-30
dependencies: []
priority: medium
ordinal: 245001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la paleta de comandos (T-370) y el asistente solo ofrecen las acciones que declara cliter/<bc>/manual/actions.yaml, y solo tools declara una (create-key-value). Con «crear cuenta» la paleta no propone ninguna acción. /manual:write solo escribe actions.yaml en el primer manual de un BC, y los 14 BC con manual ya lo tienen, así que ningún comando lo resuelve.

Hecho cuando: cada BC con manual declara en su actions.yaml las pantallas con formulario de alta (kind: create) y las que merezca abrir (kind: open), con las reglas de la sección «Guided actions» de .claude/skills/catalyst-user-manual/SKILL.md: route existente en el menú, label en todos los idiomas del manual del BC, tourId solo si el recorrido existe en todos esos idiomas. Fuera: acciones que escriben, borran o aprueban; valores precargados.

Test command: pnpm test:manual

Files to touch: cliter/automation/manual/actions.yaml, cliter/business-partner-portal/manual/actions.yaml, cliter/common/manual/actions.yaml, cliter/dashboard/manual/actions.yaml, cliter/fiscal/manual/actions.yaml, cliter/hub/manual/actions.yaml, cliter/iam/manual/actions.yaml, cliter/northwind/manual/actions.yaml, cliter/o-auth/manual/actions.yaml, cliter/production-planning/manual/actions.yaml, cliter/queue-manager/manual/actions.yaml, cliter/reporting/manual/actions.yaml, cliter/sap-integration/manual/actions.yaml, cliter/tools/manual/actions.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada BC con manual tiene actions.yaml con sus pantallas de alta (kind: create) y sus etiquetas en todos los idiomas de su manual
- [ ] #2 pnpm manual:compile termina sin errores con todas las acciones nuevas
- [ ] #3 En la paleta, «crear cuenta» lista la acción Crear una cuenta en el grupo Acciones
- [ ] #4 Procesos y reglas de negocio de automation, business-partner-portal, common, dashboard, fiscal y hub revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #5 Procesos y reglas de negocio de iam, northwind, o-auth, production-planning, queue-manager, reporting, sap-integration y tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
