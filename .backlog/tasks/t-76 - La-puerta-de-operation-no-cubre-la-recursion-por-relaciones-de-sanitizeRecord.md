---
id: T-76
title: La puerta de operation no cubre la recursion por relaciones de sanitizeRecord
status: Blocked
assignee: []
created_date: '2026-09-13 23:33'
updated_date: '2026-09-14 13:34'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
  - 'kind:architecture'
  - 'needs:human-consent'
milestone: m-8
dependencies: []
references:
  - T-27
  - openspec/changes/add-create-only-property-semantics/design.md
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un agregado sin propiedades `createOnly` propias, pero con una relacion hacia otro agregado que si las tiene, emite sus handlers de update con la forma de array de `@ApplySchema`. Esa forma deja `operation` en su valor por defecto `create`, y `sanitizeRecord` propaga ese mismo valor a la recursion por relaciones. La clave congelada del agregado anidado se acepta en un update a traves del padre, aunque el update propio de ese agregado si la rechaza. La garantia es asimetrica respecto a la recursion que el runtime realmente hace.

Evidencia: los dos jueces de `judgment-day` sobre T-27 (rondas 1 y 2). `property-filters.ts:122` recorre solo `aggregateProperties` del propio agregado; `sanitize-record.function.ts:134-163` pasa `operation` a cada recursion; `graphql.eta:176-177` emite un `Update<Mod>ByIdInput` anidado como parte del contrato publico de update.

Hecho cuando: la puerta que decide si un handler de update declara `operation: 'update'` abarca el mismo alcance que la recursion del runtime.

ATENCION: cambia el ALCANCE de una garantia del contrato de generacion, asi que es un artefacto arquitectonico segun la puerta CUARTA del CLAUDE.md raiz. Quien la trabaje presenta primero los cinco pasos y PARA a esperar respuesta humana.

Test command: pnpm cli:test

Files to touch:
- packages/cli/src/generator/domain/property-filters.ts
- packages/cli/src/templates/codegen/backend/@app/__module_name__/application/update/
- packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los cinco pasos de la puerta CUARTA estan presentados y hay consentimiento humano explicito registrado ANTES de tocar codigo
- [x] #2 Esta escrito si el alcance correcto es recorrer los esquemas relacionados en generacion, o acotar la garantia al agregado propio, con el porque
- [ ] #3 Un agregado cuya relacion declara una propiedad createOnly produce el comportamiento decidido, cubierto por un test que falla si se rompe
- [ ] #4 Esta documentado el alcance de la garantia donde el proximo lector lo busca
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
1) Verificar la evidencia del problema en property-filters.ts, las plantillas .eta de update y sanitize-record.function.ts. 2) Preparar los CINCO pasos de la puerta CUARTA (artefacto arquitectonico): motivo con evidencia, conflicto con artefactos existentes, impacto en la arquitectura, documentacion para futuras ejecuciones. 3) PARAR sin tocar codigo: el AC #1 exige consentimiento humano explicito previo y en ejecucion headless no hay persona. Reportar status needs-guidance con la recomendacion de alcance.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Puerta CUARTA - presentacion de los cinco pasos

Prueba de formato multilinea.

Prueba dos: operation vale 'update' y la rama @ApplySchema (forma objeto).

### Paso 1 - Motivo, con evidencia medida

El fallo es real y la recursion si lo alcanza:

- property-filters.ts:122 - hasCreateOnlyProperties(props) es un .some(isCreateOnly) sobre el array recibido. No carga esquemas ni sigue relaciones.
- Los dos unicos llamantes de backend le pasan el array propio del agregado: update-by-id.handler.ts.eta:59 y update-modules.handler.ts.eta:51, ambos con it.schema.aggregateProperties.

- La rama emite la forma objeto de @ApplySchema con operation 'update' solo si ese predicado es cierto. Si no, emite la forma array, y apply-schema.decorator.ts:32 fija operation undefined, que el valor por defecto de sanitize-record.function.ts:150 resuelve a 'create'.
- sanitize-record.function.ts:174 y :184 reenvian ese mismo escalar a cada recursion (cardinalidad one y many) sin recalcularlo en ningun nivel.

- La recursion SI ve la bandera anidada: la entrada de relacion del field-schema del padre apunta, via una funcion perezosa, al FieldSchema real del hijo (field-schema.ts.eta:55), con sus entradas createOnly true.
- sanitize-record.function.ts:238 es el UNICO punto donde createOnly se aplica en runtime, y exige que operation valga 'update'.

CORRECCION a la descripcion de la tarea: el contrato PUBLICO no filtra la clave. graphql.eta:177 emite el anidado tipado como el UpdateByIdInput del modulo destino, y ese tipo lo genera la pasada del propio destino con allowCreateOnly false (:165), asi que la clave congelada no existe en el SDL. Lo mismo en REST: update-by-id.dto.ts.eta:69 y :75 anidan el UpdateByIdDto del destino, que tambien la omite (:30).

La exposicion real que queda es mas estrecha que la enunciada, y sigue siendo real:
1. REST no valida en runtime. Esos DTO solo llevan @ApiProperty, ningun decorador de class-validator, asi que nada recorta las claves desconocidas. Un cliente REST puede enviar la clave anidada y llega al payload.
2. Cualquier llamante interno del handler (servicio, seed, otro handler) no pasa por el transporte.

### Paso 2 - Conflicto con artefactos existentes

- isAllowProperty con allowCreateOnly false, en SDL y en DTO: cubre el contrato declarado, NO el runtime. No hay conflicto; es complementario y ya esta en su sitio.
- schema-loader.ts mas cross-schema-resolver.ts: la capacidad de cargar el esquema de un agregado relacionado en tiempo de generacion YA EXISTE y esta en uso (getTargetDisplayFieldInfo, resolveChildFkField). No haria falta inventar mecanismo nuevo para la opcion A.

- El spec archivado (2026-09-14-add-create-only-property-semantics, spec.md:125-135) dice que el generador DEBE declarar la operacion de update en los dos handlers de update y en ningun otro sitio. Ese 'ningun otro sitio' se refiere a OTROS handlers (create, upsert), no a otros agregados. La frase normativa NO exige que la declaracion sea condicional: la condicionalidad vive solo en los escenarios.
- El design.md del mismo cambio (:360-371) ya nombra este hueco como diferido a T-76 y pendiente de decision de alcance.

Conclusion: ningun artefacto existente cubre el runtime anidado, y ninguno entra en conflicto con cerrarlo.

### Paso 3 - Impacto, y el alcance correcto (AC #2)

Hay tres opciones, no dos.

OPCION A - Recorrer los esquemas relacionados en generacion. hasCreateOnlyProperties cargaria el esquema de cada relacion via loadSchema y comprobaria sus propiedades. Coste: el predicado deja de ser puro y pasa a hacer E/S; hay que acotar la profundidad y cortar ciclos (A llama a B y B llama a A); el resultado depende de ficheros que el modulo en generacion no declara, asi que una edicion en el hijo cambia el codigo emitido del padre sin regenerar el padre, que es deriva silenciosa. Es la opcion cara y fragil.

OPCION B - Acotar la garantia al agregado propio. No se toca codigo; se documenta que la garantia es local. Deja el hueco abierto en REST y en los llamantes internos. Barato, pero la garantia sigue sin casar con lo que el runtime hace.

OPCION C (RECOMENDADA) - Emitir operation 'update' SIEMPRE en los dos handlers de update, y borrar la puerta. El razonamiento decisivo esta medido: operation tiene exactamente UN efecto en todo el runtime, la comprobacion de sanitize-record.function.ts:238; las lineas :174 y :184 solo lo reenvian.

Por tanto, para cualquier esquema sin ningun createOnly a ninguna profundidad, declarar operation 'update' es identico en comportamiento. Y para cualquier esquema con createOnly a cualquier profundidad, es exactamente correcto. No hace falta carga cruzada de esquemas, no hay ciclos que cortar, no hay deriva, y el alcance de la puerta pasa a coincidir con el de la recursion por construccion, no por imitacion.

El unico coste de C es ruido de regeneracion: los modulos ya generados sin createOnly verian cambiar la forma de su @ApplySchema, de array a objeto. Es un cambio de forma, no de comportamiento. Eso es justo lo que compraba la condicionalidad actual (el spec presume dejar byte-for-byte inalterado cada modulo ya generado), y es un argumento de ruido, no de correccion.

Lo que C constrine desde entonces: operation queda como declaracion de intencion del handler, no como optimizacion condicional. Si algun dia operation gobernara algo mas que createOnly, habria que revisar esta decision. Por eso el paso 4 la documenta.

### Paso 4 - Donde se documenta el alcance

- El comentario de la bandera en type-handler.types.ts:80-106 ya nombra este hueco (:104-105); ahi se actualiza el alcance resultante.

- El requisito del spec de generacion que obliga a declarar la operacion de update solo en los dos handlers de update se reescribe via delta OpenSpec si se elige C.
- El comentario de hasCreateOnlyProperties en property-filters.ts, o su retirada si la funcion desaparece.

### Paso 5 - Consentimiento: PENDIENTE. No se ha tocado codigo.

## SEGUNDO bloqueo, independiente del consentimiento

La tarea no es ejecutable por un worker despachado tal como esta declarada.

Su segundo fichero declarado vive bajo el directorio de plantillas del CLI, que close.ts:608 fija entero como MIRROR_OUTPUT_PREFIX.

checkScope comprueba ese prefijo ANTES que las dos listas de rutas (close.ts:604), y una escritura a mano del worker ahi es violacion dura que bloquea el intento (close.ts:153-156).

El prefijo cubre ese directorio entero, pero solo tres de sus seis subdirectorios son espejo generado. Los otros tres (codegen, ai, pipeline) son fuente escrita a mano y quedan atrapados por exceso. Hasta que ese guarda distinga ambos casos, cualquier tarea que edite una plantilla .eta de codegen fallara el cierre.

Dos apuntes menores mas, a resolver antes de ejecutar: la sesion arranca en Solution mode, que tiene prohibido tocar el generador (hace falta /catalyst-dev-mode framework), y el CLI de openspec no esta en el PATH, que la etiqueta path:sdd exige (pnpm add -g @fission-ai/openspec).

AC #2 CUMPLIDO: el Paso 3 de estas notas escribe las tres opciones de alcance con su porque, y recomienda la C (declarar siempre la operacion de update en los dos handlers de update). Es una recomendacion medida, pendiente del consentimiento del AC #1. Los AC #1, #3 y #4 quedan sin marcar: ninguno se puede cumplir sin persona.

NOTA DE HIGIENE: las dos lineas de 'Prueba' al principio de estas notas son residuo. El guarda de permisos rechazaba los bloques largos y hubo que acotar el tamano de cada anexion con dos sondas. Solo se puede anexar al final, asi que no se pueden borrar desde aqui; ignoralas.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-14 13:34
---
needs-guidance
Evidencia mecánica ya confirmada por mi parte, mientras el investigador termina el mapa del mecanismo:

**El segundo fichero declarado por la tarea está en una ruta que el cierre rechaza.** `close.ts:608` define `MIRROR_OUTPUT_PREFIX = 'packages/cli/src/templates/'`. `checkScope` comprueba ese prefijo **antes** que las dos listas de rutas (`close.ts:604`), y una escritura a mano del worker bajo ese prefijo es una violación dura que bloquea el intento (`isMirrorViolation`, `close.ts:153-156`). La ruta declarada `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/update/` empieza por ese prefijo.

Espero el informe del investigador para redactar los cinco pasos.
Rama: task/T-76
Log: .backlog/.dispatch/T-76/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---
<!-- COMMENTS:END -->
