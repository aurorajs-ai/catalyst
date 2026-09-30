---
id: T-224
title: Mover la máquina de estados de tools a un contexto nuevo automation
status: In Progress
assignee: []
created_date: '2026-09-30 13:29'
updated_date: '2026-09-30 18:05'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:automation'
milestone: m-17
dependencies: []
references:
  - T-134
priority: high
type: chore
ordinal: 96001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la máquina de estados (T-133) vive en tools, pero el propietario decidió el 2026-09-30, en el explore de T-134, agrupar máquina de estados y motor de reglas en un contexto nuevo automation. Son dos motores separados de la misma capacidad de flujo de trabajo, como en la industria (Jira, Odoo, Camunda).
Evidencia: cliter/tools/state-machine-*.aurora.yaml (6 módulos); su único consumidor hoy es fixture/stateful-item; T-141 todavía no la ha adoptado en la factura.
Hecho cuando: el contexto automation existe con los módulos de la máquina de estados, tools ya no los contiene, y la máquina se comporta exactamente igual que antes.

Refactorización sin cambio de comportamiento. Incluye renombrar tablas, purgar los permisos antiguos con una migración --custom, mover los puertos de @bridges/tools/state-machine a @bridges/automation y las pantallas del frontend, y los tres pasos manuales de un contexto nuevo (i18n de columnas de relación, perBcSchemas, empaquetador).

Artefactos nuevos permitidos: el contexto automation (cliter/automation/, backend/src/@app/automation/, @bridges/automation/, frontend automation), aprobado por el propietario el 2026-09-30.

Test command: pnpm --filter aurora-back test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El contexto automation existe con su CONTEXT.md, y cliter/tools ya no contiene módulos state-machine-*
- [ ] #2 Las tablas, permisos, puertos de @bridges y rutas del frontend usan automation; los permisos antiguos de tools se purgan con una migración
- [ ] #3 Los tests existentes de la máquina de estados y de fixture/stateful-item pasan sin cambiar su comportamiento
- [ ] #4 Las reglas de negocio de cliter/tools/business-rules/state-machine.md pasan a cliter/automation con sus citas actualizadas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
