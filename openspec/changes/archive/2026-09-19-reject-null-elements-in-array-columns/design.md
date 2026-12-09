## Context

Ver `proposal.md` — Why para la motivación y la medición de AU-2. Lo que el diseño necesita del
estado actual:

- `ArrayTypeHandler.validate` (`packages/core-back/src/modules/type-handlers/handlers/array.type-handler.ts`)
  hace hoy tres cosas, en este orden: passthrough si `options.nullable` y el valor es `null`/
  `undefined`; `Array.isArray`; y `rules.minLength` con su rama de error dual
  (`StructuredHandlerError` con `translationKey`, `Error` plano sin él). **Nunca recorre el array.**
- `TypeHandlerOptions.nullable` está documentado en `shared/type-handler.types.ts` como *"Whether the
  field is nullable"* — el CAMPO, es decir la columna. No existe ninguna propiedad que describa la
  nulabilidad del ELEMENTO, ni en `TypeHandlerOptions` ni en `FieldSchemaScalar`.
- El `FieldSchema` emitido **pierde el tipo del elemento**. El YAML sí lo declara —
  `blueprint/iam/account.aurora.yaml` escribe `dTenants: { type: array, arrayOptions: { type: id } }` —
  pero la entry generada en `iam-account.field-schema.ts` es sólo
  `{ name: 'dTenants', type: 'array', nullable: false }`. `arrayOptions` se consume en tiempo de
  generación (columna Drizzle, widget del formulario, SDL) y no llega al runtime.
- El error de un handler viaja por el `errorSink` de `sanitizeRecord` y surge como una única
  `BadRequestException` (400) en la llamada raíz. `assertSchemaCoverage` reserva la vía
  `InternalServerErrorException` (500) para la deriva de configuración del servidor.

### Inventario de campos `type: 'array'` (medido el 2026-09-09)

Diez entries en `backend/src/@app/**`. Ninguna declara nulabilidad por elemento, y ninguna la
declara tampoco en su `*.aurora.yaml` (`arrayOptions` sólo lleva `type` y, a veces, `maxLength`).

| Módulo | Campo | `nullable` (columna) | Columna Drizzle | SDL |
| --- | --- | --- | --- | --- |
| `business-partner-portal/business-partner` | `type` | `false` | `varchar().array().notNull()` | `[X!]!` |
| `iam/account` | `tags` | `true` | `varchar(255).array()` | `[GraphQLString!]` |
| `iam/account` | `scopes` | `true` | `varchar(255).array()` | `[GraphQLString!]` |
| `iam/account` | `dApplicationCodes` | `false` | `varchar(255).array().notNull()` | `[GraphQLString!]!` |
| `iam/account` | `dTenants` | `false` | `uuid().array().notNull()` | `[ID!]!` |
| `o-auth/client` | `scopeOptions` | `true` | `varchar(255).array()` | `[GraphQLString!]` |
| `o-auth/scope` | `roleIds` | `true` | `uuid().array()` | `[ID!]` |
| `tools/custom-field-group` | `entityTypes` | `true` | `varchar(255).array()` | `[GraphQLString!]` |
| `production-planning/equipment` | `processIds` | `false` (`minLength: 1`) | *(no es columna: clave de escritura m2m)* | `[ID!]!` |
| `production-planning/production-order-position` | `roomIds` | `true` | `uuid().array()` | `[ID!]` |

**Dato decisivo: las diez declaran el elemento como NO nulo en el SDL (`[X!]` o `[X!]!`), ninguna
como `[X]`.** El contrato público ya dice que un elemento nulo es ilegal; lo que falta es una capa
que lo haga cumplir cuando la petición no entra por GraphQL.

## Goals / Non-Goals

**Goals:**

- Que la garantía "ningún elemento nulo dentro de un array" deje de depender del transporte y pase a
  ser una garantía del pipeline de escritura, común a REST, GraphQL y cualquier llamada que cruce
  `@ApplySchema` / `@Sanitize`.
- Que el mensaje de error identifique el ÍNDICE del elemento, reproduciendo la información que el
  `path` del error de GraphQL ya daba y que hoy no está en ningún 400.
- Que ningún caso hoy cubierto por `rules.minLength` cambie de mensaje ni de forma de error.

**Non-Goals:**

- Validar el TIPO de cada elemento (que un elemento de `dTenants` sea un UUID). Ver D4.
- Limpiar las filas que YA contienen nulos. Este change cierra la puerta de entrada. Ver
  "Migration Plan".
- Añadir un `CHECK` en Postgres. Ver D2.
- Tocar `packages/cli/`, el contrato de generación, o `FieldSchemaScalar`. Ver D4.
- Rehacer `packages/core-back/dist`.

## Decisions

### D1 — La validación vive en la CAPA DE APLICACIÓN, siguiendo el precedente `normalize-legacy-native-enums`

Esta es la decisión de fondo que la tarea pide fijar por escrito: **dónde vive la validación**.

Hay tres sitios posibles y el proyecto ya eligió entre ellos, para un problema de la misma forma, en
`openspec/changes/archive/2026-09-08-normalize-legacy-native-enums/design.md` **D3**. Aquel change
convirtió nueve columnas `ENUM` nativo de Postgres a `varchar` y **descartó explícitamente
sustituir el ENUM por un `CHECK (status IN (...))`**. Su razonamiento, citado:

> Se descarta: reintroduce el problema original con otro nombre. Ampliar un `enumOptions` volvería a
> exigir DDL, y el drift volvería a ser invisible para `db:check` [...]. La restricción de valores
> vive donde el proyecto ya la declara: el `enumOptions` del `*.aurora.yaml`, materializado en el
> `*.field-schema.ts` y aplicado por `@ApplySchema` en cada handler. Es una decisión consciente: se
> cambia una garantía de base de datos por una de aplicación, a cambio de que el modelo sea la única
> fuente de verdad.

**El mismo razonamiento aplica aquí, punto por punto:**

1. **La fuente de verdad es el YAML, no el DDL.** La no-nulabilidad del elemento ya está declarada
   en el modelo: es el `!` interior de `[ID!]` que el generador emite desde `arrayOptions`. Ponerla
   además en un `CHECK` la duplicaría en un sitio que el modelo de Drizzle no declara — exactamente
   el drift invisible que D3 rechaza.
2. **Un `CHECK` sería invisible para `db:check`.** Drizzle no modela `CHECK`s sobre contenido de
   array; el snapshot no lo registraría, así que la garantía volvería a divergir en silencio entre
   entornos. Es literalmente el fallo que `normalize-legacy-native-enums` estaba arreglando.
3. **La capa de aplicación ya es donde el proyecto valida contenido.** `enumOptions`, `maxLength`,
   `minLength`, formato UUID (`IdTypeHandler`) — todas las restricciones de VALOR viven en los type
   handlers. Un elemento nulo es una restricción de valor. Ponerla en otro sitio rompería la
   coherencia del pipeline sin ganar nada.

**Dónde NO aplica el precedente, y hay que decirlo.** D3 aceptaba a conciencia *perder* una garantía
de base de datos que ya existía (el ENUM nativo restringía valores de verdad). Aquí no se pierde
nada: **hoy la base de datos no protege el contenido del array en absoluto** —`.notNull()` de
Drizzle aplica a la columna, y Postgres acepta `NULL` dentro de un `uuid[]` sin `CHECK`—, así que
esta decisión sólo AÑADE una garantía donde no había ninguna. El trade-off de D3 (garantía de BD por
garantía de aplicación) aquí es un trade-off degenerado: no hay nada que ceder.

**Consecuencia honesta de elegir la capa de aplicación:** una escritura que NO cruce
`@ApplySchema`/`@Sanitize` —un `INSERT` a mano, un seed que llame al repositorio directamente, un
`UPDATE` desde `psql`— sigue pudiendo meter un nulo. Es la misma exención que ya tiene `readonly`
(documentada en `TYPE-HANDLERS.md`) y el mismo límite que D3 aceptó para `enumOptions`. La
alternativa —el `CHECK`— cerraría también esa vía, y se descarta por las tres razones de arriba.

### D2 — Alternativa descartada: `CHECK (array_position(col, NULL) IS NULL)` en Postgres

Existe la expresión SQL que lo haría (`array_position(col, NULL) IS NULL` detecta un `NULL` dentro
del array). Se descarta más allá de D1 por dos motivos propios:

- **Coste de despliegue desproporcionado**: exigiría una migración por cada una de las nueve
  columnas array del inventario, cada una con su `ALTER TABLE ... ADD CONSTRAINT`, sobre tablas que
  **hoy ya contienen filas violatorias** (AU-2: 12 nulls en `iam_account.d_tenants`). El `ADD
  CONSTRAINT` fallaría al validar; habría que limpiar primero. Eso convierte un fix de una rama de
  `if` en un proyecto de migración de datos.
- **Fecha de caducidad**: cada nueva columna array del futuro necesitaría acordarse de añadir su
  `CHECK`. Una comprobación en el handler cubre las diez de hoy y todas las que el generador emita
  mañana, sin que nadie tenga que acordarse de nada.

### D3 — El rechazo es INCONDICIONAL, no gated por `nullable` ni por ninguna otra señal del schema

La pregunta que este diseño tenía que cerrar con evidencia: ¿el rechazo depende de algo ya presente
en el schema, o es incondicional?

**Es incondicional.** Tres razones, en orden de peso:

1. **`nullable` no es la señal candidata.** `TypeHandlerOptions.nullable` describe la COLUMNA. Una
   columna array nullable (`tags`, `scopes`, `roleIds`, `entityTypes`, `roomIds`, `scopeOptions`)
   significa "esta propiedad puede no tener valor", y su SDL lo refleja como `[X!]` —lista opcional,
   elementos obligatorios—. Usar `nullable` como puerta invertiría el significado del campo: haría
   que la mitad del inventario aceptase `[null]` precisamente por ser opcional. Sería un bug, no un
   gate.
2. **No existe ninguna otra señal.** Se buscó y no hay: ni `arrayOptions.nullable` ni
   `elementNullable` en ningún `*.aurora.yaml`, ni ningún campo equivalente en `FieldSchemaScalar`.
   La nulabilidad declarable en este proyecto es exclusivamente de contenedor. Inventar la señal
   sería añadir un campo a `FieldSchemaScalar` — descartado por D4.
3. **No hay ningún uso legítimo que proteger.** Investigado el 2026-09-09 sobre `**/*.field-schema.ts`,
   `blueprint/**/*.aurora.yaml`, `backend/src/@api/**/*.graphql`, los `*.schema.ts` de Drizzle de los
   módulos con array, y un grep de literales `[null` / `, null,` / `null]` / `[undefined` en
   `backend/`, `packages/core-back/`, `blueprint/` y `frontend/`. Resultado: **cero** casos legítimos.
   Las diez entries declaran el elemento no nulo en el SDL. La ÚNICA aparición de un `null` dentro
   de un literal de array en todo el repositorio es un test de regresión —
   `backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.spec.ts`,
   titulado *"(production incident)"*— cuya aserción es que ese array **se descarta**, no que se
   persista. El propio handler filtra los nulos a mano
   (`payload.roleIds.filter((id): id is string => Boolean(id))`), tratándolos como ruido.

**Corroboración cruzada:** el catálogo de reglas ya trata este patrón como una CLASE DE BUG, no como
una función. `HR-PERSISTENCE-001` (`blueprint/harness-rules/persistence-integrity.md`) nació de un
incidente de pérdida de datos por un *"array sparse con un hueco"* en `entityTypes`, y obliga a usar
`Obj.diffAtomic` en vez de `Obj.diff` precisamente para no emitir nunca un array con huecos. Esa
regla **no gobierna la ruta de este change** —su `paths` es `backend/src/@app/**`, y aquí se toca
`packages/core-back/`, por lo que el proposal declara `None` en Harness rules applicable— pero es la
prueba de que el proyecto ya decidió, en otro plano, que un hueco dentro de un array es corrupción.
Este change ataca la misma clase por la otra puerta: `Obj.diffAtomic` evita PRODUCIR el hueco al
escribir un delta; esta validación evita ACEPTARLO cuando viene del cliente.

Alternativa descartada: gatear por `rules.allowNullElements`. Añadir una convención nueva a `rules`
para un caso que no existe es YAGNI, y peor: dejaría la puerta abierta a que alguien la active para
esquivar el error en vez de arreglar el dato. Si algún día aparece un caso legítimo, lo correcto
será declararlo en el YAML y hacer que el generador lo emita — un change propio, con su discusión.

### D4 — Se valida PRESENCIA, no tipo, porque el schema emitido no transporta el tipo del elemento

La tentación obvia al recorrer el array es validar también que cada elemento sea del tipo correcto
(`dTenants` → UUID, vía `IdTypeHandler`). **No se hace, y no es una omisión perezosa: es imposible
hoy sin cambiar el generador.**

La entry emitida es `{ name: 'dTenants', type: 'array', nullable: false }`. El `arrayOptions.type:
id` del YAML se consume en generación y no sobrevive al `*.field-schema.ts`. Para validar el tipo
del elemento habría que propagarlo — es decir, **añadir un campo a `FieldSchemaScalar` y emitirlo
desde `packages/cli/`**, que es exactamente lo que el alcance de este change excluye.

La decisión es deliberada y tiene sentido por sí misma: rechazar el nulo cierra el fallo MEDIDO (la
no-nulabilidad propagada que anula el objeto GraphQL entero) con la información que el schema ya
tiene. Validar el tipo del elemento es una mejora distinta, de mayor alcance, y merece su propio
change con su propia discusión sobre el contrato de generación. Queda registrada aquí como
seguimiento aplazado, no como necesidad no cubierta de este change.

### D5 — El contrato de error espeja la rama `rules.minLength`, con un trade-off explícito sobre `translationKey`

El error nuevo reutiliza el contrato dual que la rama `rules.minLength` ya estableció en
`enforce-required-many-to-many-relationships` (design.md D3, y el endurecimiento F4b de su Judgment
Day): `StructuredHandlerError { message, translation }` cuando `rules.translationKey` es un string
no vacío, `Error` plano cuando no lo es. No se crea un canal nuevo: `sanitizeRecord` ya sabe
distinguir ambas formas vía `isStructuredHandlerError` y acumularlas en el mismo `errorSink`.

**Trade-off que hay que nombrar:** `rules.translationKey` fue emitido por el generador para un
mensaje de `minLength` (`production-planning.error.equipmentProcessesRequired` = "hacen falta
procesos"). Reutilizarlo para un elemento nulo mostrará al usuario un toast que no describe la causa
exacta. Se acepta, por tres razones: (a) la clave es la ÚNICA clave i18n que el schema asocia a ese
campo, y desde el punto de vista del usuario ambos casos son "el valor de este campo no vale"; (b) el
`message` en texto plano sí lleva la causa precisa con el índice, que es lo que ve quien depura; y
(c) la alternativa —una segunda `translationKey` por rama de error— es un campo nuevo en el schema
emitido, descartado por D4. La alternativa opuesta —lanzar SIEMPRE un `Error` plano en esta rama—
se descarta porque dejaría al frontend sin traducción alguna en el único módulo que hoy la tiene
(`equipment`), un retroceso frente al comportamiento actual de ese formulario.

### D6 — Orden dentro de `validate`: la comprobación nueva va la ÚLTIMA

Orden final: passthrough `nullable` → `Array.isArray` → `rules.minLength` → elementos.

El motivo es de compatibilidad, no de estética: poner la comprobación de elementos antes de
`minLength` cambiaría el mensaje de casos que hoy ya funcionan. Con el orden elegido, el único caso
cuyo comportamiento cambia es el que este change persigue: un array que satisface `minLength` (o que
no lo declara) y contiene un nulo. `[]` con `minLength: 1` sigue dando el error de `minLength`
palabra por palabra, y con él `BR-PROD-EQUIPMENT-001` conserva intactos sus siete casos exhaustivos.

Nota sobre `BR-PROD-EQUIPMENT-001`: la regla queda **mantenida y mejor soportada**. Hoy
`processIds: [null]` pasa su `minLength: 1` (longitud 1) y llega a la reconciliación del pivote con
un identificador nulo. Tras este change se rechaza. El invariante de negocio no cambia; se cierra un
agujero por el que se podía violar en la práctica.

### D7 — Sólo se lanza en el PRIMER elemento nulo

`TypeHandler.validate` devuelve `void` y comunica el fallo lanzando: puede reportar como mucho un
error por campo. Recorrer el array entero para componer un mensaje con todos los índices nulos es
posible, pero añade complejidad para un dato que no acciona nada distinto — quien recibe el 400 tiene
que arreglar el array de todos modos. Se lanza en el primero, nombrando su índice. Alternativa
descartada: acumular todos los índices en un solo mensaje; se puede añadir después sin romper el
contrato si alguna vez se pide.

### D8 — Estrategia de test y runner

Runner: **`pnpm --filter @aurorajs.dev/core-back test array.type-handler`**. El `--filter` SÍ alcanza
a `packages/core-back` (es workspace member, a diferencia de `packages/cli`). El runner es **jest**,
no vitest; `toThrow`, nunca `toThrowError` (retirado en Jest 30).

TDD obligatorio (tier Medium): test rojo primero, verlo fallar, después la implementación. El fichero
a extender es `handlers/array.type-handler.spec.ts`, que ya tiene la estructura de `describe` por
rama de contrato ("baseline (unchanged)" / "rules.minLength") — la cobertura nueva entra como un
tercer `describe`.

**Los dos ejes se testean por separado, y esto no es negociable:** la columna NULLABLE (que el
passthrough sigue funcionando) y el ELEMENTO nulo (que se rechaza aunque la columna sea nullable).
Confundirlos en un solo test es exactamente el error conceptual que este change corrige, y un test
que los mezcle no detectaría la regresión de haber gateado el rechazo por `nullable`.

Criterio de calidad exigible a cada test nuevo: **¿fallaría si borro la rama nueva?** Un test que
pase igual con y sin la comprobación es teatro. En concreto, `validate(['a', null], { nullable: true })`
DEBE fallar si se quita el recorrido de elementos, y `validate(null, { nullable: true })` DEBE
seguir pasando: ese par es el que fija la distinción columna-vs-elemento.

Cobertura mínima de integración: un caso en
`functions/sanitize-record.function.spec.ts` que confirme que el error llega a la
`BadRequestException` de la raíz por el `errorSink` existente, sin vía nueva.

## Risks / Trade-offs

- **Endurecer una librería PUBLICADA rompe consumidores que hoy escriben nulos** →
  `@aurorajs.dev/core-back` lo consumen proyectos fuera de este repositorio. Un consumidor que hoy
  persiste `[null]` empezará a recibir un `400`. Es el comportamiento buscado (el dato ya estaba
  corrupto y ya rompía su propia lectura por GraphQL), pero es un cambio OBSERVABLE de contrato: la
  tarea de publicación debe decidir y registrar el bump de versión que corresponde, sin asumir que
  "esto sólo lo usa esta app". Ningún agente publica a npm.
- **El toast traducido puede describir mal la causa** (D5) → aceptado a conciencia; el `message` en
  claro sí lleva la causa y el índice. Mitigable en el futuro sólo con un campo nuevo en el schema.
- **Las filas ya corruptas siguen corruptas** → este change no las toca (ver Migration Plan). El
  síntoma de AU-2 seguirá ocurriendo en esa fila hasta que se limpie. Mitigación: la limpieza se
  registra como seguimiento explícito, no se deja implícita.
- **Una escritura que no cruce el decorador sigue pudiendo meter un nulo** → límite conocido y
  compartido con `readonly` y con `enumOptions`; se documenta en `TYPE-HANDLERS.md` en vez de
  fingir una garantía total.
- **El tipo del elemento sigue sin validarse** (D4) → un `dTenants: ['no-soy-un-uuid']` sigue
  pasando. Queda fuera de alcance por decisión, no por olvido; el seguimiento está registrado.

## Migration Plan

1. Se implementa y mergea con el flujo normal del tier Medium (TDD → `/code-review` en contexto
   fresco → PR). No hay DDL, ni migración, ni paso de despliegue especial.
2. **No hay limpieza de datos en este change.** Las filas que ya contienen nulos —AU-2:
   `iam_account.d_tenants` con 12 de 15— siguen igual, y su lectura por GraphQL sigue fallando igual
   que hoy. Limpiarlas es una acción sobre una base de datos compartida, la ejecuta una persona, y
   no le corresponde a un cambio de librería. Queda registrada como seguimiento con su entrada:
   una sentencia de tipo `UPDATE ... SET col = array_remove(col, NULL) WHERE array_position(col,
   NULL) IS NOT NULL`, decidida y aplicada por quien tenga acceso, entorno por entorno.
3. Rollback: revertir el commit. No hay estado persistido que deshacer — la rama nueva sólo rechaza
   escrituras; nada de lo que ya está en disco depende de ella.

## Open Questions

Ninguna que bloquee. Los dos seguimientos aplazados (validación del TIPO del elemento, D4; limpieza
de las filas ya corruptas, Migration Plan paso 2) están decididos como fuera de alcance, no
pendientes de decidir.
