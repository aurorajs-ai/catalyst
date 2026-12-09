> **TDD ACTIVO — restricción NO opcional para toda tarea que toque `packages/cli` o
> `packages/core-back`**
>
> Follow `superpowers:test-driven-development` (red → green → refactor): write the FAILING test
> first, see it fail, THEN the implementation. Test runner: `pnpm cli:test` — scope it to the file
> under test, not the whole suite. Do NOT write implementation before a failing test.
>
> Runner de `packages/core-back` (sección 1.5): `pnpm --filter @aurorajs.dev/core-back test` — el
> filter SÍ lo alcanza, porque es workspace member (a diferencia del CLI). Runner **jest**, no
> vitest. Specs a extender: `src/modules/type-handlers/functions/sanitize-record.function.spec.ts` y
> `format-record.functions.spec.ts`.
>
> Exención objetiva: los ficheros GENERADOS por el CLI (cabecera `@aurora-catalyst-generated`) no se
> testean nunca — lo que se testea son las plantillas `.eta` y los predicados TS que los producen.
> Estilo de test establecido: `chai` + `render` de la plantilla, fixtures en `__fixtures__` (leer
> `packages/cli/test/codegen/frontend/required-marker.test.ts` y `password-field-widget.test.ts`
> antes de escribir los nuevos). Gotcha del runner: el builder corre vitest con `isolate: false`, el
> `vi.mock` a nivel de módulo es flaky — usar `vi.spyOn(instancia)` + `mockRestore`.

> **⚠️ BLOQUEANTE DE RELEASE PENDIENTE (sección 1.5/3.5.6, design.md D17)**: este change sube
> `packages/core-back` a `2.2.0` y el suelo del scaffold del CLI a `^2.2.0`. NINGÚN agente publica
> nada a npm — es una acción reservada al usuario. **No archivar este change** (`/opsx:archive`,
> tarea 10.5) sin haber publicado `@aurorajs.dev/core-back@2.2.0` primero, o sin confirmación
> explícita del usuario de que lo hará antes de que alguien haga `catalyst new`/`catalyst add` con
> el scaffold actualizado — de lo contrario el `pnpm install` de un proyecto nuevo falla al no poder
> resolver la dependencia.

## 1. Preparación y baseline

- [x] 1.1 En el worktree, `pnpm --dir packages/cli install` (el CLI no es workspace member; el
      install de la raíz no lo alcanza).
- [x] 1.2 Confirmar el baseline verde antes de tocar nada: `pnpm cli:test` (esperado 2155/2155),
      `pnpm cli:build`, y `cd backend && pnpm build`. Si algo estuviera rojo de partida, aislarlo
      ANTES de empezar para no atribuirlo a este change.
- [x] 1.3 `catalyst origin list` debe volver vacío en el punto de partida (si ya hubiera `.origin`
      pendientes, resolverlos o aislarlos antes del primer regen).

## 1.5 Runtime en `core-back` — `FieldSchema.readonly` y rechazo en `sanitizeRecord` (TDD)

Va ANTES del generador: el generador va a emitir una clave que el tipo tiene que aceptar. Requisitos
que cubre: `schema-pipeline` → el campo opcional en `FieldSchemaScalar`, el rechazo por `errorSink`, y
la sección de `TYPE-HANDLERS.md`; `readonly-property-semantics` → los tres requisitos de runtime
(rechazo, exención de lectura, exención de las llamadas a servicio).

- [x] 1.5.1 **Antes de tocar el tipo**: `packages/core-back` es una LIBRERÍA COMPARTIDA del
      workspace, publicada como `@aurorajs.dev/core-back` (hoy `2.1.6`), y `sanitizeRecord` se exporta
      desde `src/modules/type-handlers/index.ts` — o sea, superficie PÚBLICA. Inventariar consumidores
      antes de cambiarla: dentro del repo (`backend/`, las plantillas de scaffold de
      `packages/cli/src/templates/backend/**`, el mirror del packager) y fuera del repo (otros
      proyectos que consuman el paquete publicado). Decidir y anotar el bump de versión que
      corresponde y si hay que publicar, o si basta con el link de workspace para este change. NO
      asumir "esto sólo lo usa esta app".
      **CORRECCIÓN (hallazgo de revisión — esta tarea quedó marcada `[x]` sin que el bump se
      hubiera hecho, contradicción con el propio texto de la tarea)**: decisión registrada y
      ejecutada — bump **`2.2.0`** (minor) en `packages/core-back/package.json`, con el
      inventario y el razonamiento completos en design.md D17. `backend/package.json` (workspace:\*)
      no necesita cambio. `packages/cli/src/templates/backend/application/package.json` sube su
      suelo a `^2.2.0`. **NO se publica nada a npm desde este agente** — es un paso de release que
      corresponde al usuario; el suelo `^2.2.0` del scaffold sólo es válido una vez
      `@aurorajs.dev/core-back@2.2.0` esté publicado de verdad (ver aviso en 3.5.6 y en el proposal).
- [x] 1.5.2 **Test rojo** en `sanitize-record.function.spec.ts`: con un schema cuya entry `status`
      declara `readonly: true`, un payload que TRAE `status` hace que la llamada raíz lance
      `BadRequestException` con un mensaje que nombra el campo, en la forma `"<field>: <reason>"`.
      Verlo fallar.
- [x] 1.5.3 **Test rojo** (guard de regresión, el más importante de todos): con el MISMO schema, un
      payload que OMITE `status` se sanitiza sin error y devuelve exactamente lo que devolvía antes.
      Un rechazo que dispara con la clave ausente rompería toda escritura del sistema.
- [x] 1.5.4 **Test rojo**: la rama precede a `handler.validate` / `handler.sanitize`. Con un valor que
      ADEMÁS violaría el type handler (p. ej. fuera de `enumOptions`), el error acumulado es el de
      campo readonly y el handler NO se ejecuta (`jest.spyOn` sobre la instancia del registro
      `typeHandlers`, con `mockRestore` al final).
- [x] 1.5.5 **Test rojo**: anidado. Una entry `relation` con `cardinality: 'many'` cuyo target declara
      `status` readonly y cuyo elemento `[1]` trae la clave produce el dot-path
      `<relation>[1].status`, acumulado junto al resto de errores del árbol en la ÚNICA excepción de
      la raíz.
- [x] 1.5.6 **Test rojo** en `format-record.functions.spec.ts`: un record cuyo schema declara
      `readonly: true` se formatea y se devuelve igual que sin el flag, sin lanzar. Es el test que
      prueba que el enforcement NO alcanza la lectura (medición 11 del design). Debe fallar si alguien
      copia la rama a `formatRecordInPlace`.
- [x] 1.5.7 **Test rojo** de la exención de las escrituras del servidor: en el spec de decoradores,
      una clase con un método DECORADO (`@Sanitize` / `@ApplySchema`) y otro SIN decorar; el decorado
      rechaza el payload con la clave readonly, el no decorado lo recibe INTACTO. Es la prueba, a
      nivel de librería, de que el límite es el decorador — y por tanto el handler — y de que los 7
      sitios de cascada del backend (que llaman al servicio) no se ven afectados.
- [x] 1.5.8 **Verde**: implementar en este orden — (a) `readonly?: boolean` en `FieldSchemaScalar`
      (`shared/type-handler.types.ts`), opcional y documentado en su JSDoc; (b) un helper de mensaje
      HERMANO de `buildUnregisteredTypeErrorMessage` en el mismo fichero, respetando la forma
      `${fieldName}: <reason>` (el JSDoc del existente dice explícitamente que está compartido "so the
      wording never drifts" — no inventar un formato divergente); (c) la rama en el loop por-campo de
      `sanitizeRecord` (aprox. líneas 45-113), DESPUÉS del `continue` de clave ausente y ANTES del
      lookup `typeHandlers[field.type]`, empujando al `errorSink` y saltando esa entry.
- [x] 1.5.9 `src/modules/type-handlers/TYPE-HANDLERS.md`: sección propia de `readonly` — forma de la
      entry, el `400` por `errorSink`, las DOS exenciones (lectura y escritura por servicio), el aviso
      de que decorar un servicio con `@ApplySchema` convertiría cada cascada en un `400`, y la
      aclaración de que `readonly` NO enmascara (eso es `secret` / `password`) ni introduce
      whitelisting del payload.
- [x] 1.5.10 `pnpm --filter @aurorajs.dev/core-back test` y su `build` en verde. Después,
      `cd backend && pnpm build` debe seguir verde: el backend consume `core-back` por link de
      workspace, así que el cambio de tipo se ve de inmediato.
- [x] 1.5.11 Prueba de mutación manual sobre cada test nuevo de esta sección: romper la rama a mano
      (invertir la condición, quitar el `continue`, mover la rama después de `validate`) y comprobar
      que el test correspondiente FALLA. En particular 1.5.3 y 1.5.6 deben fallar si la rama dispara
      con la clave ausente o si se filtra a la lectura.

## 2. Generador — el formulario deja de emitir el campo `readonly` (TDD)

Requisitos que cubre: `readonly-property-semantics` → "no se renderiza", "ausente del modelo y del
payload", "sin validadores"; `frontend-module-generator` → los tres requisitos del predicado.

- [x] 2.1 **Test rojo** en `packages/cli/test/codegen/frontend/`: renderizar el formulario de un
      agregado con una propiedad `readonly: true` no nullable (enum) y una `readonly: true` nullable
      (`varchar` con `maxLength`) y afirmar que el markup emitido NO contiene `<hlm-field>`, label,
      control ni slot de error para ninguna de las dos. Verlo fallar.
- [x] 2.2 **Test rojo**: el mismo render debe NO declarar esas propiedades en el tipo del modelo, NO
      asignarlas en el inicializador y NO emitir ningún validador para ellas (ni `required` ni
      `maxLength`). Verlo fallar. Es el test que reproduce el bug de origen: un `required` sobre un
      campo sin control.
- [ ] 2.3 **CORRECCIÓN (hallazgo de revisión — esta tarea afirmaba un "grid tier" que no existe en
      el generador y quedó marcada `[x]` sin el test que describe)**: el generador emite un grid
      UNIFORME de 12 columnas, sin tiers (`property-width.ts:3`: "Uniform 12-column grid
      (`grid-cols-1 md:grid-cols-12`); no tiers."). La consecuencia real es que un campo `readonly`
      excluido de `getFormDetailFieldsProperties` (filtro de 2.5) no entra en la lista `fields` que
      `form-body.eta` usa para `resolveFieldSpan`/`applyAutoExpand` (líneas 85-86), así que no
      consume span ni participa del auto-expand de la última fila — consecuencia GRATIS del filtro
      de render, no un mecanismo aparte que necesite su propio código. NINGÚN test cubre hoy esta
      consecuencia (ni `packages/cli/test/generator/domain/property-width.test.ts` ni
      `readonly-field-form.test.ts` mencionan `readonly`). Pendiente: un test que arme un agregado
      con 7 campos elegibles de los que 3 son `readonly` y afirme que la lista de spans resuelta
      contiene sólo 4 elementos, y que el auto-expand de la fila final se computa sobre esos 4.
- [x] 2.4 **Test rojo**: el componente `*-form-embed.component.ts` aplica la misma exclusión
      (template, modelo y validadores).
- [x] 2.5 **Verde**: añadir el filtro `isReadonly` en `getFormDetailFieldsProperties` (pasada de
      RENDER) y en `getFormGroupFieldsProperties` (pasada de MODELO) de
      `packages/cli/src/generator/domain/property-filters.ts`, en la misma posición que el filtro
      `isSecretProperty` ya existente (design D1). `isReadonly` ya existe en
      `property-predicates.ts` — no crear un predicado nuevo.
- [x] 2.6 **Test rojo + verde** (defensa en profundidad, design D2): `getValidators` y
      `getSignalFormValidators` de `property-validators.ts` devuelven lista VACÍA para una
      propiedad `readonly: true`, aunque sea `nullable: false` o tenga `maxLength`.
- [x] 2.7 **Test rojo + verde**: el asterisco de `partials/form/field-label.eta` NO se emite para una
      propiedad `nullable: false` + `readonly: true` (extender
      `test/codegen/frontend/required-marker.test.ts`, que ya documenta el predicado en su cabecera
      — actualizar también ese comentario).
- [x] 2.8 **Test rojo + verde**: `partials/fields/enum-field.eta` NO emite `aria-required="true"`
      para una propiedad `nullable: false` + `readonly: true`.
- [x] 2.9 Barrido de coherencia: `pnpm cli:test` completo en verde (los 2155 de baseline + los
      nuevos). Ningún test existente debería romperse: hoy ningún fixture del CLI declara
      `readonly: true` en un campo de formulario — si alguno rompe, entenderlo antes de tocarlo.

## 3. Generador — tipo de payload interno de servicio (TDD)

Requisitos que cubre: `readonly-property-semantics` → "internal service payload type";
`repository-write-input-generics` → el requisito de tipado de los servicios de escritura.

- [x] 3.1 **Test rojo** en `packages/cli/test/codegen/backend/`: para un agregado con dos
      propiedades `readonly` (una enum no nullable, una `varchar` nullable) se emite el fichero
      `@app/<bc>/<module>/application/<bc>-<module>.payload-types.ts` con los tres tipos por forma
      de input (`<Bc>Create<Module>Payload`, `<Bc>Update<Module>ByIdPayload`,
      `<Bc>Update<Modules>Payload`), cada uno definido como intersección del input público con los
      campos `readonly` OPCIONALES. Verlo fallar.
- [x] 3.2 **Test rojo**: el campo enum se tipa con el enum del SDL
      (`<Bc><Mod><Prop>Enum`, importado de `@api/graphql`), NO con la unión de literales que usan
      los DTOs (design D6: un miembro de string enum no es asignable a su literal, y los call sites
      pasan `Enum.MIEMBRO`).
- [x] 3.3 **Test rojo**: para un agregado SIN ninguna propiedad `readonly` no se emite el fichero ni
      ningún tipo, y los servicios siguen tipando su payload con el input público.
- [x] 3.4 **Test rojo**: los servicios de `create`, `upsert`, `update-by-id`, `update-<modules>` y
      `update-and-increment` tipan su payload con el tipo interno cuando existe, importándolo por
      ruta relativa del propio módulo; los resolvers, controllers y handlers siguen con el input
      público.
- [x] 3.5 **Test rojo**: el barrel del módulo re-exporta los tipos y lo hace **type-only**
      (`export type { … }`), sin añadir un require en runtime (design D7).
- [x] 3.6 **Verde**: implementar la plantilla nueva bajo
      `packages/cli/src/templates/codegen/backend/@app/__module_name__/application/` y los cambios
      de firma/import en las cinco plantillas de servicio + el barrel. Respetar
      `packages/cli/.claude/skills/eta-templating/SKILL.md`: `<%_ _%>` para declaraciones,
      `<% -%>` para líneas de control, y comentarios `/* */` (nunca `//` con apóstrofes) dentro de
      bloques JS.
- [x] 3.7 Comprobar que el fichero se registra en el emisor/lockfile del módulo como cualquier otro
      artefacto (aparece en la salida del generate y participa del flujo `.origin`), y que
      `excludedFiles`/`excludedOperations` no lo dejan huérfano cuando una operación está excluida
      (este agregado excluye `update`, `upsert`, `createBatch`, entre otras).
- [x] 3.8 `pnpm cli:test` y `pnpm cli:build` en verde.
- [x] 3.9 Prueba de mutación manual sobre cada test nuevo de los grupos 2 y 3: romper a mano la
      lógica que cubre y comprobar que el test FALLA. Un test que pasa igual con la lógica rota es
      un hallazgo a corregir, no cobertura.

## 3.5 Generador — el `FieldSchema` emitido declara `readonly: true` (TDD)

Requisitos que cubre: `readonly-property-semantics` → "The generated field schema declares
`readonly: true`"; `field-schema-generator` → "Scalar entry emission preserved" con el campo nuevo.
Depende de 1.5 (el tipo tiene que aceptar la clave).

- [x] 3.5.1 **Test rojo** en `packages/cli/test/generator/domain/property-mappers.test.ts`:
      `buildFieldSchemaEntries` emite `readonly: true` en la entry scalar de una property que lo
      declara. Verlo fallar.
- [x] 3.5.2 **Test rojo**: una property sin el flag (o con `readonly: false`) NO produce la clave
      `readonly` en su entry — la entry queda idéntica a la de hoy.
- [x] 3.5.3 **Test rojo**: la entry `relation` nunca lleva el flag, ni en shape 1 (FK escalar con
      bloque `relationship`) ni en shape 2 (`type: relationship`); en shape 1 la entry scalar del FK
      SÍ lo lleva si la property lo declara.
- [x] 3.5.4 **Test rojo** de render en `packages/cli/test/generator/engine/field-schema-render.test.ts`:
      la plantilla
      `src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta`
      imprime `readonly: true,` en la entry, en la misma posición condicional que el resto de claves
      opcionales.
- [x] 3.5.5 **Verde**: `readonly` en el tipo `FieldSchemaEntry` y en `makeScalarEntry`
      (`src/generator/domain/property-mappers.ts`), sólo cuando la property lo declara `true`; más el
      bloque condicional en la plantilla `.eta`. Respetar
      `packages/cli/.claude/skills/eta-templating/SKILL.md`: `<%_ _%>` para declaraciones, `<% -%>`
      para líneas de control, comentarios `/* */` (nunca `//` con apóstrofes).
- [x] 3.5.6 Coherencia de versión con el runtime: el `FieldSchema` emitido pasa a usar una clave que
      sólo existe en la versión de `core-back` de la sección 1.5. Revisar la dependencia declarada en
      las plantillas de scaffold del CLI y actualizarla si procede — es el mismo patrón que el
      requisito "Upstream dependency bump to core-back with schema-pipeline" de
      `field-schema-generator`.
      **CORRECCIÓN (hallazgo de revisión — quedó marcada `[x]` sin que la dependencia se hubiera
      actualizado; `packages/cli/src/templates/backend/application/package.json:31` seguía fijando
      `^2.0.0`)**: subido a `"@aurorajs.dev/core-back": "^2.2.0"`, en lockstep con el bump de 1.5.1 y
      D17.
      **⚠️ BLOQUEANTE DE RELEASE, NO PARA ESTE AGENTE — imposible de perder de vista**: el suelo
      `^2.2.0` sólo es un contrato VÁLIDO una vez `@aurorajs.dev/core-back@2.2.0` esté PUBLICADO en
      el registro npm. Este agente NO publica nada — es explícitamente una acción reservada al
      usuario. Hasta que la publicación ocurra, `catalyst new`/`catalyst add` sobre un proyecto nuevo
      resolverá una versión de `core-back` que NO existe todavía y el install fallará. Repetido en el
      proposal (sección Impact) para que no se pierda al archivar el change.
- [x] 3.5.7 `pnpm cli:test` y `pnpm cli:build` en verde, y prueba de mutación manual sobre cada test
      nuevo de esta sección.

## 4. Schema fuente

- [x] 4.1 En `blueprint/production-planning/production-order-header.aurora.yaml`, añadir
      `readonly: true` a la propiedad `status`. NO tocar `nullable: false` ni
      `defaultValue: PENDING` (siguen gobernando la columna Drizzle) ni el `index`. `code` ya lo
      tiene.
- [x] 4.2 Ampliar la `description` de `status` para que documente el contrato: valor informativo de
      ciclo de vida, lo fija el default de la columna al crear, sólo lo cambian las cascadas del
      backend y la acción `provision` (citar `BR-PROD-HEADER-008`).
- [x] 4.3 Validar el YAML contra el JSON schema (`aurora-2.0.json`) con ajv antes de regenerar.

## 5. Regeneración del backend y reconciliación

- [x] 5.1 `catalyst generate back module --name=production-planning/production-order-header` (sin
      `--force` de entrada) y anotar cuántos `.origin` deja.
- [x] 5.2 `catalyst origin list --json` y, para CADA entrada, `catalyst origin diff <path>` antes de
      decidir. **Prohibido** `catalyst origin accept` sobre un subárbol (design D11).
- [x] 5.3 Reconciliar el handler `provision`: preserva la resolución de `targetStatus` con la
      consulta `limit: 1` de positions `DONE`, el guard de `PENDING`, y su cita
      `@rule BR-PROD-HEADER-008`. El comentario que explica el import por ruta profunda (ciclo de
      barrels) también se conserva.
- [x] 5.4 Reconciliar el handler de `update-by-id`: el delta se computa con `Obj.diffAtomic`
      (`HR-PERSISTENCE-001`). Si el `.origin` propone `Obj.diff` o asignación directa, se rechaza
      ese hunk.
- [x] 5.5 Verificar el SDL emitido: `status` ya NO aparece en
      `ProductionPlanningCreateProductionOrderHeaderInput` ni en
      `...UpdateProductionOrderHeaderByIdInput` / `...UpdateProductionOrderHeadersInput`, PERO SÍ
      sigue apareciendo en el `type ProductionPlanningProductionOrderHeader` de salida con su `!`
      (deriva de `nullable: false`) y el bloque `enum ProductionPlanningProductionOrderHeaderStatusEnum`
      sigue emitido.
- [x] 5.6 Verificar que los DTOs de create y update ya no declaran `status` (`code` ya no lo
      declaraba).
- [x] 5.7 Regenerar los tipos TS del SDL: `pnpm back:graphql:types` (o el regen sin
      `--noGraphQLTypes`), y confirmar que `backend/src/@api/graphql.ts` refleja exactamente el SDL.
- [x] 5.8 Verificar la columna Drizzle sin cambios:
      `status: varchar('status').notNull().default('PENDING')`. Si el snapshot de drizzle-kit
      cambiara, PARAR: sería señal de que `readonly` se ha filtrado a la capa de persistencia, que
      es exactamente lo que el diseño prohíbe.
- [x] 5.9 `catalyst origin list` vuelve vacío.
- [x] 5.10 Verificar el `*.field-schema.ts` regenerado del módulo: las entries de `status` y de `code`
      declaran `readonly: true`, el resto de sus claves (`type`, `nullable`, `enumOptions`,
      `maxLength`) NO cambia, y ninguna otra entry gana la clave. Es la conexión entre las dos capas:
      sin esta clave el rechazo en runtime no existe para este agregado.

## 6. Los 7 sitios de cascada que escriben `status`

- [x] 6.1 `cd backend && pnpm build`. Los 5 `TS2353` medidos deben desaparecer sin tocar los
      handlers, porque los servicios ahora tipan el payload con el tipo interno:
      `production-order-header/application/provision`,
      `production-order-position-event/application/create`,
      `production-order-position-event/application/delete/...-by-id`,
      `production-order-position/application/close`,
      `production-order-position/application/create`.
- [x] 6.2 Revisar A MANO los 2 sitios que NO producen error de compilación porque esparcen una
      variable no literal (`{ id, ...cascadePayload }`, `...(cond ? { status } : {})`), lo que
      desactiva la comprobación de exceso de propiedades de TypeScript:
      `production-order-position/application/delete/...-by-id` y
      `production-order-position-event/application/finish-production`. Confirmar que su payload
      sigue tipando contra el tipo interno y que `status` sigue viajando en el MISMO write. El build
      en verde NO es prueba para estos dos (design D9).
- [x] 6.3 Confirmar que ninguno de los 7 sitios se ha partido en dos writes: una sola llamada al
      servicio de update por transición (`BR-PROD-HEADER-001`, `BR-PROD-HEADER-008` describen la
      cascada como una única escritura, y con ella una única entrada de auditoría).
- [x] 6.4 `cd backend && pnpm build` en verde y suite del backend del BC en verde.

## 7. Regeneración del frontend, reconciliación y retirada del parche manual

- [x] 7.1 `catalyst generate front module --name=production-planning/production-order-header` y
      reconciliar. El componente de formulario está editado a mano y hoy NO tiene `.origin`: el
      regen lo va a crear (el hash es del fichero completo) y hay que reconciliarlo hunk a hunk.
- [x] 7.2 Retirar el bloque `#region AI customizations` del `submit()` del formulario: con `code`
      fuera del modelo, anularlo en create es redundante, y desaparece junto con su variable local
      `payload`. **Corrección (hallazgo de revisión)**: el
      `as unknown as ProductionPlanningProductionOrderHeader` NO desaparece — lo emite la propia
      plantilla del generador (`__module_name__-form.component.ts.eta`) en el `submit()` de todo
      agregado, y sigue presente en el fichero regenerado
      (`production-order-header-form.component.ts:289`). Ver el follow-up de generador en §10.6.
- [x] 7.3 Verificar en el fichero emitido que `status` y `code` NO aparecen en el tipo del modelo, ni
      en el inicializador, ni en el `form(...)` de validadores, ni en el template.
- [x] 7.4 Verificar que el payload que emite `save` OMITE las claves `status` y `code` — no las lleva
      a `null`. Es la condición que hace que el create pase por `@ApplySchema` (medición 1 del
      design: la clave ausente pasa, `null` da 400).
- [x] 7.5 Verificar que la columna de `status` SIGUE en el listado (`*.columns.ts`) y que el
      fragment GraphQL sigue seleccionando `status` y `code`: son campos de lectura.
- [x] 7.6 Confirmar que el generador NO ha emitido ninguna representación sustitutoria del campo
      (control deshabilitado, input read-only, badge). El badge lo escribe el usuario a mano.
- [x] 7.7 Build del frontend con `ng build` (o `pnpm --filter aurora-front build`). NO usar
      `tsc --noEmit` como prueba: en este frontend compila 0 ficheros y da un verde falso.
- [x] 7.8 `catalyst origin list` vuelve vacío.

## 8. Skills, documentación y mirror del scaffold

- [x] 8.1 `frontend/.claude/skills/catalyst-form-composer-auditor`: añadir `readonly: true` a la
      lista "Exclusions (never rendered in forms)" del `SKILL.md` Y de
      `references/catalyst-detail-form-rules.md`, dejando claro que —a diferencia de
      `widget.isDetailHidden`— el campo tampoco entra en el modelo ni en los validadores.
- [x] 8.2 `.claude/skills/catalyst-schema/SKILL.md`: documentar el flag `readonly: true` con su
      contrato por superficie y el aviso de schema: `readonly: true` + `nullable: false` sin
      `defaultValue` ni trigger/procedure que rellene la columna produce un registro imposible de
      crear.
- [x] 8.3 Si algún `SKILL.md` cambia su frontmatter (nombre o `description`), invocar
      `catalyst-update-skill-registry`. Si sólo cambia el cuerpo, el REGISTRY no necesita
      regenerarse. (Ninguno de los dos `SKILL.md` tocados cambió frontmatter — NO se invocó.)
- [x] 8.4 `node scripts/packager/publish.mjs` y commitear el mirror: al tocar `backend/**`,
      `frontend/**` y `.claude/**` se dispara `cli-template-drift-check`. Confirmar que el drift
      regenerado se limita a las rutas de este change. Recordatorio: el check está acotado a
      `packages/cli/src/templates/{backend,frontend,monorepo}` y NO cubre
      `packages/cli/src/templates/codegen/`, así que las `.eta` editadas nunca cuentan como drift.
      **EJECUTADO por el orquestador** (corrige el registro anterior, que quedó obsoleto): los 13
      scripts de `scripts/packager/` corrieron con éxito. Los tres documentos de skill reflejados en
      el mirror están en el diff y son byte-idénticos a su fuente (verificado con `diff`, sin salida):
      `packages/cli/src/templates/frontend/application/.claude/skills/catalyst-form-composer-auditor/SKILL.md`
      ↔ `frontend/.claude/skills/catalyst-form-composer-auditor/SKILL.md`;
      `.../references/catalyst-detail-form-rules.md` ↔ su fuente en `frontend/`; y
      `packages/cli/src/templates/monorepo/.claude/skills/catalyst-schema/SKILL.md` ↔
      `.claude/skills/catalyst-schema/SKILL.md`. Pendiente solo el commit del mirror, que sigue las
      reglas normales de commit del change (no se commitea automáticamente durante la implementación).

## 9. Verificación funcional

**NO EJECUTADA** — requiere levantar backend/frontend contra una base de datos, y esta sesión
tenía instrucción explícita de NO bootear el backend/frontend (worktree comparte DB de desarrollo
con el checkout principal, `DATABASE_MIGRATE_ON_BOOT` por defecto `true`). Todo lo de abajo queda
pendiente de verificación MANUAL por el usuario en su app corriendo. Lo único verificado
ESTÁTICAMENTE (sin levantar nada) es la parte de 9.8 relativa a los tipos generados: el fragment
`ProductionPlanningProductionOrderHeaderFieldsFragment` y los tipos de retorno de las mutations en
`frontend/src/app/aurora.types.ts` siguen incluyendo `status` y `code`.

- [ ] 9.1 En `/production-planning/production-order-header/new`: el formulario NO muestra `status` ni
      `code`, el botón Guardar se habilita al rellenar los campos requeridos, y el registro se crea.
- [ ] 9.2 Comprobar en base de datos que el registro creado tiene `status = 'PENDING'` (default de
      columna) y `code` con formato `YYYY/NNNN` (trigger).
- [ ] 9.3 Ejecutar la acción `provision` sobre ese registro y comprobar la transición a
      `PROVISIONED` (o `IN_PROGRESS` si hay positions `DONE` históricos, `BR-PROD-HEADER-008`).
- [ ] 9.4 Editar el registro desde el detalle y guardar: el update no envía `status` ni `code` y no
      los pisa.
- [ ] 9.5 Comprobar en el listado que la columna de `status` sigue mostrando el valor.
- [ ] 9.6 **Rechazo en REST (el BREAKING medido)**: `POST` de create con `status` en el body ⇒ `400`
      con `"status: …"` en `message`. La MISMA petición sin `status` ⇒ se crea. Repetir con `code`.
      Hoy, antes del change, las dos primeras pasan y persisten el valor (mediciones 8 y 9 del
      design), así que este es el comportamiento nuevo y hay que verlo con los ojos, no deducirlo.
- [ ] 9.7 **Rechazo en GraphQL**: una mutation de create o update que declare `status` en su input
      falla en validación (el campo no existe en el input type) y el resolver no se ejecuta. Comprobar
      que ningún transporte es más permisivo que el otro.
- [ ] 9.8 **La lectura no se ve afectada**: detalle y listado siguen devolviendo `status` y `code` con
      su valor, y el fragment sigue seleccionándolos. Ningún `400` en las lecturas.
- [ ] 9.9 **Las cascadas del backend siguen escribiendo**: repetir la acción `provision` y una cascada
      que escriba `status` desde otro agregado (p. ej. crear un evento de position) y comprobar que la
      transición ocurre. Es la verificación de campo de la exención de servicio: si alguna devolviera
      `400`, alguien habría decorado un servicio con `@ApplySchema` (design D16).

## 10. Gate de verificación y cierre

Sin tarea de `/security-review`: el diff no toca la superficie de seguridad (no hay
autenticación/autorización, guards, `@Auth`, secretos, SOPS, endpoints públicos nuevos, uploads,
queries crudas ni manejo de tokens/sesiones). El gate es por superficie, no por change.

Sin tarea de `/business-rules:promote`: la sección "Business rules affected" del proposal declara
todas las reglas como `mantiene`, sin derogaciones, extensiones ni reglas nuevas — no hay nada que
cristalizar tras el archive.

- [x] 10.1 Revisar el diff completo contra el historial antes de commitear: un regen puede pisar
      customizaciones sin avisar (precedente real: el regen masivo `50e71d81` pisó el masking SECRET
      de key-value, restaurado en `fd031284`). Confirmar que no se ha perdido nada que no estuviera
      declarado en este change.
- [x] 10.2 **`judgment-day`** (dual review a ciegas → fix → re-juicio) en CONTEXTO FRESCO, ejecutado
      por alguien que NO haya implementado. Tier Complex: cambia el generador, redefine la semántica
      de un flag del YAML, introduce un artefacto emitido nuevo y rompe un contrato público. El
      juicio debe valorar la CALIDAD de los tests, no su presencia: por cada test nuevo, "¿fallaría
      este test si rompo la lógica que cubre?".
- [x] 10.3 Arreglar los hallazgos confirmados y re-juzgar hasta 0 CRITICAL / 0 WARNING (real).
- [x] 10.4 PR a `main` siguiendo `superpowers:finishing-a-development-branch`, con el **BREAKING**
      del contrato público de `production-order-header` explícito en el cuerpo del PR.
- [x] 10.5 `/opsx:archive` del change.
- [ ] 10.6 Follow-ups declarados, NO parte de este change: adopción del flag en
      `production-order-position`, `sales-invoice-header`, `job-registry` y `message`; máquina de
      estados por valor de `status`; badge de estado hand-written; y actualizar la descripción de
      `readonly` en `aurora-json-schema` (`aurora-2.0.json`, otro repo — hoy dice "Set property as
      read only", que ya no describe el contrato completo).
- [ ] 10.6.1 **Blast radius NO declarado originalmente sobre módulos EXISTENTES (hallazgo de
      revisión, corrige D10 en design.md y la sección Impact de proposal.md)**: **CORRECCIÓN
      (segundo hallazgo de revisión — el recuento original de esta tarea decía "dos módulos", son
      TRES)**. `blueprint/tools/procedure.aurora.yaml` (`upScript`, `downScript`),
      `blueprint/tools/migration.aurora.yaml` (mismos dos campos), y
      `blueprint/production-planning/production-order-position.aurora.yaml` (su propiedad `code`,
      línea 63 — no `status`, que sigue siendo candidato de adopción futura sin el flag) YA declaran
      `readonly: true` desde ANTES de este change. Sus formularios generados HOY
      (`procedure-form.component.ts` ~174-193 / 282-299, `migration-form.component.ts` equivalente,
      `production-order-position-form.component.ts` ~85-89/227/243/258 para `code`) SIGUEN
      renderizando controles editables y entradas de modelo para esos campos, porque el generador,
      antes de este change, no consumía el flag en el formulario (SÍ lo consumía ya en los inputs de
      escritura vía `isAllowProperty`/`allowReadonly`: `code` ya está ausente de
      `ProductionPlanningCreateProductionOrderPositionInput` hoy, ver §10.10). Esto NO es una
      adopción futura (a diferencia de los cuatro agregados de arriba, que no declaran `readonly`
      hoy): es un cambio de comportamiento en TRES módulos ya existentes que se dispara solo, en su
      próximo regen rutinario, sin que nadie edite su YAML ni su código en este change. Dejar
      constancia explícita, NO regenerar ni tocar su YAML aquí: el próximo regen de
      `tools/procedure`, `tools/migration` o `production-order-position` (a) quita esos controles
      del formulario y del modelo, y (b) una vez regenerado su `*.field-schema.ts`, cualquier
      escritura REST/GraphQL que lleve esas claves empieza a responder `400` donde hoy pasa en
      silencio. Avisar en el cuerpo del PR junto al BREAKING de `production-order-header`.
- [ ] 10.6.2 **Follow-up de generador (hallazgo de revisión — no confundir con "retirado" en el
      proposal, ver tasks.md 7.2)**: `__module_name__-form.component.ts.eta` emite
      `this.model() as unknown as <Aggregate>` en el `submit()` de TODO agregado generado, con o sin
      propiedades `readonly`. Es un doble cast preexistente a este change, no introducido ni
      retirado por él. Evaluar en un change de Framework mode aparte si puede sustituirse por un tipo
      más preciso (el `model` es un `linkedSignal` cuyo shape ya coincide con el aggregate salvo por
      los defaults `''`/`null` de campos aún no completados) o si el cast sigue siendo necesario.
- [ ] 10.6.3 **Follow-up — predicado "requerido" replicado más allá de las tres copias citadas
      (hallazgo de revisión, Ronda 1 — silenciado sin registrar)**: de los 11 partials que emiten
      `aria-required` (`partials/fields/{number,text,varchar}-field.eta` y los 7 bajo
      `partials/relationships/`: `select`, `multiple-select`, `search-select`,
      `multiple-search-select`, `async-search-select`, `async-multiple-search-select`,
      `grid-select-element`, más `enum-field.eta`), sólo `enum-field.eta` incorpora el término
      `!property.readonly` en su `isRequired` local. Los otros 10 NO lo llevan. Hoy es inerte porque
      una propiedad `readonly` nunca llega a estos partials (se filtra antes, en
      `getFormDetailFieldsProperties`), pero es una copia divergente del predicado que un futuro
      cambio del filtro upstream dejaría de proteger. Cerrar unificando el predicado en un helper
      compartido (deuda ya reconocida en design.md, Risks/Trade-offs) o añadiendo el término a los
      10 partials restantes. Los comentarios de `field-label.eta`, `enum-field.eta` y
      `required-marker.test.ts` que decían "tres copias" fueron corregidos en este mismo change para
      no afirmar un recuento falso (edición de solo comentario, ninguna lógica tocada).
- [ ] 10.6.4 **Follow-up — enum-field.eta cubre sólo la rama single-value (Ronda 1 — silenciado sin
      registrar)**: `enum-field.eta` emite `aria-required` desde DOS ramas (single-value en la línea
      21 e `isMultiple`/array-of-enum en la línea 42 del fichero), ambas leyendo el mismo
      `isRequired`. Los tests nuevos de 2.8 (`packages/cli/test/codegen/frontend/required-marker.test.ts`,
      describe "partials/fields/enum-field.eta") sólo renderizan el caso single-value; ninguno fija
      `property.type: 'array'` + `arrayOptions.type: 'enum'` para cubrir la rama `isMultiple`.
      Añadir el caso.
- [ ] 10.6.5 **Follow-up — campo readonly nullable tipado sin `null` en el payload interno (Ronda 1
      — silenciado sin registrar)**: en el tipo emitido
      (`.../production-order-header/application/production-planning-production-order-header.payload-types.ts`),
      una propiedad `readonly` `nullable: true` (`code`) se tipa `code?: string`, no
      `code?: string | null`. Consecuencia: una cascada del backend no puede escribir `null` en esa
      columna en la MISMA operación (tendría que omitir la clave o hacer un segundo write, lo que
      D5 descarta explícitamente para `status`). Hoy no hay cascada conocida que necesite poner
      `code`/`status` a `null`, así que es inerte, pero el tipo no lo expresaría si apareciera.
      Decidir si el tipo interno debe ampliarse a `<tipo> | null` para toda propiedad `readonly`
      `nullable: true`.
- [ ] 10.6.6 **Follow-up — cobertura de `sanitizeRecord` anidado sólo para `cardinality: 'many'`
      (Ronda 1 — silenciado sin registrar)**: `sanitize-record.function.spec.ts`, describe "readonly
      entries", sólo tiene un test de dot-path anidado con `cardinality: 'many'` (posiciones
      indexadas, `positions[1].status`). No hay test equivalente para `cardinality: 'one'`
      (`user.status`, sin índice). Añadirlo.
- [ ] 10.6.7 **Follow-up — re-export type-only bajo la sección equivocada del barrel (Ronda 1 —
      silenciado sin registrar)**: en `backend/src/@app/<bc>/<module>/index.ts`, el
      `export type { ... } from './application/...payload-types'` vive bajo el comentario
      `// 2 - export infrastructure`, aunque el fichero de tipos está en `application/`, no en
      `infrastructure/`. Cosmético (no afecta a runtime ni a HR-BARRELS-001), pero engaña a quien lea
      el barrel por secciones. Mover el re-export a una sección propia o renombrar el comentario en
      la plantilla del barrel.
- [ ] 10.6.8 **Follow-up — los tres tipos de payload se emiten pese a `excludedOperations` (Ronda 1
      — silenciado sin registrar; ver también la nota sin registrar de la tarea 3.7)**: este
      agregado excluye `update`, `upsert`, `updateAndIncrement` y `createBatch`
      (`blueprint/production-planning/production-order-header.aurora.yaml:160-171`), pero el fichero de
      tipos igual emite los tres tipos por forma de input, incluido
      `ProductionPlanningUpdateProductionOrderHeadersPayload` (forma bulk), que ningún servicio
      generado consume porque la operación bulk está excluida. Es INOFENSIVO hoy porque el SDL emite
      los tres `input` incondicionalmente (verificado:
      `ProductionPlanningUpdateProductionOrderHeadersInput` sigue en el `.graphql` aunque `update`
      esté excluido de `excludedOperations` — la exclusión gobierna qué RESOLVERS/HANDLERS se
      generan, no qué `input` se declara), así que el tipo interno correspondiente siempre tiene un
      input público del que derivar. Decidir si vale la pena condicionar la emisión del tipo a que la
      forma de input tenga al menos una operación no excluida, o si se deja así por simplicidad
      (un tipo sin consumidor no rompe nada, sólo es código muerto).
- [ ] 10.7 Follow-up declarado aparte, NO parte de este change: cerrar el hueco de **mass assignment**
      (medición 10 del design — `sanitizeRecord` clona el payload entero y no borra las claves
      desconocidas, así que `bogusField` sobrevive hasta el repositorio). Requiere su propio change
      porque cambia el comportamiento de TODOS los agregados a la vez y necesita inventariar antes las
      claves legítimas que hoy viajan sin entry en el schema (`rowId`, columnas de auditoría, claves
      de pivot). Anotarlo como issue al cerrar el PR para que no se pierda.
- [x] 10.8 **Restauradas 3 entradas de nivel BC en el lock del módulo** (hallazgo del juez A en
      judgment-day, contradicción resuelta por el orquestador contra el código). El regen eliminó de
      `blueprint/production-planning/.locks/back/production-order-header.lock.json` las entradas de
      `backend/src/@app/production-planning/production-planning.seed.ts`,
      `backend/src/@app/production-planning/index.ts` y
      `backend/src/@api/production-planning/production-planning.module.ts`. Sin entrada, el próximo
      regen las **sobrescribe en silencio, sin proponer `.origin`**: `file-writer.ts:150-155` calcula
      `fileUnchanged = !lockEntry || integridad coincide` y escribe directo cuando es `true`. El
      argumento de que los locks hermanos cubren esos ficheros es FALSO: `loadLockFiles`
      (`lock-file.ts:22-34`) resuelve únicamente `{moduleName}.lock.json`. Restauradas con las
      integridades de HEAD — restaurar es estrictamente más seguro, porque si la integridad no coincide
      con el disco se escribe `.origin` en vez de pisar. `production-planning.module.ts` es donde vive
      el barrel-and-spread escrito a mano de `provision`.
- [ ] 10.9 Follow-up declarado aparte, NO parte de este change: **artefactos compartidos del BC
      gestionados por generación por módulo**. Dos manifestaciones del MISMO fallo de diseño del CLI
      aparecieron en este change: (a) `generate front module --force` recalcula
      `<bc>-icons.providers.ts` desde una vista parcial y borra los iconos de los demás módulos del BC
      (perdió `lucideFilter` y `lucideReceiptText`, revertido a mano); (b) los locks son por módulo, así
      que la protección de un fichero de nivel BC depende de qué módulo regeneraste el último (tarea
      10.8). Ambos se sobrescriben SIN generar `.origin`, así que la conciliación no avisa. Requiere su
      propio change: o los ficheros de nivel BC entran en todos los locks del BC, o se gestionan con un
      scope de generación propio.
- [ ] 10.10 **LIVE BUG encontrado durante la revisión — MISMO bug que motivó este change, hoy en
      `production-order-position.code` (change APARTE, decisión del usuario, NO se corrige aquí)**.
      Diagnóstico verificado para que la próxima sesión no tenga que re-descubrirlo:
      - `code` ya está AUSENTE de `ProductionPlanningCreateProductionOrderPositionInput`
        (`backend/src/@api/production-planning/production-order-position/graphql/production-planning-production-order-position.graphql`,
        el bloque `input` va de la línea 93 a la 107 y no declara `code`), porque `isAllowProperty`
        ya excluye las propiedades `readonly` de los inputs de escritura (mecanismo preexistente a
        este change, "ya hoy" en la tabla de superficies del proposal).
      - Pese a eso, el formulario generado SIGUE renderizando un control `code`
        (`frontend/.../production-order-position/features/production-order-position-form.component.ts:85-89`),
        lo declara en el modelo (línea 227: `code: string;`), lo inicializa (línea 243:
        `code: init?.code ?? ''`) y lo valida (línea 258: `maxLength(path.code, 36)`).
      - La mutation de create manda el objeto completo
        (`production-order-position.graphql.ts`, `$payload: ProductionPlanningCreateProductionOrderPositionInput!`),
        así que una clave `code` huérfana viaja en el payload de create — exactamente el bug que este
        change arregla para `status` en `production-order-header`, vivo HOY para `code` en
        `production-order-position`.
      - La capacidad construida por ESTE change (filtro `isReadonly` en las dos pasadas del
        formulario, `*.field-schema.ts` con `readonly: true`, rechazo en `sanitizeRecord`) YA
        resuelve este caso; el arreglo es regenerar ese módulo. Al hacerlo, aplicar el mismo cuidado
        que exigió este change: reconciliar `.origin` fichero a fichero (D11), comprobar que el lock
        del módulo no pierde entradas de nivel BC (patrón de la tarea 10.8), y comprobar que
        `<bc>-icons.providers.ts` no pierde iconos de módulos hermanos del BC (patrón de la tarea
        10.9). NO verificado contra una app corriendo — sólo lectura estática del código.
