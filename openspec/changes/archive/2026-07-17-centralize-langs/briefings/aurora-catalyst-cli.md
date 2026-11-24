# Briefing: codegen de campos i18n de datos (`aurora-catalyst-cli`)

> Este documento es un **contrato autosuficiente**. Quien lo abra para arrancar un change
> en `aurora-catalyst-cli` NO tiene acceso a la conversación de origen (repo
> `aurora-catalyst`, change `centralize-langs`). Toda la información necesaria para
> diseñar e implementar está aquí o en las rutas literales que se citan.

## 1. Objetivo

Hoy, `catalyst generate` **no genera ninguna infraestructura de traducción de datos**.
Un desarrollador que necesita campos traducibles (nombre de un país en varios idiomas,
etiqueta de un grupo de campos personalizados, etc.) tiene dos únicas opciones: escribirlo
a mano por completo (ver §3) o no traducirlo. Este change debe hacer que el CLI **derive**
la infraestructura i18n de datos a partir de una declaración mínima en el YAML, en dos
estrategias:

- **`embedded`**: columnas jsonb en la misma tabla del aggregate (para 1-2 campos
  traducibles, bajo volumen).
- **`table`**: tabla companion `<agregado>_i18n` (para aggregates con muchos campos
  traducibles o volumen alto — el catálogo `country` es el caso piloto).

El desarrollador declara **solo los campos de negocio traducibles**; el CLI deriva
**todas** las columnas técnicas (mapas jsonb, columnas de búsqueda, o la tabla companion
completa con sus claves e índices). Nada de esto se declara a mano.

## 2. Dependencia externa: propiedad `i18nStrategy` en `aurora-json-schema`

Este change depende de una propiedad NUEVA a nivel de aggregate, `i18nStrategy:
embedded | table` (default `embedded`), que NO existe todavía en
`aurora-2.0.json`. El briefing hermano `aurora-json-schema.md` (mismo directorio de
origen: `openspec/changes/centralize-langs/briefings/`) especifica esa propiedad. La
propiedad `isI18n` (booleana, por campo) **ya existe** en `aurora-2.0.json` línea 156-159:

```json
"isI18n": {
  "type": "boolean",
  "description": "Set property as i18n, this property will be used to translate the entity in the translation table"
}
```

## 3. Estado real verificado en este repo (`aurora-catalyst-cli`) — punto de partida

No es "no hay nada": hay una capa de infraestructura sobre `Property.isI18n` que fue
**heredada** del CLI legacy (`aurora-cli`, Sequelize) al migrar a Drizzle, pero que hoy es
**código muerto** desde el punto de vista de la generación de la tabla companion. Verificado
con grep sobre `src/generator/`:

- `src/generator/domain/property-predicates.ts:34-35` — `isI18n(p)`.
- `src/generator/domain/property-filters.ts` — `getI18nProperties`, `getNotI18nProperties`,
  `hasI18nProperties`, `crudFilter` (excluye `id`/`rowId`/`<module>Id` cuando son i18n),
  `getI18nSearchableProperties`, `hasIndexI18nProperties`.
- `src/generator/domain/property-mappers.ts:413-436` — `isAllowProperty` trata `isI18n`
  como un caso especial (excluye `id`/`rowId`/`<module>Id`/timestamps del payload);
  `addI18nPropertySignature` añade el sufijo `I18n`/`i18n-` a nombres de fichero.
- `src/generator/handlers/handler-utils.ts:85,105` — `isI18n: hasI18nProperties(...)` se
  inyecta como dato de plantilla; `moduleNameSuffix: property.isI18n ? 'I18n' : ''`.
- `src/generator/engine/template-engine.ts:61` — helper `i18n: () => (data.isI18n ? 'I18n' : '')`.
- `src/templates/codegen/partials/i18n.eta` — partial de una línea que solo aporta el
  sufijo `I18n`.

Ninguna de estas piezas **emite** la tabla companion ni columnas jsonb. Y hay un test que
lo confirma explícitamente como decisión **intencional y verificada**:
`test/codegen/backend/i18n-dead-branches-removed.test.ts` — su comentario de cabecera dice
literalmente: *"the aggregate-i18n dead branches are GONE (tasks.md §10.3, design D7 —
decision locked: NOT ported to Drizzle)"* y verifica que NINGÚN template Drizzle emite
referencias a `<Aggregate>I18nModel`, `I18nRepository`, `AddI18nConstraintService`,
`repositoryI18n` o `ByIdI18nService`. Consistente con el hallazgo en el change archivado
`openspec/changes/archive/2026-05-22-adopt-snake-case-db-naming/tasks.md:5`: *"NO existe
template `*-i18n.model.ts.eta`... La rama `it.gen.indexesManager({ isI18n: true })` está
dormant en el codegen actual"*.

**Conclusión para este change**: no es un "port" mecánico del legacy — es una
**implementación nueva sobre Drizzle** que puede reutilizar los predicados/filtros
`Property.isI18n` ya presentes (son correctos y siguen sirviendo para filtrar qué
propiedades son de negocio traducible), pero debe **construir desde cero** la emisión de
columnas jsonb (embedded) y de la tabla companion + su repositorio Drizzle + su wiring en
el delete handler (table). El test `i18n-dead-branches-removed.test.ts` tendrá que
actualizarse o acotarse: ya no es cierto que "ninguna referencia i18n se emite" — ahora sí,
deliberadamente, cuando `i18nStrategy` lo pide.

## 4. Referencia legacy: el `aurora-cli` (Sequelize) SÍ generaba la tabla companion

El repo legacy `aurora-cli` (`/Users/carlos/Projects/aurora/aurora-cli`, hermano de este)
conserva el template que el CLI actual perdió:

- `src/templates/codegen/backend/i18n-@app/__module_name__/infrastructure/sequelize/__bounded_context_name__-sequelize-__module_name__-i18n.model.ts.eta`
  — genera la clase `<Aggregate>I18nModel` iterando `it.schema.aggregateProperties`
  filtradas por `prop.isI18n`, con `@Table({ modelName: '<Bc><Mod>I18n', freezeTableName: true, timestamps: false, indexes: [...] })`.
- Salida real de referencia (proyecto generado, no template):
  `src/templates/backend/packages/common/src/@app/common/country/infrastructure/sequelize/common-sequelize-country-i18n.model.ts`
  — la tabla `CommonCountryI18n` con `id`, `rowId`, `countryId` (FK a `CommonCountryModel`),
  `langId` (FK a `CommonLangModel`), `name`, `slug`, 3 columnas de área administrativa,
  timestamps.
- La derivación de "qué propiedades van a la tabla companion" usa
  `it.filters.getI18nProperties(it.schema.aggregateProperties)` — el mismo predicado que
  ya vive en el CLI actual (§3).

**Gotcha verificado en este ejemplo — revisar antes de copiar el patrón de FK**: en el
YAML legacy (ver §7), la relación `langId → CommonLang` declara `avoidConstraint: true`,
pero la relación `countryId → CommonCountry` **no** la declara. El modelo Sequelize
generado (`common-sequelize-country-i18n.model.ts` líneas 169-180) emite para `countryId`
un FK **con constraint de BD real**: `onDelete: 'CASCADE'`. Esto es inconsistente con la
decisión de este briefing (§6 — cascada **aplicativa**, sin `ON DELETE CASCADE` de BD, para
que el delete handler generado controle el orden de borrado explícitamente). No copiar ese
`onDelete: 'CASCADE'` del ejemplo legacy: la tabla companion nueva sobre Drizzle debe
declarar la FK del padre **sin** constraint de BD, igual que hoy se hace con `langId`.

## 5. Contrato YAML (declaración del desarrollador)

```yaml
# A nivel de aggregate (nueva propiedad, ver aurora-json-schema.md):
i18nStrategy: embedded   # default; también: table

aggregateProperties:
  - name: label
    isI18n: true          # ya existe en aurora-2.0.json
    type: varchar
    maxLength: 128
    description: |
      Human-readable, translatable label...
```

El desarrollador **NO** declara:

- en `embedded`: columnas jsonb, columnas `search_text`, ni `translatedLocales`.
- en `table`: la tabla companion, ni sus `id`/`rowId`/FK al padre/`langId`/índice único
  compuesto/timestamps.

## 6. Estrategia `embedded`

Por cada campo de negocio con `isI18n: true`, el CLI emite en la MISMA tabla del
aggregate:

| Columna generada | Tipo | Origen |
| --- | --- | --- |
| `<campo>_i18n` | `jsonb` | mapa `{ locale: valor }` |
| `<campo>_i18n_search_text` | `text` | concatenación de todos los locales de ese campo, para `iLike` |

Ejemplo: campo `label` → columnas físicas `label_i18n` y `label_i18n_search_text`.

**Naming — CRÍTICO, no delegar a `lodash.snakeCase()`.** El bug verificado en este
mismo repo, `backend/src/@app/tools/custom-field-group/infrastructure/drizzle/tools-drizzle-custom-field-group.schema.ts`
línea 23:

```ts
labelI18N: jsonb('label_i_18_n'),
```

`lodash-es.snakeCase('labelI18n')` produce `label_i_18_n` porque trata la frontera
dígito↔letra (`8n`, `18n`) como palabra nueva. Verificado en
`aurora-catalyst-cli/src/generator/utils/string-utils.ts` — `toSnakeCase` es un wrapper
directo de `lodash-es.snakeCase` sin tratamiento especial de dígitos. El generador de la
columna embedded **no debe pasar `<campo>I18n` por `toSnakeCase()`**: debe construir el
nombre literal `<toSnakeCase(campo)>_i18n` (snake-case del nombre de negocio SIN el sufijo,
luego concatenar `_i18n` / `_i18n_search_text` a mano). Con `label` → `label_i18n` /
`label_i18n_search_text`. Con `administrativeAreaLevel1` → `administrative_area_level_1_i18n`.

**Por qué `search_text` es por campo, no global.** El patrón hoy hecho a mano
(`tools-custom-field-group`) usa una única columna genérica `searchText` (sin prefijo)
porque solo tiene UN campo traducible (`label`). Ese patrón NO escala: un aggregate con dos
o más campos i18n (p. ej. `country` con `name` + `slug`) colisionaría en una sola columna
global y no permitiría filtrar por columna. La convención nueva es **una `search_text` por
campo traducible**.

**`translatedLocales` — a nivel de aggregate, unión de TODOS los campos i18n de la fila.**
Se recalcula server-side en cada escritura como la unión (no intersección) de los locales
presentes en cualquier campo i18n de la fila:

```
label_i18n = { es: '...', en: '...' }
description_i18n = { es: '...', fr: '...' }
→ translatedLocales = [es, en, fr]
```

Alternativa descartada: intersección (penaliza filas parcialmente traducidas).

**Recálculo — debe salir generado o de un servicio de framework, no hecho a mano.** Hoy
el recálculo está escrito a mano en
`backend/src/@app/tools/shared/services/tools-custom-field-i18n.service.ts` — léelo
como la referencia de la LÓGICA a generalizar (no del naming: usa `searchText`/
`translatedLocales` genéricos porque solo cubre un campo):

- `computeSearchText(labelI18n)` → `Object.values(labelI18n).join(' ').trim()`
- `computeTranslatedLocales(labelI18n)` → `Object.keys(labelI18n)`
- `assertActiveLocales(labelI18n)` → rechaza locales que no estén en el catálogo activo
  (inyecta `CoreGetLangsService` de `@aurorajs.dev/core-back`, filtra por `isActive`)
- `resolveLabel(labelI18n, requestedLocale, translatedLocales)` → fallback al primer
  locale disponible si el pedido no existe

Para un aggregate con N campos i18n, `computeSearchText`/`computeTranslatedLocales` deben
generalizarse a: `search_text` por campo (cada uno computado solo desde su propio mapa) +
`translatedLocales` como unión de las N claves. Dónde vive este servicio generalizado
(¿core-back? ¿scaffold en `@aurora`?) es una open question (§9).

## 7. Estrategia `table`

Por cada aggregate con `i18nStrategy: table`, el CLI deriva una tabla companion COMPLETA
`<agregado>_i18n` a partir de los campos marcados `isI18n: true`. El desarrollador NO
declara ninguna de estas columnas técnicas — el CLI las deriva:

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id` | `uuid` primary key | igual convención que el resto del sistema |
| `rowId` | `bigint` autoincrement, índice único | igual convención |
| `<agregado>Id` | `uuid`, FK al padre | **sin constraint de BD** (ver gotcha §4) |
| `langId` | `uuid`, FK a `CommonLang` | `avoidConstraint: true` — precedente ya usado hoy |
| unique compuesto | `(<agregado>Id, langId)` | una traducción por idioma por fila padre |
| `createdAt` / `updatedAt` / `deletedAt` | timestamps | igual convención de auditoría |
| + un campo por cada propiedad de negocio marcada `isI18n: true` | según su `type` | copiado tal cual del campo declarado |

### Antes (legacy, patrón manual — a eliminar)

`blueprint/common/country.aurora.yaml` en su estado actual (repo `aurora-catalyst`, NO
tocar aquí — es solo la referencia de lo que hay que dejar de requerir) repite a mano
los 11 campos técnicos de la tabla i18n dentro del MISMO array `aggregateProperties`,
cada uno marcado `isI18n: true`: `id`, `rowId`, `countryId` (con `relationship` completa
+ `index: unique` + `indexFields: [countryId, langId]` + `indexName`), `langId` (con
`avoidConstraint: true`), y luego los campos de negocio (`name`, `slug`,
`administrativeAreaLevel1/2/3`) más `createdAt`/`updatedAt`/`deletedAt` repetidos también
con `isI18n: true`. Es exactamente el patrón que el generador debe absorber.

### Después (contrato nuevo)

```yaml
i18nStrategy: table

aggregateProperties:
  - name: id
    type: id
    primaryKey: true
    nullable: false
  # ... resto de campos NO traducibles del padre (iso3166Alpha2, prefix, sort, etc.) ...
  - name: name
    isI18n: true
    type: varchar
    maxLength: 128
    index: index
    description: |
      Localized name of the country in the specified language.
  - name: slug
    isI18n: true
    type: varchar
    maxLength: 128
    index: index
  - name: administrativeAreaLevel1
    isI18n: true
    type: varchar
    maxLength: 64
    nullable: true
  - name: administrativeAreaLevel2
    isI18n: true
    type: varchar
    maxLength: 64
    nullable: true
  - name: administrativeAreaLevel3
    isI18n: true
    type: varchar
    maxLength: 64
    nullable: true
```

Solo los 5 campos de negocio llevan `isI18n: true`. No hay bloques `id`/`rowId`/
`countryId`/`langId`/timestamps repetidos con `isI18n: true` — el generador los deriva
todos a partir de la declaración de arriba.

### Cascada de borrado — APLICATIVA, sin constraint de BD

El delete handler generado para el aggregate padre (p. ej. `common-delete-country-by-id`)
SHALL, en este orden:

1. Borrar todas las filas de `<agregado>_i18n` cuyo `<agregado>Id` coincida con el id a
   borrar.
2. Borrar la fila principal.

Sin `ON DELETE CASCADE` de BD en la FK `<agregado>Id` (equivalente al `avoidConstraint:
true` que hoy ya usa `langId` en el YAML legacy — ver gotcha §4, NO uses el
`onDelete: 'CASCADE'` que el ejemplo legacy sí tiene en `countryId`).

**Motivo de fondo (soft-delete):** los aggregates Aurora con columna `deletedAt` hacen
**borrado lógico** por defecto — `deleteById` NO elimina la fila, le pone fecha en
`deletedAt`. Un `ON DELETE CASCADE` de BD solo se dispara ante un `DELETE` físico de fila,
así que con soft-delete **nunca dispararía** en el flujo normal: pondrías la constraint y
las traducciones quedarían huérfanas de un padre "borrado" pero aún presente en tabla. La
cascada **aplicativa** es lo único que funciona con soft-delete, y además pasa por el
repositorio (emite eventos `@EmitEvent` y respeta auditoría en las filas hijas), cosa que un
trigger de BD se saltaría. Esto explica también por qué el `onDelete: 'CASCADE'` del modelo
Sequelize legacy era efectivamente inerte para el borrado normal (Sequelize `paranoid`
tampoco cascadea el soft-delete): el borrado real se hacía en el handler. Mantén la cascada
aplicativa, auditable y testeable.

## 8. Contrato UX de gestión de traducciones (D7 — implementación gateada a `country`)

Los componentes de listado/detalle que emite el CLI para un módulo con campos i18n deben
seguir este contrato (patrón probado del legacy Aurora). Resumen ejecutable de
`specs/data-i18n-management-ui/spec.md` del change origen:

**Columna "Traducciones" en el listado.** Icono con desplegable que lista los idiomas de
`environment.lang.langs` (config del frontend, NO del catálogo de BD) en el orden del
array. Cada entrada:

- bandera resuelta contra el catálogo por `iso6392` — el idioma se muestra **aunque esté
  `isActive: false`** en el catálogo; la gestión de traducciones la gobierna el
  `environment`, no el flag de BD.
- acción **Editar** si la traducción existe, **Nuevo** si falta.
- el icono de la columna se destaca visualmente (ej. rojo) cuando falta la traducción de
  al menos un idioma de `environment.lang.langs`.
- fuente del estado de "existe/falta": `availableLangs` en estrategia `table` (join contra
  la companion), `translatedLocales` en estrategia `embedded`.

**Editar una traducción no principal.** Formulario con TODOS los campos no traducibles en
solo lectura (mostrando los valores del idioma principal como referencia) y únicamente los
campos `isI18n: true` editables. Incluye la acción **"Borrar traducción"**.

**Idioma principal = `environment.lang.base`.** Editar la traducción del idioma base
presenta el formulario COMPLETO (campos base + traducibles) y NO ofrece "Borrar
traducción" — la traducción del idioma base es obligatoria e imborrable (invariante de
dominio; ver open question de enforcement, §9).

**Borrado del ítem = cascada** (§7): elimina la fila principal y TODAS sus traducciones.
En `embedded` es intrínseco (los mapas viven en la misma fila). En `table` es la cascada
aplicativa del delete handler.

**Piezas de frontend compartidas** (celda de traducciones, menú de banderas) se diseñan
como componentes de `@aurora` en ESTE change (el del CLI) — no existen todavía, no hay
nada que reutilizar.

**Piloto**: `country` (repo `aurora-catalyst`, `blueprint/common/country.aurora.yaml`) es el
caso real contra el que validar esta UI una vez el CLI soporte `i18nStrategy: table`.

## 9. Quirk detectado — `excludedOperations` no respeta `update`/`delete`

Al generar `common/lang` en el repo origen con `excludedOperations: [update, delete, ...]`
declarado en el YAML, el CLI generó igualmente los handlers `update` y `delete` — sí
respetó `upsert`, `count`, y el resto de operaciones excluidas de esa misma lista. Solo
`update` y `delete` se colaron. No investigado a fondo en el repo origen (fuera de su
alcance); queda anotado aquí para que este change lo repare o lo triage al abrir el
change: revisar el switch/filtro de `excludedOperations` en el generador de handlers
(candidato: `src/generator/handlers/handler-utils.ts` o el punto donde se listan las
operaciones a generar) — confirmar si `update`/`delete` tienen una ruta de generación que
no consulta `excludedOperations`, a diferencia del resto.

## 10. Open questions (a resolver en el change de este repo)

1. **Ubicación del servicio de recálculo** (`search_text`/`translatedLocales`
   generalizado, §6): ¿vive en `@aurorajs.dev/core-back` (upstream, compartido entre
   proyectos) o se emite como scaffold en `@aurora/` de cada proyecto consumidor (como
   `tools-custom-field-i18n.service.ts` hoy)? Ninguna decisión tomada en el repo origen.
2. **Variantes regionales** (`ietf`, `pt-BR`): el catálogo de idiomas (`CoreLang`) tiene un
   campo `ietf`, pero el matching panel↔catálogo↔datos usa hoy solo `iso6392`. Esta
   iteración NO soporta variantes regionales — decidir si el codegen i18n de datos debe
   dejar la puerta abierta (p. ej. permitir `langId` apuntar a una fila `ietf`-específica)
   o asumir explícitamente que no se soporta.
3. **Enforcement server-side del idioma base imborrable**: el backend no conoce
   `environment.lang.base` (es config de build del frontend). Candidatas: reutilizar
   `APP_FALLBACK_LANG` (variable de entorno ya existente) o introducir `APP_BASE_LANG`
   nueva, alineada por convención con `environment.lang.base`. Se decide en este change,
   porque es aquí donde se genera el delete/update handler que debe rechazar el borrado
   de la traducción base.
4. **Rol residual de `isActive` en el catálogo**: con panel y gestión de traducciones
   gobernados por `environment.lang` (no por `isActive`), a `isActive` solo le queda la
   validación server-side de locales de datos (patrón `assertActiveLocales`, §6). El
   backend no puede leer `environment.lang.langs` (config del build del frontend). Opciones
   a decidir: (a) convención documentada `environment.lang.langs ⊆ catálogo activo`, (b)
   cambiar la fuente de validación del servicio de recálculo, o (c) retirar el flag
   `isActive` del todo.

## 11. Ejemplo ejecutable

`blueprint/common/country.aurora.yaml` en el repo `aurora-catalyst` (ruta completa:
`/Users/carlos/Projects/aurora/aurora-catalyst/blueprint/common/country.aurora.yaml`) es el
ejemplo real, versionado, que hoy sigue el patrón legacy manual (§7 "Antes"). Es el caso
piloto de estrategia `table` — úsalo como fixture de test para validar el codegen nuevo:
generar contra su forma "Después" (§7) debe producir una tabla companion equivalente a la
`common_country_i18n` documentada aquí, sin que el desarrollador repita ninguna columna
técnica.
