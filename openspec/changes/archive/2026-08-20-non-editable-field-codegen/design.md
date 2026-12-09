## Context

Ver `proposal.md` — Why para la motivación. Aquí sólo el estado del generador y las mediciones que
enmarcan el diseño.

El formulario se emite en **dos pasadas independientes** sobre las propiedades del agregado, y ahí
está el hueco por el que se colaron el validador y el modelo huérfanos:

```
                       aggregateProperties
                               │
        ┌──────────────────────┴───────────────────────┐
        ▼                                              ▼
getFormDetailFieldsProperties              getFormGroupFieldsProperties
  (pasada de RENDER)                          (pasada de MODELO)
  filtra timestamps, id, rowId,               filtra timestamps, rowId, meta,
  isDetailHidden, secret                      availableLangs, secret
        │                                              │
        ▼                                              ▼
  form-body.eta                              emittedFields  ──┬─▶ tipo del modelo
  (markup: hlm-field, label,                 (una sola lista) ├─▶ default (pickModel)
   control, error)                                            └─▶ validadores (signal forms)
```

- La pasada de RENDER ya sabe excluir campos (`widget.isDetailHidden`, `secret`).
- La pasada de MODELO **no tiene** el filtro de `isDetailHidden`, y ninguna de las dos mira
  `readonly`. Quitar el control a mano (commit `6a39ccfb`) elimina sólo la primera; la segunda
  sigue emitiendo tipo, init y `required`.
- Que las tres cosas del modelo salgan de UNA lista (`emittedFields`) es la palanca del diseño:
  excluir el campo de la pasada de MODELO lo borra de las tres a la vez.

Precedente exacto que se replica: `isSecretProperty` (de `add-secret-property-type`) ya filtra en
las dos pasadas y es el patrón que este change reutiliza con `isReadonly`, que **ya existe** en
`property-predicates.ts` y hoy no lo consume nadie en el formulario.

Mediciones que condicionan el diseño (no re-derivar):

1. **`@ApplySchema` salta los campos AUSENTES del payload**
   (`packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:46` →
   `if (!(field.name in result)) continue;`). `nullable: false` sólo se impone cuando la clave está
   presente. Medido sobre el handler real de create en un `TestingModule`: sin clave `status` →
   **pasa**; `status: null` → **400 BadRequest** (`status: expected string, got object`);
   `status: 'PENDING'` → pasa. **Consecuencia: el formulario tiene que OMITIR la clave. Mandar
   `null` falla.** El formulario actual manda `status: null`.
2. **La columna Drizzle no bloquea nada**:
   `status: varchar('status').notNull().default('PENDING')`. Clave ausente ⇒ `PENDING`.
3. **Quitar `status` del input de update rompe el build del backend**: `cd backend && pnpm build`
   sale 1 con **5** errores `TS2353` (handlers `provision`, `production-order-position-event/create`,
   `production-order-position-event/delete-by-id`, `production-order-position/close`,
   `production-order-position/create`). Otros **2** sitios NO fallan porque esparcen una variable no
   literal (`{ id, ...cascadePayload }`, `...(cond ? { status } : {})`), lo que desactiva la
   comprobación de exceso de propiedades de TypeScript: `production-order-position/delete-by-id` y
   `production-order-position-event/finish-production`. Son 7 sitios, 2 de ellos silenciosos.
4. Quitar `status` del input de CREATE añade **cero** errores: nadie lee `payload.status` al crear.
5. **`backend/src/@api/graphql.ts` se genera DESDE el SDL** (NestJS `GraphQLDefinitionsFactory` vía
   `backend/generate-typings.ts`, script `graphql:types`). SDL y tipos TS son el MISMO artefacto: no
   existe "campo en el tipo TS pero no en el SDL".
6. Baseline verde en este worktree: `pnpm cli:test` 2155/2155, `pnpm cli:build` ok,
   `cd backend && pnpm build` ok.
7. **No existe ningún `ValidationPipe` global** en `backend/src`: ni `useGlobalPipes`, ni un provider
   `APP_PIPE`, ni `whitelist`/`forbidNonWhitelisted` en ninguna parte. El DTO de create generado no
   lleva un solo decorador de `class-validator`: sólo `@ApiProperty`, que es metadato de Swagger,
   cosmético. **Los DTOs REST son tipos de tiempo de compilación sin efecto en runtime.**
8. **MEDIDO**: `handler.main({ ...validFields, status: 'DONE' }, meta)` → el repositorio recibió
   `{ …, "status": "DONE" }`. Una propiedad DECLARADA en el `FieldSchema` llega al repositorio con
   independencia de la forma del DTO.
9. **MEDIDO**: `handler.main({ ...validFields, bogusField: 'x' }, meta)` → el repositorio recibió
   `{ …, "bogusField": "x" }`. Una propiedad que no está NI en el DTO NI en el `FieldSchema`
   sobrevive intacta, sin excepción alguna.
10. **`sanitizeRecord` NO es un whitelist**:
    `packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:43` hace
    `const result = { ...payload }` — clon superficial del payload ENTERO — y el loop
    `for (const field of schema)` sólo MUTA claves que ya están `in result`; nunca borra las
    desconocidas. Consecuencia directa: hoy no hay whitelisting en ninguno de los dos transportes, y
    excluir una propiedad del DTO **no cambia nada en runtime**. Es el hueco que las mediciones 8 y 9
    exponen, y la razón de que la exclusión de tipos por sí sola no sea enforcement.
11. **`sanitizeRecord` está confinado al camino de ESCRITURA**. Sus únicos consumidores son
    `packages/core-back/src/modules/type-handlers/decorators/sanitize.decorator.ts` (líneas 53 y 56)
    y su propia recursión — y `@ApplySchema` es la composición de `@Sanitize` + `@Format`, así que
    entra por ahí. El camino de LECTURA usa una función DISTINTA, `formatRecordInPlace` en
    `packages/core-back/src/modules/type-handlers/functions/format-record.functions.ts`. Por tanto
    engancharse a `readonly` dentro de `sanitizeRecord` **no puede** afectar a ninguna superficie de
    lectura: un campo readonly sigue siendo plenamente legible.
12. **`@ApplySchema` decora HANDLERS, nunca servicios** (verificado: cero ocurrencias de
    `@ApplySchema` en cualquier `backend/src/**/*.service.ts`). Las cascadas de ciclo de vida del
    propio backend llaman al SERVICIO directamente — p. ej.
    `production-planning-provision-production-order-header.handler.ts:71` →
    `this.updateByIdService.main({ id, status: targetStatus }, …)`. Las escrituras internas del
    servidor **saltan `sanitizeRecord` por completo**, así que un rechazo en runtime NO rompe ninguno
    de los 7 sitios de cascada conocidos.

## Goals / Non-Goals

**Goals:**

- Que `readonly: true` sea la ÚNICA declaración necesaria para que el generador no emita nada del
  campo en el formulario (render, modelo, default, validadores) — sin flag adicional ni escape por
  superficie.
- Que `readonly: true` se cumpla en **RUNTIME**, no sólo en tipos: un cliente que envíe el campo
  recibe un rechazo explícito — por REST y por GraphQL — en lugar de una escritura silenciosa.
- Que el backend pueda seguir escribiendo el campo **en el mismo write** que el resto, con el campo
  fuera del contrato público.
- Que los tres sitios que replican el predicado de "campo requerido" no puedan volver a divergir.
- Cerrar el caso concreto (`production-order-header`) por la vía schema-first, retirando el parche
  manual en lugar de sumarle otro.

**Non-Goals de diseño** (los de alcance están en `proposal.md`):

- **No** se enseña a `getPickModelDefault` a honrar `defaultValue` (hoy `case 'enum'` devuelve el
  literal `'null'`). Sería el arreglo de otro problema: con este diseño el campo no está en el
  modelo, así que su default no se emite en ninguna forma. `defaultValue` sigue teniendo un único
  consumidor de runtime, la columna Drizzle; no llega al frontend, y este change no lo cambia.
- **No** se añade fail-fast del generador para la combinación `readonly: true` + `nullable: false`
  sin `defaultValue` (ver Riesgos): el generador no puede ver el trigger o el procedure que rellena
  la columna, así que la validación produciría falsos positivos.
- **No** se amplía `@aurorajs.dev/core-back` más allá del mínimo: el change toca `FieldSchemaScalar`
  (un campo opcional), el loop de `sanitizeRecord` (una rama) y el helper de mensaje compartido. NO
  se toca ningún type handler, NI `formatRecordInPlace`, NI la superficie de los tres decoradores.
- **No** se introduce whitelisting del payload en `sanitizeRecord` (medición 10). El hueco de mass
  assignment es real y queda declarado fuera de alcance en `proposal.md`, con recomendación de change
  propio: cambia el comportamiento de TODOS los agregados a la vez y necesita su propio inventario de
  claves legítimas sin entry (`rowId`, auditoría, pivots).
- **No** se emite ninguna representación sustitutoria del campo (control deshabilitado, input
  read-only, badge). Mostrar el valor es código a mano del consumidor.

## Decisions

### D1: el filtro va en los dos filtros de propiedades, no en las plantillas

`isReadonly` se aplica en `getFormDetailFieldsProperties` (RENDER) y en
`getFormGroupFieldsProperties` (MODELO), en la misma posición donde ya está `isSecretProperty`.

Alternativa considerada: pasar `allowReadonly: false` en la llamada a `isAllowProperty` que la
plantilla del formulario ya hace al construir `emittedFields`. Rechazada por dos motivos: (a) sólo
arregla el modelo del componente `*-form.component.ts` y habría que repetirla en
`*-form-embed.component.ts`, `form-body.eta` y `view-frame.eta` — cuatro copias de la misma
decisión; (b) `isAllowProperty` es el gate del contrato de ESCRITURA (DTOs, inputs GraphQL), y su
opción `allowReadonly` ya significa eso ahí; reutilizarla para el formulario mezclaría dos
conceptos en un mismo interruptor. El filtro declarativo en un solo sitio es más legible y cubre las
cuatro plantillas de golpe (el radio de acción de esos dos filtros es exactamente el formulario:
verificado, sus únicos consumidores son `*-form.component.ts.eta`,
`*-form-embed.component.ts.eta`, `form-body.eta` y `view-frame.eta`).

Consecuencia deseada y espejo de `widget.isDetailHidden`: el campo deja de contar en la lista de
campos visibles que alimenta `resolveFieldSpan`/`applyAutoExpand` (`property-width.ts`) — un grid
uniforme de 12 columnas, sin tiers — así que ni consume span ni participa en el auto-expand de la
última fila. **Corrección (hallazgo de revisión)**: el generador no tiene "grid tier" (compacto /
medio / completo); `property-width.ts:3` lo dice explícitamente ("Uniform 12-column grid
(`grid-cols-1 md:grid-cols-12`); no tiers.").

### D2: excluir del MODELO borra tipo, default y validadores de una vez

No hay tres arreglos, hay uno. `emittedFields` en la plantilla del formulario deriva de
`formGroupFields` y produce `valueType`, `default` y `validators`. Al no estar la propiedad en la
lista, las tres desaparecen. Los cambios en `property-validators.ts` (los dos dialectos,
`getValidators` y `getSignalFormValidators`) son **defensa en profundidad**: si otro consumidor
llama al helper con una propiedad `readonly`, tampoco debe salir un validador.

### D3: el formulario OMITE la clave; nunca la manda a `null`

Es la medición 1, elevada a requisito (`readonly-property-semantics`). Descarta de plano las
soluciones "renderizar el control deshabilitado" o "mandar el valor tal cual llegó": un control
deshabilitado sigue metiendo la clave en el payload, y en create no hay valor previo que mandar, así
que viajaría `null` — que el backend rechaza con 400. La única forma correcta es que la clave no
exista en el objeto emitido, y eso se consigue sacando el campo del modelo.

### D4: exclusión (no "opcional") en los inputs de create y update

Decisión del usuario, ya tomada: los campos `readonly` quedan FUERA de los inputs de create y
update, no como campos opcionales. El contrato público no anuncia como escribible algo que nunca se
acepta. El coste es el **BREAKING** declarado en `proposal.md`, aceptado a sabiendas. Alternativa
rechazada: dejarlos opcionales en update — mantiene compilando los 7 call sites sin tipo interno,
pero deja la API mintiendo (acepta el campo en el esquema y lo ignora o lo aplica sin control).

### D5: un tipo de payload interno por FORMA de input, derivado por intersección

El tipo interno existe porque D4 + medición 5 son incompatibles con "el backend escribe `status`":
al quitar el campo del SDL desaparece también del tipo TS, y los servicios pierden el tipo con el
que escribirlo.

```
   SDL (público)                      TS (@api/graphql, generado del SDL)
   ─────────────                      ───────────────────────────────────
   input …UpdateByIdInput   ──────▶   type …UpdateProductionOrderHeaderByIdInput
     { id, productionCenterId,          { id, productionCenterId, productId, … }
       productId, … }                              │
                                                   │  &  { status?: …StatusEnum; code?: string }
                                                   ▼
                                      type …UpdateProductionOrderHeaderByIdPayload
                                                   │
                                    ┌──────────────┴───────────────┐
                                    ▼                              ▼
                          servicio update-by-id            7 call sites de cascada
                          (payload: …Payload)              (literales con status)
```

Se emite **un tipo por forma de input**, no por operación: `<Bc>Create<Module>Payload` (create y
upsert), `<Bc>Update<Module>ByIdPayload` (update-by-id) y `<Bc>Update<Modules>Payload` (bulk update
y update-and-increment). Sólo se emite si el agregado declara al menos una propiedad `readonly`.

Sólo entran en la intersección las propiedades con `readonly: true`. `rowId` no entra: queda fuera
de los inputs por `allowAutoIncrement: false`, que es otro mecanismo.

Alternativas rechazadas:

- **Segundo update sólo-status** (write atómico partido en dos). Rechazada por el usuario: dos
  writes y dos entradas de auditoría para una transición que el dominio vive como una — peor que el
  problema que resuelve. Afecta directamente a `BR-PROD-HEADER-001` y `BR-PROD-HEADER-008`, que
  describen la cascada como una sola escritura.
- **`as any` / cast en los 7 call sites.** Silencia al compilador sin contrato, y va contra el
  espíritu de `HR-ACL-001` (un cast no es un ACL). Además no arregla los 2 sitios silenciosos:
  seguirían escribiendo sin señal alguna.
- **Un input GraphQL "interno" adicional en el SDL.** Volvería a exponer el campo como escribible
  en la API pública, contradiciendo D4.

### D6: en la intersección, el tipo del enum es el enum del SDL, no la unión de literales

Los DTOs usan la unión de literales (`getEnumUnionLiteralType`), pero el tipo interno debe usar el
enum generado (`ProductionPlanningProductionOrderHeaderStatusEnum`). Motivo: en TypeScript un
miembro de un string enum **no** es asignable a su literal de string, y los 7 call sites pasan
`Enum.MIEMBRO` (verificado en el handler `provision`:
`ProductionPlanningProductionOrderHeaderStatusEnum.IN_PROGRESS`). Con la unión de literales el
cambio no compilaría. El enum se sigue emitiendo en el SDL como tipo de primer nivel (bloque
`enum <Bc><Mod><Prop>Enum`), independiente de los inputs, así que sobrevive a la exclusión.

### D7: el fichero de tipos vive en `application/`, y el barrel lo re-exporta type-only

Ubicación: `@app/<bc>/<module>/application/<bc>-<module>.payload-types.ts`.

Rechazado `domain/` (que es donde `catalyst-project-structure` coloca "types") por una razón
concreta: el tipo deriva de `@api/graphql`, y hoy el único fichero de `domain/` (el field-schema)
importa sólo de `@app/**` y de core-back. Meterlo ahí crearía el primer import
`domain → @api`, invirtiendo la flecha `@api → @app → domain` que la skill documenta. En
`application/` la flecha no cambia: **cada servicio generado ya importa su input de
`@api/graphql`**.

El barrel del módulo (`@app/<bc>/<module>/index.ts`) lo re-exporta para que un consumidor
cross-módulo lo nombre por barrel (`HR-BARRELS-001`), y la re-exportación es **type-only**
(`export type { … }`) para no añadir un require en runtime al grafo del barrel — precedente del
crash por ciclo de barrels de este mismo BC, donde el handler `provision` documenta en un comentario
por qué importa servicios por ruta profunda y no por barrel.

### D8: cambian los SERVICIOS, no los handlers

Los handlers son transport-facing (llevan `@ApplySchema` y reciben lo que el resolver/controller les
pasa): conservan el input público. Los 7 call sites de cascada llaman al **servicio** directamente
(verificado: `provision` inyecta `ProductionPlanningUpdateProductionOrderHeaderByIdService` y llama
`updateByIdService.main({ id, status: targetStatus }, …)`), así que tipar el servicio es suficiente
y mantiene la superficie pública intacta. El handler pasa su input público al servicio: asignable,
por ser el tipo interno más ancho.

### D9: los 2 call sites silenciosos se verifican a mano, no por build

El build en verde NO es prueba de que los 7 sitios estén cubiertos: dos de ellos esparcen una
variable no literal y TypeScript desactiva ahí la comprobación de exceso de propiedades. Si el tipo
interno se emitiera mal, esos dos seguirían compilando y escribiendo `status` en runtime sin ninguna
señal. `tasks.md` los revisa uno por uno de forma explícita.

### D10: sólo se regenera `production-planning/production-order-header`

Los otros cuatro agregados con la misma forma (`production-order-position`, `sales-invoice-header`,
`job-registry`, `message`) no cambian de YAML, así que un regen no cambiaría su salida — pero abriría
reconciliaciones `.origin` innecesarias sobre código con lógica hand-written. Adoptan la capacidad
cuando se decida, agregado a agregado.

**Corrección (hallazgo de revisión, la afirmación de arriba era FACTUALMENTE INCOMPLETA)**: existen
TRES agregados — no dos — que YA declaran `readonly: true` desde ANTES de este change —
`blueprint/tools/procedure.aurora.yaml` (`upScript`, `downScript`, líneas ~70/76),
`blueprint/tools/migration.aurora.yaml` (mismos dos campos, líneas ~52/58), introducidos en
`677c9ede2`/`d8faecd4c` ("migrate a la new panel"), y
`blueprint/production-planning/production-order-position.aurora.yaml` (su propiedad `code`, línea 63 —
NO `status`, que es uno de los cuatro candidatos de adopción futura de arriba y sigue sin el flag) —
todos ANTES de que este change redefiniera qué hace el flag. Su YAML está "sin tocar" en el sentido
literal (nadie edita esos ficheros en este change), pero la afirmación "un regen no cambiaría su
salida" es la que es incorrecta para ellos específicamente: hoy sus formularios generados
(`frontend/.../procedure-form.component.ts`, `.../migration-form.component.ts`,
`.../production-order-position-form.component.ts`) SIGUEN renderizando controles editables y
entradas de modelo para `upScript`/`downScript`/`code` — el flag existía en el YAML pero el
generador, antes de este change, no lo consumía en el formulario (SÍ lo consumía ya en los inputs de
escritura vía `isAllowProperty`/`allowReadonly`, así que esas tres claves ya están excluidas de sus
inputs GraphQL de create/update hoy). El PRÓXIMO regen rutinario de cualquiera de los tres módulos SÍ
cambia de salida: borra esos controles (D1/D2), y una vez que su `*.field-schema.ts` se regenere con
la clave `readonly: true` nueva (Requisito "el field schema declara `readonly: true`"), cualquier
escritura que lleve esas claves empezará a responder `400` (D14/D15) donde hoy pasa en silencio. Esto
es exactamente el blast radius sin declarar de la medición: tres módulos EXISTENTES, no candidatos a
adopción futura, cuyo comportamiento visible cambia en su próximo regen sin que este change edite una
sola línea de su YAML ni de su código. Ver la sección de impacto del `proposal.md` y `tasks.md`
§10.6.1, ambos actualizados para nombrarlos explícitamente junto a — no en lugar de — los cuatro
candidatos de adopción futura.

### D11: reconciliación `.origin` — three-way merge dirigido, nunca bulk-accept

El componente de formulario está editado a mano y hoy **no** tiene `.origin`; el handler `provision`
lleva lógica de negocio hand-written con su cita `@rule BR-PROD-HEADER-008`. `catalyst origin`
calcula el hash del fichero COMPLETO y no pisa un fichero modificado: deja la propuesta al lado. Se
sigue el procedimiento de `.claude/skills/catalyst-cli/references/origin-conciliation.md`
(§"The three-way merge" y §"Session-aware merge"): `catalyst origin diff` fichero a fichero, decidir
por hunk, y **nunca** `catalyst origin accept` sobre un subárbol. Piezas que la reconciliación puede
borrar y hay que preservar: el `Obj.diffAtomic` del handler de update (`HR-PERSISTENCE-001`) y la
lógica de `provision`. Pieza que hay que dejar morir: el `#region AI customizations` del formulario.

### D12: estrategia de test y runner

- **Runner del generador**: `pnpm cli:test` desde la raíz (o `pnpm test` dentro de
  `packages/cli`; `pnpm --filter` NO alcanza al CLI, que no es workspace member). Acotar al fichero
  bajo prueba, no la suite entera.
- **Runner de `core-back`**: `pnpm --filter @aurorajs.dev/core-back test` — aquí SÍ funciona el
  filter, porque `packages/core-back` es workspace member (a diferencia del CLI). El runner es
  **jest**, no vitest, y los specs a extender ya existen:
  `src/modules/type-handlers/functions/sanitize-record.function.spec.ts` (rechazo) y
  `format-record.functions.spec.ts` (prueba de que la lectura no cambia). Acotar al fichero.
- **TDD obligatorio** en todo lo que toque `packages/cli`: test que FALLA primero, verlo fallar,
  después la implementación.
- **Estilo**: los tests de codegen renderizan la plantilla y afirman sobre el string emitido
  (`chai` + `render` de `src/generator/engine/template-engine.js`, fixtures en `__fixtures__`). Los
  ya existentes a extender: `packages/cli/test/codegen/frontend/required-marker.test.ts` y
  `password-field-widget.test.ts`. El tipo interno de payload se cubre en
  `packages/cli/test/codegen/backend/`.
- **Gotcha del runner**: el builder de tests unitarios corre vitest con `isolate: false`; el
  `vi.mock` a nivel de módulo es flaky. Usar `vi.spyOn(instancia)` + `mockRestore`.
- **Exención objetiva**: los ficheros GENERADOS (cabecera `@aurora-catalyst-generated`) no se
  testean — se testean las plantillas `.eta` y los predicados TS que los producen. Un test sobre el
  fichero emitido lo sobreescribe el siguiente `catalyst generate`.
- **Calidad, no cobertura**: por cada test nuevo, romper a mano la lógica que cubre y comprobar que
  el test FALLA. Un test que pasa igual con la lógica rota es un hallazgo, no cobertura.

### D13: dos capas, y el límite entre ellas es el HANDLER

La exclusión del contrato público (D4, D5) y el rechazo en runtime no son alternativas: son las dos
capas de un mismo contrato, y cada una protege algo que la otra no puede.

| Capa               | Mecanismo                                                          | Protege                                                                          |
| ------------------ | ------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Tiempo de compilación | el tipo de payload interno de servicio (D5)                     | que el backend SIGA pudiendo escribir `status` atómicamente junto a otros campos |
| Runtime            | `readonly` en el `FieldSchema` generado → `sanitizeRecord` rechaza | que NINGÚN cliente pueda escribirlo, ni por REST ni por GraphQL                   |

**El límite es el handler**: lo que entra de fuera se rechaza; lo que el backend llama a través del
servicio pasa. Y esto no es una coincidencia afortunada, es la separación handler/servicio que ya
existía puesta a trabajar: `@ApplySchema` decora handlers y nunca servicios (medición 12), así que el
punto donde se aplica el rechazo coincide exactamente con la frontera "payload de cliente" frente a
"escritura del propio servidor". Sin esa separación previa habría que elegir entre bloquear también
las cascadas o no bloquear nada.

Corolario de diseño: la capa de compilación por sí sola NO es enforcement (mediciones 7-10) y la capa
de runtime por sí sola dejaría la API pública anunciando como escribible algo que siempre falla. Las
dos, o ninguna.

### D14: RECHAZAR, no descartar en silencio

Cuando la clave readonly llega en el payload, `sanitizeRecord` acumula un error y la petición muere
con `400`. La alternativa —borrar la clave del payload y seguir— se rechaza por coherencia de
transportes: GraphQL **ya** rechaza ese campo (no existe en el input type generado, así que enviarlo
es un error de validación de unknown field), de modo que descartar en silencio en REST dejaría REST
permisivo y GraphQL estricto. Es exactamente la incoherencia que este change existe para eliminar, y
la peor variante posible de ella: el cliente REST creería haber escrito el campo.

Segundo motivo: un descarte silencioso es indistinguible de un bug. Un `400` que nombra el campo le
dice al integrador QUÉ hizo mal y por qué, y eso es información que el descarte destruye.

Coste aceptado: el BREAKING en REST declarado en `proposal.md` — peticiones que hoy pasan en silencio
pasan a devolver `400`.

### D15: el punto de enforcement es `sanitizeRecord`, no un pipe ni un guard

La rama va en el loop por-campo de `sanitizeRecord` (aprox. líneas 45-113), junto al `continue` que
ya salta las claves ausentes, ANTES de `handler.validate` / `handler.sanitize`. El canal de error es
el `errorSink` existente: misma acumulación, misma `BadRequestException` en la raíz, misma forma
`{"message":["<field>: <reason>"],…}` — cero superficie nueva de error. La clase de fallo es del
CLIENTE, así que va por `errorSink` (400) y no por la vía `InternalServerErrorException` (500) que
`assertSchemaCoverage` reserva para la deriva de configuración del servidor.

Alternativas rechazadas:

- **`ValidationPipe` global con `whitelist` + `forbidNonWhitelisted`.** Es el mecanismo idiomático de
  NestJS, y sería el arreglo del hueco de mass assignment (medición 10), no de éste. Rechazado para
  este change por alcance y riesgo: hoy no hay ninguno (medición 7), así que activarlo afecta a
  TODOS los endpoints del backend a la vez. Además no resolvería GraphQL, que no pasa por pipes de la
  misma manera, ni cubriría las escrituras que entran por otros transportes futuros.
- **Guard o interceptor REST que inspeccione el body.** Sólo cubre REST, y duplica en la capa de
  transporte un conocimiento (qué campos son readonly) que ya vive declarado en el `FieldSchema`. Dos
  fuentes de verdad que derivan.
- **Validar en el handler generado.** Sería código emitido repetido en cada operación de escritura de
  cada agregado, y contradice el propio anti-patrón de `catalyst-field-schema`: no duplicar en el
  handler lo que el `FieldSchema` ya declara.
- **Marcar el campo `nullable: false` sin default para que la BD lo rechace.** No rechaza nada: la BD
  acepta el valor que el cliente manda; el problema no es la ausencia, es la presencia.

### D16: seguridad del camino de lectura y de las cascadas — VERIFICADA, no supuesta

Dos afirmaciones que sostienen todo el diseño, y ninguna se da por buena:

- **Lectura intacta** (medición 11): `sanitizeRecord` sólo lo alcanzan `sanitize.decorator.ts` (53,
  56) y su recursión; la lectura corre `formatRecordInPlace`, en otro fichero. La rama `readonly` no
  entra en `format-record.functions.ts`, así que un campo readonly se sigue leyendo y devolviendo en
  detalle, listado y en la entidad que devuelve una escritura. Enmascarar es lo que hacen
  `type: 'secret'` y `type: 'password'`; `readonly` es ortogonal.
- **Cascadas intactas** (medición 12): cero `@ApplySchema` en cualquier `*.service.ts`, y las
  cascadas llaman al servicio (evidencia:
  `production-planning-provision-production-order-header.handler.ts:71` →
  `this.updateByIdService.main({ id, status: targetStatus }, …)`). Los 7 sitios conocidos no cruzan
  el decorador y por tanto no cruzan el rechazo.

Consecuencia normativa: NADIE debe "hacerlo consistente" decorando un servicio con `@ApplySchema` o
`@Sanitize`. Eso convertiría cada cascada en un `400`. Queda escrito como requisito en
`readonly-property-semantics` precisamente para que un futuro refactor bienintencionado no lo rompa.

### D18: `readonly: true` sobre una propiedad `relationship` se FILTRA, no se mapea (post-hoc, hallazgo de revisión)

`relationship` es un `PROPERTY_TYPE` de primer nivel (`config.ts:442`) y es la forma canónica del
many-to-many. `DTO_TYPES` no tiene entrada `relationship`, así que `getReadonlyPayloadFieldType` →
`getDtoType` lanzaba `TypeError: DTO_TYPES[property.type] is not a function` en cuanto una property
`relationship` declaraba `readonly: true`. `getReadonlyProperties` no excluía las properties
`relationship`, así que `hasReadonlyProperties` se ponía a `true`, el fichero de tipos de payload se
emitía, y la llamada a la plantilla abortaba `catalyst generate back` con un stack trace opaco.

Decisión: filtrar las properties `relationship` de `getReadonlyProperties` (y por tanto de
`hasReadonlyProperties`, reescrito para derivar de la misma lista filtrada), en vez de mapearlas a un
tipo. Motivo: no hay caso de uso validado para un many-to-many readonly, y su forma de payload sería
`<singular>Ids: string[]` — la entry hermana de escritura por clave, no un escalar — que no encaja en
la intersección `Input & { <campo>?: <tipo> }` que este change define para escalares. Mapearla
ampliaría el contrato público (una forma de tipo nueva) sin caso de uso que la motive.

Alternativa rechazada: añadir `relationship: () => 'string[]'` a `DTO_TYPES` para que no lance. Se
descarta porque resolvería el crash pero seguiría emitiendo un campo `<rel>?: string[]` en el tipo
interno de payload sin que ningún servicio generado lo consuma — superficie sin caso de uso real,
exactamente el tipo de código que `catalyst-schema`'s YAGNI (`feedback_solution_mode_yagni`) prohíbe.

Consecuencia práctica: un agregado que declare `readonly: true` sobre una property `relationship`
(many-to-many) ve el flag IGNORADO a efectos del tipo de payload interno — el campo simplemente no
entra en la intersección ni dispara la emisión del fichero de tipos. El flag SIGUE aplicando en las
otras superficies que no pasan por `readonly-payload-types.ts` (formulario, `*.field-schema.ts`
cuando la property tiene una entry escalar propia), porque esas rutas usan `isReadonly` directamente,
no `getReadonlyProperties`.

Cubierto por tests en `packages/cli/test/generator/domain/readonly-payload-types.test.ts`
(`getReadonlyProperties` excluye la property `relationship`; `getReadonlyPayloadFields` no lanza y la
excluye de la intersección).

### D17: `core-back` es librería compartida — superficie pública, aditiva y versionada

`packages/core-back` es un workspace package publicado como `@aurorajs.dev/core-back` (partía de
`2.1.6` antes de este change; el bump a `2.2.0` que este mismo change ejecuta —decidido más abajo—
ya está reflejado en `packages/core-back/package.json`), y `sanitizeRecord` se exporta desde
`modules/type-handlers/index.ts`: lo que este change toca es superficie PÚBLICA, consumida más allá
de esta app.

- El cambio de **tipo** es aditivo y retrocompatible: `readonly?` es opcional y su ausencia es el
  comportamiento actual, así que ningún schema ya emitido deja de compilar.
- El cambio de **runtime** sí es un cambio de comportamiento, pero sólo para quien YA declare
  `readonly` en un schema propio — hoy nadie, porque el campo no existía. En la práctica es inerte
  hasta que un generador lo emite.
- Antes de tocar el tipo hay que inventariar consumidores y decidir el bump de versión (tarea
  explícita en `tasks.md`). No se asume "es sólo esta app".

Ninguna harness rule gobierna `packages/core-back/**` (los globs `byPath` cubren
`backend/src/@(api|app|aurora|bridges)/**` y `frontend/src/**`), así que la barra aquí es la del
Framework mode: superficie mínima, aditiva, con tests.

**Decisión de versión (hallazgo de revisión — la tarea 1.5.1 quedó marcada `[x]` sin bump
registrado, corregido aquí)**: bump a **`2.2.0`** (minor — tipo aditivo + comportamiento de runtime
NUEVO, ninguna de las dos rompe un consumidor existente porque `readonly` no existía antes).
Consumidores inventariados:

- **Dentro del repo**: `backend/package.json` usa `"@aurorajs.dev/core-back": "workspace:*"` — el
  link de workspace ve el bump de inmediato, sin acción adicional.
- **Plantilla de scaffold del CLI**: `packages/cli/src/templates/backend/application/package.json`
  fijaba `"@aurorajs.dev/core-back": "^2.0.0"` — el suelo NO cubre `2.2.0` bajo semver de forma
  segura para el caso que nos ocupa (un proyecto scaffoldeado con `^2.0.0` podría resolver `2.1.x`,
  que NO tiene `FieldSchemaScalar.readonly` ni la rama de `sanitizeRecord`, y el `FieldSchema`
  generado por un CLI ya actualizado usaría una clave que ese runtime no declara: `TS2353` al
  compilar, y ausencia total de la capa de rechazo en runtime). Subido a **`^2.2.0`**.
- **Fuera del repo**: no hay inventario posible de consumidores externos del paquete publicado desde
  este workspace — es exactamente el caso que esta decisión declara explícitamente en vez de asumir
  "sólo esta app" (tarea 1.5.1). El cambio de tipo es aditivo (no rompe a nadie en `^2.x`); el cambio
  de runtime es inerte para cualquiera que no declare `readonly` en su propio `FieldSchema` a mano.
- **NO se publica desde este change**: subir el suelo del scaffold a `^2.2.0` sólo es válido una vez
  `@aurorajs.dev/core-back@2.2.0` esté REALMENTE publicado en el registro. Publicar es un paso de
  release que corresponde al usuario (`pnpm release:cli`/publicación de `core-back`, fuera del
  alcance de este agente) — hasta que ocurra, un proyecto recién scaffoldeado con el suelo `^2.2.0`
  no podría instalar. Marcado como bloqueante explícito en `tasks.md` (1.5.1, 3.5.6).

## Risks / Trade-offs

- **BREAKING del contrato público de escritura de `production-order-header`** → El front regenerado
  deja de enviar los campos, y el único camino documentado para cambiar `status` es la acción
  `provision` (`BR-PROD-HEADER-008`) o las cascadas del backend. No se conocen consumidores externos
  del input. Se declara en `proposal.md` y en el PR.
- **Un regen puede pisar customizaciones** (precedente real: el regen masivo `50e71d81` pisó el
  masking SECRET de key-value, restaurado en `fd031284`) → Reconciliación dirigida por fichero
  (D11), `git diff` de control antes de commitear, y ningún `accept` sobre subárbol.
- **El predicado de "requerido" vive replicado en tres sitios** (`property-validators.ts`,
  `field-label.eta`, `enum-field.eta`) y puede volver a divergir → El requisito
  "Required-marker predicate mirrors the validator predicate" de `frontend-module-generator` lo
  fija como contrato, y los tests cubren los tres sitios. Unificarlos en un helper compartido es
  deuda conocida, fuera de alcance.
- **`readonly: true` + `nullable: false` sin `defaultValue` ni trigger sería un registro
  imposible de crear** (la BD rechazaría el insert sin la columna) → Es un error de schema de quien
  escribe el YAML, no del generador; se documenta en la skill `catalyst-schema` al describir el
  flag. Sin fail-fast: el generador no puede ver triggers ni procedures que rellenan la columna (el
  `code` de este mismo agregado lo pone un trigger).
- **El campo desaparece de la UI hasta que alguien escriba el badge** → La columna del listado sigue
  generándose, así que el valor es visible en la pantalla de listado desde el primer momento; el
  badge del detalle es código a mano posterior, declarado fuera de alcance.
- **BREAKING en REST no declarado por ningún tipo**: peticiones que hoy envían `status` o `code` en
  el body y pasan en silencio (mediciones 8 y 9) pasan a `400`. No lo detecta ningún compilador: es
  un cambio de comportamiento observable sólo en runtime → se declara en `proposal.md` y en el cuerpo
  del PR, y se cubre con verificación funcional explícita en `tasks.md` (petición REST con el campo
  ⇒ `400`).
- **El hueco de mass assignment sigue abierto** (medición 10: `sanitizeRecord` no hace whitelisting;
  una clave desconocida sobrevive) → declarado fuera de alcance, con recomendación de change propio.
  Riesgo consciente de no cerrarlo aquí: la protección que este change aporta es POR PROPIEDAD
  DECLARADA, no por payload; nadie debe leerla como "ya validamos el payload".
- **Cambio en una librería compartida** (`packages/core-back`, superficie pública) → aditivo en el
  tipo y con la rama de runtime inerte hasta que un schema declare el flag; aun así, inventario de
  consumidores y decisión de versión ANTES de tocar el tipo (D17, tarea en `tasks.md`).
- **Un refactor futuro que decore un servicio con `@ApplySchema`** rompería todas las cascadas con
  `400` → queda fijado como requisito en `readonly-property-semantics` y como decisión D16, no sólo
  como comentario en el código.
- **`.origin` sin reconciliar acumulándose** en el árbol → tarea de cierre explícita:
  `catalyst origin list` debe volver vacío antes del PR.
- **Drift del mirror del scaffold**: al tocar `backend/**`, `frontend/**` y `.claude/**` se dispara
  `cli-template-drift-check` → tarea explícita de `node scripts/packager/publish.mjs` y commit del
  mirror. Ojo: el check está deliberadamente acotado a
  `packages/cli/src/templates/{backend,frontend,monorepo}` y NO incluye
  `packages/cli/src/templates/codegen/`, que es fuente hand-written — las `.eta` que este change
  edita nunca cuentan como drift.

## Migration Plan

Orden obligado por las dependencias reales, no por comodidad:

0. **`core-back` primero, en TDD** (`packages/core-back`): `FieldSchemaScalar.readonly?`, el helper
   de mensaje y la rama de rechazo de `sanitizeRecord`, con los tests que prueban que la LECTURA y
   las llamadas a servicio no se ven afectadas. Va antes que el generador porque el generador va a
   emitir una clave que el tipo tiene que aceptar.
1. **Generador primero, en TDD** (`packages/cli`): frontend (filtros + validadores + partials) y
   backend (tipos de payload + firmas de servicio). `pnpm cli:test` verde, `pnpm cli:build` ok.
2. **YAML**: `status` → `readonly: true`. Validar contra el JSON schema con ajv.
3. **Regen backend** del módulo + `pnpm back:graphql:types` (el SDL cambió) + reconciliar `.origin`.
4. **Build backend**: los 5 `TS2353` esperados deben desaparecer solos al tipar los servicios con el
   tipo interno; revisar a mano los 2 sitios silenciosos.
5. **Regen frontend** del módulo + reconciliar `.origin` + retirar el `#region AI customizations`.
   Build del front (ojo: `tsc --noEmit` en el front compila 0 ficheros y da un verde falso; hay que
   pasar por `ng build`).
6. **Mirror del scaffold** (`node scripts/packager/publish.mjs`) y skills.
7. **Verificación funcional** de la pantalla que motivó el change.

**Rollback**: el change no toca la base de datos, así que no hay rollback de datos. Revertir es
`git revert` del commit: al volver el YAML a su estado anterior y regenerar, el generador repone el
formulario anterior. `git` es la red de seguridad; los `.origin` no son backups.

## Open Questions

Ninguna que afecte a los specs, al enfoque o al desglose de tareas. Quedan como follow-ups
declarados (no bloqueantes): la adopción del flag en los otros cuatro agregados, la máquina de
estados por valor de `status`, el badge de estado hand-written, y la descripción de `readonly` en
`aurora-json-schema` (`aurora-2.0.json`, otro repo).
