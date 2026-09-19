> **TDD ACTIVO — restricción NO opcional (tier Medium, `packages/core-back`)**
>
> Follow `superpowers:test-driven-development` (red → green → refactor): escribe el test que FALLA
> primero, VELO fallar, y sólo entonces la implementación. Runner:
> `pnpm --filter @aurorajs.dev/core-back test array.type-handler` — acotado al fichero bajo prueba,
> nunca la suite entera. NO escribas implementación antes de tener un test rojo.
>
> El runner es **jest**, no vitest. Usa `toThrow`, nunca `toThrowError` (retirado en Jest 30).
> `packages/core-back` SÍ es workspace member, así que `pnpm --filter` lo alcanza (a diferencia de
> `packages/cli`).
>
> **Criterio de calidad de cada test nuevo: ¿fallaría si borro la rama que cubre?** Un test que pasa
> igual con y sin la comprobación es teatro y cuenta como defecto, no como cobertura.

> **ALCANCE CERRADO.** Este change NO toca `packages/cli/`, NO añade ningún campo a
> `FieldSchemaScalar`, NO rehace `packages/core-back/dist` y NO crea ningún artefacto arquitectónico
> nuevo. Los únicos ficheros que la implementación puede tocar están bajo
> `packages/core-back/src/modules/type-handlers/`. Si durante la implementación concluyes que un
> cambio en el generador o un campo nuevo en el schema es INEVITABLE, **para y reporta
> `status: needs-guidance`** con la evidencia — no improvises un rodeo.

## 1. Baseline

- [x] 1.1 Confirmar el punto de partida en verde ANTES de tocar nada:
      `pnpm --filter @aurorajs.dev/core-back test array.type-handler` pasa con los 6 tests actuales
      del fichero. Si algo estuviera rojo de partida, aislarlo antes de empezar para no atribuirlo a
      este change.
      (Medido: el fichero tenía 8 tests, no 6, todos en verde — la cifra de la tarea no coincide con
      el fichero real, pero el estado de partida SÍ estaba en verde, que es lo que la tarea exige.)
- [x] 1.2 Leer `packages/core-back/src/modules/type-handlers/handlers/array.type-handler.ts` y su
      `.spec.ts` completos, y `shared/type-handler.types.ts`. Verificar en el código —no de memoria—
      que `TypeHandlerOptions.nullable` describe la COLUMNA y que la rama `rules.minLength` produce
      `StructuredHandlerError` con `translationKey` y `Error` plano sin él. Es el contrato que la
      rama nueva tiene que espejar (design.md D5).

## 2. Test rojo — el ELEMENTO nulo (specs: "un elemento `null` o `undefined` es rechazado")

Los tests de este grupo entran como un tercer `describe` en `array.type-handler.spec.ts`, junto a
los dos existentes (`baseline (unchanged)` y `rules.minLength`). Ninguno debe pasar todavía.

- [x] 2.1 Test rojo — columna NO nullable: `validate(['a', null, 'b'], { fieldName: 'dTenants',
      nullable: false })` lanza, y el mensaje nombra `dTenants[1]` (el índice, no sólo el campo).
      Verlo fallar antes de seguir.
- [x] 2.2 Test rojo — **el test que fija la distinción columna-vs-elemento**: `validate(['a', null],
      { fieldName: 'tags', nullable: true })` lanza IGUALMENTE. Verlo fallar. Este test es el que
      detectaría que alguien gatee el rechazo por `nullable` (design.md D3).
- [x] 2.3 Test rojo — `undefined` se trata igual que `null`: `validate(['a', undefined],
      { fieldName: 'scopes' })` lanza nombrando `scopes[1]`. Verlo fallar.
- [x] 2.4 Test rojo — error ESTRUCTURADO con `translationKey`: `validate(['a', null], { fieldName:
      'processIds', rules: { translationKey: 'production-planning.error.equipmentProcessesRequired' } })`
      lanza un valor que satisface `isStructuredHandlerError`, con `translation` igual a la clave sin
      transformar. Verlo fallar.
- [x] 2.5 Test rojo — error PLANO sin `translationKey`: `validate(['a', null], { fieldName:
      'dTenants' })` lanza un `instanceof Error` que NO satisface `isStructuredHandlerError`. Verlo
      fallar.
- [x] 2.6 Test rojo — un array de longitud suficiente pero con nulo llega a la comprobación nueva:
      `validate([null], { fieldName: 'processIds', rules: { minLength: 1 } })` lanza. Verlo fallar.
      Antes de este change esta llamada pasaba sin error: es el agujero concreto por el que
      `BR-PROD-EQUIPMENT-001` se podía violar en la práctica.

## 3. Test rojo/verde — la COLUMNA nullable y el resto del baseline (guards de regresión)

Estos cubren el OTRO eje. Salvo 3.4, deben pasar YA (verde desde el minuto cero): son la red que
detecta que la rama nueva rompa algo que hoy funciona. Escribirlos igualmente y ejecutarlos.

- [x] 3.1 Guard — la columna nullable sigue aceptando ausencia de valor: `validate(null, { nullable:
      true })` y `validate(undefined, { nullable: true })` NO lanzan. Debe pasar antes y después de
      la implementación; si tras implementar falla, la rama nueva se ha colado delante del
      passthrough.
- [x] 3.2 Guard — un array sin nulos no cambia: `validate(['a','b'])`, `validate([])` y
      `validate([0, false, ''])` NO lanzan. El último es el importante: la comprobación es de
      PRESENCIA de valor, no de veracidad — `0`, `false` y `''` son elementos válidos y un
      `if (!element)` los rechazaría por error.
- [x] 3.3 Guard — `rules.minLength` conserva la prioridad: `validate([], { fieldName: 'processIds',
      rules: { minLength: 1, translationKey: 'k' } })` sigue produciendo el error de `minLength`,
      estructurado y con el MISMO mensaje que hoy (design.md D6). Verificar el texto, no sólo que
      lance.
- [x] 3.4 Test rojo de integración en
      `packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.spec.ts`: un
      payload `{ dTenants: ['a', null] }` contra un schema con
      `{ name: 'dTenants', type: 'array', nullable: false }` hace que la llamada raíz lance
      `BadRequestException`, con el mensaje llegando por el `errorSink` existente. Verlo fallar.
      Runner acotado: `pnpm --filter @aurorajs.dev/core-back test sanitize-record`.

## 4. Implementación (verde)

- [x] 4.1 Añadir a `ArrayTypeHandler.validate` el recorrido de elementos, **como último paso**:
      después del passthrough de `nullable`, después de `Array.isArray`, y después de la rama
      `rules.minLength` (design.md D6). Lanza en el PRIMER elemento `null`/`undefined` encontrado
      (design.md D7), con `message` en la forma `${fieldName}[${índice}]: <razón>` y la misma rama
      dual estructurado/plano que usa `minLength`. Verificar con
      `pnpm --filter @aurorajs.dev/core-back test array.type-handler`: los 6 tests previos siguen
      verdes y los nuevos pasan.
      (Medido: 17/17 verdes — los 8 tests previos del fichero + los 6 de la sección 2 + los 3
      guards de la sección 3.1-3.3.)
- [x] 4.2 Verificar el test de integración: `pnpm --filter @aurorajs.dev/core-back test
      sanitize-record` en verde, sin haber tocado `sanitize-record.function.ts` — si hiciera falta
      tocarlo, el contrato de error no se está espejando y hay que revisar 4.1.
      (Medido: 41/41 verdes. `sanitize-record.function.ts` NO se tocó.)
- [x] 4.3 Refactor (paso 3 de TDD): un comentario CORTO sobre la rama nueva que explique el POR QUÉ
      no evidente —que `nullable` es de la columna y no del elemento, y que el schema no transporta
      el tipo del elemento (design.md D4)—, con el mismo registro que el comentario que ya documenta
      la rama `minLength`. Nunca narrar lo que el código ya dice. **No borrar ni reescribir los
      comentarios existentes del fichero.**

## 5. Documentación del contrato (spec: "queda documentado en TYPE-HANDLERS.md")

- [x] 5.1 Actualizar en `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md` la fila
      `array` de la tabla "Available handlers" (línea ~208), cuya columna de validación hoy dice sólo
      `is array`, para que mencione también el rechazo de elementos nulos.
- [x] 5.2 Añadir a ese mismo fichero una sección propia con los cuatro puntos que el spec exige:
      `nullable` describe la columna y nunca el elemento; el schema NO transporta el tipo del
      elemento, así que se valida presencia y no tipo; el error espeja el contrato de
      `rules.minLength`; y la dirección de LECTURA no cambia, de modo que las filas ya persistidas
      con nulos se siguen leyendo igual. Verificable abriendo el fichero: la sección existe y los
      cuatro puntos están.

## 6. Verificación de conformidad con el spec (contexto FRESCO, NO el implementador)

- [x] 6.1 Lanzar un verificador READ-ONLY (Read/Grep/Glob + Bash sólo para tests acotados; nunca
      edita código) que recorra **todos** los requirements y scenarios de
      `openspec/changes/reject-null-elements-in-array-columns/specs/schema-pipeline/spec.md` y
      clasifique cada uno como implementado / parcial / ausente, citando evidencia (`file:line` y el
      test que lo cubre). Las casillas marcadas en este `tasks.md` son auto-reportadas y NO cuentan
      como evidencia. Cualquier requirement parcial o ausente vuelve a implementación ANTES de la
      puerta de defectos: primero completitud, después revisión.
      **Resultado**: 2 requirements y 12 scenarios recorridos, ninguno ABSENTE. Verificó también
      que ningún test del eje elemento es tautológico: borrada la rama nueva, los seis fallan (los
      dos de forma de error se sostienen sobre `expect.assertions`, no sobre un `fail()`). Reportó
      dos agujeros de cobertura —"lanza en el PRIMER nulo" y la dirección de LECTURA— ambos
      cerrados en 9.5 y 9.6.

## 7. Puerta de calidad final (contexto FRESCO, NO el implementador)

- [x] 7.1 `/code-review` sobre el diff del change (tier Medium). La revisión DEBE juzgar la CALIDAD
      DE LOS TESTS, no su presencia: para cada test nuevo, "¿fallaría si rompo la lógica que
      cubre?". En concreto, comprobar que 2.2 falla si el rechazo se gatea por `nullable`, que 3.2
      falla si la comprobación usa `!element` en vez de comparar contra `null`/`undefined`, y que
      3.3 falla si el orden de comprobaciones se invierte. Arreglar los hallazgos confirmados antes
      de continuar.
      **Resultado**: ningún defecto bloqueante en la implementación (orden, presencia-vs-veracidad,
      forma del error y ruta del `errorSink` correctos). De las tres mutaciones pedidas, las dos
      primeras SÍ estaban cubiertas; la tercera —invertir el orden— NO lo estaba, y ese fue el
      hallazgo de fondo. Los ocho hallazgos confirmados están aplicados en la sección 9.
- [x] 7.2 Decidir y registrar el impacto de versión sobre `@aurorajs.dev/core-back`: es una
      librería PUBLICADA y este change ENDURECE una validación de su superficie pública, así que un
      consumidor externo que hoy escriba arrays con nulos empezará a recibir un `400` (design.md,
      Risks). Inventariar consumidores dentro del repo y anotar el bump que corresponde. **NINGÚN
      agente publica a npm** — es una acción reservada al usuario.
      **Inventario** (versión actual `2.3.0`): dentro del repositorio hay dos consumidores.
      `backend/package.json` lo declara como `workspace:*`, así que adopta el cambio al instante y
      sin rango que lo module. `packages/cli/src/templates/backend/application/package.json` lo
      pinta como `^2.3.0` en cada aplicación que el generador emite, de modo que un `2.4.0` entra
      solo en toda app scaffoldeada la próxima vez que instale.
      **Bump recomendado: MINOR (`2.4.0`), no PATCH.** Un `patch` afirmaría "sin cambio de
      comportamiento observable", y aquí sí lo hay: una entrada que antes se aceptaba ahora produce
      un `400`. No se recomienda MAJOR porque el dato rechazado ya estaba corrupto —rompía su propia
      lectura por GraphQL, que es el fallo medido en AU-2—, así que ningún consumidor podía depender
      de que funcionase.
      **Decisión reservada a la persona**, por dos motivos que un agente no puede resolver: el
      rango `^` hace que la adopción sea automática y silenciosa para las apps generadas, y la
      librería tiene consumidores FUERA de este repositorio, que no se pueden inventariar desde
      aquí. La nota de release debe destacar el endurecimiento en vez de enterrarlo entre correcciones.
      Ningún agente publica a npm.

## 8. Notas de cierre (por qué NO hay ciertas tareas)

- [x] 8.1 Registrar, al cerrar, que estas tres tareas se omiten a propósito y por qué —para que la
      ausencia sea auditable y no se lea como un olvido:
      (a) **Sin tarea `/security-review`**: la puerta es por SUPERFICIE, no por change. El diff no
      toca `o-auth/`, `iam/`, guards, wiring de `@Auth`/permisos, secretos/SOPS, endpoints públicos
      nuevos, uploads, queries crudas ni manejo de tokens/sesión; sólo endurece una validación en una
      librería. Una alarma que salta siempre no avisa a nadie.
      (b) **Sin tarea `/business-rules:promote`**: el proposal declara `BR-PROD-EQUIPMENT-001` como
      **mantiene** y ninguna regla nueva. `promote` sólo se invoca cuando hay `deroga`, `extiende` o
      `Nuevas`.
      (c) **Sin limpieza de los datos ya corruptos**: es una acción sobre una base de datos
      compartida que ejecuta una persona, no un cambio de librería (design.md, Migration Plan paso
      2). Queda como seguimiento explícito, junto con la validación del TIPO del elemento (D4).

## 9. Hallazgos de revisión aplicados

Dos revisiones independientes en contexto fresco produjeron ocho hallazgos confirmados. Todos
aplicados y verificados en verde (`array.type-handler`: 21/21; `sanitize-record`: 41/41).

- [x] 9.1 **F1** (el importante): ningún test discriminaba el ORDEN de las comprobaciones
      `minLength`/elemento — todos los casos de `minLength` usaban un array vacío o ya conforme, así
      que invertir las dos ramas los habría dejado en verde igualmente. Añadido
      `validate([null], { fieldName: 'processIds', rules: { minLength: 2 } })`, que VIOLA
      `minLength` Y contiene un nulo a la vez. Probado con mutación: invertidas las dos ramas a
      mano, el test nuevo falló solo (20/21 en verde, el nuevo en rojo), restaurado el orden
      correcto y confirmado 21/21 de nuevo. Añadido el scenario equivalente al spec.md, justo
      después de "`rules.minLength` conserva la prioridad sobre la comprobación de elementos".
- [x] 9.2 **F2**: el comentario de `sanitize-record.function.ts` (líneas ~21-23) decía que
      `StructuredHandlerError` venía "currently only" de `rules.minLength` — ya era falso, porque el
      rechazo de elemento nulo es un segundo productor. Corregida la frase para nombrar ambos.
      Ninguna lógica del fichero se tocó.
- [x] 9.3 **F5**: dos tests nuevos afirmaban sólo `toThrow()` a secas. Reforzados para exigir
      también el índice en el mensaje: `/tags\[1\]/` (columna nullable) y `/processIds\[0\]/`
      (nulo con `minLength` ya satisfecho por longitud).
- [x] 9.4 **F6**: el test "does not reject falsy-but-present elements" vivía bajo el describe del
      eje COLUMNA, pero guarda el eje ELEMENTO. Movido al describe "null/undefined array elements
      are rejected", que es el eje que realmente cubre (design.md D8).
- [x] 9.5 Agujero de cobertura: "lanza en el PRIMER nulo" (design.md D7) no estaba fijado — todos
      los fixtures tenían un solo nulo. Añadido
      `validate(['a', null, null], { fieldName: 'dTenants' })`, que exige el índice 1, no el 2.
- [x] 9.6 Agujero de cobertura: la dirección de LECTURA no estaba fijada. Añadido
      `expect(ArrayTypeHandler.format).toBeUndefined()`, con comentario explicando que este change
      cierra la puerta de ENTRADA únicamente y nunca debe alterar lo ya persistido.
- [x] 9.7 **F7**: `Array.prototype.findIndex` visita huecos de un array sparse (a diferencia de
      `forEach`/`filter`, que los saltan), tratándolos como `undefined` — comportamiento correcto,
      alineado con el incidente de pérdida de datos que motiva `HR-PERSISTENCE-001`, pero sin fijar.
      Añadido un test que construye un array sparse (`sparseArray[1] = 'a'`, hueco en el índice 0) y
      exige el rechazo en `dTenants[0]`.
- [x] 9.8 **F4**: el bloque dual (`translationKey` → `StructuredHandlerError` / `Error` plano)
      estaba duplicado literalmente en las dos ramas de `array.type-handler.ts`. Extraído a un
      helper privado del módulo, `throwFieldError`, con tipo de retorno `never`. El comentario F4b
      se movió al helper, y los dos comentarios explicativos existentes (el de `minLength` sobre el
      generador del CLI, y el nuevo sobre columna-vs-elemento) se mantuvieron intactos, cada uno
      junto a la rama que explica. Los 17 tests previos más los nuevos pasaron sin tocarlos: prueba
      de que la extracción no cambió comportamiento.

**Seguimiento diferido (fuera de alcance de este change, NO una tarea a hacer):** estos dos
ficheros de documentación siguen diciendo que `array` "no per-element validation unless `rules`
declares one", lo cual ya es falso tras este change:

- `backend/.claude/skills/catalyst-field-schema/references/field-schema-and-decorators.md` línea
  ~119
- `packages/cli/src/templates/backend/application/.claude/skills/catalyst-field-schema/references/field-schema-and-decorators.md`
  línea ~119

Ninguno de los dos se toca en este change: el primero vive en `backend/`, fuera del alcance
declarado; el segundo es una plantilla de `packages/cli/`, que este change excluye explícitamente.
