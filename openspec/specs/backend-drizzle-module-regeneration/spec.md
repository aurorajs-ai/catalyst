# backend-drizzle-module-regeneration Specification

## Purpose

Regenerating the 33 generated backend modules across the 9 bounded contexts (`dashboard`, `hub`, `iam`, `northwind`, `o-auth`, `partner`, `reporting`, `sap-integration`, `tools`) with the F2 CLI is how the consumer backend actually adopts the Drizzle persistence engine: each module's `infrastructure/sequelize/` (model + repository) is replaced by `infrastructure/drizzle/` (`pgTable` schema + `<Bc>Drizzle<Mod>Repository`), and the old Sequelize directory is deleted from the tree. Because a bounded context's `defineRelations` assembly only compiles once every module it references is registered, regeneration MUST run per whole bounded context — never a lone module left half-migrated — advancing to the next BC only once the current one compiles, in dependency order (`tools` → `iam` → `o-auth` → `hub`/`dashboard` → `reporting`/`northwind`/`sap-integration`/`partner`). Generated files stay editable and reconcile through `.origin` (HR-CODEGEN-001 COMPLY): regeneration diffs each `.origin` by hunk, adopts the Drizzle scaffolding, and re-applies legitimate session customization on top rather than blindly accepting the codegen proposal. Module registration mutates the canonical `@api` module, never a shadow module (HR-MODULES-001 COMPLY). `queue-manager` has no aggregate modules to regenerate and is verified, not migrated.

## Requirements

### Requirement: Regeneración de los 33 módulos generados a Drizzle

El backend consumidor SHALL regenerar sus 33 módulos generados (9 BCs: `dashboard`, `hub`, `iam`, `northwind`, `o-auth`, `partner`, `reporting`, `sap-integration`, `tools`) con la CLI de F2, sustituyendo cada `infrastructure/sequelize/` (modelo + repositorio) por su `infrastructure/drizzle/` (esquema `pgTable` + `<Bc>Drizzle<Mod>Repository`). Los ficheros generados siguen siendo editables y reconcilian vía `.origin` (HR-CODEGEN-001 COMPLY); el registro del módulo muta el módulo `@api` canónico, nunca un shadow module (HR-MODULES-001 COMPLY).

#### Scenario: Un módulo regenerado emite Drizzle, no Sequelize

- **WHEN** se regenera un módulo con la CLI de F2
- **THEN** aparece `infrastructure/drizzle/` con su `pgTable` y su `<Bc>Drizzle<Mod>Repository`, y no queda ningún `@Table`/`@Column`/`DataTypes.*`/`SequelizeCatalystRepository` en el módulo

#### Scenario: El directorio Sequelize del módulo se elimina

- **WHEN** un módulo queda regenerado a Drizzle
- **THEN** su antiguo `infrastructure/sequelize/` (modelo + repositorio) se borra del árbol del backend

### Requirement: Regeneración por BCs enteros, nunca módulos sueltos

La regeneración SHALL ejecutarse por bounded context completo, registrando todos los módulos del BC antes de compilarlo, porque el fichero de relaciones por BC (`defineRelations`) solo compila cuando todos los módulos referenciados por una relación están registrados. MUST NO regenerarse un módulo suelto dejando su BC a medias.

#### Scenario: El defineRelations del BC compila solo con el BC completo

- **WHEN** se regeneran todos los módulos de un BC en la misma pasada
- **THEN** el fichero `defineRelations` del BC compila y ninguna relación referencia un módulo no registrado

#### Scenario: El orden de regen sigue las dependencias entre BCs

- **WHEN** se planifica la regeneración de los BCs
- **THEN** se procesan en orden de dependencia (`tools` → `iam` → `o-auth` → `hub`/`dashboard` → `reporting`/`northwind`/`sap-integration`/`partner`), avanzando al siguiente BC solo cuando el actual compila

### Requirement: Reconciliación `.origin` por módulo preservando customización legítima

La regeneración SHALL reconciliar cada fichero `.origin` que produzca por hunk, adoptando la propuesta del codegen Drizzle y re-aplicando encima la customización legítima que el diff revele. MUST NO adoptarse `catalyst origin accept` a ciegas sobre un subárbol con trabajo de sesión (HR-CODEGEN-001 COMPLY).

#### Scenario: Un fichero customizado a mano preserva su customización tras la regen

- **WHEN** un módulo generado que fue customizado produce un `.origin` al regenerar
- **THEN** se diffea por hunk, se adopta el scaffolding Drizzle y la customización legítima se re-aplica encima, sin perderse

#### Scenario: queue-manager se verifica sin regenerar módulos de agregado

- **WHEN** se procesa el BC `queue-manager`
- **THEN** se verifica que no tiene módulos de agregado que regenerar y no se emite persistencia Sequelize ni Drizzle para él
