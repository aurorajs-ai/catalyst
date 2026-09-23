---
id: T-163
title: >-
  Terminar la capacidad de campos personalizados: escritura, lectura y
  formulario generado
status: Done
assignee: []
created_date: '2026-09-18 21:12'
updated_date: '2026-09-23 07:08'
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
- [x] #1 El generador emite un camino de escritura de valores que valida cada valor contra su definición por el puerto IToolsCustomFieldDefinitionReader, fail-closed
- [x] #2 El resolver generado de customFieldValues devuelve los valores reales
- [x] #3 El formulario generado de una entidad con hasCustomFields integra au-custom-field-capture-form
- [x] #4 El listado generado ofrece columnas y filtros de campos personalizados con la infraestructura que ya existe en data-table
- [x] #5 Una entidad hija, editada dentro del grid de su padre, puede adoptar campos personalizados
- [x] #6 Un test e2e cubre definir un campo, guardar un valor, leerlo y filtrar por él
- [x] #7 cliter/tools/CONTEXT.md y la skill catalyst-tools documentan la capacidad, y el registro de skills está regenerado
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
Evidencia por criterio (rama task/T-163):

1. Camino de escritura validado: plantilla packages/cli/src/templates/codegen/backend/@app/__module_name__/application/custom-field-value/…service.ts.eta; buildWritePlan valida por el puerto IToolsCustomFieldDefinitionReader antes de abrir la transaccion; unknown o no asociada devuelve 404, resto de rechazos 400. Tests: packages/cli/test/codegen/backend/custom-field-value-service-template.test.ts y el e2e del fixture.

2. Lectura real: se retiro la plantilla del resolver de relleno; customFieldValues es una relacion eager mas, nullable en el SDL. Tests: custom-field-value-file-emission.test.ts y el e2e (find-by-id con relations).

3. Formulario generado: form y form-embed pintan au-custom-field-capture-form, inyectan CustomFieldCatalogService y bloquean Guardar con las dos validaciones. Tests: packages/cli/test/codegen/frontend/custom-field-value-form.test.ts, con dos casos que compilan el codigo generado.

4. Listado generado: mergeCustomFieldColumns, resolveCustomFieldFilter y CustomFieldSearchColumn cableados, mas la relacion customFieldValues en la carga de la lista y del resolver. Tests: custom-field-value-list.test.ts y custom-field-value-graphql-and-resolver.test.ts.

5. Hija en el grid del padre: el form-embed recibe el mismo cableado y la edicion en dialogo pide la relacion. Tests: custom-field-value-list.test.ts (caso detailMode dialog) y el e2e sobre FixtureCustomFieldChild.

6. E2E: backend/test/acceptance/fixture/custom-field-capability.e2e-spec.ts, 45 tests en verde contra base de datos real, con limpieza a 0 filas. Cubre definir, guardar, leer, actualizar, borrar en cascada, rechazos, rollback dentro de la transaccion y filtro con filas y count.

7. Documentacion: cliter/tools/CONTEXT.md, backend/.claude/skills/catalyst-tools/SKILL.md (seccion nueva y triggers), puntero en catalyst-schema, REGISTRY.md regenerado (test:skills-index 21/21) y docs/AURORA-CATALYST-BRIEF.md actualizado.

Verificacion: pnpm cli:test 3146, pnpm test:packager 264/264, backend compila, tsc del frontend limpio en las dos configuraciones, db:check sin deriva, espejos del packager sin diferencias.

Puertas: conformidad de spec con verificador en contexto limpio (8 hallazgos corregidos), /security-review sin hallazgos, judgment-day en cuatro rondas (dos jueces ciegos mas /code-review high) cerrado como aprobado, y /business-rules:promote con BR-TOOLS-CUSTOM-FIELD-006 activa.

Limite conocido: el build de produccion del frontend sigue fallando por el presupuesto de bundle de 1,3 MB, que ya fallaba en main antes de esta tarea (1,37 MB). No se toco.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #280
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-22 17:30
---
In Progress huérfano: sin lock en .backlog/.dispatch/locks/, sin slot en slots.json, sin carpeta de intento .backlog/.dispatch/T-163/, y con updated_date de hace 24.0h (umbral 24.0h). Si era una sesión interactiva viva, corrígelo a mano y refresca la tarea.
---

created: 2026-09-22 21:13
---
PR abierto a main: https://github.com/avvale/aurora-catalyst/pull/280 (rama task/T-163). El estado Blocked lo puso el vigilante de In Progress huerfanos mientras la sesion interactiva seguia viva; se devuelve a In Progress hasta el merge.
---

created: 2026-09-23 07:08
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
