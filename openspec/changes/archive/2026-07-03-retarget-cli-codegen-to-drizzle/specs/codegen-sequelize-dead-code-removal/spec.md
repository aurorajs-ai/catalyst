## ADDED Requirements

### Requirement: Remove the unreferenced export-references module

The CLI SHALL delete `src/generator/engine/code-writer/export-references.ts`, whose exported functions (`declareBackAppItemsExports`, `declareBackApiItemsExports`) have no callers and reference templates that do not exist.

#### Scenario: The dead export-references module is gone

- **WHEN** F2 lands
- **THEN** `export-references.ts` no longer exists and no code imports its functions

### Requirement: Remove the no-op i18n generator path

The CLI SHALL remove the `back.handler.ts::generateAppI18nFiles` path and its call site, because its template directory (`backend/i18n-@app`) does not exist and the path always returns without emitting.

#### Scenario: The i18n generator path is removed

- **WHEN** F2 lands
- **THEN** `generateAppI18nFiles` and its invocation no longer exist

### Requirement: Remove i18n template branches so isI18n stops emitting non-compiling code

The CLI SHALL remove the `hasI18nProperties` branches from the re-targeted templates that reference classes no template emits (`<Aggregate>I18nModel`, `<Bc>Sequelize<Mod>I18nRepository`, `coreAddI18nConstraintService`). A schema declaring `isI18n: true` MUST stop producing code that references a class without an emitting template.

#### Scenario: An isI18n schema no longer emits references to non-emitted classes

- **WHEN** a schema with `isI18n: true` is generated after F2
- **THEN** the output contains no reference to `<Aggregate>I18nModel`, `<Bc>Sequelize<Mod>I18nRepository`, or `coreAddI18nConstraintService`
