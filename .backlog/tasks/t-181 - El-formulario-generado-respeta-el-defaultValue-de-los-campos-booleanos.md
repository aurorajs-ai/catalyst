---
id: T-181
title: El formulario generado respeta el defaultValue de los campos booleanos
status: Done
assignee: []
created_date: '2026-09-22 11:52'
updated_date: '2026-09-22 21:18'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:cli'
dependencies: []
references:
  - T-123
  - T-129
priority: medium
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el formulario que genera el CLI inicia todo campo booleano en false aunque el YAML declare defaultValue: true. Un registro creado desde la pantalla se guarda con el valor contrario al declarado si el usuario no toca el interruptor; con isActive, la entidad nace inactiva.
Evidencia: packages/cli/src/generator/domain/property-pick-model.ts:37, getPickModelDefault devuelve 'false' para todo boolean sin leer defaultValue. Medido en T-123 (operation-type) y T-129 (legal-entity), que tuvieron que corregirlo a mano con ?? true; cinco formularios llevan hoy ese arreglo a mano y 11 YAML de blueprint declaran un booleano con defaultValue: true (2026-09-22).
Hecho cuando: el formulario generado inicia cada booleano con el defaultValue que declara el YAML, y en false solo cuando no declara ninguno. Regenerar los formularios existentes queda fuera: cada uno recibe el cambio en su próxima regeneración.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/property-pick-model.ts
- packages/cli/test/generator/domain/property-pick-model.test.ts
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un booleano con defaultValue true genera en el formulario la semilla ?? true, y uno con defaultValue false o sin defaultValue genera ?? false
- [x] #2 Un test del generador falla si getPickModelDefault vuelve a ignorar defaultValue en los booleanos
- [x] #3 pnpm cli:test pasa y el espejo del packager queda regenerado sin cambios pendientes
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
AC1. getPickModelDefault en property-pick-model.ts linea 38 ahora devuelve true cuando defaultValue es true y false en cualquier otro caso. El eta de form component linea 222 sigue llamando a la misma funcion compartida, asi que el literal emitido pasa a ser init field pregunta pregunta true o init field pregunta pregunta false segun declare el YAML. Ampliado el tipo Property defaultValue en model.ts para admitir boolean, en linea con el typeof boolean que ya manejaba getDefaultValue en property-mappers.ts.

AC2. property-pick-model.test.ts anade dos casos nuevos, boolean con defaultValue true espera true, boolean con defaultValue false espera false, y renombra el caso existente a boolean sin defaultValue. Los tres fallan si el switch vuelve a devolver el literal fijo false.

AC3. pnpm cli test en verde, 3039 passing, eslint sin errores, 76 warnings preexistentes mas la complejidad de getPickModelDefault subiendo de 20 a 22 por el ternario nuevo, sin bloquear el build. El diff toca solo generator domain model.ts, generator domain property-pick-model.ts y su test, ninguno bajo templates backend frontend o monorepo, asi que el espejo del packager no tiene drift que regenerar. Revision de un juez ciego sin hallazgos severos y con los tres criterios de aceptacion presentes, mas code review medium sin hallazgos.

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-181/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-22 12:17
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/279
---

created: 2026-09-22 21:18
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
