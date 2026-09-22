---
id: T-163
title: >-
  Terminar la capacidad de campos personalizados: escritura, lectura y
  formulario generado
status: Blocked
assignee: []
created_date: '2026-09-18 21:12'
updated_date: '2026-09-22 17:30'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:tools'
milestone: m-23
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 41001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la capacidad de campos personalizados de tools está a medio construir y ninguna entidad la puede usar. El propietario decidió el 2026-09-18 terminarla dentro del alcance de IAG7 y estrenarla en la factura.
Evidencia: el commit 04eb72808 borró el único camino de escritura y el piloto IamTag; el resolver generado de customFieldValues devuelve siempre un array vacío; ninguna plantilla del CLI usa au-custom-field-capture-form; ningún YAML de cliter/ declara hasCustomFields; los 12 tests cubren solo el CRUD de definiciones; cliter/tools/CONTEXT.md no documenta la capacidad.
Hecho cuando: una entidad con hasCustomFields guarda, valida, lee, muestra en su formulario generado y filtra en su listado sus campos personalizados, con un test e2e del ciclo completo.

Modo framework: toca las plantillas de packages/cli.

Test command: pnpm cli:test
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El generador emite un camino de escritura de valores que valida cada valor contra su definición por el puerto IToolsCustomFieldDefinitionReader, fail-closed
- [ ] #2 El resolver generado de customFieldValues devuelve los valores reales
- [ ] #3 El formulario generado de una entidad con hasCustomFields integra au-custom-field-capture-form
- [ ] #4 El listado generado ofrece columnas y filtros de campos personalizados con la infraestructura que ya existe en data-table
- [ ] #5 Una entidad hija, editada dentro del grid de su padre, puede adoptar campos personalizados
- [ ] #6 Un test e2e cubre definir un campo, guardar un valor, leerlo y filtrar por él
- [ ] #7 cliter/tools/CONTEXT.md y la skill catalyst-tools documentan la capacidad, y el registro de skills está regenerado
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-22 17:30
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-163/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---
<!-- COMMENTS:END -->
