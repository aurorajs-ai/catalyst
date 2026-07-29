## Context

`aurora-catalyst-cli` is a published npm package (binary name `catalyst`).
Its current entry point for module code generation is:

```
catalyst load <scope> module --name=<bc>/<module>
```

The verb `load` was chosen to mirror the internal first step
(`loadSchema`, `loadLockFiles`) but it does not describe the user-facing
outcome (producing or regenerating code files). Aurora's codegen is
idempotent — preservation regions, lockfile-aware overwrites, and the
`.origin` review loop assume the command is run repeatedly as the YAML
schema evolves — so the natural verb is `generate`.

Downstream consumers of the CLI are all internal Aurora project setups
and CI scripts maintained by the same team that maintains the CLI. The
codegen-emitted error message at `front.handler.ts:425` is the only
in-tree reference that points users at the old verb; updating it is part
of this change. Migration cost for external consumers is a one-line
`sed`. Given that, the project trades the operational ceremony of an
alias + deprecation cycle for a clean contract from day one of `2.x`.

## Goals / Non-Goals

**Goals:**

- Rename the user-facing command verb from `load` to `generate` to match
  industry conventions (`ng generate`, `nest generate`, `rails generate`,
  `hygen generate`) and align with the spec naming
  (`frontend-module-generator`, `sequelize-repository-generator`).
- Remove `catalyst load` outright. No oclif alias, no runtime
  deprecation path, no transitional code. The next published version is
  `2.0.0` and the contract is the new one, full stop.
- Update every documentation surface (README, generated `docs/`, codegen
  error messages, archive memos generated forward) to reference the new
  verb.
- Formalize the CLI command surface as an OpenSpec capability so future
  changes (for example, the deferred AI-friendly JSON output discussed
  separately) have a clean home for their deltas.

**Non-Goals:**

- Preserving any backwards-compatibility shim for `catalyst load`. The
  user explicitly chose a clean break and accepted the one-line `sed`
  migration cost for downstream consumers.
- Designing or implementing a non-interactive / machine-readable output
  mode (`--json`, structured logging, an `origin` subcommand for managing
  `.origin` files). This is acknowledged as the natural next step but is
  explicitly out of scope and will be proposed separately.
- Renaming internal helpers such as `loadSchema`, `loadLockFiles`, or any
  `*-loader.ts` file. Those describe "read into memory", which is a
  different verb from "generate output", and conflating them would
  damage the semantics of the codebase.
- Touching historical artifacts (CHANGELOG entries below the new
  "Unreleased" section, archived `openspec/changes/archive/**` memos,
  prior commit messages). They reference `aurora load` as a historical
  fact; rewriting them would be revisionist.
- Performing the actual `2.0.0` version bump. Versioning is handled by
  the existing release workflow; this change only flags the breaking
  status in `CHANGELOG.md` under "Unreleased".

## Decisions

### Decision 1: Hard rename to `generate`; the `load` verb is removed outright

**Choice:** New class `Generate` lives at
`src/commands/generate/index.ts`. The old `src/commands/load/`
directory is deleted entirely. No `static aliases = ['load']` is
registered. After this change, `catalyst load …` returns oclif's
standard "command not found" diagnostic. The next published release is
`2.0.0` per SemVer.

**Rationale:**

- `generate` matches the user-facing outcome (the command emits files),
  not the internal first step (the command reads a YAML schema).
- The CLI consumers are internal Aurora projects; migration is a
  one-line `sed` in their scripts. There is no large external user base
  whose tooling would silently break.
- An alias + deprecation cycle adds permanent surface area (the alias
  itself, the detection logic in `run()`, the warning copy, the test
  scenarios, the timer until removal). For an internal-tool rename, the
  ceremony costs more than it saves.
- The version bump to `2.0.0` is the formal SemVer signal that the
  contract changed. Downstream consumers see it explicitly in their
  `pnpm update` output — there is no "silent break" scenario.

**Alternatives considered:**

- **Alias + deprecation warning** (the original recommendation in
  conversation). Rejected by the user after explicit deliberation:
  internal-only consumers, one-line migration, prefer a clean contract
  on the `2.x` major.
- **`sync`** (verb borrowed from `kubectl apply` / Terraform). More
  precise semantically (YAML is the source of truth, code reflects it,
  preservation regions handle drift) but conflicts with the `sheets
  push`/`pull`/`diff` model already in the CLI. Rejected on consistency
  grounds.
- **`scaffold`**. Implies initial creation; misleading for the
  regeneration-dominant workload. Rejected.
- **`apply`**. Too infrastructure-flavored (Terraform, kubectl). Rejected
  on cognitive-load grounds — the audience is full-stack developers, not
  SREs.

### Decision 2: Promote the CLI command surface to a first-class OpenSpec capability

**Choice:** Create `openspec/specs/module-generation-cli/spec.md` with
requirements that codify the command verb, the positional-argument
grammar, the alias policy, and the deprecation warning. Future CLI
surface changes (the deferred `--json` mode, the eventual `origin`
subcommand, flag additions, etc.) land as deltas to this capability.

**Rationale:**

- The CLI verb IS a contract with users; treating it as "just an
  implementation detail" historically left it unspecified and made this
  rename feel ad-hoc. Promoting it to a capability with explicit
  requirements is the OpenSpec idiomatic answer.
- Gives the deferred AI-friendly mode (discussed separately) a clean
  home — that proposal can land as a single delta against
  `module-generation-cli` rather than touching multiple generator specs.
- The spec stays small for now (verb + positional grammar + alias
  policy). It is not exhaustive — flag definitions, output format, and
  exit codes can be added incrementally as later changes require.

**Alternatives considered:**

- **No new capability, no spec changes.** Cleaner for the immediate
  diff but breaks OpenSpec's dependency graph (`tasks` requires
  `specs`), and leaves the CLI verb uncodified — making the next CLI
  change feel just as ad-hoc as this one.
- **Modify `frontend-module-generator` to add a requirement about the
  command verb.** Rejected — bleeds CLI concerns into a generator spec
  whose scope is "what files the front-end generator emits".

### Decision 3: Documentation flow uses `pnpm prepack`; stale `docs/load.md` deleted manually

**Choice:** After renaming the command class, run `pnpm prepack` to
regenerate `oclif.manifest.json` and the per-topic doc files. Delete
`docs/load.md` manually as part of the change (oclif does not prune
removed doc files). Update the `README.md` pointer from
`[catalyst load](docs/load.md)` to `[catalyst generate](docs/generate.md)`.

**Rationale:**

- `pnpm prepack` is the established docs flow; bypassing it for this
  change would create inconsistency.
- Manual deletion is one line in `tasks.md` and prevents `docs/load.md`
  from lingering as a stale entry pointing to a removed command.

## Risks / Trade-offs

- **Risk:** Downstream consumers (Aurora project setups, CI pipelines)
  invoking `catalyst load …` break immediately after upgrading to the
  `2.0.0` release. **Mitigation:** the version bump to `2.0.0` is the
  explicit SemVer signal; consumers control when they upgrade. The
  `CHANGELOG.md` "Unreleased" entry must clearly state the breaking
  surface and the migration (`sed -i 's/catalyst load/catalyst generate/'`
  on the relevant scripts). Because the consumers are all in-house,
  rollout can be coordinated.

- **Risk:** Documentation drift in the codegen-emitted error message at
  `front.handler.ts:425`. If we update only the new code path and miss
  the embedded user-facing string, users hitting the error will be told
  to run a command that no longer exists.
  **Mitigation:** include the string update in `tasks.md` as an
  explicit step; verify with `rg 'aurora load|catalyst load' src/`
  after the rename returns no live (non-archive) hits.

- **Trade-off:** Introducing a new OpenSpec capability for a one-shot
  rename is more ceremony than the change requires in isolation. We
  accept the ceremony because (a) OpenSpec's dependency graph requires
  specs to unblock tasks, (b) the capability will be reused by the
  deferred AI-friendly mode, and (c) the alternative (no spec, ad-hoc
  rename) sets a precedent of CLI changes bypassing the spec process.

## Migration Plan

1. Land this change behind a single commit (or short PR) covering
   class rename, directory deletion, error-string update, doc
   regeneration, and the breaking-change `CHANGELOG.md` entry.
2. After merge, the release workflow bumps the package to `2.0.0` and
   publishes.
3. Communicate the breaking change in the release notes. The CHANGELOG
   entry is the primary channel; the version bump is the secondary
   (and primary for tooling like `pnpm outdated`).
4. Downstream Aurora project setups update their scripts in lockstep
   (one-line `sed`).

**Rollback:** revert the commit. Because there is no alias keeping
`load` alive, a revert is the only way to restore the old verb.
Consumers who already upgraded to `2.0.0` would need to pin back to
`1.x` until a corrected major release ships.

## Open Questions

_None at this time._
