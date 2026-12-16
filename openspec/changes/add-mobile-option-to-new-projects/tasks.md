# Tasks

Writers follow `superpowers:test-driven-development`: the test task of each pair fails before its implementation task starts.

## 1. Mobile application without a fixed process

- [x] 1.1 Move the shell tests that need the example process beside it, and leave in `app.spec.ts`, `launcher.spec.ts` and `lang.spec.ts` only tests that need no process nor its translations; verify the count of tests does not drop with `pnpm mobile:test`
- [x] 1.2 Create `processes/project-processes.ts` and make `app.config.ts` and `app.routes.ts` read it (D5); verify that neither file names a process and `pnpm mobile:test` and `pnpm mobile:build` pass
- [x] 1.3 Make the native camera and photo texts (Info.plist, both `InfoPlist.strings`) describe photos in general, not the example item; verify with a search for item wording
- [x] 1.4 Generate the GraphQL types before start, build and test in `mobile/package.json` (D6); verify that deleting `aurora.types.ts` and running `pnpm mobile:build` recreates it

## 2. Mobile template in the packager

- [x] 2.1 Write failing packager tests: application tree without `processes/operator`, `fixture`, `automation`, symlinks, build output or `aurora.types.ts`; empty `project-processes.ts`; tokens in every declared file; `applicationCode` `aurora`; `@aurorajs.dev/core-front` at the same version as the frontend template; dotfiles undotted
- [x] 2.2 Implement the mobile step and register it in `publish.mjs`; verify the tests of 2.1 pass with `pnpm test:packager`
- [x] 2.3 Write failing tests for the mobile version of the shared root files and for the files that exist only with mobile, and keep the existing tests that pin the base template unchanged
- [x] 2.4 Implement the mobile version of the root files in `monorepo.mjs` (D1); verify `pnpm test:packager` passes and a packager run leaves `templates/monorepo`, `templates/backend` and `templates/frontend` without changes other than those caused by edited sources
- [x] 2.5 Commit the generated template, extend `cli-template-drift-check.yml` and its path test to `mobile/**` and `templates/mobile`; verify two packager runs give identical output
- [x] 2.6 Document the template in `scripts/packager/README.md`: what belongs in it, what does not and how to regenerate it

## 3. CLI option and lockfile

- [x] 3.1 Write failing tests for the `mobile` lockfile field: absent, valid, malformed, unknown entry, rewrite, and unchanged bytes without it
- [x] 3.2 Implement the field in the lockfile contract; verify the tests of 3.1 pass
- [x] 3.3 Write failing tests for the render: with mobile, without it, identity on every declared file, name with special characters, executable `gradlew`, and the real template with no token left
- [x] 3.4 Implement the mobile copy and the token replacement in `renderScaffold` (D1, D3, D4); verify the tests of 3.3 pass
- [x] 3.5 Write failing tests for `upgrade`, `add` and `pipeline`: each keeps `mobile/` when the lockfile declares it, none adds it otherwise, and a project `mobile/` folder without the field is untouched
- [x] 3.6 Pass the lockfile choices as one object through the render and its three callers (D2); verify the tests of 3.5 pass
- [x] 3.7 Write failing tests for `--mobile` and `--mobile-name`: validation before any write, default name, and stored values
- [x] 3.8 Implement the options and the next-steps message of `catalyst new`; verify `pnpm cli:test` passes
- [ ] 3.9 Document the option and the lockfile field in `packages/cli/README.md` and the `catalyst-cli` skill

## 4. Documentation shipped with the project

- [ ] 4.1 Update `mobile/CLAUDE.md` and `mobile/README.md`: which files reach a project, where to register a process, `cap sync` before the first native build, sign-in with the seeded application; verify that every command named exists in a generated project
- [ ] 4.2 Make the `catalyst-mobile` skill usable without the example process and regenerate the skill registry; verify no shipped text points to a file the project lacks

## 5. Continuous integration

- [ ] 5.1 Add the mobile job to `scaffold-build-check.yml` (create with `--mobile`, add `identity`, mobile build, mobile tests, palette check, upgrade reports up to date) and the absence check to the existing job, with their path filters; verify by running the same steps locally with the packed CLI

## 6. Integration

- [ ] 6.1 Create a project with `--mobile` from the packed CLI, install `identity`, and check on an Android emulator and an iOS simulator: it installs, shows the project name, uses the project identifier, signs in against its own backend and shows the "no process" explanation; check that the web application still signs in; record the evidence
- [ ] 6.2 Create a project without the option with the CLI of `main` and with this one, and verify that the two trees differ only in files whose source this change edited
- [ ] 6.3 SPEC CONFORMITY: a read-only verifier in fresh context classifies every requirement and scenario of the delta specs as implemented, partial or missing, with file and test as evidence; gaps go back to implementation
- [ ] 6.4 SECURITY REVIEW: `/security-review` over the diff in fresh context (OAuth client configuration of the generated application and input written into native files); confirmed findings are fixed
- [ ] 6.5 FINAL: `judgment-day` with two blind judges and `/code-review high` over the diff, in fresh context; every severe finding is verified, fixed and judged again once

## Workflow follow-up

- Archive the change and record the processes, business rules and technical documentation results in T-499.
