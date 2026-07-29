## MODIFIED Requirements

### Requirement: Shared dependencies resolve to a single copy

Every dependency declared as a peer by `packages/core-back` MUST resolve to exactly one physical file whenever both the backend and the package can resolve it AND the package references it at runtime. The check classifies each declared peer into one of four classes: SHARED (both sides resolve to the same file — the goal), DUPLICATED (both resolve, to different files — the only failing class), NOT-RESOLVABLE-FROM-CONSUMER (the consumer cannot resolve it at all — reported, never fatal), and TYPE-ONLY (both resolve to different files, but the package's built output never references it — reported, never fatal).

Those peers the backend cannot resolve — `exif-reader`, `lodash`, `sharp`, `uuid`, `uuid-validate` — are never declared by the backend and do not resolve from it: the only copies in the tree live inside `packages/core-back/node_modules`. Three of them (`exif-reader`, `lodash`, `sharp`) are there because the package also declares them as `devDependencies`; only `uuid` and `uuid-validate` are installed solely by `.npmrc`'s `auto-install-peers=true`. All five are plain dependencies wearing a peer label and carry no singleton requirement, so the check classifies them as reported-not-failed — nothing is duplicated when nothing resolves. Reclassifying those five from `peerDependencies` to `dependencies` is a stated non-goal.

TYPE-ONLY exists because a singleton requirement is a RUNTIME property. `@nestjs-modules/mailer` is declared as a peer and is resolvable from both sides, but `packages/core-back` imports only the `TransportType` type from it: the compiled `dist/**/*.js` contains no reference to the package, only the emitted `dist/**/*.d.ts` does. TypeScript erases type imports, so two physical copies cannot produce two class identities, cannot break `instanceof`, and cannot break NestJS dependency injection — the three failure modes DUPLICATED exists to prevent. Classifying it as DUPLICATED was technically accurate about the tree and misleading about the consequence.

The distinction MUST be derived mechanically from the package's built output, never from a hand-maintained exception list: a list would silently grant an exemption to a peer that later gains a runtime reference.

Two independent installs can never satisfy the singleton property for any peer, because pnpm keys its store by resolved peers. One install satisfies it only while the declared version ranges agree: a skew forks the peer hash and splits a package in two even at an identical version. A peer hash also forks when an unrelated workspace member introduces a new transitive peer — bringing the CLI in forked `@nestjs-modules/mailer` this way, via `supports-color` reaching it through oclif's `debug`. The property is therefore guarded by a committed check, not established once.

#### Scenario: Both sides resolve a peer to the same file

- **WHEN** a peer declared by `packages/core-back` that the backend can resolve is looked up by walking `node_modules` upward — the lookup Node performs at runtime, minus `NODE_PATH` and the global folders — once from `backend/src` and once from `packages/core-back/dist`
- **THEN** both walks return the same absolute path

> **Not `require.resolve`.** `createRequire().resolve` honours `NODE_PATH`, and several launchers export pnpm's global last-resort fallback in it, where every package in the store is reachable from anywhere. Measured through it, the same tree reported `20 SHARED · 0 NOT-RESOLVABLE` instead of the true `15 · 0 · 5`. A check whose verdict changes with the launcher measures the launcher, not the tree, so the lookup is performed by hand.

#### Scenario: A version-range skew that forks a peer fails the check

- **WHEN** the backend and the package declare ranges that resolve a shared peer to two different files, whether by version or by a forked pnpm peer hash, and the package references that peer in its built JavaScript
- **THEN** the check classifies it as duplicated and exits non-zero

#### Scenario: A peer the consumer never declares is reported, not failed

- **WHEN** the check runs against one of the five peers the backend cannot resolve
- **THEN** it is classified as not resolvable from the consumer and reported as a pre-existing, separately tracked gap, and the check still exits zero

#### Scenario: A peer forked but never referenced at runtime is reported, not failed

- **WHEN** a declared peer resolves to two different files from the two sides, and no file under the package's built `dist` references that package outside of type declarations
- **THEN** it is classified TYPE-ONLY and reported as carrying no singleton requirement, and the check still exits zero

#### Scenario: The same peer gaining a runtime reference stops being exempt

- **WHEN** a peer previously classified TYPE-ONLY acquires a reference in the package's built JavaScript, while still resolving to two different files
- **THEN** it is classified DUPLICATED and the check exits non-zero, because the exemption is derived from the built output rather than from a stored list

#### Scenario: The shared class has a single identity

- **WHEN** `ConfigService` is imported from the backend and from core-back and the two references are compared with `===`
- **THEN** they are the same class

#### Scenario: The duplicate-declaration typecheck error disappears

- **WHEN** `tsc --noEmit` runs over the backend project
- **THEN** it reports zero errors, and in particular no TS2345 naming a private property declared twice
