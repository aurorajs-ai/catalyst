# lang-provider-selection Specification

## Purpose
TBD - created by archiving change centralize-langs. Update Purpose after archive.
## Requirements
### Requirement: Composition point único para los puertos de idiomas

El sistema SHALL ligar `CoreGetLangsService` y `CoreGetFallbackLangService` a sus adaptadores concretos exclusivamente en `backend/src/@config/lang/lang.providers.ts` (array `langProviderBindings`), del que `SharedModule` hace spread sin conocer implementaciones concretas. La selección de adaptador es una decisión de proyecto expresada editando ese fichero, sin variables de entorno ni imports dinámicos (honra HR-PORTS-001: elimina todo import `@aurora → @app`).

#### Scenario: SharedModule no decide el binding

- **WHEN** se inspecciona `backend/src/@aurora/shared.module.ts`
- **THEN** no contiene ningún `useClass` para `CoreGetLangsService` ni `CoreGetFallbackLangService`; ambos bindings provienen del spread de `langProviderBindings`

#### Scenario: Swap explícito de adaptador

- **WHEN** un proyecto edita `lang.providers.ts` cambiando `useClass` del adaptador JSON al adaptador tabla
- **THEN** `coreGetLangs` sirve el catálogo desde la tabla `common_lang` sin ningún otro cambio de código ni configuración

### Requirement: Adaptador tabla sirve el catálogo desde CommonLang

El adaptador `CommonGetLangsFromTableService` (`@app/common/lang/`) SHALL implementar `CoreGetLangsService` consultando el repositorio generado de `CommonLang`, mapeando cada fila a la forma `CoreLang` y cacheando el resultado vía `CACHE_MANAGER` con la misma key (`common/langs`) que el adaptador JSON.

#### Scenario: Catálogo servido desde tabla

- **WHEN** el binding apunta al adaptador tabla y la tabla `common_lang` contiene los idiomas sembrados
- **THEN** la query GraphQL `coreGetLangs` devuelve esos idiomas con la forma `CoreLang` (`id`, `name`, `iso6392`, `dir`, `sort`, `isActive`, …), indistinguible para los consumidores del adaptador JSON

#### Scenario: Tabla vacía produce error accionable

- **WHEN** el binding apunta al adaptador tabla y la tabla `common_lang` está vacía
- **THEN** el adaptador lanza un error explícito indicando que falta ejecutar el seed; no hay fallback silencioso al catálogo JSON

### Requirement: Fallback lang resuelto por el mismo composition point

El adaptador de fallback tabla SHALL resolver el idioma indicado por la config `APP_FALLBACK_LANG` contra la tabla `common_lang` por `iso6392`, con la misma semántica que el adaptador JSON aplica sobre el array estático.

#### Scenario: Fallback desde tabla

- **WHEN** `APP_FALLBACK_LANG=es` y el binding apunta a los adaptadores tabla
- **THEN** `coreGetFallbackLang` devuelve la fila de `common_lang` cuyo `iso6392` es `es`
