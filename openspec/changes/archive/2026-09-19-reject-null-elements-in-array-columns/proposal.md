## Why

Una columna de tipo array puede acabar conteniendo elementos `null`, y hoy **ninguna capa del
sistema lo impide**. El daño no aparece al escribir: aparece al LEER a través de GraphQL. Medido el
2026-09-08 en AU-2, `iam_account.d_tenants` contenía **12 nulls sobre 15 elementos**. Cuando el SDL
declara la lista como `[ID!]!`, un solo elemento nulo propaga la no-nulabilidad hacia arriba y
**anula el objeto entero**: la respuesta llega con `HTTP 200` y el detalle enterrado en `errors`. El
`path` del error apunta al ÍNDICE del elemento, que es justo lo que distingue "el array es null" de
"un elemento es null".

Las tres capas que parecen proteger no protegen:

- **Drizzle `.notNull()`** aplica a la COLUMNA, no a sus elementos. Postgres acepta un `NULL` dentro
  de un `uuid[]` salvo que exista un `CHECK` explícito, y no existe ninguno en el proyecto.
- **`ArrayTypeHandler`** (`packages/core-back/src/modules/type-handlers/handlers/array.type-handler.ts`)
  sólo comprueba `Array.isArray(value)` y `rules.minLength`. **No itera los elementos.**
- **REST no valida nada**: los DTO generados no llevan decoradores de `class-validator` y no hay
  ningún `ValidationPipe` registrado.

La única capa que hoy protege es el TRANSPORTE GraphQL, que rechaza los nulos antes de llegar al
resolver porque el SDL tipa las listas como `[ID!]`. Toda escritura que no pase por ahí —REST, una
llamada interna de servicio, un seed, una migración de datos— entra sin control. Una garantía que
sólo existe en un transporte no es una garantía del sistema.

El inventario respalda que rechazar sea la respuesta correcta y no una decisión discutible: las diez
entries `type: 'array'` emitidas hoy en `backend/src/@app/**` declaran sus listas en el SDL como
`[X!]` o `[X!]!`, **ninguna** como `[X]`. Ningún seed, fixture ni código de producción coloca un
`null` dentro de una de ellas a propósito. La única aparición de un `null` dentro de un literal de
array en todo el repositorio es un test de regresión —`iam-update-account-by-id.handler.spec.ts`,
titulado "(production incident)"— cuya aserción es que ese array **se descarta**.

## What Changes

- `ArrayTypeHandler.validate` pasa a **rechazar un elemento `null` o `undefined`** dentro del array,
  nombrando su índice en el mensaje. La validación deja de ser "es un array" para ser "es un array y
  todos sus elementos tienen valor".
- El rechazo es **INCONDICIONAL**: no depende de `options.nullable`. `TypeHandlerOptions.nullable`
  describe la COLUMNA (si la columna entera puede ser `null`), nunca el elemento. Una columna array
  nullable sigue aceptando `null` como valor de la columna Y sigue rechazando `[null]`.
- El contrato de error **espeja el que ya usa la rama `rules.minLength`**: `StructuredHandlerError`
  cuando `rules.translationKey` está presente, `Error` plano cuando no lo está. No se inventa un
  canal de error nuevo.
- La comprobación se ejecuta **después** de `rules.minLength`, de modo que ningún caso ya cubierto
  cambia de mensaje.
- Se actualiza `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md`: la fila `array` de la
  tabla de handlers (hoy dice sólo "is array") y una sección que fija el contrato.
- **NO** se cambia el generador (`packages/cli/`) ni se añade ningún campo nuevo a
  `FieldSchemaScalar`. La comprobación se apoya exclusivamente en información que el schema ya
  emite.
- **NO** se añade validación del TIPO de cada elemento (que un elemento de `dTenants` sea un UUID
  válido). Ver `design.md` — el schema emitido no transporta el tipo del elemento, y añadirlo sería
  exactamente el campo nuevo que este change descarta.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `schema-pipeline`: la capability ya especifica los contratos `validate` de handlers concretos
  (`secret`, `float`, `blob`), pero **no dice nada del handler `array`**. Se le añade el requisito
  de que un elemento `null`/`undefined` sea rechazado, con su contrato de error, y el requisito de
  que ese contrato quede documentado en `TYPE-HANDLERS.md` —el mismo par contrato + documentación
  que la capability ya usa para `readonly` y para las relaciones anidadas.

## Business rules affected

- `BR-PROD-EQUIPMENT-001` — **mantiene**. Es la única regla activa del catálogo cuyo bloque
  `Implementa` cita `array.type-handler.ts`: apoya el invariante "un equipment tiene al menos un
  proceso" en `rules.minLength: 1` + `translationKey`. Este change no toca esa rama ni ninguno de
  los 7 casos exhaustivos de la regla —ninguno involucra un elemento nulo—, y la ordena ANTES de la
  comprobación nueva precisamente para que su mensaje siga siendo el mismo. La regla queda mejor
  soportada, no modificada: hoy `processIds: [null]` pasaba `minLength: 1` y creaba un vínculo
  pivote roto.

Nuevas: ninguna.

## Harness rules applicable

`None`. Ninguna regla activa del catálogo gobierna la ruta que este change toca: el array `byPath`
de `blueprint/harness-rules-index.json` sólo declara patrones bajo `backend/src/**` y
`frontend/src/**`, y no existe ningún patrón que case `packages/core-back/**`. Las once reglas
activas quedan fuera de alcance por ruta, no por vacuidad de contenido.

## Impact

- `packages/core-back/src/modules/type-handlers/handlers/array.type-handler.ts` — la rama nueva de
  `validate`.
- `packages/core-back/src/modules/type-handlers/handlers/array.type-handler.spec.ts` — cobertura
  test-first del elemento nulo Y de la columna nullable, por separado.
- `packages/core-back/src/modules/type-handlers/TYPE-HANDLERS.md` — fila de la tabla y sección de
  contrato.
- **Superficie pública compartida**: `@aurorajs.dev/core-back` es una librería publicada. La
  validación se ENDURECE, así que un consumidor que hoy escriba un array con nulos empezará a
  recibir un `400`. Es el comportamiento buscado (el dato ya estaba corrupto), pero es un cambio
  observable y `design.md` lo registra como tal.
- **Sin impacto** en `packages/cli/`, en el contrato de generación, en el frontend, ni en ningún
  fichero generado. No se rehace `packages/core-back/dist`.
- **Sin impacto en los datos ya corruptos**: este change cierra la puerta de entrada; no limpia las
  filas que ya tienen nulos dentro. Esa limpieza es trabajo aparte, registrado en `design.md`.
