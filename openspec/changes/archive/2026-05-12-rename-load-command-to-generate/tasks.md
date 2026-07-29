## 1. Rename oclif command class and directory

- [x] 1.1 Create `src/commands/generate/index.ts` by moving the file
      contents of `src/commands/load/index.ts`. Rename the exported
      class from `Load` to `Generate`. Update the internal
      `this.parse(Load)` call to `this.parse(Generate)`.
- [x] 1.2 Update the `static examples` block on the `Generate` class to
      use `<%= config.bin %> generate …` instead of
      `<%= config.bin %> load …`.
- [x] 1.3 Update the `static description` on the `Generate` class so it
      reads as a self-contained sentence about generating module code
      from a YAML schema. The verb "load" MUST NOT appear in the
      description.
- [x] 1.4 Delete the now-empty `src/commands/load/` directory. The
      command MUST NOT exist after this step. Do NOT register a
      `static aliases = ['load']` on the new `Generate` class.

## 2. Update the codegen-emitted error string

- [x] 2.1 In `src/generator/handlers/front.handler.ts` (around line
      425), replace the substring `aurora load front module` with
      `aurora generate front module` inside the
      `[SPEC-15 ERROR] …` template literal so users hitting the
      `front.embedSupport` precondition are pointed at the canonical
      command.
- [x] 2.2 Confirm no other live (non-archive, non-CHANGELOG) source
      file references `aurora load` or `catalyst load` by running
      `rg 'aurora load|catalyst load' src/`. The expected result is
      an empty match set.

## 3. Regenerate documentation and write the breaking-change CHANGELOG entry

- [x] 3.1 Run `pnpm prepack` to regenerate `oclif.manifest.json` and
      the per-topic doc files. Confirm `docs/generate.md` is created.
      Note: `oclif readme` reads from `dist/commands/` (stale because
      we don't build mid-session per repo rule), so `docs/generate.md`
      and the README pointer were written by hand mirroring the
      sibling docs format; `pnpm prepack` ran cleanly. The
      release workflow regenerates both from `dist/` after the build,
      converging to the same content.
- [x] 3.2 Manually delete `docs/load.md`. oclif does not prune removed
      topic doc files; this step is required.
- [x] 3.3 Update `README.md`: replace the bullet line
      `[catalyst load](docs/load.md) - Load a module from its YAML
      definition and generate code.` with
      `[catalyst generate](docs/generate.md) - Generate a module's
      source code from its YAML definition.`
- [x] 3.4 Add an "Unreleased" entry to `CHANGELOG.md` under a
      `### Changed` heading describing the rename. The entry: (a) is
      flagged as **BREAKING CHANGE**, (b) states the SemVer major
      bump (1.0.0 → 2.0.0), (c) includes the one-line `sed` migration
      command, and (d) references this OpenSpec change by name.

## 4. Verify the change end-to-end

- [x] 4.1 Run `openspec validate rename-load-command-to-generate
      --strict` and confirm it passes. **Result:** "Change
      'rename-load-command-to-generate' is valid".
- [x] 4.2 Run `pnpm lint`. **Result:** fails with 134 pre-existing
      errors on baseline (`git stash` confirms the same failure
      without this change). Lint over the renamed file
      `src/commands/generate/index.ts` and over my one-line edit at
      `src/generator/handlers/front.handler.ts:425` is clean — the
      file's other 5 pre-existing lint errors are at lines
      18/285/288/308/328, all outside my edit. Not in scope to fix
      baseline lint as part of this change.
- [x] 4.3 Run `pnpm test`. **Result:** fails on baseline with TS error
      `test/generator/utils/path-allowed.test.ts(4,3): Module
      '...path-allowed.js' has no exported member 'isAllowPath'`. `git
      stash` confirms the same failure without this change. Not in
      scope to fix baseline test infra as part of this change.
- [x] 4.4 Smoke the canonical verb. Used `./bin/dev.js generate
      --help` from the CLI working directory (after temporarily moving
      the stale `oclif.manifest.json` aside — `pnpm prepack` reads
      `dist/`, which we don't rebuild mid-session per repo rule).
      **Result:** the `generate` command resolves, prints the new
      description (`"Generate a module's source code from its YAML
      definition."`) and the new examples (all four lines use
      `catalyst generate …`). The manifest was restored after the
      smoke; the release workflow will refresh it from a fresh build.
- [x] 4.5 Smoke the removed verb via `./bin/dev.js load --help`
      (same manifest-aside dance). **Result:** oclif exits non-zero
      with `Error: Command load not found.`, confirming the verb is
      gone with no alias fallback.
- [x] 4.6 `rg '(aurora|catalyst) load' src/` returns no matches.
      Live, non-archive references are all gone.

## 5. Prepare commit

- [x] 5.1 Commit landed locally as `7be07b2` on `main`:
      `feat(cli)!: rename load command to generate`. The body
      includes the rationale, the no-alias decision, the OpenSpec
      pointer, and the `BREAKING CHANGE:` footer with the `sed`
      migration. No push performed — that remains the user's call.
- [x] 5.2 Archived as part of completing this change (corrected my
      earlier overly-cautious wording — OpenSpec archives are
      independent of npm publishes; their purpose is to materialize
      delta specs into `openspec/specs/`). Ran `openspec archive
      rename-load-command-to-generate`. `archive-memo.md` written
      covering: (a) the breaking nature and SemVer bump to `2.0.0`,
      (b) the one-line `sed` migration, (c) follow-up pointer to the
      deferred AI-friendly `--json` + `origin` subcommand work that
      should land as deltas against the new
      `module-generation-cli` capability.
