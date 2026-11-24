---
id: T-163
title: >-
  Terminar la capacidad de campos personalizados: escritura, lectura y
  formulario generado
status: Done
assignee: []
created_date: '2026-09-18 21:12'
updated_date: '2026-09-23 09:19'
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
Evidencia: el commit 04eb72808 borró el único camino de escritura y el piloto IamTag; el resolver generado de customFieldValues devuelve siempre un array vacío; ninguna plantilla del CLI usa au-custom-field-capture-form; ningún YAML de blueprint/ declara hasCustomFields; los 12 tests cubren solo el CRUD de definiciones; blueprint/tools/CONTEXT.md no documenta la capacidad.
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
- [x] #7 blueprint/tools/CONTEXT.md y la skill catalyst-tools documentan la capacidad, y el registro de skills está regenerado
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

7. Documentacion: blueprint/tools/CONTEXT.md, backend/.claude/skills/catalyst-tools/SKILL.md (seccion nueva y triggers), puntero en catalyst-schema, REGISTRY.md regenerado (test:skills-index 21/21) y docs/AURORA-CATALYST-BRIEF.md actualizado.

Verificacion final tras fusionar main: pnpm cli:test 3202, pnpm test:contracts 30/30, e2e del fixture 45/45 con 0 filas, pnpm test:packager 264/264, backend compila, tsc del frontend limpio en las dos configuraciones, db:check sin deriva, espejos del packager sin diferencias. Las 7 puertas de CI del PR #280 en verde.

Puertas: conformidad de spec con verificador en contexto limpio (8 hallazgos corregidos), /security-review sin hallazgos, judgment-day en cuatro rondas (dos jueces ciegos mas /code-review high) cerrado como aprobado, auditoria en contexto limpio de la fusion con main (encontro la bifurcacion de snapshots de migracion), y /business-rules:promote con BR-TOOLS-CUSTOM-FIELD-006 activa.

Limite conocido: el build de produccion del frontend sigue fallando por el presupuesto de bundle de 1,3 MB, que ya fallaba en main antes de esta tarea (1,37 MB). No se toco.

## Registro de ejecución

- **Modo:** supervisada — tier:complex con SDD obligatorio, modo framework sobre packages/cli y consentimiento humano requerido para dos artefactos arquitectónicos (BC fixture y puerto CustomFieldCatalogService)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 6 — revisor: judgment-day (4 rondas, dos jueces ciegos) + code-review high + conformidad de spec en contexto limpio + auditoría de la fusión
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 12 — tipo: decisiones de diseño en la exploración (forma de escritura, obligatorios, fixtures), consentimiento de artefactos arquitectónicos, retirada de customFieldValueIndexNames, aprobación de cada ronda de correcciones y del borrado de tablas del fixture en la base de desarrollo
- **Fallos de entorno:** red — un sub-agente terminó antes de tiempo por ENOTFOUND y se reanudó sin pérdida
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

created: 2026-09-23 09:18
---
PR #280 fusionado en main. Capacidad de campos personalizados completa: escritura validada fail-closed, obligatorios sobre el estado resultante (BR-TOOLS-CUSTOM-FIELD-006), lectura como relacion eager, filtro EXISTS, registro en el arranque, formulario y listado generados, BC fixture con e2e de 45 casos. Desbloquea T-164, T-165, T-168 y T-179.
---
<!-- COMMENTS:END -->
