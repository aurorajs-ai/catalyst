---
id: T-373
title: Declarar las acciones guiadas de los bounded contexts con manual
status: Done
assignee: []
created_date: '2026-11-06T22:49:00Z'
updated_date: '2026-11-08T10:09:00Z'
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
Problema: la paleta de comandos (T-370) y el asistente solo ofrecen las acciones que declara blueprint/<bc>/manual/actions.yaml, y solo tools declara una (create-key-value). Con «crear cuenta» la paleta no propone ninguna acción. /manual:write solo escribe actions.yaml en el primer manual de un BC, y los 14 BC con manual ya lo tienen, así que ningún comando lo resuelve.

Hecho cuando: cada BC con manual declara en su actions.yaml las pantallas con formulario de alta (kind: create) y las que merezca abrir (kind: open), con las reglas de la sección «Guided actions» de .claude/skills/catalyst-user-manual/SKILL.md: route existente en el menú, label en todos los idiomas del manual del BC, tourId solo si el recorrido existe en todos esos idiomas. Fuera: acciones que escriben, borran o aprueban; valores precargados.

Test command: pnpm test:manual

Files to touch: blueprint/automation/manual/actions.yaml, blueprint/business-partner-portal/manual/actions.yaml, blueprint/common/manual/actions.yaml, blueprint/dashboard/manual/actions.yaml, blueprint/fiscal/manual/actions.yaml, blueprint/hub/manual/actions.yaml, blueprint/iam/manual/actions.yaml, blueprint/northwind/manual/actions.yaml, blueprint/o-auth/manual/actions.yaml, blueprint/production-planning/manual/actions.yaml, blueprint/queue-manager/manual/actions.yaml, blueprint/reporting/manual/actions.yaml, blueprint/sap-integration/manual/actions.yaml, blueprint/tools/manual/actions.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada BC con manual tiene actions.yaml con sus pantallas de alta (kind: create) y sus etiquetas en todos los idiomas de su manual
- [x] #2 pnpm manual:compile termina sin errores con todas las acciones nuevas
- [x] #3 En la paleta, «crear cuenta» lista la acción Crear una cuenta en el grupo Acciones
- [x] #4 Procesos y reglas de negocio de automation, business-partner-portal, common, dashboard, fiscal y hub revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #5 Procesos y reglas de negocio de iam, northwind, o-auth, production-planning, queue-manager, reporting, sap-integration y tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
Evidencia de criterios (PR #662):
- AC1: 14 BC con actions.yaml (13 nuevos + tools ampliado); 36 acciones create y etiquetas es/en. Marcador main-action añadido a mano en 36 listados generados anteriores a la plantilla que lo emite.
- AC2: pnpm manual:compile → 2 idiomas, 744 secciones, sin errores. pnpm test:manual 106/106.
- AC3: comprobado en el navegador por el propietario: «crear cuenta» lista «Crear una cuenta» en Acciones y abre el formulario de alta.
- AC4: automation, business-partner-portal, common, dashboard, fiscal y hub revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios.
- AC5: iam, northwind, o-auth, production-planning, queue-manager, reporting, sap-integration y tools revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios.
- DoD2: el diff no añade avisos de Prettier (los 8 avisos ya existían en main); hr:lint-barrels sin violaciones.

## Registro de ejecución

- **Modo:** supervisada — el propietario la trabajó en sesión interactiva con /task
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 3 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #662
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-08T10:09:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
