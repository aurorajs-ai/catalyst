## ADDED Requirements

### Requirement: Generated backend imports carry an explicit ESM specifier declared at the call site

Every import and re-export the backend codegen templates emit with a relative or path-aliased target MUST carry an explicit specifier — `<path>.js` for a file and `<path>/index.js` for a barrel directory — and that full specifier MUST be declared at the template call site, never derived by `importManager`.

This is the generator side of the convention the `backend-nestjs-12-esm` capability requires of hand-written code: a module the CLI emits must compile under `nodenext` with no hand edit. It honors the framework's declaration rule — the YAML and the template declare, the generator never infers — so a template that wants a barrel says so by writing `/index.js`, and a template that wants a file says so by writing `.js`.

#### Scenario: A freshly generated module compiles with no hand edit

- **WHEN** `catalyst generate` emits a module into the backend and `pnpm --filter aurora-back build` runs
- **THEN** the build reports zero errors, and in particular no TS2307 naming a generated import

#### Scenario: A barrel target is spelled as a barrel

- **WHEN** a generated file imports another module's public surface, for example its `domain` barrel
- **THEN** the emitted line ends in `/index.js`, as in `from '@app/<bc>/<module>/domain/index.js'`

#### Scenario: A file target is spelled as a file

- **WHEN** a generated file imports a specific artifact, for example a repository or a field-schema
- **THEN** the emitted line ends in `.js`, as in `from '@app/<bc>/<module>/domain/<x>.repository.js'`

#### Scenario: A bare package specifier is untouched

- **WHEN** a generated file imports from `@aurorajs.dev/core-back`, `@nestjs/common` or any other package
- **THEN** the emitted specifier is the bare package name with no extension and no `/index.js` suffix

#### Scenario: A literal relative re-export is explicit too

- **WHEN** a template emits a literal re-export such as `export * from './domain'`
- **THEN** the emitted line names `'./domain/index.js'`

#### Scenario: The import formatter infers nothing

- **WHEN** `importManager` is called with two import statements whose paths differ only in their suffix, one ending `/index.js` and one ending `.js`
- **THEN** it groups, deduplicates and sorts them exactly as it does today and emits each path verbatim, adding, removing or rewriting no suffix

#### Scenario: A call site that omits the suffix is a defect the emitted code exposes

- **WHEN** a template call site passes a path with no explicit suffix
- **THEN** the emitted file fails `pnpm --filter aurora-back build` at that line, rather than being repaired by the generator or by a runtime resolver

### Requirement: A relation-typed DTO property is wrapped so its decorator metadata is not a class reference

Every DTO property whose type is another generated DTO class (a to-one relation, an array element of a to-many relation, or a nested create/update DTO) MUST be declared as `WrapperType<X>` (imported from `@aurorajs.dev/core-back`), never as a direct reference to the class `X`. This applies regardless of whether the two DTO classes happen to import each other today: the generator declares the wrapper for every relation-typed property unconditionally, because deciding which ones currently sit in a cycle would be the generator inferring intent instead of a template stating it (golden rule 1).

A DTO with no relation-typed property carries no `WrapperType` import — the wrapper import is declared only when at least one property in that file needs it.

#### Scenario: Every relation-typed DTO property is emitted wrapped

- **WHEN** a module's schema declares a many-to-one, one-to-many, many-to-many, one-to-one or pivot relationship and its DTO is generated
- **THEN** the corresponding property is emitted as `<name>?: WrapperType<<Target>Dto>;` for a to-one relation and `<name>?: WrapperType<<Target>Dto>[];` for a to-many relation, and the file imports `WrapperType` from `@aurorajs.dev/core-back`

#### Scenario: The emitted `design:type` for a wrapped property is not a class reference

- **WHEN** a generated DTO carrying a `WrapperType`-wrapped property is compiled with `emitDecoratorMetadata` enabled and the emitted JavaScript is inspected
- **THEN** the property's `__metadata("design:type", ...)` argument is `Object` (or `Array` for the array form), never the target DTO's class

#### Scenario: A regenerated relation DTO is byte-identical to the checked-in one

- **WHEN** `catalyst generate` regenerates a module whose DTOs already carry wrapped relation properties, with no hand customization pending
- **THEN** the regenerated DTO file is byte-identical to the file already committed

#### Scenario: A module with no relations imports no wrapper

- **WHEN** a module's schema declares no relationship property
- **THEN** its generated DTO does not import `WrapperType`

### Requirement: The scaffold the CLI distributes is the migrated backend

The scaffold tree at `packages/cli/src/templates/backend/application/` MUST stay byte-identical to `backend/` after the migration, regenerated by `scripts/packager/monorepo.mjs` and never hand-edited.

A newly scaffolded application therefore starts on NestJS 12, native ESM, Vitest and oxlint, with no Jest configuration and no ESLint configuration to remove.

#### Scenario: The drift gate passes

- **WHEN** `.github/workflows/cli-template-drift-check.yml` runs on the pull request
- **THEN** it reports no difference between the committed mirror and what the packager emits from the migrated `backend/`

#### Scenario: The scaffolded manifest carries the new toolchain

- **WHEN** `packages/cli/src/templates/backend/application/package.json` is read
- **THEN** it declares `"type": "module"`, its `test` script invokes Vitest, its `lint` script invokes oxlint, and it carries no `jest` block

#### Scenario: The scaffold carries no Jest configuration file

- **WHEN** `packages/cli/src/templates/backend/application/` is listed recursively
- **THEN** it contains no `jest-e2e.json`, no `jest-global-setup.ts` and no `eslint.config.mjs`
- **AND** it contains the Vitest unit and e2e configurations at the same paths `backend/` carries them
