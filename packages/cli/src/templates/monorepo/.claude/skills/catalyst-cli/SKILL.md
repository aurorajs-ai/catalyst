---
name: catalyst-cli
description: >
  Aurora Catalyst CLI usage for AI agents. Covers the `catalyst generate` and
  `catalyst origin` workflow, the schema-first principle (always express
  intent in `*.module.yaml` when possible), and the reconciliation of
  `.origin` files. Reconciliation weighs TWO axes, and relevance decides
  first: whether a hunk exists because of the change in progress, and only
  then who wrote it (codegen output vs user customization vs AI session
  edits). Also covers installing and upgrading packages (`catalyst add`,
  `catalyst upgrade`): the manifest, the project lockfile, the vendor-branch
  merge and the generated composition files. Trigger: When running
  `catalyst …`, regenerating a module after schema or `aurora.yaml` changes,
  reconciling `.origin` files left behind by a regen, adding or upgrading a
  package, wiring a custom module into a generated composition file,
  deciding whether a change belongs in YAML or in code, or inspecting which
  CLI command applies. Loads alongside `catalyst-schema`
  whenever a YAML edit might require regeneration afterwards.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke:
    'Running catalyst commands, regenerating modules, reconciling .origin
    files, deciding YAML-vs-code, post-schema-edit workflows'
allowed-tools: Read, Edit, Write, Glob, Grep, Bash, WebFetch, WebSearch, Task
---

## When to Use

Load this skill when you are about to:

- Run any `catalyst <command>` in this repo (generate, origin, env, sheets, deploy, provision, …).
- Regenerate a module after editing its `*.module.yaml` schema.
- Edit generated code where a `.origin` file is present or will be produced.
- Decide whether a customization belongs in `aurora.yaml` (declarative) or in code (imperative).
- Inspect a divergent file the codegen left in `.origin` form.

**Always combine with:**

- [`catalyst-schema`](../catalyst-schema/SKILL.md) — for the YAML side of any change. If a feature is expressible in YAML, that is where it must live.
- [`conventional-commits`](../../skills/conventional-commits/SKILL.md) — when committing the result of a regen.
- [`catalyst-business-rules-guard`](../catalyst-business-rules-guard/SKILL.md) — if the regenerated module has registered business rules.

## Detailed References

- [`references/origin-conciliation.md`](references/origin-conciliation.md) — the full reconciliation algorithm for `.origin` files (three-way merge between codegen output, user customization, and AI session edits).
- [`references/schema-versioning.md`](references/schema-versioning.md) — how to discover the latest `aurora.yaml` schema version from SchemaStore and pin it.
- [`references/agent-file.md`](references/agent-file.md) — the `.agent` file of an AI agent and `catalyst generate back agent`.

---

## Critical Patterns

### Schema-first: ALWAYS check whether a change is expressible in YAML before touching code

Aurora's value proposition is that the YAML is the source of truth. The generator produces code from the YAML; user-facing meta-properties (icons, display fields, detail modes, embed support, widget types, validations, lengths, relationships, …) live in the schema, not in the emitted code.

Before editing any generated file, ask:

> Is this change something I could express in `blueprint/<bc>/<module>.module.yaml`?

If **yes** → edit the YAML, regenerate, and let the codegen propagate the change to every file that depends on it. If you change the icon by hand in `<bc>.navigation.ts`, the next regen will fight you (an `.origin` file appears, your edit is at risk).

If **no** → the change is genuine custom logic. Make it in code, but put it where the merge engine will preserve it (inside an `AURORA:*-START/END` preservation region when one is available).

The list of meta-properties that live in YAML is non-trivial; consult [`catalyst-schema`](../catalyst-schema/SKILL.md) for the full grammar. Quick lookup:

| Want to change… | Where it lives in YAML |
|---|---|
| Module icon (sidebar / nav) | `front.icon` |
| Human-readable label of a record | `front.displayField` |
| Edit screen (full route vs dialog) | `front.detailMode: view | dialog` |
| Whether the aggregate can be embedded inside another | `front.embedSupport: true` |
| Keep a module out of the sidebar (managed from its parent) | `front.hideFromNavigation: true` |
| Relationship rendering (combobox, grid select, async search) | `<property>.widget.type` |
| Field length, nullability, validators | property attributes |
| Pivot / many-to-many membership UX | (currently disabled — see CLAUDE.md) |
| A read-only screen (a log, a ledger: records nobody edits) | `excludedOperations`: `create`, `createBatch`, `update`, `updateById` (the `ui` layer of all four), keeping `findById`. The generator then emits a list whose row menu has a View action that opens a read-only detail at `<mod>/:id`, with no form, no New and no Edit (`isReadOnlyDetail`). Do not exclude `findById` to get a read-only screen: it removes the detail altogether. |

If you cannot find the property in the schema and you believe it should exist, that is a **schema gap**, not a code customization — flag it via the OpenSpec flow rather than papering over it in the emitted file.

### Schema version discovery

The Aurora YAML schema is versioned and published to SchemaStore. The catalog at
`https://github.com/SchemaStore/schemastore/blob/master/src/api/json/catalog.json` lists every published version. When you need the canonical grammar for an edit, fetch the latest entry from the `aurora-N.N.json` family (currently `aurora-3.0.json`). See [`references/schema-versioning.md`](references/schema-versioning.md) for the exact fetch procedure.

### `.origin` files exist for one reason: hash mismatch

A `.origin` file is produced by `catalyst generate` if and only if the **stored skeleton hash** in the per-file lockfile does **not** match the **current skeleton hash** computed from the file on disk. In plain language: the file was modified by someone (a developer, an AI agent, a regex find-replace) since the last regen.

Concretely:

```
<file>                       ← user's modified content (untouched by the regen)
<file>.origin.<ext>          ← the new codegen proposal, with preservation
                               regions already merged from the user's file
```

The `.origin` file is **not** the user's old version. It is the **codegen's proposed new content**, already merged with whatever bodies the user had inside `AURORA:*-START/END` regions. The reconciliation task is therefore: should I adopt the proposal, keep my current file, or take the proposal and re-apply the diverged parts on top?

### Reconciliation: relevance first, then authorship

When you (the AI) face an `.origin` file in a session that you also generated code in, three sources can contribute to the divergent content:

1. **Codegen** — the templates produced this. Likely improvements when templates evolve (new wrapper, new pattern, new import, restructured signal API).
2. **User customization** — the human developer wrote this. Often outside preservation regions because they had no better place to put it. Must be preserved unless the user explicitly says otherwise.
3. **AI session work** — code the AI agent wrote during the current conversation, before the regen ran. The AI knows what it wrote because it sees the conversation; it can also check `git diff` against the last commit.

Authorship is the SECOND question. The first, per hunk, is **relevance**: does this hunk exist
because of the change you are making? Drift — template evolution unrelated to your task — never
enters as a rider on your change, whoever wrote it; if it looks like a genuine improvement, adopt
it deliberately — align the block, verify it, own commit when substantial — and if it is harmful,
it is a template bug for `packages/cli`, not a reconciliation problem. The full two-axis algorithm and the per-hunk decision matrix live in
[`references/origin-conciliation.md`](references/origin-conciliation.md). Read it before acting
on `.origin` files in a non-trivial regen.

**Default to safety.** When in doubt about a hunk: leave the user's version, run `catalyst origin diff <path>` for the human, and ask. Do not adopt the proposal and re-apply on top blindly.

### Regenerate when YAML changes — always

If any of these changes happens, the affected module(s) must be regenerated:

- A property added, removed, renamed, or retyped.
- `front.icon`, `front.displayField`, `front.detailMode`, `front.embedSupport`, or any other `front.*` meta-property edited.
- A relationship added, removed, or its widget type changed.
- A validation, length, nullability, or default changed.
- A schema version bump that adds new emit paths.
- `hasMcp` set, dropped or changed on a module, or a `description` edited on a module declaring it: the field schema carries those descriptions and the MCP module entry, and `project.composition.ts` registers or drops the entry (`projectMcpModules`) only on the regen. See `packages/cli/CLAUDE.md`, "MCP exposure".

The regen is the contract: schema is the source of truth, and the only way for the code to reflect a YAML change is to run the codegen. Editing by hand defeats the model.

### Execution contexts: prepare the CLI binary BEFORE any `generate`

The `catalyst` binary reaches the PATH in two different ways, and the pre-generate check is DIFFERENT in each context. Detect the context first: `packages/cli/` with the root scripts `cli:build`/`cli:test` exists only in the `aurora-catalyst` monorepo.

| Context | How `catalyst` is installed | Stale risk | Pre-generate step |
| --- | --- | --- | --- |
| `aurora-catalyst` monorepo | Global symlink to `packages/cli` of THIS repo — it runs `packages/cli/dist/` | `dist/` older than `src/` (a regen then silently REVERTS recent generator features) | `pnpm cli:build`, always. "dist exists" is NOT "dist is current". |
| Ad-hoc solution repo | Global package from the registry (`@aurorajs.dev/catalyst-cli`) — no `packages/cli`, no `cli:build` script | Installed version older than the latest published | Check `catalyst --version` against the latest published version; update the global package if behind. |

Corollary for solution repos: a generator bug cannot be fixed locally — the fix lands in the monorepo's `packages/cli/` and requires PUBLISHING a new CLI version before the solution repo can consume it.

---

## Commands

The CLI binary is `catalyst` (published as `@aurorajs.dev/catalyst-cli`). Run from the consumer repo root unless noted.

### Generation

```bash
# Regenerate a back-end module
catalyst generate back module --name=<bc>/<module>

# Regenerate a front-end module
catalyst generate front module --name=<bc>/<module>

# Types and definition of an AI agent from blueprint/<bc>/agents/<agent>.agent
catalyst generate back agent --name=<bc>/<agent>   # format: references/agent-file.md

# Force overwrite of files even if user-modified (creates .origin pairs)
# REQUIRED to propagate a YAML change to any module that has been edited: without
# it those files are skipped silently ("[INFO] <file> exist").
catalyst generate <scope> module --name=<bc>/<module> --force

# Generate e2e tests alongside the module
catalyst generate back module --name=<bc>/<module> --tests

# Skip GraphQL type regen (default runs `pnpm back:graphql:types`)
catalyst generate back module --name=<bc>/<module> --noGraphQLTypes

# Verbose: per-file, per-region log
catalyst generate <scope> module --name=<bc>/<module> --verbose
```

`generate front module` also appends the module's creation action to the bounded context catalog
`blueprint/<bc>/actions.yaml` (see `catalyst-user-manual`, "What the CLI generates"). That file has no
`.origin` and no lock entry: the generator only appends a missing entry and never rewrites, so there is
nothing to reconcile. Its labels are provisional; polish them by hand.

`generate` is non-interactive. After it finishes, look at its closing line — if any `.origin` files were created, the count is printed and you are pointed at `catalyst origin list` and `catalyst origin review`.

### `.origin` reconciliation (the AI workflow)

```bash
# List pending .origin files under cwd (or any pathspec)
catalyst origin list
catalyst origin list backend/
catalyst origin list backend/foo.ts
catalyst origin list --json                # machine-readable

# Show a unified diff of <origin> against <current>
# Output direction: + lines are what the codegen would add, - lines are what
# the user currently has that the proposal removes
catalyst origin diff <path>
catalyst origin diff --json

# Adopt the codegen proposal (atomic rename of .origin over current)
catalyst origin accept <path>              # one file — THE ONLY FORM TO USE
catalyst origin accept backend/iam/        # subtree — DO NOT: adopts drift wholesale
catalyst origin accept                     # everything under cwd — DO NOT, same reason
#
# The CLI supports the subtree and bare forms; reconciliation does not. Both make the
# per-hunk relevance decision impossible. The PostToolUse hook
# (.claude/hooks/catalyst-regen-review.ts) blocks them.

# Reject the proposal (delete .origin, keep current as-is)
catalyst origin reject <path>

# Reject the proposal AND mark the file as "skip on future regens"
# (prepends `// ignored file` / `<!-- ignored file -->` / `# ignored file`
# depending on extension; the next regen will skip the file entirely)
catalyst origin ignore <path>

# Interactive walk-through for humans (inquirer + optional VS Code diff)
catalyst origin review
```

All five non-`review` verbs accept the same pathspec semantics:

| Form | Behaviour |
|---|---|
| no arg | start from `cwd`, recurse |
| file (`backend/foo.ts`) | act on that file's `.origin` if it exists |
| `.origin` path | normalised to the current file path, then acted on |
| directory | recurse under it |

Idempotency: `accept`/`reject`/`ignore` on a path without a corresponding `.origin` is a silent no-op (exit 0). Retries are safe; AI agents do not need to check existence first.

### Other commands (less central to the AI workflow)

```bash
catalyst env encrypt --env <name>          # SOPS encrypt .env.<env>
catalyst env decrypt --env <name>          # SOPS decrypt .env.<env>.enc

catalyst sheets pull --bc <bc>             # Pull schemas from Google Sheets
catalyst sheets push --bc <bc>             # Push schemas to Google Sheets
catalyst sheets diff --bc <bc>             # Compare YAML vs Sheet

catalyst deploy --env <name>               # Trigger CI/CD pipeline
catalyst provision --env <name>            # Provision per aurora.yaml `deployment.provider` (only `coolify`): server layer over SSH + application layer (guide: `packages/cli/README.md`, "Deploy to Coolify")
catalyst provision audit --env <name>      # Coolify only: read-only drift + port probe, non-zero on drift (never installs; run provision first)
catalyst backup list|run|restore --env <name>  # Coolify only: list, take or restore (`--copy <id>`, replaces data without a prompt) a backup copy; declared in aurora.yaml `deployment.backups` + `environments.<env>.backups`; guide: `packages/cli/README.md`, "Backups"; server contract: `packages/cli/ansible/README.md`, "Backup contract"

catalyst keys                              # Generate RSA private/public key pair
catalyst keys --env quality                # The pair provision uploads for that environment; never overwrites
catalyst new <project-name> [--mobile <application-id> [--mobile-name <name>]]  # Scaffold a new Aurora monorepo; --mobile adds the mobile application (see "Packages")
catalyst add <package-name>                # Add an Aurora package and its `requires` through the aurora/scaffold vendor branch (see "Packages")
catalyst upgrade                           # Merge the current scaffold and the locked packages through aurora/scaffold (see "Packages")
catalyst pipeline                          # Record a pipeline set (workflow, Dockerfiles) in aurora.lock.yaml and merge it via aurora/scaffold, like `add`; sets: `packages/cli/src/templates/pipeline/README.md`; Coolify guide: `packages/cli/README.md`
catalyst ai setup                          # Sync AI provider config (CLAUDE.md/AGENTS.md)
```

The full per-command surface is in `packages/cli/docs/<command>.md` (or `catalyst <command> --help`).
For `provision` with `deployment.provider: coolify`: the end-to-end deployment guide is "Deploy to Coolify" in `packages/cli/README.md`; the server layer (prerequisites, secrets, pins, deploy account, recovery) is in `packages/cli/ansible/README.md`.

---

## Workflow: editing a generated module

The decision tree the AI should run before touching any file under `backend/src/` or `frontend/src/` that was emitted by the codegen:

```
                  About to edit a generated file?
                            │
                            ▼
              ┌─────────────────────────────────┐
              │ Is the desired change           │
              │ expressible in <module>.module  │
              │ .yaml (icon, displayField,      │
              │ detailMode, widget, validator,  │
              │ length, relation, …)?           │
              └─────────────────────────────────┘
                  │ yes                  │ no
                  ▼                      ▼
        Edit the YAML.            Is the change inside an
        Then regenerate.          AURORA:*-START/END
        Reconcile .origin if      preservation region?
        any.                          │ yes        │ no
                                      ▼            ▼
                              Edit inside     The customization will
                              the region.     be lost on regen unless
                              Safe forever:   you reject the proposal
                              the merge       every time. Strongly
                              engine will     consider:
                              keep your body  - widening the YAML to
                              across regens.    cover the case (file
                                                a `catalyst-schema`
                                                gap report)
                                              - using `origin ignore`
                                                permanently on the
                                                file (only if the
                                                whole file is custom
                                                from now on)
                                              - leaving the edit and
                                                accepting that future
                                                regens require
                                                manual merge
```

---

## Workflow: a regen produced `.origin` files — what to do

```
                catalyst generate finished
                "N origin files pending review"
                            │
                            ▼
                catalyst origin list --json
                            │
              ONE FILE AT A TIME. Never a directory.
                            │
                            ▼
                catalyst origin diff <path>
                            │
                  read the patch, hunk by hunk
                            │
                            ▼
       ┌──── FIRST QUESTION, per hunk ─────────────┐
       │  Does this hunk exist BECAUSE of the      │
       │  change I am making?                      │
       └───────────────────────────────────────────┘
              │ no                       │ yes
              ▼                          ▼
       DRIFT — leave it out.      Who wrote it?
       The template moved for            │
       reasons unrelated to        ┌─────┴───────────┐
       your task. Adopting it      ▼                 ▼
       changes behaviour you   only codegen      codegen + user/AI
       never asked to change.  in this file      in this file
              │                     │                 │
              ▼                     ▼                 ▼
       reject, or hand-apply   accept the        three-way merge,
       only the relevant       proposal          see `references/
       lines                                     origin-conciliation.md`
```

**Relevance decides before authorship.** A hunk can be pure template output, carry no user code,
and still be the wrong thing to adopt. That is not hypothetical: on 2026-08-24 a bulk accept of 27
all-codegen files adopted, alongside the wanted rename, a rewrite of every intra-module import to
the module's own barrel. It closed a require cycle and broke NestJS DI at boot, while `tsc`
compiled clean.

For a mixed file, try the cheap path first: reject the proposal, then hand-apply only the relevant
lines. The `git stash` → adopt → `git stash pop` swap is for the case where the template
restructured the file and hand-applying would mean rewriting most of it — and it imports the drift
too, so re-read the diff against HEAD afterwards.

Rejected drift is parked, not resolved: the `.origin` will recur on every future regen. Triage it
once — genuine improvement → adopt deliberately and verified; harmful → template bug in
`packages/cli`; unclear → live with the recurrence. Full algorithm, the two-axis decision matrix and the drift
triage in [`references/origin-conciliation.md`](references/origin-conciliation.md).

---

## The blind spot: files the regen rewrites with NO `.origin`

The whole `.origin` workflow above rests on the integrity lock, and **the lock is
per-module** (`blueprint/<bc>/.locks/`). Three files do not belong to a module — they belong to
the **whole bounded context**:

| File | Holds |
| --- | --- |
| `backend/src/@app/<bc>/<bc>.seed.ts` | permissions of every module in the BC |
| `frontend/.../apps/<bc>/<bc>.navigation.ts` | sidebar entries of every module in the BC, except those with `front.hideFromNavigation: true` |
| `frontend/.../apps/<bc>/<bc>-icons.providers.ts` | icons of every module in the BC |

Regenerating **one** module rewrites all three from a partial view — the generator only knows
about the module you asked for. No lock protects them, so **no `.origin` is produced and no
warning is printed**. They never appear in `catalyst origin list`. The only place they show up
is `git status`.

Measured on 2026-08-24, regenerating `production-planning/production-order-position`:

- `navigation.ts` restored the `ProductionOrderPositions` sidebar entry that commit
  `615f14128` had deliberately deleted.
- `icons.providers.ts` dropped `lucideFilter`, used by the `equipment-format` module.
- `seed.ts` appended a permissions block for a module that already had one sixty lines above.
  Four names ended up duplicated with different ids, and the backend died at boot:
  `ON CONFLICT DO UPDATE command cannot affect row a second time` (Postgres 21000). Every
  permission is inserted in ONE statement with `ON CONFLICT` on `name`, so two rows sharing a
  name in the same statement is fatal.

**Rule: revert these three unless you can prove the change belongs to your work.** Check the
history (`git log -S '<the added line>'`) before accepting a revived entry — a deleted sidebar
entry comes back on every regen.

To find duplicate permissions, scope the search to the `permissions` array. A plain
`grep 'name:'` over the seed is useless: `common.seed.ts` legitimately repeats hundreds of
country and region names in other tables.

### The hook that enforces this

`.claude/hooks/catalyst-regen-review.ts` (PostToolUse on `Bash`) runs after every
`catalyst generate` and reports, from a single `git status`, the pending `.origin` files and
which of the three BC-scope files changed. It **blocks** on duplicate permissions (breaks the
boot, no judgment involved) and on `catalyst origin accept` over a directory. Detection is
mechanical; deciding whether a revived navigation entry is legitimate stays with you.

The decision logic lives in `scripts/catalyst/regen-review.ts` with its own unit test
(`pnpm test:catalyst-regen`); the hook only gathers data.

## Packages: `catalyst add` and `catalyst upgrade`

A package is declared by one manifest, `blueprint/packages/<package>.yaml`. What it may declare, and what it may not (hooks, free text, versions per package, files inside another bounded context), is in `packages/cli/src/generator/domain/README.md`; how the packager publishes it is in `scripts/packager/README.md`.

| Fact | Consequence |
| --- | --- |
| `aurora.lock.yaml` at the project root is the only record of the installed packages and of the CLI version that rendered `aurora/scaffold` | `add` and `upgrade` refuse without it. A project without one is adopted by hand once: `packages/cli/README.md`, `# Adopt an installed project` |
| `add` resolves `requires` and installs every missing package in one render and one `git merge` | It refuses when the running CLI differs from the lockfile version: run `catalyst upgrade` first |
| `aurora.lock.yaml` may declare `pipeline: <ci-platform>/<hosting-platform>` (for example `github/coolify`), the pipeline set the project installed | `add` and `upgrade` render that set's files with the scaffold and the packages, so a template fix reaches the project through the merge. Without the field no pipeline file is rendered, whatever files the project holds: the CLI never infers a set |
| `aurora.lock.yaml` may declare `mobile: { id, name }`, written only by `catalyst new --mobile <application-id> [--mobile-name <name>]` | `add`, `upgrade` and `pipeline` render `mobile/` (template copied over the scaffold, identity from the lockfile) and its root files only when the field exists, never from the files present: a render without it makes the merge delete the untouched `mobile/` files. Nothing adds mobile to an existing project. Run `catalyst add identity` before the mobile build. Guide: `packages/cli/README.md`, `# Create a project with the mobile application` |
| Both commands render the scaffold plus the whole package set and merge it | Developer edits survive the three-way merge; overlapping lines are a conflict to resolve, then `git add` and `git commit` |
| `catalyst add` has no `--force` | Restore a pristine file with `git checkout aurora/scaffold -- <path>`; undo with `git merge --abort` (conflict) or `git reset --hard ORIG_HEAD` (completed merge) |
| Composition files (`app.module.ts`, bridges, Drizzle aggregators, routes, navigation, widget and port providers) are generated whole and carry `@aurora-catalyst-generated` | Never register your own wiring in them. `catalyst generate` and the developer use `backend/src/project.composition.ts` and `frontend/src/app/project.composition.ts`, which no render rewrites |
| `catalyst generate` reads the owner of each bounded context from `aurora.lock.yaml` and the shipped manifests, and refuses without the lockfile | A project-owned bounded context, its cross-BC relations included, registers in `project.composition.ts`. A package-owned one registers nowhere, except the field schema of an aggregate its manifest does not declare; a cross-BC relation it owns is skipped with a log line naming the package |
| A manifest declares a `kind`: `framework` ships in the CLI, `framework-solution` ships from its own private repository (`repository`) | A framework solution is installed with `catalyst add <package> --from <url>` and locked as `{ name, source }`; `add` and `upgrade` fetch every `source` at the CLI version (tag = `cliVersion`) with your git credentials, and `generate` reads its manifest offline from `blueprint/packages/<name>.yaml` (render-written, never hand-edited). Kinds and lifecycle: `packages/cli/README.md`, `# Package kinds and solutions` |
| A lockfile that locks by bare name a package the CLI no longer ships makes `upgrade` and `generate` refuse | Migrate once by hand: `packages/cli/README.md`, `# Leave a package the CLI no longer ships` (make it project-owned) or `# Install a framework solution from its repository` (add its `source`) |
| Schema migrations are never generated or run by the commands | After a merge, run the `pnpm db:generate --name <package>` the banner names, and set the required `.env` keys it lists |

## Anti-patterns to call out

- **Editing a file the codegen owns to change an icon, label, or display field.** Refuse and edit the YAML.
- **Running `catalyst origin accept` over a directory, ever.** A `.origin` is not a binary choice: evaluate the diff hunk by hunk and apply ONLY the lines that belong to the change in progress, preserving earlier customizations. A bulk accept makes that impossible — on 2026-08-24 it adopted, alongside the wanted rename, a barrel-import refactor that closed a require cycle and broke NestJS DI at boot. The PostToolUse hook now blocks this form.
- **Expecting a regen WITHOUT `--force` to propagate a YAML change.** It will not. A regen skips every file whose hash diverged, printing `[INFO] <file> exist` and no warning — on an existing module that is most of it. Measured 2026-08-24: the first pass left the DTOs, the `field-schema` and the Drizzle schema untouched, still carrying the old property name. To propagate a YAML edit to a module anyone has ever touched, `--force` is not optional, it is the only path. What `--force` costs is the triage: *every* diverged file becomes an `.origin` pair you must reconcile one by one. Budget for that, do not avoid the flag.
- **Treating `.origin` files as backups.** They are not. They are *proposals* that disappear once you decide. Never let them accumulate across many regens — they get stale and confusing.
- **Ignoring (`origin ignore`) a file that should instead be expressed in YAML.** `ignore` is for genuinely hand-written files that no longer belong to the codegen. If the customization is YAML-expressible, fix the YAML, do not opt out of regens.

---

## Resources

- **Templates**: this skill has no `assets/`. The CLI itself owns its emission templates (`packages/cli/src/templates/`).
- **Documentation**: see [references/](references/) for the conciliation algorithm and schema versioning details.
- **Package manifest contract**: `packages/cli/src/generator/domain/README.md`; **packager**: `scripts/packager/README.md`.
- **CLI source of truth**: `packages/cli/` (the source of the published `@aurorajs.dev/catalyst-cli` package). It lives inside this repo but is deliberately **not** a pnpm workspace member — it installs and tests itself independently (`pnpm cli:test` / `pnpm cli:build` from the root, or `cd packages/cli && pnpm test`; `pnpm --filter` does NOT reach it). See `openspec/specs/cli-workspace-package/spec.md` for why.
- **Schema source of truth**: SchemaStore catalog → `aurora-3.0.json` (or latest) — see `references/schema-versioning.md`.
