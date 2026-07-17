# common-bc-modules Specification

## Purpose
TBD - created by archiving change centralize-langs. Update Purpose after archive.
## Requirements
### Requirement: BC common generado con el CLI actual

El bounded context `common` SHALL generarse con `catalyst generate` a partir de los YAMLs adaptados de `cliter/common/` para los módulos `lang` y `administrative-area-level-1/2/3`, produciendo `@app/common/` y `@api/common/` conforme a HR-CODEGEN-001 (generados editables, `.origin` reconcilia).

#### Scenario: Módulos common operativos tras la generación

- **WHEN** el backend arranca tras generar el BC common y aplicar su migración de BD
- **THEN** el boot completa sin errores de DI y las queries GraphQL `commonPaginateLangs` y `commonGetLangs` (y equivalentes de administrative-area-level-*) responden

### Requirement: Seed de CommonLang preserva los UUIDs del catálogo JSON

El seed del BC common SHALL insertar los idiomas de `core-langs.ts` conservando EXACTAMENTE sus UUIDs y metadatos, de forma idempotente (re-ejecutar no duplica ni regenera ids). Implementa la regla nueva declarada en el proposal (UUIDs del catálogo estables: `IamUser.langId` los referencia sin FK física).

#### Scenario: UUIDs idénticos tras el seed

- **WHEN** se ejecuta el seed sobre una BD con la tabla `common_lang` vacía
- **THEN** cada fila insertada tiene el mismo `id` que su entrada homónima en `core-langs.ts`, y cualquier `IamUser.langId` preexistente sigue resolviendo a un idioma válido

#### Scenario: Seed idempotente

- **WHEN** el seed se ejecuta por segunda vez
- **THEN** la tabla contiene las mismas filas, sin duplicados ni UUIDs nuevos

### Requirement: country declarado pero gateado al codegen tabla del CLI

`cliter/common/country.aurora.yaml` SHALL quedar adaptado a la convención i18n nueva (solo campos de negocio marcados, `i18nStrategy: table`) como ejemplo canónico del briefing, y su generación SHALL NOT ejecutarse hasta que `aurora-catalyst-cli` soporte el codegen de tabla companion.

#### Scenario: country adaptado sin generar

- **WHEN** este change se completa
- **THEN** `country.aurora.yaml` declara la estrategia tabla con la convención nueva, y no existe `@app/common/country/` generado
