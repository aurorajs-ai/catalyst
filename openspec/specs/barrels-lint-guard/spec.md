# barrels-lint-guard Specification

## Purpose

Deterministic lint that materializes the anchor patterns of HR-BARRELS-001/002: a governed-unit discriminant over import/export/`jest.mock` specifiers, structural checks for the `@bridges` two-surface policy, catalog-driven severity, incremental/full scan modes, and three consumption surfaces (PostToolUse hook, pre-commit staged lint, full CI/audit run). Implemented at `scripts/harness-rules/lint-barrels.ts` (`pnpm hr:lint-barrels`).

## Requirements

### Requirement: Governed-unit discriminant classifies import specifiers

The linter SHALL classify every extracted specifier by resolving it to an absolute path (tsconfig path aliases and relative specifiers alike) and comparing the governed unit of the importing file against the governed unit of the target. Governed units are `<alias>/<bc>/<module>` under `backend/src/@api|@app|@bridges`, `@aurora/modules/<module>` under `backend/src/@aurora`, `apps/<bc>/<module>` under the frontend admin domain, and — added by this change — each declared public surface of the frontend `@aurora` layer (the group surfaces and the per-module surfaces named by the explicit alias table in `frontend/tsconfig.json`). A target outside any unit, or inside the same unit as the importer, is never a violation; a cross-unit target MUST resolve to the unit's barrel (`index.ts`) or to a public sub-barrel (a directory carrying its own `index.ts`) — a cross-unit target that resolves to an implementation file is a violation, reported against `HR-BARRELS-003`, the active rule that supersedes the derogated `HR-BARRELS-001`.

The frontend `@aurora` root barrel `frontend/src/@aurora/index.ts` is itself an accepted target: it remains the surface the lazily-loaded consumers import, and the eager-payload constraint on it is enforced by the import-surface capability, not by this linter.

#### Scenario: Cross-unit deep-path import is flagged

- **WHEN** a file in `@app/o-auth/flows` imports `@app/o-auth/access-token/application/create/o-auth-create-access-token.service`
- **THEN** the linter reports an HR-BARRELS-003 violation identifying the file, the line, and the target unit's barrel as the suggested surface

#### Scenario: Sub-barrel import is accepted

- **WHEN** a file imports `@aurora/modules/authentication/domain/ports` (a directory with its own `index.ts`)
- **THEN** the linter reports no violation

#### Scenario: Unit-less target is accepted without a whitelist

- **WHEN** a file imports `@api/graphql`, `@api/iam/iam.module`, `@app/hub/hub.seed`, or `@aurora/services/bootstrap-gate`
- **THEN** the linter reports no violation, because the target resolves outside every governed unit

#### Scenario: Relative import escaping its module is flagged

- **WHEN** a frontend file in `apps/o-auth/client` imports `../../application/data-access/application.list-config`
- **THEN** the linter resolves the relative specifier, detects the cross-unit implementation-file target, and reports an HR-BARRELS-003 violation

#### Scenario: Same-unit import is accepted regardless of form

- **WHEN** a file imports a sibling implementation file of its own module, via a relative path or via an alias deep-path
- **THEN** the linter reports no violation

#### Scenario: Frontend `@aurora` sub-barrel alias is accepted

- **WHEN** a frontend file imports `@aurora/components`, `@aurora/lib`, or `@aurora/modules/health`
- **THEN** the linter reports no violation, because each specifier resolves to that surface's own `index.ts`

#### Scenario: Frontend `@aurora` root barrel is accepted

- **WHEN** a frontend file imports symbols `from '@aurora'`
- **THEN** the linter reports no violation

#### Scenario: Relative escape into a frontend `@aurora` implementation file is flagged

- **WHEN** a file outside the frontend `@aurora` layer reaches an implementation file inside it by a relative specifier, bypassing the alias table
- **THEN** the linter reports an HR-BARRELS-003 violation naming the surface's barrel as the suggested target

### Requirement: All literal specifier surfaces are scanned

The linter MUST extract specifiers from static `import`/`export ... from` declarations, dynamic `import('...')` calls with a literal argument, and `jest.mock('...')` calls, so that test doubles cannot silently diverge from the import surface they intercept.

#### Scenario: jest.mock deep-path is flagged like an import

- **WHEN** a spec file calls `jest.mock('@app/o-auth/flows/application/session/o-auth-hub-session.service', ...)` and that specifier resolves cross-unit to an implementation file
- **THEN** the linter reports an HR-BARRELS-001 violation on the `jest.mock` line

### Requirement: Bridges two-surface policy is checked structurally

The linter SHALL enforce the three HR-BARRELS-002 anchor patterns: (a) a `backend/src/@bridges/<bc>/<module>/index.ts` containing `export * from './adapters'` or re-exporting a `*.adapter` file is a violation; (b) an import of `@bridges/<bc>/<module>/adapters` from a file that is not `@bridges/providers/*.bridge.ts`, `@bridges/bridges.module.ts`, or an `@api/**/*.module.ts` is a violation; (c) the existence of a `backend/src/@bridges/<bc>/index.ts` BC barrel is a violation.

#### Scenario: Adapter leaked into a consumption barrel

- **WHEN** a `@bridges/<bc>/<module>/index.ts` re-exports anything from its `adapters/` directory
- **THEN** the linter reports an HR-BARRELS-002 violation naming the leaking export

#### Scenario: Wiring surface imported outside composition roots

- **WHEN** a handler in `@app/<bc>` imports `@bridges/iam/permission/adapters`
- **THEN** the linter reports an HR-BARRELS-002 violation

### Requirement: Exit code maps to catalog severity dynamically

The linter MUST read each rule's `state` and `severity` from `cliter/harness-rules-index.json` at startup and derive its exit code from the worst violated rule: any violation of a `blocking` rule yields exit 1, violations of `informational` rules only yield exit 2, and a clean run yields exit 0. Checks belonging to a rule whose state is not `active` SHALL be skipped entirely. Because `HR-BARRELS-001` becomes `derogated` in this change, the deep-path checks MUST be attributed to `HR-BARRELS-003` so they keep running; leaving them attributed to the derogated identifier would silently disable them.

#### Scenario: Informational violations do not break the build

- **WHEN** a run finds only HR-BARRELS-003 violations and the index lists HR-BARRELS-003 as `informational`
- **THEN** the linter prints the findings and exits with code 2

#### Scenario: Blocking violation fails the run

- **WHEN** a run finds an HR-BARRELS-002 violation and the index lists HR-BARRELS-002 as `blocking`
- **THEN** the linter exits with code 1

#### Scenario: Derogated identifier no longer drives any check

- **WHEN** the index lists HR-BARRELS-001 with state `derogated` and HR-BARRELS-003 with state `active`
- **THEN** the deep-path checks still run, attributed to HR-BARRELS-003, and no check is skipped as a side effect of the derogation

### Requirement: Generated files are reported separately and never fail the run

Findings in files carrying the `@aurora-catalyst-generated` header MUST be reported in a distinct informational section attributed to the generator, and SHALL NOT contribute to the exit code, because the fix belongs to the CLI template, not to the emitted file.

#### Scenario: Generated file with a deep-path import

- **WHEN** a scanned file whose first lines contain `@aurora-catalyst-generated` holds a cross-unit deep-path import
- **THEN** the finding appears under the generated-files section and the exit code is unaffected by it

### Requirement: Incremental and full scan modes

The linter SHALL accept an explicit file list as CLI arguments (linting exactly those files) and, when invoked without arguments, SHALL scan all governed roots in both backend and frontend.

#### Scenario: Staged-files invocation from pre-commit

- **WHEN** the pre-commit hook passes the staged `.ts` files as arguments
- **THEN** only those files are scanned and the exit semantics above apply to that subset

#### Scenario: Full repository audit

- **WHEN** `pnpm hr:lint-barrels` runs without arguments
- **THEN** every `.ts` file under the governed backend and frontend roots is scanned

### Requirement: PostToolUse hook surfaces findings to the agent with severity-aware semantics

The PostToolUse adapter MUST lint only the file just written, and translate findings into hook output: a `blocking`-rule violation produces `decision: "block"` with an actionable reason (rule id, line, suggested barrel), while `informational` findings are injected as `additionalContext` without blocking. The adapter SHALL fail open: linter crashes, non-TypeScript files, and files outside governed roots never block the agent.

#### Scenario: Agent writes a deep-path import

- **WHEN** the agent edits a backend file introducing a cross-unit deep-path import (HR-BARRELS-003, informational)
- **THEN** the hook returns `additionalContext` describing the violation and the suggested barrel, and the agent's turn continues

#### Scenario: Linter crash does not block the agent

- **WHEN** the lint script exits abnormally during the hook invocation
- **THEN** the hook reports nothing and the write stands

#### Scenario: Agent writes a frontend `@aurora` deep-path import

- **WHEN** the agent edits a frontend file introducing a relative specifier that reaches an implementation file inside the frontend `@aurora` layer
- **THEN** the hook returns `additionalContext` naming HR-BARRELS-003 and the declared sub-barrel alias to use instead

### Requirement: Repository lints clean after the sweep

After the accompanying sweep, a full `pnpm hr:lint-barrels` run on the repository MUST exit 0: every pre-existing cross-unit deep-path import (backend o-auth token services, `resolve-authentication-mode`, `mailer-smtp-transport.service`, frontend case-8 relative escapes) is migrated to a barrel or public sub-barrel, with `jest.mock` specifiers and `import type` declarations migrated in the same step, and missing symbols exposed on their module barrels.

#### Scenario: Guard lands green

- **WHEN** `pnpm hr:lint-barrels` runs without arguments on the merged change
- **THEN** it exits 0 with no violations outside the generated-files informational section

#### Scenario: Authentication consumer does not drag the module

- **WHEN** `o-auth-get-jwks.handler.ts` is migrated off its deep-path import of `resolve-authentication-mode`
- **THEN** it imports from the `@aurora/modules/authentication/domain` sub-barrel, not from the root barrel that re-exports `authentication.module` and the guards

### Requirement: Repository lints clean after the import-surface migration

A full `pnpm hr:lint-barrels` run MUST NOT gain a single non-generated violation from this change, and the migrated files MUST lint clean when addressed by path, so the new import style is confirmed to produce no violation rather than merely assumed to.

This requirement deliberately does NOT demand an exit code of 0 from the full run. An earlier draft did, on the false premise that the repository lints clean today. It does not, and never did: the full run exits 2 with 24 non-generated informational findings — 15 in frontend app files (`apps/reporting`, `apps/production-planning`, `apps/queue-manager`) and 9 in the backend (six `aurora-hub-consumer.adapter` spec imports, two `business-partner-portal`, one `o-auth/flows/.../get-jwks.handler.ts`) — plus 178 in CLI-generated files, which the exit code ignores by design. None of the 24 is touched by this change. Demanding exit 0 would force this change to repair 24 unrelated files in three bounded contexts it has no business in, which is how a focused change becomes an unreviewable one. The debt is real and belongs to its own change; the contract here is that this change does not add to it.

#### Scenario: The change adds no non-generated violation

- **WHEN** `pnpm hr:lint-barrels` runs without arguments on the merged change
- **THEN** the set of files reported in the non-generated section is a subset of the set reported before the change
- **AND** no file this change touched appears in it

#### Scenario: The new import style produces no finding

- **WHEN** the migrated eager files and the new adapters sub-barrel are linted explicitly by path
- **THEN** no HR-BARRELS-002 or HR-BARRELS-003 violation is reported for any of them
