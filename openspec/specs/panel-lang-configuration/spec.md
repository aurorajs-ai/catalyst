# panel-lang-configuration Specification

## Purpose
TBD - created by archiving change centralize-langs. Update Purpose after archive.
## Requirements
### Requirement: Transloco configurado desde environment.lang

La configuración de Transloco en `app.config.ts` SHALL derivarse de `environment.lang`: `defaultLang` y el fallback de claves de `fallback`, y `availableLangs` de `langs`. `base` SHALL NOT intervenir en la configuración del panel (su semántica es el idioma principal de datos). Ningún idioma de panel queda hardcodeado en `app.config.ts`.

#### Scenario: Idioma por defecto desde environment

- **WHEN** la SPA arranca con `environment.lang.fallback = 'es'`
- **THEN** Transloco activa `es` como idioma por defecto sin que `'es'` aparezca literal en `app.config.ts`

#### Scenario: Idiomas disponibles desde environment

- **WHEN** `environment.lang.langs = ['es', 'en']`
- **THEN** `availableLangs` de Transloco es exactamente esa lista

### Requirement: Los consumidores de panel muestran environment.lang.langs resuelto contra el catálogo

`LangService` SHALL exponer un computed `panel` con los idiomas de `environment.lang.langs` resueltos contra el catálogo por `iso6392` — el environment ACTIVA el idioma y el catálogo aporta los metadatos (nombre, bandera, UUID) sin gate de `isActive` —, en el ORDEN en que aparecen en el array `langs` (no por el `sort` del catálogo). Un idioma de `langs` sin entrada en el catálogo SHALL omitirse (no hay metadatos con los que pintarlo). El switcher del toolbar SHALL consumir `panel`; la resolución no se reimplementa en ningún consumidor.

#### Scenario: Idioma del catálogo ausente del entorno no se ofrece

- **WHEN** el catálogo contiene `fr` (incluso con `isActive: true`) y `environment.lang.langs = ['es', 'en']`
- **THEN** `panel()` no incluye `fr` y el switcher del toolbar no lo muestra

#### Scenario: Idioma del entorno inactivo en catálogo sí se ofrece

- **WHEN** `environment.lang.langs` incluye `de` y el catálogo lo contiene con `isActive: false`
- **THEN** `panel()` incluye `de` con su nombre y bandera del catálogo (el environment es quien activa)

#### Scenario: Idioma del entorno inexistente en catálogo se omite

- **WHEN** `environment.lang.langs` incluye `ja` y el catálogo no tiene ninguna entrada con ese `iso6392`
- **THEN** `panel()` no incluye `ja`

#### Scenario: El orden del array gobierna el orden del panel

- **WHEN** `environment.lang.langs = ['en', 'es']` y el catálogo tiene `es` con `sort` menor que `en`
- **THEN** `panel()` devuelve `en` primero y `es` después (manda la posición en el array, no el `sort` del catálogo)

### Requirement: Semántica de environment.lang documentada en el contrato de tipos

`Environment['lang']` en `environment.type.ts` SHALL documentar en JSDoc la semántica de los tres campos: `langs` = universo de idiomas de la instalación (switcher del panel y banderas de gestión de traducciones de datos; cada idioma listado exige su fichero `public/i18n/<iso6392>.json`); `fallback` = idioma por defecto del frontend (arranque, claves faltantes, contextos pre-auth como el login); `base` = idioma principal de datos (no interviene en el panel). Debe indicar también que `fallback` y `base` suelen coincidir pero son conceptos distintos.

#### Scenario: Contrato autoexplicativo

- **WHEN** un desarrollador inspecciona `environment.type.ts`
- **THEN** el JSDoc de `lang` explica la semántica build-time y la responsabilidad del fichero de traducciones, sin necesidad de consultar código de terceros
