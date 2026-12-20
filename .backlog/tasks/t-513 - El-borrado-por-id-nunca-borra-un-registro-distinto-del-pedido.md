---
id: T-513
title: El borrado por id nunca borra un registro distinto del pedido
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-20T09:11:53Z'
updated_date: '2026-12-20T09:29:55Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-25
dependencies: []
references:
  - T-510
  - https://github.com/aurorajs-ai/catalyst/pull/920
priority: high
type: bug
ordinal: 385001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el borrado por id de los servicios generados lee la fila con el filtro (constraint) del cliente y borra el id de la fila leída, no el id pedido. Con una agregación cuyo alias sea «id», un cliente con permiso de borrado quizá pueda borrar otro registro, incluso de otro tenant.

Evidencia: se corrigió en iam (cuenta y usuario) en T-510, PR #920. Recuento del 2026-12-20 sobre backend/src/@app: 70 de 74 servicios de borrado por id tienen el mismo código (67 con el id de la fila leída y 3 con su clave compuesta), y también la plantilla del generador. El ataque NO se ha ejecutado fuera de iam: es una lectura de código.

Hecho cuando: el fallo está reproducido o descartado con una prueba y, si se confirma, ningún borrado por id actúa sobre un registro distinto del pedido.

Referencia del arreglo: backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.service.ts.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/templates/codegen/backend/@app/__module_name__/application/delete/
- packages/cli/src/templates/backend/
- packages/cli/test/generator/
- backend/src/@app/
- backend/test/acceptance/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una prueba e2e contra un módulo generado fuera de iam, con una agregación de alias «id» en el constraint, demuestra si el borrado por id elimina otro registro; el resultado queda en las notas
- [ ] #2 La misma prueba cubre un módulo con alcance por tenant y dice si se puede borrar un registro de otro tenant
- [ ] #3 Si el fallo no se reproduce, la tarea se cierra con esa evidencia y sin cambios de código; los criterios siguientes se marcan como no aplicables
- [ ] #4 La plantilla del generador borra el id pedido, o la clave compuesta pedida, nunca el de la fila leída; una prueba del generador falla con la plantilla anterior
- [ ] #5 Todos los servicios de borrado por id de backend/src/@app quedan corregidos, incluidos los 3 de clave compuesta; un recuento repetido da 0 pendientes
- [ ] #6 El filtro del cliente sigue limitando el borrado: un registro fuera de su alcance no se borra
- [ ] #7 Las demás plantillas que escriben tras leer con el constraint del cliente están revisadas, y las notas dicen cuáles comparten el fallo
- [ ] #8 Las notas indican cómo llega el arreglo a los proyectos ya instalados
- [ ] #9 Procesos y reglas de negocio revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #10 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Reproducción (2026-12-20), backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts, describe «delete-by-id never deletes a different row when the constraint aliases a column as id». Constraint { aggregation: { fields: [{ fn: 'max', field: 'firstName', as: 'id' }] } } sobre una fila cuyo firstName contiene el UUID de la víctima.
- Mismo tenant (GraphQL): la víctima se borra. FALLO REPRODUCIDO (criterio #1).
- Otro tenant (GraphQL y REST): la víctima de otro tenant se borra. FALLO REPRODUCIDO (criterio #2).
- Control: el borrado normal de una fila de otro tenant devuelve 404 y la fila sigue.
Causa: el servicio generado borra partnerContact.id (fila leída); DrizzleRepository.findById (packages/core-back/.../drizzle.repository.ts:142-149) aplica la agregación del cliente; @TenantConstraint solo añade el where de tenant. iam está protegido porque su handler quita aggregation (iam-delete-account-by-id.handler.ts:41).

Medición del conjunto vacío (2026-12-20), prueba 5 del mismo describe: el llamante (tenant A) borra una fila del tenant B por su propio id con { aggregation: { fields: [{ fn: 'max', field: 'firstName', as: 'firstName' | 'id' }] } }. findById NO devuelve null: devuelve { firstName: null } o { id: null } (agregado sin GROUP BY sobre 0 filas). Con el código actual la fila sobrevive solo porque core-back rechaza un DELETE sin WHERE (500). Con la forma de iam en el servicio (if (!row) return; deleteById(id)) las pruebas 1-3 pasan, pero la prueba 5 FALLA: la fila del tenant B se borra. Conclusión: borrar el id pedido no basta; la agregación del cliente debe salir de la lectura por id. Origen: DrizzleRepository.findById (packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle.repository.ts:126-160) fusiona el constraint completo, aggregation incluida.

Decisión (2026-12-20, @carlos): opción A, el arreglo va a core-back. La lectura por id deja de aplicar `aggregation` del constraint del cliente. Revisión de los demás métodos (lectura de código, sin ejecutar):
- Ningún llamante usa `aggregation` a través de findById a propósito (frontend, plantillas, backend): ignorarla no pierde nada.
- Las escrituras (update, updateById, updateAndIncrement, delete, deleteById) compilan solo `where`: aggregation, limit, offset y order no amplían ni desvían la escritura.
- updateById y deleteById hacen una pre-lectura (executeFindFirst) que SÍ aplica aggregation: sobre 0 filas devuelve una fila falsa y salta su comprobación de NotFound. La escritura no cambia de fila, pero el arreglo de core-back debe cubrir también estas pre-lecturas.
- count y max/min/sum: seguros (solo where / sobrescriben aggregation).
- VULNERABLE fuera de findById: el borrado múltiple de módulos con tabla i18n (plantilla delete/*delete-__module_names__.service.ts.eta; copias en common-delete-countries.service.ts:20-48 y, por confirmar, fixture custom-field-parent). Lee con get(queryStatement, constraint) y borra las filas i18n de `rows.map(row => row.id)`: con una agregación de alias «id», borra las traducciones de cualquier id, también de otro tenant. Verificado leyendo common-delete-countries.service.ts; el ataque NO se ha ejecutado.
<!-- SECTION:NOTES:END -->
