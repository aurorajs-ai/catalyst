---
id: T-76
title: >-
  Unificar @ApplySchema en forma objeto con operation obligatorio y retirar la
  forma array
status: Done
assignee: []
created_date: '2026-09-13 23:33'
updated_date: '2026-09-15 09:49'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:cli'
  - 'kind:architecture'
milestone: m-8
dependencies: []
references:
  - T-27
  - openspec/changes/add-create-only-property-semantics/design.md
priority: medium
type: enhancement
ordinal: 20500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la forma array de `@ApplySchema` no declara la operación, y ese silencio se resuelve como `create`. Un handler de update o de upsert queda declarado como create sin que nada lo señale: ni el generador, ni el compilador, ni el fichero al leerlo. De ahí salen dos huecos de la misma clase: `sanitizeRecord` baja ese `create` a la recursión por relaciones, y el handler de upsert emite hoy la forma array.

Evidencia: medido el 2026-09-14. `apply-schema.decorator.ts:31-32` fija `operation: undefined` en la forma array y el valor por defecto de `sanitize-record.function.ts:150` lo resuelve a `create`; la línea 238 es el ÚNICO punto del runtime que lee `operation`. En el repo hay 278 sitios en forma array frente a 2 en forma objeto, y un solo sitio con `payloadIndex` distinto de 0 (`production-planning-create-production-order-position-event.handler.ts:62`). El hueco de las relaciones lo abrieron los dos jueces de `judgment-day` sobre T-27 (rondas 1 y 2).

Hecho cuando: `operation` es obligatorio en el tipo, la unión con la forma array ya no existe en `core-back`, y ningún handler puede omitir su operación sin que el compilador lo rechace.

Consentimiento de la puerta CUARTA: CONCEDIDO el 2026-09-14 por el propietario del tablero. Alcance nivel 3 (forma objeto siempre, `operation` obligatorio, unión con el array retirada de `core-back`), asumiendo que no hay consumidores externos de `@aurorajs.dev/core-back`, y con republicación del paquete. El detalle está en el comentario de la tarea.

Decisión de diseño ABIERTA que este cambio debe cerrar: qué operación declara el handler de upsert. `SanitizeOperation` solo tiene `create` y `update`, y un upsert es los dos: con `update`, un alta nueva perdería su clave congelada; con `create`, una actualización la deja mutable.

Test command: pnpm cli:test

Files to touch:
- packages/core-back/src/modules/type-handlers/
- packages/cli/src/generator/domain/property-filters.ts
- packages/cli/src/templates/codegen/backend/@app/__module_name__/application/
- packages/cli/src/templates/backend/packages/
- packages/cli/test/codegen/backend/
- openspec/specs/backend-module-generator/spec.md
- backend/src/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 operation es obligatorio en ApplySchemaOptions y SanitizeOptions, y ninguno de los dos decoradores acepta ya la forma array: una llamada sin operation no compila
- [x] #2 Esta decidida y justificada por escrito la operacion que declara el handler de upsert, con su efecto sobre las claves congeladas en alta y en actualizacion
- [x] #3 Las plantillas .eta de create, create-many, update-by-id, update-many y upsert emiten la forma objeto con su operacion explicita, y hasCreateOnlyProperties ya no decide esa forma
- [x] #4 Un agregado sin createOnly propio, con una relacion hacia otro que si la declara, protege la clave congelada del hijo en un update a traves del padre, cubierto por un test que falla si se rompe
- [x] #5 El requirement "Array-form @ApplySchema is preserved without payloadIndex" de openspec/specs/backend-module-generator/spec.md esta reescrito por delta de OpenSpec
- [x] #6 Los dos ficheros de test que fijaban la forma array estan reescritos para fijar la nueva forma, no borrados
- [x] #7 pnpm --filter @aurorajs.dev/core-back test pasa, ademas del comando declarado en la tarea
- [x] #8 El alcance de la garantia esta documentado en TYPE-HANDLERS.md y en el comentario de la bandera de type-handler.types.ts
- [x] #9 Los ficheros espejo de packages/cli/src/templates/backend/packages/{iam,o-auth,hub} estan refrescados ejecutando los tres scripts del packager tras la regeneracion, sin edicion a mano, y el unico sitio con payloadIndex 1 esta migrado a la forma objeto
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

## Evidencia de los criterios de aceptacion

1. operation obligatorio, forma array retirada, y una llamada sin operation no compila — apply-schema.decorator.ts:19,33 y sanitize.decorator.ts:17,37 declaran operation sin interrogante y un solo parametro de opciones. Cuatro pins @ts-expect-error en decorators.spec.ts:292,300,308,316, validos en ambos sentidos: TS2578 salta si la linea vigilada vuelve a compilar. Prueba de sistema: pnpm --filter aurora-back build EXIT 0 contra el dist reconstruido.

2. Operacion del upsert decidida por escrito — comentario del tablero del 2026-09-14 con su evidencia, design.md D3, y la seccion del upsert en TYPE-HANDLERS.md. Motivo: el payload del upsert ya es Update<Modulo>ByIdInput, tipo que omite las propiedades createOnly en los cuatro sitios que lo generan.

3. Las cinco plantillas emiten la forma objeto con operacion explicita — create:65 y create-many:52 con create; update-by-id:59, update-many:51 y upsert:51 con update. La puerta hasCreateOnlyProperties ya no decide esa forma: sobrevive con dos llamantes de frontend.

4. Clave congelada de un hijo protegida en un update por el padre — decorators.spec.ts:332-401, cardinalidades one y many. Verificado por mutacion: con operation create la clave anidada se acepta, con update se rechaza. Cobertura en tres lados independientes: los pins de compilacion, la recursion en runtime, y los tests del generador.

5. El requirement de la forma array reescrito por delta — bloque REMOVED con Reason y Migration en specs/backend-module-generator, mas seis deltas mas. openspec validate --strict EXIT 0.

6. Los dos suites de fijacion reescritos, no borrados — ambos ficheros modificados, las aserciones de forma array invertidas, el caso de payloadIndex conservado.

7. Suite de core-back — 60 suites, 970 tests, EXIT 0. Baseline antes del cambio: 967.

8. Alcance documentado — TYPE-HANDLERS.md y el comentario de la bandera en type-handler.types.ts:80-112, con la frase que exige el delta: el unico defecto que queda vive en la firma de sanitizeRecord y en ningun otro sitio.

9. Espejo refrescado por los scripts del packager, sin edicion a mano — 55 sitios en forma objeto (iam 37, o-auth 13, hub 5), byte-identidad comprobada con cmp en los ocho pares y diff -rq sin diferencias. El unico sitio con payloadIndex distinto de 0 conserva el indice y gana operation create.

Medicion que acota todo lo anterior: CERO esquemas declaran createOnly hoy, ni en blueprint ni en backend/src. La rama createOnly es el unico punto del runtime que lee operation, asi que el cambio no altera el comportamiento de ningun agregado existente. Es un endurecimiento del contrato en tiempo de compilacion mas correccion a futuro.

## Registro de ejecución

- **Modo:** supervisada — el criterio del consentimiento de la puerta CUARTA exige una persona por definición, y el alcance abarca tres paquetes
- **Resultado del intento 1:** Blocked (consentimiento de la puerta CUARTA pendiente)
- **Rondas de corrección:** 4 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 7 — tipo: respuesta a Blocked y otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-76/intento-1 y PR #208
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

author: carlos
created: 2026-09-14 18:10
---
Puerta CUARTA cerrada: consentimiento humano CONCEDIDO, y el alcance de la tarea cambia.

Los cinco pasos se presentaron en sesión interactiva el 2026-09-14, sobre la medición del código (no sobre la declaración original de la tarea). El propietario del tablero eligió un alcance MÁS AMPLIO que la opción C que proponían las notas del intento-1.

Alcance concedido, nivel 3:
1. La forma objeto de `@ApplySchema` / `@Sanitize` pasa a ser la única.
2. `operation` pasa a ser OBLIGATORIO en `ApplySchemaOptions` y `SanitizeOptions`. Esto es la garantía: la forma objeto es el vehículo, la obligatoriedad es lo que hace imposible escribir el fallo.
3. La unión con `FieldSchema[]` se retira de `core-back`.

Premisas que el propietario fijó explícitamente: no hay consumidores externos de `@aurorajs.dev/core-back`, no hay nada en producción, y el paquete se republica tras el cambio.

Por qué el alcance crece en lugar de aplicar la opción C: el hueco de T-76 no nace de una puerta mal escrita en el generador, nace de que una forma sintáctica lleva una semántica implícita. Mientras la forma array exista, sigue siendo la puerta de escape que resuelve `operation` a `create` en silencio. La opción C dejaba ese mecanismo en pie y solo tapaba una de sus dos salidas.

La medición destapó la segunda salida: el handler de upsert emite hoy la forma array, así que declara `create` para una operación que también actualiza. Es el mismo fallo en otro sitio, y hace falta decidir qué operación declara. Esa decisión es la única pregunta de diseño que queda abierta, y se cierra dentro del cambio.

Correcciones al registro anterior de la tarea, ambas medidas:
- La descripción original decía que el contrato público acepta la clave congelada anidada. Las notas del intento-1 ya lo corrigieron: el SDL y los DTO omiten la clave. La exposición real es más estrecha (REST sin validación en runtime, y llamantes internos del handler).
- El intento-1 concluyó que la tarea declaraba una ruta de salida del espejo. Es al revés: `packages/cli/src/templates/codegen/` es fuente escrita a mano — lo dice `.github/workflows/cli-template-drift-check.yml:8-12`, que excluye ese directorio del chequeo de deriva a propósito. Quien se equivoca es `close.ts:608`, cuyo `MIRROR_OUTPUT_PREFIX` cubre `templates/` entero con un `startsWith` plano. Es un defecto del harness, pendiente de tarea propia, y no afecta a esta ejecución porque va asistida en sesión.

Ejecución: asistida en sesión interactiva, no por despacho. El AC del consentimiento exige una persona por definición, y el alcance abarca tres paquetes.
---

author: carlos
created: 2026-09-14 18:42
---
Decisión cerrada: el handler de upsert declara operation con valor `update`.

Decidida por el propietario del tablero el 2026-09-14, sobre esta evidencia medida:

1. El payload del handler de upsert ya es de tipo `Update<Módulo>ByIdInput` (plantilla `upsert/...handler.ts.eta:53`), el mismo tipo que usa el update-by-id.
2. Ese tipo omite las propiedades `createOnly` en los CUATRO sitios que lo generan, todos con `allowCreateOnly: false`: `update-__module_names__.dto.ts.eta:30`, `update-__module_name__-by-id.dto.ts.eta:30`, y `__module_name__.graphql.eta:165` y `:190`. Declarar `update` hace que el runtime coincida con el contrato ya publicado, en vez de contradecirlo.
3. El efecto de la línea 238 de `sanitize-record.function.ts` es un RECHAZO con error (`buildCreateOnlyFieldRejectedMessage`), igual que `readOnly` — no un borrado silencioso del campo. El modo de fallo es ruidoso, no una pérdida de dato.
4. Radio de impacto hoy: CERO. Ningún esquema declara `createOnly`: 0 ficheros en `blueprint/` y 0 en `backend/src`. La capacidad entró con T-27 y todavía no la consume nadie, así que la semántica se fija antes del primer consumidor.

Límite que hay que documentar: una clave congelada no se fija por la vía del upsert, sino por un create. No es una restricción nueva — el tipo de entrada del upsert ya la omitía; el cambio hace que el runtime sea coherente con ese tipo.

Opción descartada, con motivo: llevar la decisión al repositorio, donde sí se sabe si la fila existe, es arquitectónicamente más puro, pero excede el alcance consentido y toca la capa de persistencia. Queda como posible tarea propia si algún día el upsert debe poder fijar una clave congelada.
---

author: carlos
created: 2026-09-14 19:02
---
Corrección del criterio 5, por premisa falsa.

El criterio decía que los 55 sitios de `packages/cli/src/templates/backend/packages/` eran ficheros escritos a mano, a migrar uno por uno. No lo son: ese directorio es ESPEJO del packager, byte a byte idéntico a `backend/src`, producido por `scripts/packager/backend/{iam,o-auth,hub}.mjs`. Verificado con `diff` sobre `iam-update-tag-by-id.handler.ts`: idéntico.

Sus 55 sitios (iam 37 + o-auth 13 + hub 5) son un SUBCONJUNTO de los 211 de `backend/src`, no una población aparte. Se refrescan ejecutando el packager tras la regeneración, nunca a mano — que es exactamente lo que el `MIRROR_OUTPUT_PREFIX` de `close.ts` impide, y aquí acierta.

El reparto real de `packages/cli/src/templates/`: `codegen/` es fuente escrita a mano (el workflow `cli-template-drift-check.yml` lo excluye a propósito), y `backend/`, `frontend/` y `monorepo/` son salida del packager. El error anterior fue confundir los dos.
---

created: 2026-09-15 09:49
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
