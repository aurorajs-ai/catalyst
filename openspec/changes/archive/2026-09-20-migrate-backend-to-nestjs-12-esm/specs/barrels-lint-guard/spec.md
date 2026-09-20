## ADDED Requirements

### Requirement: An explicit ESM specifier resolves to the TypeScript file that backs it

The linter MUST resolve a specifier ending in `.js` or `/index.js` to the `.ts` file on disk that produces it, so that its governed-unit verdict on an ESM-spelled import is the verdict it gives the extensionless form.

Today `resolveWithExtensions` tries `<base>/index.ts`, `<base>.ts` and `<base>` in that order. `@app/<bc>/<module>/x.service.js` matches none of them, `resolveSpecifier` returns `undefined`, and `classify` maps an unresolvable specifier to `ok` — a deliberate fail-open on zero information. After the backend's specifier rewrite that fail-open would silence HR-BARRELS-004 across the whole backend while every run still exits 0. The `.js` to `.ts` mapping is the one `scripts/packager/monorepo-script-paths.test.mjs` already applies to the emitted template tree.

#### Scenario: A cross-unit deep-path import written with an explicit extension is flagged

- **WHEN** a file in `@app/o-auth/flows` imports `@app/o-auth/access-token/application/create/o-auth-create-access-token.service.js`
- **THEN** the linter reports an HR-BARRELS-004 violation naming the file, the line and the target unit's barrel as the suggested surface

#### Scenario: A barrel import written as `/index.js` is accepted

- **WHEN** a file imports `@app/iam/tag/index.js`
- **THEN** the linter resolves it to that module's `index.ts` and reports no violation

#### Scenario: A sub-barrel import written as `/index.js` is accepted

- **WHEN** a file imports `@aurora/modules/authentication/domain/ports/index.js`
- **THEN** the linter resolves it to the sub-barrel's `index.ts` and reports no violation

#### Scenario: An explicit relative specifier resolves like its extensionless form

- **WHEN** a file imports `'../../application/data-access/application.list-config.js'` and that target is a cross-unit implementation file
- **THEN** the linter resolves the specifier and reports the violation

#### Scenario: The rewritten backend is still measured, not silently clean

- **WHEN** `pnpm hr:lint-barrels` runs over the migrated repository
- **THEN** the count of specifiers it resolves under `backend/src` is unchanged from the count before the rewrite, so an exit code of 0 means the code complies rather than that nothing could be resolved

### Requirement: The bridges structural checks match the explicit specifier form

The three HR-BARRELS-002 anchor checks MUST recognize a target written in explicit ESM form, so that neither the adapter-leak check nor the wiring-surface check loses its subject when the backend's specifiers gain their suffix.

Two of the three match a literal string: `checkAdapterLeakInBarrel` tests for `from './adapters'` and for a specifier ending `.adapter`, and `checkAdaptersImportOutsideCompositionRoots` tests `^@bridges/<bc>/<module>/adapters$`. None of those patterns matches `./adapters/index.js`, `./x.adapter.js` or `@bridges/<bc>/<module>/adapters/index.js`. The third check, the BC-barrel ban, inspects the file system and is unaffected.

#### Scenario: An adapter sub-barrel re-export is flagged in explicit form

- **WHEN** a `@bridges/<bc>/<module>/index.ts` contains `export * from './adapters/index.js'`
- **THEN** the linter reports an HR-BARRELS-002 (002-A) violation naming the leaking export

#### Scenario: An adapter file re-export is flagged in explicit form

- **WHEN** that same barrel contains `export * from './adapters/<x>.adapter.js'`
- **THEN** the linter reports an HR-BARRELS-002 (002-A) violation

#### Scenario: A pure helper re-export stays accepted in explicit form

- **WHEN** that barrel contains `export * from './adapters/validate-redirect-uri.js'`, a helper with no `.adapter` suffix
- **THEN** the linter reports no violation, preserving the exemption it grants the extensionless spelling

#### Scenario: The wiring surface is still refused outside the composition roots

- **WHEN** a handler under `@app/<bc>` imports `@bridges/iam/permission/adapters/index.js`
- **THEN** the linter reports an HR-BARRELS-002 (002-B) violation

#### Scenario: A composition root may still import the wiring surface in explicit form

- **WHEN** `@bridges/bridges.module.ts` or an `@api/**/*.module.ts` imports `@bridges/iam/permission/adapters/index.js`
- **THEN** the linter reports no violation

## MODIFIED Requirements

### Requirement: All literal specifier surfaces are scanned

The linter MUST extract specifiers from static `import`/`export ... from` declarations, dynamic `import('...')` calls with a literal argument, and module-mock calls written as either `jest.mock('...')` or `vi.mock('...')`, so that test doubles cannot silently diverge from the import surface they intercept.

Both mock spellings are covered because the two runners coexist in this repository: `packages/cli` keeps Mocha, the backend's migration to Vitest moves 81 files from `jest.mock` to `vi.mock`, and the frontend already carries 12 `vi.mock` files that the `jest.mock`-only extraction never saw.

#### Scenario: jest.mock deep-path is flagged like an import

- **WHEN** a spec file calls `jest.mock('@app/o-auth/flows/application/session/o-auth-hub-session.service', ...)` and that specifier resolves cross-unit to an implementation file
- **THEN** the linter reports a deep-path violation on the `jest.mock` line

#### Scenario: vi.mock deep-path is flagged identically

- **WHEN** a spec file calls `vi.mock('@app/o-auth/flows/application/session/o-auth-hub-session.service.js', ...)` and that specifier resolves cross-unit to an implementation file
- **THEN** the linter reports the same violation on the `vi.mock` line

#### Scenario: A mock of a module barrel is accepted under either spelling

- **WHEN** a spec file mocks a module's own barrel, written as `jest.mock('@app/hub/app/domain')` or as `vi.mock('@app/hub/app/domain/index.js')`
- **THEN** the linter reports no violation for either form
