# data-i18n-conventions Specification

## Purpose
TBD - created by archiving change centralize-langs. Update Purpose after archive.
## Requirements
### Requirement: Declaración YAML de campos traducibles sin columnas técnicas

La convención de autoría SHALL declarar la traducción de datos con `isI18n: true` en cada campo de negocio traducible más `i18nStrategy: embedded | table` a nivel de aggregate (default `embedded`). El desarrollador SHALL NOT declarar columnas técnicas derivables (mapas jsonb, `search_text`, tabla companion con sus `id`/`rowId`/FK/`langId`/timestamps): las deriva el generador.

#### Scenario: country como ejemplo canónico de estrategia tabla

- **WHEN** se inspecciona `blueprint/common/country.module.yaml` adaptado
- **THEN** solo los campos de negocio traducibles llevan `isI18n: true`, el aggregate declara `i18nStrategy: table`, y no existen los bloques manuales del legacy (`id`/`rowId`/`countryId`/`langId` repetidos con `isI18n`)

### Requirement: Naming de columnas embedded controlado por el generador

La convención embedded SHALL nombrar las columnas físicas `<campo>_i18n` (jsonb) y `<campo>_i18n_search_text` (text), con el nombre emitido por el generador — nunca derivado con `snakeCase()` de lodash, que produce `label_i_18_n`. El `search_text` es por campo para evitar colisiones y habilitar filtrado por columna.

#### Scenario: Naming sin descomposición numérica

- **WHEN** el briefing especifica el codegen embedded para un campo `label`
- **THEN** las columnas contractuales son `label_i18n` y `label_i18n_search_text`

### Requirement: translatedLocales como unión de locales

En la estrategia embedded, `translatedLocales` SHALL derivarse como la UNIÓN de los locales presentes en cualquier campo i18n de la fila (un locale aparece si algún campo tiene contenido en él), recalculada server-side en cada escritura.

#### Scenario: Fila parcialmente traducida

- **WHEN** una fila tiene `label_i18n = {es, en}` y `description_i18n = {es, fr}`
- **THEN** `translatedLocales` es `[es, en, fr]`

### Requirement: Briefings contractuales para los repos externos

El change SHALL producir dos briefings bajo `openspec/changes/centralize-langs/briefings/`: `aurora-catalyst-cli.md` (codegen embedded + porte del codegen tabla desde el legacy `aurora-cli`, incluyendo naming, derivación de la tabla companion, recálculo vía servicio de framework y sus open questions) y `aurora-json-schema.md` (propiedad `i18nStrategy` nueva y semántica vigente de `isI18n`).

#### Scenario: Briefing del CLI autosuficiente

- **WHEN** se abre un change en `aurora-catalyst-cli` a partir del briefing
- **THEN** el briefing contiene el contrato completo (declaración YAML, naming de columnas, derivaciones, ejemplo `country.module.yaml`, open questions) sin requerir leer esta conversación

### Requirement: Skill de IA y documentación de desarrollador del mecanismo

El change SHALL entregar una skill (`.claude/skills/`) que enseñe a la IA el mecanismo completo (catálogo único, swap de adaptador, activación panel vs datos, estrategias i18n) y documentación de desarrollador equivalente, y SHALL actualizar el registry de skills conforme a la regla de sincronización del proyecto.

#### Scenario: Skill descubrible tras el change

- **WHEN** el change se completa
- **THEN** la skill existe con triggers que cubren idiomas/i18n/lang, y `.claude/skills/REGISTRY.md` la indexa
