---
id: T-29
title: Rechazar los elementos nulos dentro de una columna array
status: In Progress
assignee: []
created_date: '2026-09-09 16:21'
updated_date: '2026-09-09 16:49'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:framework'
dependencies: []
references:
  - T-1
  - T-11
priority: medium
type: bug
ordinal: 36000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Una columna array puede acabar con elementos NULL dentro sin que ninguna capa lo impida. El dano no aparece al escribir, sino al leer por GraphQL. Medido el 2026-09-08 en AU-2: iam_account.d_tenants tenia 12 nulos de 15. Si el SDL declara [ID!]!, un solo elemento nulo propaga la no-nulidad y anula el objeto entero, con HTTP 200 y el detalle en errors. El path del error apunta al indice, que es lo que distingue "el array es nulo" de "un elemento lo es".

Las tres capas que parecen protegerlo no lo hacen:
- Drizzle .notNull() aplica a la COLUMNA. Postgres admite NULL dentro de un uuid[] salvo que exista un CHECK explicito, y no lo hay.
- ArrayTypeHandler (packages/core-back/src/modules/type-handlers/handlers/array.type-handler.ts) solo comprueba Array.isArray(value) y rules.minLength. No itera los elementos.
- REST no valida nada: los DTO generados no llevan decoradores de class-validator y no hay ningun ValidationPipe registrado.

La unica capa que protege hoy es el transporte de GraphQL, que rechaza los nulos antes del resolver porque el SDL tipa las listas como [ID!]. Toda escritura que no pase por ahi entra sin control.

Objetivo: la validacion rechaza un elemento nulo con el mismo contrato de error que el handler ya usa, y la decision de donde vive esa validacion queda escrita en el design del change.

Precedente de diseno a considerar antes de proponer otro: el change archivado openspec/changes/archive/2026-09-08-normalize-legacy-native-enums decidio validar en la capa de aplicacion, sin pgEnum ni CHECK en base de datos.

Alcance cerrado, y esto es parte del encargo:
- La solucion NO puede exigir un cambio del generador ni un campo nuevo en el field-schema emitido. packages/cli esta prohibido para un worker y el intento moriria en el cierre. Si la exploracion concluye que hace falta cualquiera de los dos, no lo implementes: informa con status needs-guidance y deja la propuesta escrita.
- No reconstruyas packages/core-back/dist. Se regenera en el release y ensuciaria el diff.
- Artefactos nuevos permitidos: ninguno.

Test command: pnpm --filter @aurorajs.dev/core-back test array.type-handler

Files to touch:
- packages/core-back/src/modules/type-handlers/
- openspec/changes/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La validacion rechaza un elemento nulo o indefinido dentro de un valor array, con el mismo contrato de error que el handler ya usa para minLength: Error plano, o StructuredHandlerError cuando el schema trae translationKey
- [ ] #2 Un test cubre por separado la columna nulable y el elemento nulo, y falla si se retira la comprobacion
- [ ] #3 El design del change escribe donde vive la validacion y por que, citando el precedente de normalize-legacy-native-enums
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
path:sdd, execution mode Automatic (headless).
1. /opsx:propose — create the OpenSpec change. The design must record WHERE the element validation lives and WHY, and cite the archived precedent 2026-09-08-normalize-legacy-native-enums (validate in the application layer, no pgEnum, no CHECK in the database).
2. /opsx:apply — implement with TDD (red -> green -> refactor) on ArrayTypeHandler.validate. A null or undefined element is rejected ALWAYS, independent of options.nullable, because options.nullable describes the COLUMN and not the element. The error contract copies the minLength branch: StructuredHandlerError when rules.translationKey exists, plain Error if it does not.
3. Tests cover the nullable column and the null element separately.
4. /code-review in fresh context (Medium tier) with a conformity checklist.
5. No security surface: no change to guards, secrets, endpoints, queries or crypto. The security gate does not run.
Closed scope: no change to packages/cli, no new field in the emitted field-schema, no rebuild of dist, no new artifacts.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Resultado. Via SDD, modo Automatico. Change creado en openspec/changes/reject-null-elements-in-array-columns con proposal, delta spec sobre la capability existente schema-pipeline, design y tasks. openspec validate --strict lo da por valido. Test declarado: 21/21 en verde. Suite de integracion asociada, sanitize-record: 41/41 en verde.

### AC #1 contrato de error. ArrayTypeHandler.validate recorre los elementos con findIndex y compara en estricto contra null y undefined. El contrato de error espeja la rama minLength existente: StructuredHandlerError cuando rules.translationKey es un string no vacio, Error plano cuando no lo es. Los dos productores comparten ahora un helper privado del modulo, throwFieldError, con tipo de retorno never, extraido a raiz de la revision. El caso estructurado y el plano estan cubiertos por tests separados, y ambos se sostienen sobre expect.assertions, no sobre un fail ausente.

### AC #2 los dos ejes por separado, y no son teatro. Dos describe distintos: eje ELEMENTO y eje COLUMNA. Verificado por dos revisiones independientes en contexto fresco. Borrada la rama nueva, los seis tests del eje elemento fallan; los del eje columna siguen verdes a proposito, porque son la red de regresion del OTRO eje. Tres mutaciones comprobadas: 1. gatear el rechazo por nullable lo caza el test del elemento nulo en columna NULLABLE; 2. usar una comprobacion de veracidad en vez de comparar contra null y undefined lo caza el test de cero, false y cadena vacia, que son elementos validos; 3. invertir el orden minLength/elemento NO estaba cubierto, y ese fue el hallazgo de fondo de la revision.

Detalle del hallazgo 3: todos los casos de minLength usaban un array vacio o ya conforme, asi que eran ciegos al orden de las dos ramas. Cerrado con un caso que viola minLength Y contiene un nulo a la vez, y probado por mutacion real: invertidas las ramas a mano, ese test fallo solo, 20 de 21; restaurado el orden correcto, 21 de 21. Cerrados ademas dos agujeros de cobertura y tres detalles mas: el primer nulo cuando hay varios; la ausencia de format, que fija la direccion de LECTURA; el hueco de un array sparse; dos aserciones reforzadas para exigir el indice; y un test movido al eje que realmente cubre.
<!-- SECTION:NOTES:END -->
