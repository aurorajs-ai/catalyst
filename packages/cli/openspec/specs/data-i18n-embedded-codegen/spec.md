# data-i18n-embedded-codegen Specification

## Purpose
TBD - created by archiving change add-i18n-embedded-codegen. Update Purpose after archive.
## Requirements
### Requirement: Reconocimiento de i18nStrategy a nivel aggregate

El generador SHALL reconocer una propiedad opcional `i18nStrategy` a nivel de aggregate con valores `embedded` o `table` y default `embedded`. El valor SHALL propagarse al template data (`buildOptions`) de modo que los templates puedan ramificar por estrategia. Un aggregate sin `i18nStrategy` declarada SHALL tratarse como `embedded`.

#### Scenario: Default embedded cuando no se declara

- **WHEN** un aggregate no declara `i18nStrategy`
- **THEN** el template data expone `i18nStrategy === 'embedded'`

#### Scenario: Valor explícito propagado

- **WHEN** un aggregate declara `i18nStrategy: table`
- **THEN** el template data expone `i18nStrategy === 'table'`

### Requirement: Emisión de columnas embedded para campos i18n

Para un aggregate con `i18nStrategy: embedded`, por cada propiedad marcada `isI18n: true` el generador SHALL emitir en el schema Drizzle de la tabla principal DOS columnas derivadas — `<campo>_i18n` de tipo `jsonb` y `<campo>_i18n_search_text` de tipo `text` — y NO SHALL emitir la columna escalar original del campo traducible. El generador SHALL emitir además una única columna `translated_locales` a nivel de fila.

#### Scenario: Un campo i18n emite sus columnas derivadas

- **WHEN** un aggregate `embedded` tiene una propiedad `label` con `isI18n: true`
- **THEN** el schema Drizzle contiene `label_i18n: jsonb('label_i18n')` y `label_i18n_search_text: text('label_i18n_search_text')`, no contiene una columna escalar `label`, y contiene una columna `translated_locales`

#### Scenario: Aggregate sin campos i18n no cambia

- **WHEN** un aggregate no tiene ninguna propiedad `isI18n: true`
- **THEN** el schema Drizzle emitido es idéntico al que se emitía antes de este cambio (sin columnas `_i18n` ni `translated_locales`)

### Requirement: Recálculo de search_text y translated_locales en escritura

TODOS los handlers de escritura generados que aceptan el mapa i18n en su input — create, create-many (batch), update-by-id, update-many (bulk) y upsert — para un aggregate `embedded` con campos i18n SHALL recalcular, antes de persistir, el `<campo>_i18n_search_text` de cada campo traducible (concatenación de los valores del mapa del campo) y `translated_locales` (unión de las claves de locale presentes en todos los campos i18n de la fila). Ninguna ruta de escritura que acepte el mapa puede dejar las columnas derivadas sin computar. Matiz por handler: create-many recalcula por cada elemento del array; upsert recalcula desde el payload. En update-many (bulk, un payload aplicado a N filas sin entidad única que fusionar) la no-destructividad se logra por guarda de presencia en runtime: el `search_text` de un campo se recalcula solo si ese campo viene en el payload; y `translated_locales` (columna compartida a nivel fila, unión de TODOS los campos i18n) se recalcula solo cuando el payload trae TODOS los campos i18n (guarda AND) — un bulk parcial que omite algún campo deja `translated_locales` intacta en vez de recomputar la unión desde un subconjunto (lo que borraría locales que solo existían en el campo omitido ya persistido).

#### Scenario: Create recalcula search_text por campo

- **WHEN** se genera el handler create de un aggregate `embedded` con campos i18n `label` y `description`
- **THEN** el handler, antes de llamar al service, computa `label_i18n_search_text` y `description_i18n_search_text` a partir de sus respectivos mapas

#### Scenario: translated_locales es la unión de locales

- **WHEN** una fila tiene `label_i18n` con claves `{es, en}` y `description_i18n` con claves `{es, fr}`
- **THEN** el valor recalculado de `translated_locales` es la unión `[es, en, fr]`

### Requirement: Contrato de entrada del campo i18n consistente y tipado como mapa

Para un campo `isI18n: true` en estrategia `embedded`, el nombre lógico (clave camelCase) emitido en TODAS las capas — DTO input, GraphQL type/inputs, FieldSchema y schema Drizzle — SHALL derivarse de la MISMA fuente (`i18nEmbedded`), de modo que la clave que el cliente envía coincide exactamente con la que el handler lee y con la que el schema Drizzle persiste. El generador SHALL NOT usar `toCamelCase(prop.name)` crudo para estos campos (produce `labelI18N` para `labelI18n`, divergente). El tipo del campo i18n en DTO/GraphQL SHALL ser el del mapa por-locale (el mismo mapeo que `jsonb`: `JSON` en GraphQL, `Object`/`Record<string,string>` en DTO), NO el tipo escalar declarado.

Las columnas derivadas `<campo>_i18n_search_text` y `translated_locales` SHALL NOT aparecer en ningún input de cliente (create/update): se computan server-side.

#### Scenario: La clave del input coincide con la que lee el handler y persiste el schema

- **WHEN** un aggregate `embedded` tiene un campo `label` (o `labelI18n`) con `isI18n: true`
- **THEN** el DTO input, el GraphQL input, el FieldSchema y el schema Drizzle usan todos la clave `labelI18n`, y el handler lee `payload.labelI18n` — la misma en las cuatro capas (nunca `labelI18N` en unas y `labelI18n` en otras)

#### Scenario: El campo i18n se tipa como mapa en el input

- **WHEN** se genera el GraphQL input de un aggregate `embedded` con campo `label` `isI18n: true`
- **THEN** el campo `labelI18n` se tipa como `JSON` (mapa por-locale), no como `String`

#### Scenario: search_text y translated_locales no están en el input

- **WHEN** se genera el DTO/GraphQL input de un aggregate `embedded` con campos i18n
- **THEN** el input no contiene `labelI18nSearchText` ni `translatedLocales` (son write-only server-side)

### Requirement: Update parcial no borra las columnas i18n derivadas

Los handlers de update generados SHALL recalcular `search_text`/`translated_locales` de un campo i18n SOLO cuando ese campo esté presente en el payload (o computando sobre el estado fusionado con la entidad existente), de modo que un update parcial que no reenvía el mapa i18n NO sobrescriba con vacío las columnas derivadas ya pobladas.

#### Scenario: Update parcial sin el mapa i18n preserva lo existente

- **WHEN** un update-by-id envía un payload que NO incluye el mapa `labelI18n`
- **THEN** el handler no pone `label_i18n_search_text` a `''` ni `translated_locales` a `[]` — las columnas derivadas conservan su valor previo

### Requirement: La estrategia table queda reconocida pero no emitida

El modelo SHALL aceptar `i18nStrategy: table` como valor válido, pero este change NO SHALL emitir la tabla companion ni ninguna columna para esa estrategia. Un aggregate `table` con campos i18n SHALL excluir esos campos de la tabla principal sin emitir todavía su destino companion (emisión diferida a un change posterior).

#### Scenario: table no emite companion en este change

- **WHEN** un aggregate declara `i18nStrategy: table` con un campo `isI18n: true`
- **THEN** el generador no emite una tabla `<agregado>_i18n` (la emisión companion es de un change posterior) y no falla la generación

### Requirement: Validación de locales activos en los handlers de escritura embedded

Todos los handlers de escritura generados que aceptan el mapa i18n en su input — create, create-many (batch), update-by-id, update-many (bulk) y upsert — para un aggregate `i18nStrategy: embedded` con campos `isI18n: true` SHALL validar, ANTES de cualquier escritura en BD, que todas las claves de locale de cada mapa i18n presente pertenecen a la lista de idiomas activos del sistema (`isActive` en el catálogo `coreLangs`), rechazando la operación completa (excepción de petición inválida) cuando alguna clave no es un idioma activo. Un mapa i18n ausente (`null`/`undefined`) o vacío no tiene claves que validar y SHALL pasar. La validación SHALL preceder al recálculo de columnas derivadas y a la llamada al service de persistencia.

#### Scenario: Create valida antes de persistir

- **WHEN** se genera el handler create de un aggregate `embedded` con un campo `label` marcado `isI18n: true`
- **THEN** el handler emitido llama a la validación de locales activos sobre `payload.labelI18n` ANTES de invocar `createService.main`

#### Scenario: Create-many valida una sola vez sobre la unión

- **WHEN** se genera el handler create-many de un aggregate `embedded` con un campo `isI18n: true`
- **THEN** el handler emitido valida los locales UNA vez sobre la unión de los mapas de todos los elementos del array (p. ej. `Object.assign({}, ...payload.map((item) => item.labelI18n ?? {}))`) ANTES del bucle de recálculo, no una vez por elemento

#### Scenario: Update-by-id valida solo el campo presente en el payload

- **WHEN** se genera el handler update-by-id de un aggregate `embedded` con un campo `isI18n: true`
- **THEN** el handler emitido valida las claves de un campo i18n SOLO cuando ese campo viene presente en el payload (explicit-`undefined` tratado como ausente), bajo la misma guarda de presencia que gobierna el recálculo, de modo que un update parcial que omite el campo no dispara su validación

#### Scenario: Aggregate sin campos i18n no emite validación

- **WHEN** se genera cualquier handler de escritura de un aggregate sin ninguna propiedad `isI18n: true`
- **THEN** el handler emitido no contiene ninguna llamada de validación de locales ni inyección del servicio i18n

### Requirement: Los handlers embedded enrutan validación y recálculo por un servicio de framework de core-back

Para un aggregate `i18nStrategy: embedded` con campos `isI18n: true`, los handlers de escritura generados SHALL inyectar un servicio de framework provisto por `@aurorajs.dev/core-back` y enrutar por él tanto la validación de locales activos como las operaciones puras de recálculo (`search_text` por campo y unión de `translated_locales`), en lugar de emitir esas operaciones como expresiones inline sueltas o de inyectar el port de idiomas en crudo. El generador SHALL importar el servicio desde el módulo de core-back (`it.config.AURORA_CORE_BACK`). Las guardas de no-destructividad del recálculo (guarda de presencia en runtime y override atómico del mapa en update-by-id) SHALL permanecer a nivel de template y NO cambiar su semántica.

#### Scenario: El handler inyecta el servicio de framework

- **WHEN** se genera un handler de escritura de un aggregate `embedded` con campos i18n
- **THEN** el handler emitido declara el servicio i18n de framework como dependencia inyectada e importa el símbolo desde `@aurorajs.dev/core-back`

#### Scenario: El recálculo delega en el servicio, no en expresiones inline

- **WHEN** se genera el recálculo de columnas derivadas en un handler embedded
- **THEN** el `<campo>_i18n_search_text` y `translated_locales` se computan mediante los métodos del servicio de framework (`computeSearchText`/`computeTranslatedLocales`) sobre cada mapa, en lugar de expresiones `Object.values(...).join(...)`/`Object.keys(...)` inline

#### Scenario: Las guardas de no-destructividad se preservan

- **WHEN** se genera el handler update-by-id de un aggregate `embedded` con campos i18n
- **THEN** el recálculo sigue gateado por presencia del campo en el payload y sigue overrideando el mapa jsonb con el valor verbatim del payload (nunca el diff parcial), sin cambio de semántica respecto al comportamiento previo

### Requirement: La fuente de la validación es el flag isActive del catálogo

La lista contra la que se validan las claves de locale SHALL derivarse del conjunto de códigos `iso6392` de las filas del catálogo de idiomas (`coreLangs`) marcadas `isActive: true`, obtenidas a través del port existente `CoreGetLangsService` de `@aurorajs.dev/core-back`. Este cambio SHALL NOT retirar ni redefinir el flag `isActive` ni cambiar su fuente: mantiene el rol residual de `isActive` como validación server-side de locales de datos.

#### Scenario: Solo idiomas activos son válidos

- **WHEN** el catálogo tiene un idioma `de` con `isActive: false` y el payload trae `labelI18n` con la clave `de`
- **THEN** la validación emitida rechaza la operación porque `de` no está en el conjunto de idiomas activos (`iso6392` de filas `isActive: true`)

### Requirement: Exposición de translatedLocales del target en la subselección de relación GraphQL

La subselección de relación en el `<mod>.graphql.ts` frontend SHALL incluir `translatedLocales` DENTRO del bloque de la relación cuando el aggregate DESTINO tiene al menos un campo embedded-i18n (`isI18n: true` bajo estrategia distinta de `table`), de modo que cada fila relacionada traiga su propio `translatedLocales` — el tercer eslabón de la cadena de fallback que la columna de relación usa para resolver el display por locale (`activeLang` → idioma base → `translatedLocales[0]` del target → `''`). La decisión SHALL derivarse del `i18nStrategy` y de los campos `isI18n` del schema DESTINO (nunca del host), reusando el schema del target ya cargado en ese bloque de subselección (sin una segunda carga). Cuando el target NO tiene campos embedded-i18n, la subselección SHALL permanecer byte-idéntica: no se emite `translatedLocales`.

Esto complementa la emisión existente de `translatedLocales` a nivel de host (gateada por los campos i18n del propio módulo): antes, una fila traía su `translatedLocales` propio pero NO el de un aggregate alcanzado por relación, dejando el fallback de la columna de relación sin su último eslabón.

#### Scenario: Relación many-to-one a un target embedded-i18n expone translatedLocales

- **WHEN** se genera el `graphql.ts` de un módulo con una relación many-to-one a un aggregate cuyo `displayField` es un campo `isI18n: true` bajo estrategia embedded
- **THEN** el bloque de subselección de esa relación contiene `translatedLocales` junto al campo `<field>I18n` renombrado

#### Scenario: Relación many-to-many a un target embedded-i18n expone translatedLocales

- **WHEN** se genera el `graphql.ts` de un módulo con una relación many-to-many a un aggregate con un campo embedded-i18n
- **THEN** el bloque de subselección de esa relación contiene `translatedLocales`

#### Scenario: Relación a un target sin embedded-i18n no expone translatedLocales

- **WHEN** se genera el `graphql.ts` de un módulo con una relación a un aggregate table-strategy o sin campos `isI18n`
- **THEN** el bloque de subselección de esa relación NO contiene `translatedLocales` (byte-idéntico al comportamiento previo)
