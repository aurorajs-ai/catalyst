# data-i18n-table-codegen Specification

## Purpose
TBD - created by archiving change add-i18n-table-codegen. Update Purpose after archive.
## Requirements
### Requirement: Emisión de la tabla companion i18n

Para un aggregate con `i18nStrategy: table` y al menos un campo `isI18n: true`, el generador SHALL emitir un schema Drizzle para una tabla companion `<bc>_<module>_i18n` con: `id` (uuid PK), `rowId` (bigint autoincrement, unique), `<module>Id` (uuid, FK lógica al padre SIN constraint de BD), `langId` (uuid, FK lógica a `CommonLang` SIN constraint), una columna por cada campo `isI18n` (con su tipo escalar), timestamps (`createdAt`/`updatedAt`/`deletedAt`), y un índice unique compuesto `(<module>Id, langId)`. Los campos `isI18n` NO SHALL aparecer como columnas en la tabla principal (ya excluidos por la estrategia). Cuando `i18nStrategy !== 'table'` o no hay campos `isI18n`, la companion NO SHALL emitirse.

#### Scenario: companion emitida en table con campos i18n

- **WHEN** un aggregate `country` (bc `common`) declara `i18nStrategy: table` con campos `isI18n` `name` y `slug`
- **THEN** se emite el schema Drizzle de `common_country_i18n` con `id`, `row_id`, `country_id`, `lang_id`, `name`, `slug`, timestamps y un unique compuesto `(country_id, lang_id)`

#### Scenario: FK sin constraint de BD

- **WHEN** se emite la companion
- **THEN** las columnas `country_id` y `lang_id` NO llevan `.references(...)` (constraint gestionada en aplicación, no en BD — coherente con soft-delete)

#### Scenario: no se emite fuera de table

- **WHEN** un aggregate usa `i18nStrategy: embedded` (o no la declara) o no tiene campos `isI18n`
- **THEN** no se emite ninguna tabla `<...>_i18n`

### Requirement: Handlers CRUD i18n-aware por Content-Language

Para un aggregate `table` con campos i18n, los handlers `create`/`update`/`delete` generados SHALL resolver el idioma de la operación del header `Content-Language` (nunca del payload) y repartir la escritura entre la tabla base y la companion. Un `create` sobre una fila base ya existente SHALL añadir la traducción (nueva fila companion) en vez de recrear la base.

#### Scenario: create de la fila base (idioma base)

- **WHEN** se hace `create` con `Content-Language: es` y no existe la fila base
- **THEN** el handler crea la fila base con `translated_locales = ['es']` y una fila companion para `es`

#### Scenario: create de una traducción adicional reutiliza el mismo endpoint

- **WHEN** se hace `create` con `Content-Language: en` y la fila base ya existe
- **THEN** el handler NO recrea la base; añade `en` a `translated_locales` y crea la fila companion para `en`

#### Scenario: update escribe la fila companion por (id, lang)

- **WHEN** se hace `update` con `Content-Language: en`
- **THEN** el handler actualiza la fila companion identificada por `(<module>Id, langId=en)` (y opcionalmente los campos base)

#### Scenario: langId nunca proviene del payload

- **WHEN** un payload de create/update incluye un `langId`
- **THEN** el handler lo ignora y usa el idioma del header `Content-Language`

### Requirement: Borrado con cascada aplicativa y semántica de idioma base

El handler `delete` generado para un aggregate `table` SHALL, cuando el idioma del header es el idioma base, borrar la fila principal Y todas sus filas companion (cascada aplicativa por `<module>Id`, sin `ON DELETE CASCADE` de BD); cuando el idioma NO es el base, borrar solo la fila companion de ese idioma y quitar el locale de `translated_locales`.

#### Scenario: borrar el idioma base elimina el aggregate completo

- **WHEN** se hace `delete` con el idioma base
- **THEN** el handler borra la fila principal y todas las filas companion asociadas (por `<module>Id`), sin depender de un constraint de BD

#### Scenario: borrar una traducción no base solo elimina esa fila

- **WHEN** se hace `delete` con un idioma distinto del base
- **THEN** el handler borra solo la fila companion de ese idioma y quita ese locale de `translated_locales`

### Requirement: Columna translated_locales denormalizada (unificada con embedded)

El generador SHALL emitir en la tabla base una columna `translated_locales` que lista los locales en los que la fila está traducida, mantenida por los handlers de escritura, con el MISMO nombre y semántica de valor (`iso6392`) que la estrategia embedded. El autor NO la declara en el YAML.

#### Scenario: translated_locales refleja las traducciones existentes

- **WHEN** una fila `country` tiene traducciones en `es` y `en`
- **THEN** su columna `translated_locales` es `['es', 'en']` (códigos iso6392, no langId)

#### Scenario: el autor no declara translated_locales

- **WHEN** el YAML de un aggregate `table` no declara ninguna columna `translated_locales` ni `availableLangs`
- **THEN** el generador emite `translated_locales` igualmente (derivada)

### Requirement: Lectura con join i18n filtrado por idioma

Los handlers `paginate`/`get`/`find` generados para un aggregate `table` SHALL exigir `Content-Language` e inyectar el join a la companion filtrado por el idioma resuelto, vía la maquinaria i18n del core-back (`CoreAddI18nConstraintService`).

#### Scenario: lectura trae la traducción del idioma pedido

- **WHEN** se hace `paginate` con `Content-Language: en`
- **THEN** la query une la companion filtrando por `langId` del idioma `en` y devuelve los campos traducibles en `en`

### Requirement: Contrato de entrada consistente por estrategia

DTO, GraphQL (type + inputs) y la lógica `isAllowProperty` SHALL respetar `i18nStrategy`, no solo `isI18n`. Bajo `table`, un campo traducible SHALL exponerse/escribirse con su tipo escalar (columna de la companion, gobernada por `Content-Language`), NO como el mapa jsonb del contrato embedded. `translated_locales` SHALL NOT aparecer en ningún input de cliente.

#### Scenario: table no expone el mapa jsonb embedded

- **WHEN** se genera el DTO/GraphQL input de un aggregate `table` con campo `isI18n` `name`
- **THEN** `name` se tipa como escalar (String), NO como `nameI18n: JSON`

#### Scenario: embedded conserva su contrato jsonb (no regresión)

- **WHEN** se genera el DTO/GraphQL de un aggregate `embedded` con campo `isI18n` `label`
- **THEN** `labelI18n` sigue tipado como `JSON` (mapa por-locale), sin cambios respecto al comportamiento actual

### Requirement: Lectura nullable de campos i18n bajo table

Dado que el join i18n del core-back es LEFT (RQB v2 no soporta INNER), un campo `isI18n` bajo `table` PUEDE no tener traducción en el idioma leído. Por tanto el contrato de SALIDA (tipo agregado / GraphQL `type` de lectura) SHALL emitir los campos i18n como NULLABLE bajo `table`, independientemente de su `nullable` en el YAML. El contrato de ENTRADA (inputs create/update) SHALL conservar la nullability declarada en el YAML (escribir una traducción exige el campo si es requerido).

#### Scenario: campo i18n requerido se lee nullable bajo table

- **WHEN** un aggregate `table` declara `name` con `isI18n: true` y `nullable: false`, y se genera su tipo GraphQL de lectura
- **THEN** `name` se emite como `String` (nullable) en el tipo de salida, y como requerido en el input de create/update

#### Scenario: el flatten compila contra el tipo de salida nullable

- **WHEN** el service de lectura aplana la fila companion (`row.<rel>?.[0] ?? {}`) a los escalares del padre
- **THEN** el TS emitido typechea (el campo `string | undefined` es asignable al campo de salida nullable), sin `any` ni casts sucios

