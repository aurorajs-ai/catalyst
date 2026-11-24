## Why

A module definition file is named `blueprint/<bc>/<module>.aurora.yaml`. That is almost the same name as
the root project configuration `aurora.yaml`, and it names the tool that reads the file instead of what
the file holds: the whole module (model, scope flags, API, presentation). Renaming it to
`<module>.module.yaml` says what the file is and removes the confusion with `aurora.yaml`.

## What Changes

- **BREAKING** The CLI reads a module definition only from `blueprint/<bc>/<module>.module.yaml`. A file
  named `<module>.aurora.yaml` is no longer read. There is no fallback. When it finds only the old
  name, `catalyst generate` fails, naming both files and `catalyst upgrade`.
- One constant (`SCHEMA_DEFINITION_EXTENSION`) holds the suffix for every CLI reader and writer of
  module files: `catalyst generate`, cross-BC relation discovery, e2e spec naming and
  `catalyst sheets push | pull | diff`. The sheets feature stops repeating the literal.
- Generated files name their source as `@source blueprint/<bc>/<module>.module.yaml`. The field-schema
  doc line says `derived from blueprint/<bc>/<module>.module.yaml`.
- `catalyst upgrade` refuses to run when the working tree has uncommitted changes to tracked files.
  It still refuses without `aurora/scaffold` or the package lockfile, and all of these checks now run
  before anything is written.
- `catalyst upgrade` runs an idempotent migration before the scaffold merge, and commits it on its
  own. The migration:
  - renames each `blueprint/<bc>/<module>.aurora.yaml` to `<module>.module.yaml`;
  - rewrites the two template-emitted lines that name the old file in generated files;
  - recomputes the lock `integrity` of a rewritten file only when the stored hash matched that file
    before the rewrite.
  It does nothing else in an installed project: developer docs and comments are not touched.
- This monorepo is migrated with the same migration function. The rest of its live text is renamed
  by the means each kind needs:
  - `.eta` templates by hand;
  - package mirrors through `scripts/packager/`;
  - test fixtures renamed and goldens regenerated;
  - `blueprint/business-rules-index.json` through `pnpm br:generate`;
  - skills, rules, hooks, scripts, docs, specs and comments by mechanical substitution;
  - `.claude/rules/route-aurora-yaml.md` renamed to `route-module-yaml.md` with its glob.
- Root `aurora.yaml`, `aurora.lock.yaml` and `packages/cli/aurora.example.yaml` do not change.
  Archived changes, `.backlog/`, past `CHANGELOG.md` entries and applied Drizzle migration SQL are
  history and stay as they are.
- External follow-up, not implemented here: the SchemaStore `fileMatch` of the Aurora entry gains a
  path-qualified glob for `*.module.yaml`. Until SchemaStore merges it, editors do not validate
  module files.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `module-generation-cli`: adds the requirement that every CLI reader and writer of module files uses
  `<module>.module.yaml` only, and that a stale old-named file fails visibly.
- `field-schema-generator`: the header and source-trace requirement names
  `@source blueprint/<path>.module.yaml`.
- `cli-scaffold-upgrade`: adds the module-file migration that runs before the merge, and the
  dirty-tree refusal. The missing-scaffold-branch refusal must still change nothing, now that a
  migration precedes the render.

## Processes affected

None. The change touches the CLI and the file names of module definitions, not a business process
of any bounded context.

## Business rules affected

None. No rule's statement or case table changes. Rule files under `blueprint/<bc>/business-rules/` get
only their evidence paths (`### Implementa`) renamed from `.aurora.yaml` to `.module.yaml`, a broken-path
fix that keeps `scripts/business-rules/audit.ts` green. `blueprint/business-rules-index.json` is
regenerated.

## Harness rules applicable

- HR-CODEGEN-001 COMPLY: generated files stay editable. The migration preserves the `.origin` signal:
  a file the developer modified keeps its old lock hash and stays marked as modified, and an
  unmodified file gets a lock hash that matches its rewritten content.
- HR-DOCS-001 COMPLY: the substitution in `docs/business-rules/README.md` renames a path only. It adds
  no rule template content (`### Enunciado`).
- HR-FLOWS-001 COMPLY: in `blueprint/harness-rules/protocol-flows.md` only the filename mentioned in the
  text is renamed. The statement and case matrix keep their meaning, an allowed broken-path edit.
- HR-BARRELS-002, HR-BARRELS-005, HR-BRIDGES-004, HR-PERSISTENCE-001, HR-ACL-001 COMPLY: in the
  generated files of `backend/src/@app/**` and `frontend/src/app/**`, only the comment lines that
  name the source file change. No import, barrel, port, payload or cast changes.

## Impact

- **CLI code** (`packages/cli/src`):
  - `generator/domain/config.ts`, `schema-loader.ts`, `cross-bc-relations-discovery.ts`,
    `engine/code-writer/code-writer.ts`;
  - `sheets/sync/{sheet-to-yaml,yaml-to-sheet}.ts`, `commands/sheets/diff.ts`;
  - `generator/handlers/upgrade.handler.ts` and `commands/upgrade/index.ts` (its description
    regenerates `docs/upgrade.md`);
  - a new migration module in `generator/domain/`;
  - error strings in `front.handler.ts` and `back.handler.ts`.
- **Templates**: 101 `.eta` codegen templates, and the mirrors `templates/{backend,frontend,monorepo}`
  regenerated by the packager.
- **Tests**: 84 fixtures renamed, 36 test files updated, 276 `.golden` files regenerated.
- **Monorepo data**: the 116 module files and their generated files (about 5,100 with the header,
  plus 104 field-schema doc lines), and the lock files of every module.
- **Harness**: three scripts that test the suffix (`scripts/manual/dossier.ts`,
  `scripts/business-rules/document.ts`, `.claude/hooks/architecture-checkpoint.ts`), plus skills,
  rules, agents, commands, `REGISTRY.md`, `CLAUDE.md` files, READMEs, `docs/`, 23 main specs and 4
  active OpenSpec changes.
- **Installed projects**: the next `catalyst upgrade` renames their module files in a commit of its
  own. A CLI from this version refuses to generate on a project that has not been upgraded.
- **Editors**: lose JSON Schema association for module files until the external SchemaStore
  follow-up lands.
