---
id: T-88
title: El generador pierde readOnly y desvía los imports al regenerar un módulo
status: Done
assignee: []
created_date: '2026-09-14 21:43'
updated_date: '2026-09-15 15:39'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
milestone: m-8
dependencies: []
references:
  - T-87
priority: high
type: bug
ordinal: 14500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: regenerar un módulo existente produce salida defectuosa que hay que arreglar a mano cada vez. Los arreglos no sobreviven a la siguiente regeneración, así que el defecto se repite en cada cambio de esquema.

Evidencia: incidente medido el 2026-09-14 regenerando biller/customer y biller/billing-run dentro de T-87. Tres regresiones distintas:
1. readOnly desaparece de las entradas del field-schema, del SDL de GraphQL, de los tres DTO de escritura y del formulario. Afectó a propiedades preexistentes (customersTotal, customersOk, customersFailed, invoicesCreated, parameters), no solo a las nuevas.
2. Los imports entre módulos del mismo BC se reescriben del deep path al barrel de módulo, que es el peligro de DI documentado el 2026-08-24.
3. Los servicios internos de escritura pasan de los payload-types locales del módulo al input público de @api/graphql, lo que impide a los llamadores internos escribir columnas readOnly.

Hecho cuando: regenerar un módulo con propiedades readOnly y relaciones entre módulos del mismo BC deja el árbol compilando y sin arreglos manuales.

Test command: pnpm cli:test

Files to touch:
- packages/cli/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Regenerar un módulo con propiedades readOnly conserva la marca en field-schema, SDL, DTO de escritura y formulario
- [x] #2 Regenerar un módulo no reescribe los imports entre módulos del mismo bounded context al barrel de módulo
- [x] #3 Los servicios internos de escritura siguen tipados contra los payload-types locales del módulo
- [x] #4 Existe un test del generador que falla si cualquiera de las tres regresiones vuelve
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Reintento sobre la rama task/T-88. La fase 0 de medicion y la suite de regresion ya estan hechas y commiteadas. Quedan cuatro pasos. Uno, retirar la sonda desechable. Dos, judgment day sobre el diff. Tres, marcar los cuatro criterios con evidencia. Cuatro, entregar para la PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Evidencia de los criterios de aceptación

Rama task/T-88. Suite: pnpm cli:test da 2844 passing, 0 failing. Lint de los siete ficheros del diff con --max-warnings 0: limpio. openspec validate pin-module-regeneration-invariants --strict: válido.

La medición de la fase 0 renderizó las 18 superficies con el código actual y TODAS pasaron. Por eso los criterios 1, 2 y 3 se cumplen por MEDICIÓN, no por arreglo: el diff bajo packages/cli/src/ está vacío. La causa real del incidente del 2026-09-14 fue un packages/cli/dist/ más viejo que src/. El registro completo está en openspec/changes/pin-module-regeneration-invariants/tasks.md, sección Measurement record.

- AC 1 (readOnly en field-schema, SDL, DTO de escritura y formulario): packages/cli/test/codegen/backend/readonly-across-write-surfaces.test.ts fija las cuatro superficies desde un único fixture, con su gemelo diferencial sin la marca. Incluye que la propiedad readOnly siga llegando al tipo de LECTURA del SDL.
- AC 2 (imports del mismo BC sin reescribir al barrel): packages/cli/test/codegen/backend/field-schema-relation-import-shape.test.ts fija el sub-barrel domain del field-schema y el barrel raíz del fichero de relaciones de Drizzle; packages/cli/test/codegen/frontend/cross-module-barrel-imports.test.ts fija el barrel relativo del resolver.
- AC 3 (servicios internos contra los payload-types locales): packages/cli/test/codegen/backend/write-services-payload-type.test.ts fija los seis servicios de escritura en las dos direcciones, con y sin propiedades readOnly.
- AC 4 (un test que falla si vuelve cualquiera de las tres regresiones): la suite anterior más packages/cli/test/codegen/backend/regeneration-is-deterministic.test.ts y su gemelo de frontend, que exigen salida idéntica en un segundo render. El registro de mutación de tasks.md documenta cinco rondas: cada test falló con el comportamiento roto y volvió a verde al revertir. En esta sesión se midió además una mutación aditiva sobre el template de resolvers: la aserción del alias de backend falla con su propio mensaje.

Verificación: judgment-day con dos jueces ciegos sobre el diff. Ningún hallazgo severo confirmado. Dos hallazgos que ambos jueces dieron por buenos resultaron falsos al medirlos (el orden de claves del lint y una aserción supuestamente tautológica). Dos confirmados y reales se corrigieron: un JSDoc inexacto del fixture y una escena del spec que prometía una regeneración en disco que ningún test ejercita.

Pendientes aplazados, sin incidente detrás, fuera del alcance de esta tarea:
- Guarda de desfase del build: generate debería negarse o avisar cuando dist/ va por detrás de src/. Es lo único que evitaría repetir el incidente real. Está registrada en proposal.md.
- Solo uno de los tres constructores de entradas de Drizzle está fijado (relations-builder.ts, líneas 449, 479 y 511).
- Los tests de determinismo llaman a buildFieldSchemaEntries con un argumento; producción le pasa tres.

## Registro de ejecución

- **Modo:** supervisada — dos intentos headless bloqueados; lo pendiente era verificación y cierre, y el cierre exigía borrar ficheros que el carril no permite
- **Resultado del intento 1:** Blocked (crash dentro de judgment-day)
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: respuesta a Blocked
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-88/intento-1, .backlog/.dispatch/T-88/intento-2, PR #213
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-15 12:55
---
crash
Rama: task/T-88
Log: .backlog/.dispatch/T-88/intento-1/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): packages/cli/test/codegen/frontend/cross-module-barrel-imports.test.ts, packages/cli/probe-report.txt, packages/cli/test/codegen/_probe-regeneration.test.ts, packages/cli/test/codegen/backend/field-schema-relation-import-shape.test.ts, packages/cli/test/codegen/backend/readonly-across-write-surfaces.test.ts, packages/cli/test/codegen/backend/regeneration-is-deterministic.test.ts, packages/cli/test/codegen/backend/write-services-payload-type.test.ts, packages/cli/test/codegen/frontend/regeneration-is-deterministic.test.ts, packages/cli/test/helpers/regeneration-fixture.ts
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-15 14:36
---
Revisado por el humano y aprobado. El bloqueo fue un crash de sesión dentro de judgment-day, no un defecto del trabajo ni una ruta prohibida.

Rutas de la lista blanda del intento 1: leídas. Son siete ficheros de test nuevos más el helper de fixture bajo packages/cli/test/, y los artefactos del cambio OpenSpec pin-module-regeneration-invariants. Ninguna toca packages/cli/src/. La rama no dejó ninguna ruta prohibida ni de espejo.

Estado real de la rama task/T-88: la fase 0 está medida y los tests están escritos. pnpm cli:test da 2844 passing, 0 failing. Las 18 superficies medidas PASAN contra el código actual, así que el grupo 6 de arreglos no corre. La premisa de la tarea era falsa: la causa real del incidente del 2026-09-14 fue un packages/cli/dist/ más viejo que src/, anterior al commit que enseñó al loader la grafía canónica readOnly.

El reintento arranca sobre esta misma rama y NO repite la medición. Le quedan cuatro pasos:
1. Tarea 1.4 del cambio: borrar packages/cli/test/codegen/_probe-regeneration.test.ts y packages/cli/probe-report.txt, que son la sonda desechable.
2. Ejecutar judgment-day sobre el diff. Ahí murió el intento 1.
3. Marcar los cuatro criterios con evidencia. Los criterios 1, 2 y 3 se cumplen por MEDICIÓN, no por arreglo: cita el registro de medición de tasks.md. El criterio 4 lo cumple la suite nueva, con su registro de mutación de cinco rondas.
4. Abrir la PR a main.

La rama va once commits por detrás de main. Ninguno toca packages/cli/src/ ni las plantillas que ejercitan estos tests, y no hay solape de ficheros, así que la base sigue siendo válida.
---

created: 2026-09-15 14:55
---
ac-check-failed
Quedan criterios sin marcar con evidencia:
- AC #1: Regenerar un módulo con propiedades readOnly conserva la marca en field-schema, SDL, DTO de escritura y formulario
- AC #2: Regenerar un módulo no reescribe los imports entre módulos del mismo bounded context al barrel de módulo
- AC #3: Los servicios internos de escritura siguen tipados contra los payload-types locales del módulo
- AC #4: Existe un test del generador que falla si cualquiera de las tres regresiones vuelve
Rama: task/T-88
Log: .backlog/.dispatch/T-88/intento-2/run.log
Rutas de la lista blanda tocadas por el intento (requieren lectura humana): packages/cli/probe-report.txt, packages/cli/test/codegen/_probe-regeneration.test.ts, packages/cli/test/codegen/backend/field-schema-relation-import-shape.test.ts, packages/cli/test/codegen/backend/readonly-across-write-surfaces.test.ts, packages/cli/test/codegen/backend/regeneration-is-deterministic.test.ts, packages/cli/test/codegen/backend/write-services-payload-type.test.ts, packages/cli/test/codegen/frontend/cross-module-barrel-imports.test.ts, packages/cli/test/codegen/frontend/regeneration-is-deterministic.test.ts, packages/cli/test/helpers/regeneration-fixture.ts
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-15 14:56
---
Se trabaja desde una sesión interactiva. Dos intentos headless gastados: el 1 murió por crash dentro de judgment-day, el 2 aplicó los arreglos de la ronda 1 y lanzó pnpm cli:test en segundo plano, pero la sesión terminó antes de leer el resultado, así que no marcó ningún criterio y el cierre falló con ac-check-failed. Lo que queda es verificación y cierre, no implementación.
---

created: 2026-09-15 15:39
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
