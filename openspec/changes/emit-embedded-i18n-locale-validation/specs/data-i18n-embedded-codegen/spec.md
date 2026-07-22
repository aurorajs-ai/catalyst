## ADDED Requirements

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
