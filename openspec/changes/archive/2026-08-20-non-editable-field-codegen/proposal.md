## Why

En `/production-planning/production-order-header/new` **no se puede crear un registro**: el botón
Guardar nunca se habilita. El commit `6a39ccfb` quitó a mano el control `<hlm-select>` de `status`
(y el de `code`) directamente del componente de formulario **generado**, sin tocar el YAML. Se
llevó el control, pero dejó todo lo demás:

```
production-order-header-form.component.ts   (@aurora-catalyst-generated)
  ├─ status: string | null;            ← tipo del modelo        ✔ presente
  ├─ status: init?.status ?? null,     ← init del modelo        ✔ presente (arranca null)
  ├─ required(path.status);            ← validador              ✔ presente  ← HUÉRFANO
  └─ (ningún control en el template)                            ✘ ausente
```

El `required` sobre un campo que ningún control puede rellenar deja el formulario `invalid()` para
siempre, y `production-order-header-detail.component.ts` condiciona el submit a
`form.signalForm().invalid()`. Pantalla muerta.

La causa raíz no es el validador: es una **violación del principio schema-first**. La intención
("este campo no se edita en el formulario") se expresó editando un fichero generado en lugar de
declararla en `blueprint/production-planning/production-order-header.aurora.yaml`. El siguiente
`catalyst generate` repondría el control y volvería a pelearse con la edición manual.

Y el dominio pide exactamente eso, declarativamente: `status` es un campo de **ciclo de vida
informativo**. No es un campo de formulario; se muestra como etiqueta/badge (código custom escrito
a mano, que el codegen NO debe generar). Al crear toma el default de la columna Postgres
(`PENDING`); cambia sólo desde el backend o por una **acción de API explícita**
(`production-planning/production-order-header/provision`, que ya existe: PENDING →
PROVISIONED/IN_PROGRESS). `code` en el mismo agregado es el mismo concepto: ya lleva
`readonly: true`, lo genera un trigger de base de datos con formato `YYYY/NNNN` y no debe ser
modificable.

Es un patrón muy común (objetos con un estado que gobierna qué acciones se permiten), y **ningún
agregado del repo lo tiene resuelto**: la misma forma sin resolver está en
`production-order-position.status` y `sales-invoice-header.status`. Hoy el generador no sabe emitir
"nada" para un campo así: `readonly: true` sólo excluye el campo de los inputs GraphQL de escritura
y de los DTOs, y no dice nada del formulario.

## What Changes

**Un flag, un significado.** `readonly: true` en el YAML de Aurora se redefine como: *el cliente
no instancia ni modifica este campo, y el generador no emite nada para él en el formulario*.

Y con **enforcement en runtime**, no sólo en tipos: si el campo llega en un payload de escritura de
un cliente, la petición se **rechaza**. Está MEDIDO que excluir el campo de los DTOs y de los inputs
GraphQL no impide la escritura por REST — no existe ningún `ValidationPipe` global en `backend/src`
(ni `useGlobalPipes`, ni `APP_PIPE`, ni `whitelist`/`forbidNonWhitelisted`), y el DTO de create
generado no lleva un solo decorador de `class-validator`: sólo `@ApiProperty`, que es metadato de
Swagger. Medido sobre el handler real: `handler.main({ ...validFields, status: 'DONE' }, meta)` dejó
`{ …, "status": "DONE" }` en el repositorio. El punto de enforcement es por tanto el `FieldSchema`,
que es la única declaración que el backend lee en CADA escritura.

Superficie por superficie:

| Superficie                                        | Comportamiento                                                     | ¿Nuevo?   |
| ------------------------------------------------- | ------------------------------------------------------------------ | --------- |
| Formulario frontend — render                      | el campo NO se renderiza                                           | **SÍ**    |
| Formulario frontend — modelo                      | NO entra en el `linkedSignal` del modelo ni en el payload emitido   | **SÍ**    |
| Formulario frontend — validadores                 | NINGÚN validador (ni `required`, ni `maxLength`, ninguno)           | **SÍ**    |
| Columna del listado frontend                      | sin cambios: se sigue generando (el campo es informativo)           | no        |
| Input GraphQL **create** + DTO create             | excluido                                                            | ya hoy    |
| Inputs GraphQL **update** (ById + Many) + DTOs    | excluido                                                            | ya hoy    |
| Tipo GraphQL de **salida**                        | sin cambios: el `!` lo deriva `nullable`                            | no        |
| Columna Drizzle                                   | sin cambios: `nullable` gobierna `.notNull()` / `.default()`        | no        |
| **Tipo de payload interno de servicio (nuevo)**   | input público **&** los campos readonly como OPCIONALES             | **SÍ**    |
| **Entry del `*.field-schema.ts` (nuevo)**         | gana `readonly: true`; el resto de la entry, sin cambios            | **SÍ**    |
| **Runtime de escritura (`sanitizeRecord`) (nuevo)** | el campo PRESENTE en el payload se **RECHAZA** con `400`          | **SÍ**    |
| Runtime de lectura (`formatRecordInPlace`)        | sin cambios: el campo se lee y se devuelve siempre                  | no        |
| Escritura interna del backend vía servicio        | sin cambios: no pasa por decorador, sigue escribiendo el campo      | no        |

- **Generador (`packages/cli`)**: el predicado `isReadonly` pasa a filtrar en las dos pasadas del
  formulario — la de RENDER (`getFormDetailFieldsProperties`) y la de MODELO
  (`getFormGroupFieldsProperties`), exactamente como ya hace `isSecretProperty`. Al salir del
  modelo, el campo pierde de golpe tipo, default y validadores (los tres derivan de la misma lista
  `emittedFields`). El predicado de "campo requerido" de los tres sitios que lo replican
  (`property-validators.ts`, `partials/form/field-label.eta`, `partials/fields/enum-field.eta`)
  incorpora la exclusión para no quedar desincronizado.

- **Nuevo tipo de payload interno de servicio**, emitido por módulo cuando el agregado declara al
  menos una propiedad `readonly`. Reconcilia la exclusión del contrato público con la necesidad del
  backend de escribir `status`:

  ```ts
  export type ProductionPlanningUpdateProductionOrderHeaderByIdPayload =
    ProductionPlanningUpdateProductionOrderHeaderByIdInput & {
      status?: ProductionPlanningProductionOrderHeaderStatusEnum;
      code?: string;
    };
  ```

  Los **servicios** generados de create/update/upsert tipan su payload con este tipo interno.
  Resolvers y controllers siguen recibiendo el input público (asignable al tipo interno, que es más
  ancho). Así los 7 sitios de cascada del backend siguen escribiendo `status` **atómicamente junto
  al resto de campos**, en un solo write y una sola entrada de auditoría.

- **Runtime (`packages/core-back`) — la segunda capa del contrato**: `FieldSchemaScalar` gana un
  campo opcional `readonly?: boolean` (aditivo: su ausencia = comportamiento actual), y el loop
  por-campo de `sanitizeRecord` gana una rama que, cuando `field.readonly` es `true` **y** la clave
  está PRESENTE en el payload, acumula un error en el `errorSink` que ya usan los type handlers y
  **salta** `handler.validate` / `handler.sanitize` de esa entry. El error surge en la única
  `BadRequestException` (400) que el pipeline ya lanza en la raíz, con la forma
  `{"message":["<field>: <reason>"],…}`, y el mensaje lo compone un helper hermano de
  `buildUnregisteredTypeErrorMessage` en `shared/type-handler.types.ts`, para que el wording no
  derive. **Se rechaza, no se descarta en silencio**: GraphQL ya rechaza el campo (no existe en el
  input type), y descartarlo en REST dejaría REST permisivo y GraphQL estricto — la incoherencia
  exacta que este change elimina.

- **Generador — el `FieldSchema` emitido declara el flag**: la plantilla
  `codegen/backend/@app/__module_name__/domain/…field-schema.ts.eta` y el mapper
  `buildFieldSchemaEntries`/`makeScalarEntry` (`src/generator/domain/property-mappers.ts`) emiten
  `readonly: true` en la entry scalar de la property que lo declara, y sólo entonces. Las entries
  `relation` nunca lo llevan.

- **YAML**: `status` de `blueprint/production-planning/production-order-header.aurora.yaml` pasa a
  `readonly: true`. `code` ya lo tenía.

- **Regeneración** back + front de ese módulo y reconciliación de sus `.origin`, incluida la
  retirada del parche manual: el bloque `#region AI customizations` (y su variable local `payload`,
  que forzaba `code: null` en el create) queda redundante — con `code` fuera del modelo no hace
  falta anularlo a mano — y desaparece. **Corrección (hallazgo de revisión)**: el
  `as unknown as ProductionPlanningProductionOrderHeader` del `submit()` NO desaparece con el parche:
  lo emite la propia plantilla del generador
  (`__module_name__-form.component.ts.eta`) en el `submit()` de TODO agregado, con o sin propiedades
  `readonly`, y sigue presente en el fichero regenerado
  (`production-order-header-form.component.ts:289`). Retirarlo es un follow-up de generador, no algo
  que este change haga (ver `tasks.md` §10.6).

- **BREAKING** (API pública, sólo este agregado): `status` desaparece de
  `ProductionPlanningCreateProductionOrderHeaderInput` y de
  `ProductionPlanningUpdateProductionOrderHeaderByIdInput` / `...UpdateProductionOrderHeadersInput`.
  Un cliente externo que hoy envíe `status` en create/update recibirá un error de validación
  GraphQL. Se acepta a cambio de un contrato público robusto y coherente: `status` sólo se cambia
  por la acción `provision` o por las cascadas del backend. `code` ya estaba excluido.

- **BREAKING (segundo, en REST — es el que cambia comportamiento REAL medido)**: enviar `status` (o
  `code`) en el body de un create/update REST hoy **funciona y persiste el valor** en silencio, pese
  a estar excluido del DTO — porque el DTO no tiene efecto en runtime. Tras este change la misma
  petición devuelve **`400 BadRequest`** con `"<campo>: …"` en `message`. Afecta a `code` también,
  aunque `code` ya estuviera fuera de los inputs: su exclusión nunca fue efectiva en REST. Es el
  cambio deliberado — el contrato pasa de "mentira silenciosa" a "rechazo explícito" — y va en el
  cuerpo del PR.

**Hallazgo colateral, EXPLÍCITAMENTE fuera de alcance — `sanitizeRecord` no es un whitelist.**
Medido: `packages/core-back/src/modules/type-handlers/functions/sanitize-record.function.ts:43` hace
`const result = { ...payload }`, un clon superficial del payload ENTERO; el loop
`for (const field of schema)` sólo MUTA claves que ya están `in result` y nunca borra las
desconocidas. Verificado end-to-end: `handler.main({ ...validFields, bogusField: 'x' }, meta)` dejó
`{ …, "bogusField": "x" }` en el repositorio, sin excepción. Es decir: hoy no hay whitelisting en
NINGUNO de los dos transportes, y una clave ausente del DTO y del `FieldSchema` sobrevive intacta —
un hueco de **mass assignment** que este change NO cierra. Este change sólo gobierna las
propiedades DECLARADAS como `readonly`. Recomendación: abordarlo en un change aparte (whitelisting
del payload contra el schema en `sanitizeRecord`, con inventario previo de las claves legítimas que
hoy viajan sin entry — `rowId`, columnas de auditoría, claves de pivot), porque cambia el
comportamiento de TODOS los agregados a la vez y merece su propia evaluación de riesgo. Ampliar
este change para cubrirlo sería salirse de su carril.

Fuera de este change (decidido): los otros cuatro agregados con la misma forma
(`production-order-position`, `sales-invoice-header`, `job-registry`, `message`) conservan su YAML
intacto y adoptan la capacidad más tarde; la **máquina de estados** (qué acciones permite cada valor
de `status`) se desarrollará como código custom en otro change; y el **badge de estado** lo escribe
el usuario a mano — el generador no debe emitirlo.

## Capabilities

### New Capabilities

- `readonly-property-semantics`: el contrato transversal del flag `readonly: true` del YAML de
  Aurora — qué emite y qué NO emite el generador en cada superficie (formulario: render, modelo,
  validadores; listado; inputs y DTOs de escritura; tipo de salida; columna Drizzle), la regla de
  que el formulario debe **omitir la clave** en el payload (mandar `null` es rechazado por
  `@ApplySchema`), y el tipo de payload interno de servicio que permite al backend seguir
  escribiendo el campo. Hermano estructural de `secret-property-type`, que hace lo mismo para un
  TIPO en lugar de para un flag.

### Modified Capabilities

- `frontend-module-generator`: tres requisitos declaran hoy el predicado de "campo requerido" como
  `property.nullable === false && property.type !== 'boolean'` — "Visual required marker on labels",
  "ARIA semantics for required form controls" y "Required-marker predicate mirrors the validator
  predicate". El predicado gana el término `&& !property.readonly`, para que el marcador visual, el
  `aria-required` y el validador sigan en lockstep (que es literalmente lo que exige el tercero de
  esos requisitos).
- `schema-pipeline`: el requisito "FieldSchema with discriminated scalar and relation variants" pasa
  a declarar `readonly?: boolean` como campo opcional de `FieldSchemaScalar` (aditivo: su ausencia es
  el comportamiento actual, así que todo schema ya emitido sigue siendo válido). Se añade además un
  requisito nuevo a la misma capability: la rama de RECHAZO de `sanitizeRecord` cuando la entry
  declara `readonly: true` y la clave está presente en el payload, por el `errorSink` existente y con
  el `400` de la raíz. La capability se elige porque es la que ya posee el tipo `FieldSchema` y las
  dos funciones del pipeline (`sanitizeRecord` / `formatRecordInPlace`) en `packages/core-back`; no
  se crea una capability nueva para no partir en dos el contrato del pipeline.
- `field-schema-generator`: el requisito "Scalar entry emission preserved" enumera los campos
  canónicos que el generador emite en cada entry scalar (`name`, `type`, `nullable`, `maxLength`,
  `enumOptions`, `decimals`, `rules`). Gana `readonly`, emitido sólo cuando la property lo declara
  `true`, y nunca en una entry `relation`.
- `repository-write-input-generics`: el requisito "Generated write services are typed by their
  corresponding Create or Update input" fija que cada servicio de escritura tipa su payload con el
  input GraphQL correspondiente. Para un agregado con propiedades `readonly` pasa a tiparlo con el
  tipo de payload interno derivado de ese input; para un agregado sin propiedades `readonly` no
  cambia nada (no se emite tipo interno alguno).

## Business rules affected

- `BR-PROD-HEADER-001` (Cascada de IN_PROGRESS al crear el primer evento) — **mantiene**. Escribe
  `header.status` desde el backend; este change garantiza que siga pudiendo hacerlo en el MISMO
  write que el resto de campos, vía el tipo de payload interno. Es la razón de existir de ese tipo:
  partir la actualización atómica en dos writes (dos entradas de auditoría) se descartó
  explícitamente.
- `BR-PROD-HEADER-008` (Provision con `targetStatus` parametrizado) — **mantiene**. Es la acción de
  API explícita que el dominio reserva para cambiar `status`, y el único camino por el que el front
  puede provocar el cambio. Su handler es uno de los 7 sitios de cascada cubiertos por el tipo
  interno.
- `BR-PROD-HEADER-002`, `-003`, `-004`, `-005`, `-006`, `-007` — **mantienen**. Las cinco cascadas
  restantes sobre `production-order-header.status` y `production-order-position.status` operan por
  los mismos servicios de update; ninguna cambia de semántica.

Ninguna contradicción detectada: ninguna regla afirma que `status` sea editable desde el
formulario; todas describen escrituras desde el backend, que es exactamente lo que este change
preserva. La máquina de estados (qué acciones permite cada valor) queda fuera de alcance, así que
no se derogan ni se extienden reglas.

### Nuevas

Ninguna. Es un change de codegen: redefine qué emite el generador para un flag del YAML, no un
invariante del dominio.

## Harness rules applicable

- `HR-CODEGEN-001` (blocking) — **COMPLY**. Se edita y reconcilia el código
  `@aurora-catalyst-generated` del módulo (`.origin` hace el three-way merge). No se crea ningún
  módulo ni fichero paralelo, y el arreglo de fondo va al generador, no al fichero emitido.
- `HR-MODES-001` (informational) — **COMPLY**, y es la razón de que este change exista en modo
  **Framework**: el bug reaparecería en cada agregado con un campo de ciclo de vida, así que el fix
  va al codegen y al YAML, no como parche defensivo en el fichero generado. El caso 2 de su matriz
  es literalmente éste.
- `HR-BARRELS-001` (informational) — **COMPLY**. El nuevo fichero de tipos de payload se re-exporta
  desde el barrel del módulo (`@app/<bc>/<module>`), de modo que un consumidor cross-módulo lo
  importe por barrel. La re-exportación es **type-only** (`export type { … }`) para no añadir un
  require en runtime al grafo del barrel.
- `HR-BARRELS-002` (blocking) — **COMPLY**. No se toca `@bridges/`.
- `HR-PERSISTENCE-001` (blocking) — **COMPLY**, y es un riesgo explícito de la reconciliación: el
  handler de update ya computa su delta con `Obj.diffAtomic`; el `.origin` del regen no puede
  revertirlo a `Obj.diff` ni a asignación directa.
- `HR-FLOWS-001` (blocking) — **COMPLY**. `provision` es un `additionalApis` del agregado, no un
  protocol flow hand-written; su estructura no cambia.
- `HR-ACL-001` (blocking) — **COMPLY**. El tipo de payload interno es una **intersección** sobre el
  tipo canónico de `@api/graphql`, no una interface local alcanzada por `as unknown as`.
  **Corrección (hallazgo de revisión)**: el `as unknown as ProductionPlanningProductionOrderHeader`
  del `submit()` del formulario NO desaparece con este change — lo emite la propia plantilla del
  generador en el `submit()` de todo agregado, con o sin propiedades `readonly`, y sigue presente
  tras la regeneración. (La regla gobierna `backend/src/@app/**` y `@bridges/**`; ese cast es de
  frontend y preexistente al change, así que queda fuera del alcance de esta regla — no aplica, ni
  para cumplirla ni para violarla.)
- `HR-MODULES-001`, `HR-MODGRAPH-001`, `HR-PORTS-001` — no gobiernan: no se crea ni modifica ningún
  `*.module.ts` ni nada bajo `@aurora/`.
- `packages/core-back/**` — **ninguna regla activa lo gobierna**: los globs `byPath` del catálogo
  cubren `backend/src/@(api|app|aurora|bridges)/**` y `frontend/src/**`, no los paquetes del
  workspace. El cambio en `core-back` se rige por su propia barra de calidad de librería
  compartida (superficie pública aditiva, retrocompatible, con tests), no por una HR.

Ninguna regla `blocking` es VIOLADA — no hay halt.

## Impact

- **Generador (`packages/cli`)** — el núcleo del change:
  - `src/generator/domain/property-filters.ts`: `getFormDetailFieldsProperties` (pasada de RENDER) y
    `getFormGroupFieldsProperties` (pasada de MODELO) filtran `isReadonly`.
  - `src/generator/domain/property-validators.ts`: `getValidators` y `getSignalFormValidators`
    excluyen las propiedades `readonly`.
  - `src/templates/codegen/partials/form/field-label.eta` y
    `src/templates/codegen/partials/fields/enum-field.eta`: el predicado del asterisco y del
    `aria-required` incorpora el término `readonly`.
  - Nueva plantilla de tipos de payload de servicio bajo
    `src/templates/codegen/backend/@app/__module_name__/`, más el import y la firma en las
    plantillas de servicio de `create`, `upsert`, `update-by-id`, `update-<modules>` y
    `update-and-increment`, y una línea de re-export type-only en el barrel del módulo.
  - Tests: `packages/cli/test/codegen/frontend/` (formulario) y
    `packages/cli/test/codegen/backend/` (tipo de payload). TDD obligatorio.
- **Schema fuente**: `blueprint/production-planning/production-order-header.aurora.yaml` (`status` →
  `readonly: true`).
- **Backend regenerado**: `@app/production-planning/production-order-header/**` (servicios de create
  y update, nuevo fichero de tipos, barrel) y `@api/production-planning/production-order-header/**`
  (SDL, DTOs). El SDL cambia, así que `backend/src/@api/graphql.ts` se regenera vía
  `pnpm back:graphql:types` (es generado desde el SDL por `GraphQLDefinitionsFactory`: no existe la
  opción de tener el campo en el tipo TS y no en el SDL — de ahí el tipo interno).
- **Backend a verificar sin regenerar**: los 7 sitios que escriben `status` en cascada. Cinco
  fallarían con `TS2353` (excess property) al quitar `status` del input: los handlers `provision`,
  `production-order-position-event/create`, `production-order-position-event/delete-by-id`,
  `production-order-position/close` y `production-order-position/create`. Los otros dos NO fallan
  porque esparcen una variable no literal (`{ id, ...cascadePayload }`,
  `...(cond ? { status } : {})`), lo que desactiva la comprobación de exceso de propiedades de
  TypeScript: `production-order-position/delete-by-id` y
  `production-order-position-event/finish-production`. **El tipo interno tiene que cubrir los 7,
  incluidos los 2 silenciosos.**
- **Frontend regenerado**: `domains/admin/apps/production-planning/production-order-header/**`
  (formulario y form-embed). Se retira el `#region AI customizations`. La columna de `status` del
  listado se mantiene.
- **Base de datos**: sin cambios. `status: varchar('status').notNull().default('PENDING')` ya
  resuelve la creación sin clave: `nullable` sigue gobernando la columna, `readonly` no la toca.
- **Reconciliación `.origin`**: el componente de formulario está editado a mano y hoy NO tiene
  `.origin`. El regen lo generará (el hash es del fichero completo) y hay que reconciliarlo a mano;
  lo mismo para el handler `provision`, que lleva lógica de negocio hand-written.
- **Skills y mirror del scaffold**: la lista de exclusiones de
  `frontend/.claude/skills/catalyst-form-composer-auditor` (SKILL.md + `references/`) y el contrato
  del formulario que documenta `.claude/skills/catalyst-schema` quedan desactualizados. Al tocar
  `backend/**`, `frontend/**` y `.claude/**` se dispara `cli-template-drift-check`, así que hay que
  regenerar el mirror con `node scripts/packager/publish.mjs`.
- **Fuera del repo (follow-up)**: la descripción de `readonly` en `aurora-json-schema`
  (`aurora-2.0.json`) dice "Set property as read only", que ya no describe el contrato completo.
  Change aparte en ese repo.
- **`packages/core-back` (librería compartida del workspace, publicada como
  `@aurorajs.dev/core-back`, subida a `2.2.0` en este change — antes `2.1.6`)** — sí cambia, y es
  superficie PÚBLICA: `shared/type-handler.types.ts` (`FieldSchemaScalar.readonly?`, el helper de
  mensaje) y `functions/sanitize-record.function.ts` (la rama de rechazo). `sanitizeRecord` se
  exporta desde `modules/type-handlers/index.ts`, así que el cambio es visible para cualquier
  consumidor. El cambio de tipo es ADITIVO y retrocompatible (campo opcional); el de runtime es un
  cambio de COMPORTAMIENTO para quien ya declare `readonly` en un schema propio. NO cambia ningún
  type handler, ni `formatRecordInPlace`, ni la superficie de los tres decoradores.
  `packages/cli/src/templates/backend/application/package.json` sube su suelo declarado de
  `^2.0.0` a `^2.2.0` (decisión completa en design.md D17, tasks.md 1.5.1/3.5.6).

  **⚠️ ACCIÓN DE RELEASE PENDIENTE DEL USUARIO, NO DE ESTE CHANGE**: subir el suelo del scaffold a
  `^2.2.0` sólo es un contrato VÁLIDO una vez `@aurorajs.dev/core-back@2.2.0` esté REALMENTE
  publicado en el registro npm. Publicar es un paso de release deliberadamente fuera del alcance de
  este agente. Hasta que el usuario publique esa versión, un proyecto recién scaffoldeado con
  `catalyst new`/`catalyst add` no podrá resolver la dependencia declarada y el `pnpm install`
  fallará. **No cerrar/archivar este change sin haber publicado `core-back@2.2.0` primero, o sin que
  el usuario confirme explícitamente que lo hará antes del siguiente scaffold.**
- **Blast radius NO declarado originalmente (hallazgo de revisión, corregido en design.md D10)**:
  TRES agregados existentes — no dos — YA declaran `readonly: true` sobre alguna propiedad desde
  ANTES de este change: `blueprint/tools/procedure.aurora.yaml` (`upScript`, `downScript`),
  `blueprint/tools/migration.aurora.yaml` (mismos dos campos, ambos desde `677c9ede2`/`d8faecd4c`), y
  `blueprint/production-planning/production-order-position.aurora.yaml` (su propiedad `code`, línea 63
  — no `status`, que sigue siendo candidato de adopción futura sin el flag). Los tres tienen
  formularios generados que HOY renderizan controles editables para esos campos (el generador, antes
  de este change, no consumía el flag en el formulario). A diferencia de los cuatro agregados de
  "sin impacto" de abajo — que no declaran el flag sobre ningún campo y por tanto no cambian —, el
  PRÓXIMO regen rutinario de `tools/procedure`, `tools/migration` o `production-order-position` SÍ
  cambia de salida: quita esos controles del formulario y del modelo (D1/D2), y una vez regenerado su
  `*.field-schema.ts` con la clave `readonly: true`, cualquier escritura REST/GraphQL que lleve esas
  claves empieza a responder `400` donde hoy pasa en silencio (D14/D15). NO son parte de este change
  (no se regeneran aquí, ver tasks.md §10.6.1): es un aviso explícito para quien regenere cualquiera
  de los tres módulos después.
- **Sin impacto**: los 16 type handlers y `formatRecordInPlace` (la lectura no se toca), los siete
  sitios de cascada del backend (llaman al SERVICIO, que no lleva decorador: verificado, cero
  `@ApplySchema` en cualquier `backend/src/**/*.service.ts`), los cuatro agregados CANDIDATOS A
  ADOPCIÓN FUTURA de la misma forma de lifecycle sobre su campo `status`
  (`production-order-position`, `sales-invoice-header`, `job-registry`, `message`), y la máquina de
  estados. **Corrección (hallazgo de revisión)**: `production-order-position` YA declara
  `readonly: true` hoy — no sobre `status` (que sí sigue siendo candidato de adopción futura sin el
  flag), sino sobre su propiedad `code`
  (`blueprint/production-planning/production-order-position.aurora.yaml:63`), uno de los TRES agregados
  con blast radius no declarado del bullet de arriba (`tasks.md` §10.6.1).
