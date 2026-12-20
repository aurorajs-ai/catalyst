---
id: T-513
title: El borrado por id nunca borra un registro distinto del pedido
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-20T09:11:53Z'
updated_date: '2026-12-20T12:01:57Z'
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
  - https://github.com/aurorajs-ai/catalyst/pull/921
  - https://github.com/aurorajs-ai/docs/pull/56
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
- [x] #1 Una prueba e2e contra un módulo generado fuera de iam, con una agregación de alias «id» en el constraint, demuestra si el borrado por id elimina otro registro; el resultado queda en las notas
- [x] #2 La misma prueba cubre un módulo con alcance por tenant y dice si se puede borrar un registro de otro tenant
- [x] #3 Si el fallo no se reproduce, la tarea se cierra con esa evidencia y sin cambios de código; los criterios siguientes se marcan como no aplicables
- [x] #4 La plantilla del generador borra el id pedido, o la clave compuesta pedida, nunca el de la fila leída; una prueba del generador falla con la plantilla anterior
- [x] #5 Todos los servicios de borrado por id de backend/src/@app quedan corregidos, incluidos los 3 de clave compuesta; un recuento repetido da 0 pendientes
- [x] #6 El filtro del cliente sigue limitando el borrado: un registro fuera de su alcance no se borra
- [x] #7 Las demás plantillas que escriben tras leer con el constraint del cliente están revisadas, y las notas dicen cuáles comparten el fallo
- [x] #8 Las notas indican cómo llega el arreglo a los proyectos ya instalados
- [x] #9 Procesos y reglas de negocio revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #10 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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

Implementación (2026-12-20, decisión opción A de @carlos):
- core-back: nuevo `composeByIdStatement` (drizzle-base.repository.ts) quita `aggregation` del constraint en findById y en las pre-lecturas de updateById y deleteById, en DrizzleRepository y DrizzleCatalystRepository. `get` conserva aggregation a propósito.
- Plantilla de borrado por id y sus 70 copias (3 de clave compuesta): 404 si la lectura con el constraint no encuentra la fila; borran el id o la clave PEDIDOS. Recuento de `deleteById(<fila>.id|clave)` en backend/src/@app: 70 antes, 0 después; 0 en la copia de packages/cli/src/templates/backend.
- Plantilla de borrado múltiple con i18n y sus copias (common/country, fixture/custom-field-parent): los ids de la cascada salen de una lectura solo con `where`.
- Pruebas: core-back (3 RED por repositorio, luego GREEN), generador delete-services-never-trust-read-row.test.ts (4 RED con la plantilla anterior), e2e partner-contact (6) y e2e country-delete-many-i18n-cascade (2; el ataque se reprodujo con el código anterior: se borraron las traducciones de otro país).

Criterio #6: la prueba de control y las pruebas de conjunto vacío (partner-contact-tenant-scoping.e2e-spec.ts) muestran que un registro de otro tenant no se borra: 404 y la fila sigue.

Criterio #7, plantillas que escriben tras leer con el constraint del cliente: comparten el fallo el borrado por id (arreglado) y el borrado múltiple con i18n (arreglado). updateById, update, updateAndIncrement, upsert y el borrado múltiple sin i18n: seguros, la escritura compila solo `where`. /code-review medium encontró dos defectos previos de la misma familia que no borran otro registro pero falsean lo que se registra o comunica: la lectura de auditoría de pivotes del delete() masivo y la respuesta/evento del handler de borrado múltiple. Van a T-515.

Criterio #8, cómo llega a proyectos instalados: (1) el arreglo de core-back protege todas las lecturas por id sin regenerar, y llega con una nueva versión de @aurorajs.dev/core-back (`pnpm release:core-back` tras el merge) y su actualización en cada proyecto; (2) el cambio de plantillas llega con `catalyst generate` del módulo y la conciliación de `.origin`, o con `catalyst upgrade` para los módulos de paquetes (copia en packages/cli/src/templates/backend). Con solo (1) el proyecto ya está protegido: la e2e de partner-contact pasa con el arreglo de core-back sin cambiar el servicio.

Criterio #9: /business-rules:check (working tree) lista reglas por ruta en los 70 módulos; ninguna cambia: en un borrado legítimo se borra el mismo registro (id pedido == id leído). Reglas de borrado revisadas: BR-HUB-APP-015, BR-BPP-SUPPLIER-DOCUMENT-019, BR-TOOLS-FILE-STORAGE-003, BR-IAM-TENANT-002. /processes:check: processes:validate y manual:compile en verde; sin cambios (no cambia pantalla, orden ni paso). Resultado: sin cambios.

Criterio #3: no aplica, el fallo se reprodujo (criterios #1 y #2).

Criterio #10: actualizada https://github.com/aurorajs-ai/docs/pull/56 (reference/query-statement.md y concepts/backend/tenant-scope.md, en y es; pnpm build y check:links en verde).

DoD: `pnpm cli:test` 5789 passing, 0 failing; core-back specs de repositorio 186 passed; Prettier en verde en backend y core-back (packages/cli no tiene workspace de Prettier, close.ts:1389-1394); hr:lint-barrels sin violaciones en los ficheros del diff.

## Registro de ejecución

- **Modo:** supervisada — el cambio toca packages/core-back, una ruta solo supervisada
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #921
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T12:01:57Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
