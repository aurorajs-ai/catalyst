# Archive memo — rename-load-command-to-generate

## What landed

- Hard-renamed the oclif command `catalyst load` to `catalyst generate`
  (commit `7be07b2`, branch `main`).
- New OpenSpec capability `module-generation-cli` materialized into
  `openspec/specs/module-generation-cli/spec.md` as part of this archive.
  Future CLI-surface changes (verb additions, flag changes, output-mode
  toggles) should land as deltas to this capability.
- The directory `src/commands/load/` was deleted outright. No alias, no
  deprecation warning, no transitional shim.

## Breaking nature and SemVer

This is a **BREAKING CHANGE**. The next published version of
`@aurorajs.dev/catalyst-cli` MUST be `2.0.0` per SemVer. Any consumer
upgrading from `1.x` will see oclif's `Error: Command load not found.`
on first invocation if they have not migrated.

The bump to `2.0.0` itself is performed by the release workflow, not by
this change.

## Downstream migration (one-liner)

```sh
# For shell scripts and CI configs
sed -i 's/catalyst load /catalyst generate /g' <files>

# For docs / READMEs that reference `aurora load …`
sed -i 's/aurora load /aurora generate /g' <files>
```

The trailing space matters — it prevents matching unrelated tokens like
`catalyst loader` (none exist today, but the safer form is cheap).

All flags, positional arguments, and runtime behavior are preserved
verbatim. Only the verb changed.

## Regeneration impact

None. This change does not modify any generator template, lockfile
contract, preservation-region marker, or emitted file shape. Modules
regenerated after `2.0.0` will produce byte-identical output to those
regenerated on `1.x` (assuming the same source YAML and the same
preservation-region edits). The only user-visible change is the verb
typed at the command line.

The one user-facing generator string that referenced the old verb —
`front.handler.ts` SPEC-15 embedSupport error — now points at the new
verb (`aurora generate front module --name=…`). This is the only
generator-emitted prose that needed updating.

## Follow-up (deferred, separate proposal expected)

During the design conversation we identified a follow-up that is
intentionally out of scope here: making the CLI AI-consumable.

- Add a `--json` flag to `generate` that emits a stable, parseable
  report of generated / overwritten / origin-file outcomes to stdout,
  with no chalk and no emoji.
- Add a sibling `catalyst origin` subcommand (`origin list`,
  `origin diff`, `origin accept`, `origin reject`, `origin ignore`)
  that lets an AI agent post-process `.origin` files non-interactively
  without re-entering the inquirer prompts.
- Auto-detect non-TTY / `AURORA_AI=1` and degrade the default output to
  JSON.

Those changes should land as deltas to `module-generation-cli` — the
capability that this change materialized.

## Cross-references

- Proposal & design: `openspec/changes/archive/<this-folder>/proposal.md`
  and `design.md`.
- Materialized capability: `openspec/specs/module-generation-cli/spec.md`.
- Commit: `7be07b2 feat(cli)!: rename load command to generate`.
- CHANGELOG entry: see `CHANGELOG.md` under "Unreleased" (BREAKING
  CHANGE in the "Changed" section).
