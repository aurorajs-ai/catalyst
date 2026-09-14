---
id: T-77
title: Una propiedad readOnly con isI18n embebida rompe create y update
status: Done
assignee: []
created_date: '2026-09-13 23:33'
updated_date: '2026-09-14 21:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:cli'
milestone: m-8
dependencies: []
references:
  - T-27
priority: medium
type: bug
ordinal: 79000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en `isAllowProperty`, la rama de i18n embebida sale ANTES de la comprobacion de `readOnly`. Una propiedad con `readOnly: true` e `isI18n: true` bajo la estrategia por defecto se queda en el input de create, en los dos de update y en los tres DTO, mientras el field-schema si emite `readOnly: true`. El runtime devuelve 400 en toda escritura sobre una clave que el contrato publico anuncia como escribible. No hay rechazo al cargar.

Evidencia: los dos jueces de `judgment-day` sobre T-27, ronda 2, ambos marcandolo como PREEXISTENTE (anterior a ese cambio). `property-mappers.ts:460-474` (la salida temprana precede a la puerta de `readOnly` en la linea 473); `property-mappers.ts:707` emite la clave sin mirar i18n ni estrategia; `sanitize-record.function.ts` rechaza `readOnly` en toda operacion, create incluido.

Hecho cuando: la combinacion se rechaza al cargar el esquema, igual que ya se rechaza `isI18n` + `createOnly` tras T-27.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/schema-loader.ts
- packages/cli/src/generator/domain/property-mappers.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un esquema con una propiedad readOnly e isI18n bajo la estrategia embebida falla al cargar, con un mensaje que nombra el agregado, la propiedad y el motivo
- [x] #2 El rechazo alcanza tambien las propiedades de un pivot many-to-many, por la misma recursion que ya usa el rechazo de createOnly
- [x] #3 Existe un test que falla si se quita el rechazo
- [x] #4 Esta decidido y escrito que pasa bajo i18nStrategy table, medido sobre la plantilla del service de update-by-id y no por deduccion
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
Añadir en schema-loader.ts un rechazo de carga simétrico al ya existente para isI18n+createOnly (T-27), esta vez para isI18n+readOnly bajo estrategia embedded: isAllowProperty sale temprano en la rama i18n embebida (property-mappers.ts:460) antes de llegar a la comprobación de readOnly (linea 473), asi que la propiedad se queda en el input de create, los dos de update y los tres DTO, mientras el field-schema (linea 707) y sanitizeRecord la rechazan en toda escritura. Antes de fijar el alcance del rechazo (incondicional como createOnly, o solo bajo embedded), medir con la infraestructura typecheck-rendered.ts existente (ya usada en i18n-table-typecheck.test.ts) que ocurre bajo i18nStrategy: table -- hipotesis a verificar: el mecanismo de ensanchado readonly-payload-types.ts ya incluye cualquier propiedad readOnly (sin filtrar isI18n), asi que bajo table el campo SI viaja en el payload interno y la desestructuracion de i18nFieldNames en el service de update-by-id compila, a diferencia de createOnly (que no tiene ensanchado). Extender el rechazo al recorrido de propiedades de un pivot many-to-many (misma recursion ya usada). TDD: tests en schema-loader.test.ts que fallen sin el fix, en espejo de los existentes para isI18n+createOnly. Verificar con pnpm cli:test. Revision en contexto fresco con checklist de conformidad contra los 4 criterios de aceptacion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
#1 y #2 (rechazo al cargar, embedded + pivot): schema-loader.ts, validateAndNormalizePropertyFlags — nuevo rechazo 'if (raw.isI18n && raw.readOnly === true && i18nStrategy !== "table") throw...' nombrando agregado, propiedad y motivo. La recursion sobre el pivot many-to-many reenvia i18nStrategy=undefined (nunca el del modulo dueno, porque RelationshipPivot no declara i18nStrategy propio), asi que el rechazo alcanza las propiedades del pivot de forma incondicional. Tests: schema-loader.test.ts, bloque nuevo junto al de isI18n+createOnly (estrategia por defecto, 'embedded' explicito, YAML-1.1 'yes' truthy, y caso de pivot con el modulo dueno en i18nStrategy:'table' que aun asi rechaza la propiedad del pivot).

#3 (test que falla sin el rechazo): cada test nuevo comprueba el CONTENIDO del mensaje (agregado + nombre de propiedad + isI18n + readOnly), no solo '.to.throw()'. Revision en contexto fresco confirmo que borrar la condicion completa rompe los tests de estrategia por defecto, embedded explicito, la cadena 'yes' y el de pivot; borrar solo la guarda '!== table' rompe el test de tabla (que espera que SIGA cargando). Cobertura real, no tautologica.

#4 (decidido y MEDIDO bajo i18nStrategy: table, no por deduccion): nuevo test/codegen/backend/i18n-readonly-table-typecheck.test.ts. Renderiza la plantilla REAL del service update-by-id y la de payload-types (no strings a mano), la tipa con tsc --strict via un Program real de ts-morph (mismo patron que test/helpers/typecheck-rendered.ts), y su ambiente @api/graphql replica byte a byte los flags allowReadonly:false que usan las plantillas reales de DTO/SDL (.graphql.eta lineas 140/165/190 y los tres .dto.ts.eta) -- revision fresca lo verifico linea por linea contra las plantillas reales. Resultado: 0 diagnosticos bajo table. Motivo raiz confirmado de forma independiente: readonly-payload-types.ts::getReadonlyProperties filtra solo por isReadOnly (sin excluir isI18n), asi que el tipo interno ensanchado del service SI lleva el campo bajo table, a diferencia de createOnly (que no tiene ensanchado y por eso su rechazo es incondicional). Control de sensibilidad en el mismo archivo: al quitar el miembro ensanchado del payload-types renderizado, el mismo render pasa de 0 diagnosticos a fallar con 'Property does not exist' -- prueba que el resultado limpio no es un falso negativo (fuga de any). Conclusion escrita en el JSDoc de validateAndNormalizePropertyFlags en schema-loader.ts. property-mappers.ts y readonly-payload-types.ts quedan SIN TOCAR (confirmado en la revision), la logica de generacion ya era correcta para ambas estrategias una vez que la combinacion invalida se rechaza al cargar.

Proceso: cambiado el modo de desarrollo a Framework (el bug vive en el generador mismo, packages/cli/src/generator/domain/). TDD delegado con exito (rojo->verde). pnpm cli:test (comando declarado) en verde: 2784 passing, 0 errors de lint (se corrigio 1 error de unicorn/prefer-string-replace-all introducido por el test nuevo, cambiando .replace por .replaceAll con la misma regex /g). Revision en contexto fresco: sin hallazgos bloqueantes ni mayores; unico caveat, no bloqueante y ya documentado en el propio codigo: el path de sheets pull (sheet-to-yaml.ts) no conoce el i18nStrategy real del modulo al validar, por lo que trata cualquier combinacion isI18n+readOnly como embedded (mas conservador, nunca menos seguro). Superficie de seguridad no tocada (sin auth/guards/secrets/endpoints) -> no aplica /security-review. Archivos tocados: packages/cli/src/generator/domain/schema-loader.ts, packages/cli/test/generator/domain/schema-loader.test.ts, packages/cli/test/codegen/backend/i18n-readonly-table-typecheck.test.ts (nuevo). property-mappers.ts no requirio cambios (confirmado en la investigacion y en la revision fresca).

## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-77/intento-1
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 21:47
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/205
---

created: 2026-09-14 21:56
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
