# backend-nestjs-12-esm Specification

## Purpose
The verifiable contract of the backend's move to NestJS 12 on native ESM: what must compile, boot, test and lint after the migration, which spellings of an import are legal, and which CommonJS-era workarounds must be gone rather than carried over. It covers `backend/` and `packages/core-back/` only.

## Requirements

### Requirement: The backend and the core package are native ESM packages

`backend/package.json` and `packages/core-back/package.json` MUST declare `"type": "module"`, and their `tsconfig.json` MUST set `module: nodenext`, `moduleResolution: nodenext` and `resolvePackageJsonExports: true`.

Node then loads both as ES modules with no loader flag, no transpilation step at runtime and no bundler.

#### Scenario: The manifests declare the module system

- **WHEN** `backend/package.json` and `packages/core-back/package.json` are read
- **THEN** each one carries `"type": "module"`
- **AND** neither carries a `jest` configuration block

#### Scenario: The compiler settings match the official template

- **WHEN** `backend/tsconfig.json` is read
- **THEN** `module` and `moduleResolution` are both `nodenext`, `resolvePackageJsonExports` is `true`, and `emitDecoratorMetadata` and `experimentalDecorators` remain enabled

#### Scenario: The application boots under Node's own ESM loader

- **WHEN** `pnpm --filter aurora-back build` is run and then `node dist/src/main.js` starts the application against a reachable database
- **THEN** the process starts with no `--experimental-*` flag, no `ERR_UNSUPPORTED_DIR_IMPORT` and no `ERR_REQUIRE_ESM`

### Requirement: Every relative and aliased import carries an explicit ESM specifier

Every relative or path-aliased import and re-export in `backend/src`, `backend/test` and `packages/core-back/src` MUST name its target explicitly: `<path>.js` when the target is a file and `<path>/index.js` when the target is a barrel directory.

Bare package specifiers (`@nestjs/common`, `@aurorajs.dev/core-back`, `dayjs`) are unchanged — they resolve through the package's own `exports` map.

#### Scenario: An extensionless relative import fails compilation

- **WHEN** a file under `backend/src` imports a sibling as `'./x'` instead of `'./x.js'`
- **THEN** `pnpm --filter aurora-back build` fails with TS2307 naming that specifier, and the failure is reported at the offending line rather than deferred to run time

#### Scenario: An aliased import at a barrel directory names the barrel file

- **WHEN** a file imports the public surface of a module through a path alias
- **THEN** the specifier ends in `/index.js`, for example `@app/iam/tag/index.js`, and the build reports zero errors

#### Scenario: No resolver shim compensates for a missing specifier

- **WHEN** the repository is searched for a runtime module-resolution hook, a custom Node loader or a path-rewriting plugin registered for the backend
- **THEN** none exists: the only mechanism that decides whether an import resolves is the TypeScript compiler plus Node's own resolver

#### Scenario: Path aliases are preserved

- **WHEN** `backend/tsconfig.json`'s `paths` map is read
- **THEN** `@api/*`, `@app/*`, `@aurora/*`, `@bridges/*` and `@config/*` are all still declared, and no `baseUrl` is introduced

### Requirement: The backend and core-package test suites run on Vitest

`pnpm --filter aurora-back test` and `pnpm --filter @aurorajs.dev/core-back test` MUST invoke Vitest, with no Node experimental flag on the command line and none inside the script.

Path aliases resolve through `vite-tsconfig-paths`. Vitest loads `uuid`, `mime` and `mime/lite` as the real ESM packages with no module double: no `backend/test/mocks/` directory exists, and neither Vitest config declares an `alias` for any of the three.

#### Scenario: The backend suite passes with no skipped file

- **WHEN** `pnpm --filter aurora-back test` is run
- **THEN** Vitest runs, every collected spec file passes, and zero suites are skipped

#### Scenario: The core package suite passes, which it cannot do today

- **WHEN** `pnpm --filter @aurorajs.dev/core-back test` is run
- **THEN** Vitest runs, every collected spec file passes, and in particular no suite fails with `ReferenceError: exports is not defined`

#### Scenario: No Node experimental flag is required anywhere

- **WHEN** every `test*` script in `backend/package.json` and `packages/core-back/package.json` is read, together with `vitest.config.ts` and `vitest.config.e2e.ts`
- **THEN** none of them passes `--experimental-vm-modules` or any other `--experimental-*` flag

#### Scenario: The timezone pin survives the runner swap

- **WHEN** a test that depends on the application timezone runs under Vitest
- **THEN** `process.env.TZ` is already `Europe/Madrid` when the test file is evaluated, set by Vitest's own setup rather than inside a test body

#### Scenario: The `graphql` package resolves to a single instance under the e2e config

- **WHEN** `backend/vitest.config.e2e.ts` is read
- **THEN** it aliases the bare specifier `graphql` to `graphql/index.js`, because `graphql@16` ships a CommonJS `main` build and an ESM `module` build with no `exports` map, and without the alias Vite resolves the application's own `import … from 'graphql'` to a different physical instance than `@nestjs/graphql`'s `require('graphql')`

#### Scenario: The dispatcher's test-command guard still accepts the backend command

- **WHEN** a dispatched task declares `Test command: pnpm --filter aurora-back test`
- **THEN** `ALLOWED_TEST_SCRIPT` in `scripts/backlog/guards.ts` accepts the script name unchanged

### Requirement: The backend and the core package lint with oxlint, keeping the cross-BC boundary enforced

The `lint` script of `backend` and of `packages/core-back` MUST invoke oxlint, and `backend/eslint.config.mjs` and `packages/core-back/eslint.config.mjs` MUST NOT exist.

The boundary rules that materialize HR-BRIDGES-002, and the core package's ban on importing `@app/*`, `@api/*`, `@bridges/*`, `@config/*` and `**/backend/src/**`, are carried over onto the oxlint configuration.

#### Scenario: A cross-BC import is flagged by alias

- **WHEN** a file under `backend/src/@app/<bc>/` imports from `@app/<other-bc>/...` and `pnpm back:lint` runs
- **THEN** oxlint reports a boundary violation naming both bounded contexts

#### Scenario: A cross-BC import is flagged by relative path

- **WHEN** the same illegal dependency is written as a relative path that escapes the bounded context
- **THEN** oxlint reports the same boundary violation, so the alias is not the only thing being checked

#### Scenario: The core package still refuses application imports

- **WHEN** a file under `packages/core-back/src` imports from `@app/`, `@api/`, `@bridges/`, `@config/` or `backend/src`
- **THEN** `pnpm --filter @aurorajs.dev/core-back lint` fails naming the forbidden specifier

#### Scenario: The ESLint configuration is gone, not disabled

- **WHEN** `backend/` and `packages/core-back/` are inspected
- **THEN** neither contains an `eslint.config.mjs`, and neither `package.json` declares `eslint` itself or its configuration stack (`@eslint/*`, `typescript-eslint`, `eslint-config-prettier`, `eslint-plugin-prettier`, `globals`)
- **AND** `backend/package.json` still declares `eslint-plugin-boundaries` and `eslint-import-resolver-typescript`, loaded by oxlint's `jsPlugins` to enforce HR-BRIDGES-002, while `packages/core-back/package.json` declares neither plugin and enforces its framework/solution boundary through oxlint's native `no-restricted-imports` rule

### Requirement: The core package is published as an ESM-only major version

`packages/core-back/package.json` MUST declare `"type": "module"`, and its `exports` map MUST expose a single ESM entry point with no CommonJS counterpart.

The format change is breaking for any consumer, so it takes a major version once released. `pnpm release:core-back` MUST be run with the `major` bump after this change merges, and that run produces version `4.0.0`. Only `backend/` consumes the package inside this repository, through `workspace:*`.

#### Scenario: The published manifest is ESM-only

- **WHEN** `packages/core-back/package.json` is read
- **THEN** `type` is `module`, and `exports["."]` declares `types` and `default` with no `require` condition

#### Scenario: The release procedure produces the major version

- **WHEN** `pnpm release:core-back` is run after this change merges
- **THEN** the operator selects `major`, and the resulting published version is `4.0.0`

#### Scenario: The built artifact stays untracked

- **WHEN** `git ls-files packages/core-back/dist` is run
- **THEN** it returns nothing, and the artifact is produced by the package's own `prepare` script

#### Scenario: The backend consumes the package unchanged at the import site

- **WHEN** every import of `'@aurorajs.dev/core-back'` across `backend/src` is inspected
- **THEN** each one names the bare package specifier with no path suffix, and the backend build reports zero errors

### Requirement: The CommonJS-era workarounds are removed, not ported

The migration MUST delete each CommonJS workaround rather than translate it, and MUST NOT introduce a replacement workaround for the same cause.

#### Scenario: The graphql-upload eval is gone

- **WHEN** `backend/src/main.ts` is read
- **THEN** it contains no `eval(` call, and `graphqlUploadExpress` is obtained through a plain dynamic `import(...)`

#### Scenario: No `require` or `__dirname` survives in application code

- **WHEN** `backend/src` and `packages/core-back/src` are searched for `require(`, `import x = require(`, `__dirname` and `__filename`
- **THEN** there are no matches; every former use resolves its path through `import.meta.url` and every former `require` is a static or dynamic `import`

#### Scenario: The jose sub-barrel dodges are gone and the module graph is still intact

- **WHEN** the imports that carried an ESM-workaround comment are inspected, including `o-auth-get-jwks.handler.ts` and `queue-registry.providers.ts`
- **THEN** each one imports the surface it actually needs with no workaround comment left behind
- **AND** `@aurora/modules/authentication/authentication.module.ts` still declares only `PassportModule.register(...)` in its `imports` array, so HR-MODGRAPH-001 holds

#### Scenario: The Jest-only strategy double is gone

- **WHEN** the `aurora-hub` strategy double that existed to keep the `jose` chain out of Jest is looked for
- **THEN** it no longer exists, and the suites that used it pass without it

#### Scenario: A comment does not outlive the workaround it explained

- **WHEN** `backend/src` and `backend/test` are searched for comments describing an ESM or CommonJS workaround
- **THEN** every remaining one names a constraint that is still true

### Requirement: The non-Nest entry points work under the ESM manifest

Every executable entry point of `backend/` other than `nest build` MUST run under `"type": "module"`: the watch and REPL starts, the GraphQL typings generator and the four database scripts.

#### Scenario: The development entry points start

- **WHEN** `pnpm --filter aurora-back start:dev` and `pnpm --filter aurora-back start:repl` are run
- **THEN** each one starts without a module-system error

#### Scenario: The GraphQL typings generator produces the same output

- **WHEN** `pnpm back:graphql:types` is run
- **THEN** it completes and the generated typings file is byte-identical to the one committed before the migration

#### Scenario: The database scripts run

- **WHEN** `pnpm db:check` and `pnpm db:query` are run against a reachable database
- **THEN** each one completes and prints its result, with no module-system error

### Requirement: The specifier rewrite is performed by a committed, idempotent codemod

The rewrite of the roughly 11,400 specifiers MUST be performed by a script committed with the change, and running that script twice over the same tree MUST leave the tree unchanged on the second run.

The script derives barrel-versus-file from the tsconfig `paths` map and from the file system — it reads what the tree already contains and never guesses an author's intent.

#### Scenario: A second run is a no-op

- **WHEN** the codemod is run over an already-rewritten tree and `git status --porcelain` is inspected afterwards
- **THEN** no file is modified

#### Scenario: A rebase is caught up by re-running it

- **WHEN** the branch is rebased onto a `main` that added files with extensionless specifiers, and the codemod is run again
- **THEN** only the newly arrived specifiers are rewritten, and the build reports zero errors

#### Scenario: A directory target and a file target are distinguished by the disk

- **WHEN** the codemod meets `@app/<bc>/<module>` (a directory carrying an `index.ts`) and `@app/<bc>/<module>/domain/<x>.repository` (a file)
- **THEN** it emits `/index.js` for the first and `.js` for the second

#### Scenario: The script carries its own usage documentation

- **WHEN** the directory holding the codemod is inspected
- **THEN** it contains a `README.md` stating what the script rewrites, how to re-run it after a rebase, and what it must not be extended into
