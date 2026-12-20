---
id: T-515
title: El borrado múltiple audita y comunica exactamente las filas que borra
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-20T10:32:20Z'
updated_date: '2026-12-20T17:51:48Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:cli
milestone: m-25
dependencies:
  - T-513
references:
  - T-513
priority: high
type: bug
ordinal: 387001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el borrado múltiple lee las filas con toda la consulta del cliente (aggregation, limit, offset) para la auditoría de pivotes y para la respuesta y el evento `<bc>.<module>.deleted`, pero el DELETE borra todas las filas que cumplen `where`. Un cliente con permiso de borrado puede borrar sin dejar auditoría de pivotes, y los listeners reciben un conjunto distinto del borrado.

Evidencia: hallazgos de /code-review medium en T-513 (2026-12-20), verificados leyendo código, ataque NO ejecutado: packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts:794-797 y drizzle.repository.ts:771-772 (readModels de deletingAggregateHook con mergedStatement); handler generado, p. ej. backend/src/@app/common/country/application/delete/common-delete-countries.handler.ts:28 (getService.main(queryStatement, constraint)). Misma familia que T-513.

Hecho cuando: la auditoría, la respuesta y el evento del borrado múltiple contienen exactamente las filas que el DELETE elimina.

Test command: pnpm cli:test

Files to touch:
- packages/core-back/src/infrastructure/persistence/drizzle/repositories/
- packages/cli/src/templates/codegen/backend/@app/__module_name__/application/delete/
- packages/cli/src/templates/backend/
- packages/cli/test/
- backend/src/@app/
- backend/test/acceptance/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una prueba e2e demuestra si una aggregation, limit u offset del cliente en un borrado múltiple deja filas borradas sin auditoría de pivotes; el resultado queda en las notas
- [x] #2 Una prueba e2e demuestra si la respuesta y el evento <bc>.<module>.deleted del borrado múltiple difieren de las filas borradas; el resultado queda en las notas
- [x] #3 Si un fallo no se reproduce, su parte se cierra con esa evidencia y sin cambios de código
- [x] #4 La lectura de deletingAggregateHook del delete() masivo usa solo where, en DrizzleRepository y DrizzleCatalystRepository
- [x] #5 La plantilla del handler de borrado múltiple devuelve y emite solo las filas que cumplen where; una prueba del generador falla con la plantilla anterior; las copias de backend/src/@app quedan corregidas
- [x] #6 Las notas indican cómo llega el arreglo a los proyectos ya instalados
- [x] #7 Procesos y reglas de negocio de cli revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
## Reproducción (AC #1, #2)
Prueba: backend/test/acceptance/fiscal/tax-delete-many-statement-scope.e2e-spec.ts (módulo fiscal/tax, pivote FiscalTaxPosition, el único módulo real con borrado múltiple y auditoría de pivotes). 5 filas cumplen where en cada caso. Antes del arreglo:
| consulta | borradas | auditadas | respuesta/evento |
|---|---|---|---|
| sin ventana | 5 | 5 | 5 |
| limit 2 | 5 | 2 | 2 |
| offset 3 | 5 | 2 | 2 |
| aggregation (count + groupBy) | 5 | 0 | 1 fila agregada (+ error GraphQL de id nulo) |
Los dos fallos se reproducen; AC #3 no aplica. fiscal_tax_position no tiene FK: la auditoría es su único registro.

## Arreglo (AC #4, #5)
- core-back, DrizzleRepository y DrizzleCatalystRepository: la lectura de deletingAggregateHook del delete() masivo usa solo el where combinado (o {} con allRows sin where).
- Plantilla del handler de borrado múltiple: la lectura lleva where y relations del cliente y de la restricción, cada una solo si existe. relations se conserva por decisión del owner: carga hijos y nunca quita filas padre. Sin where, el repositorio devuelve 400 (no el 500 del validador).
- Prueba del generador: packages/cli/test/codegen/backend/delete-many-handler-statement-scope.test.ts, falla con la plantilla anterior.
- Copias corregidas: 37 handlers de backend/src/@app (con sus sha1 en blueprint/**/.locks/back), 8 goldens del generador y 25 handlers de la copia empaquetada (node scripts/packager/publish.mjs).
- Revisión: /security-review sin hallazgos; judgment-day con dos jueces APPROVED en ronda 2; /code-review medium.
- Rechazado (INFO): sin where, el handler lee todas las filas de la restricción antes del 400. Sin where y sin limit ya pasaba antes; una comprobación en el handler duplicaría la del repositorio.

## Cómo llega a los proyectos instalados (AC #6)
1. core-back: el arreglo del repositorio llega con la siguiente versión publicada de @aurorajs.dev/core-back (patch sobre 7.1.1); el proyecto actualiza la dependencia.
2. Módulos propios del proyecto: catalyst generate vuelve a emitir el handler de borrado múltiple. Si el proyecto no lo modificó (sha1 del lock igual), se sustituye; si lo modificó, queda un .origin para conciliar.
3. Paquetes instalados con catalyst add (tools, fiscal, common, reporting, sap-integration, automation, identity): catalyst upgrade trae la copia empaquetada corregida.

## Procesos y reglas (AC #7)
No existe blueprint/cli: el BC cli no tiene processes.yaml ni catálogo de reglas. Sin cambios.

## Documentación técnica (AC #8)
catalyst-docs-from-spec, modo B: el arreglo restaura el comportamiento documentado («Delete many rows by filter», docs concepts/backend/module-scaffolding.md:80). Sin cambios.

PR: https://github.com/aurorajs-ai/catalyst/pull/924

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #924
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T17:51:48Z

---

PR mergeado: tarea completada.

---

created: 2026-12-20T17:51:48Z

---

rama task/T-515 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
