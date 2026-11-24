# `_catalog-runtime`

Shared runtime for the markdown-driven rule catalogs in this repo:

- **Business Rules** (`scripts/business-rules/`, catalog under `blueprint/<bc>/business-rules/*.md`).
- **Harness Rules** (`scripts/harness-rules/`, catalog under `blueprint/harness-rules/*.md` and `blueprint/<bc>/harness-rules/*.md`).

It holds ONLY logic that is genuinely common to every catalog. Each catalog CLI
(`scripts/business-rules/`, `scripts/harness-rules/`) shrinks to config + a call
into these modules; bug fixes land here once and both catalogs benefit:

- `types.ts` — catalog-neutral structural types (`ParsedFile`, `ParsedRule`, `CatalogIndex`, `IndexedRule`) and the single-source const maps `RULE_STATE`, `RULE_SEVERITY`, `RULE_PREFIX` (family prefixes `BR`/`HR`). `BaseFrontmatter` is the real base both `FileFrontmatter` and `HrFrontmatter` extend.
- `repo-root.ts` — `findRepoRoot()` (locates the `aurora-catalyst` repo root by walking up to its `package.json`).
- `frontmatter.ts` — `normalizeFrontmatter()` (coerces gray-matter `Date` values back to ISO `YYYY-MM-DD` strings).
- `parse.ts` — `parseCatalog<TFrontmatter>({ repoRoot, globs })` (globs markdown, parses frontmatter, slices per-rule bodies and metadata tables). The rule-heading regex is anchored to the `RULE_PREFIX` union and accepts em-dash OR spaced hyphen; `detectHyphenHeadings()` lets validators WARN on the non-canonical hyphen form.
- `glob.ts` — `globToRegex()`, `rulesByPath()`, `hasGlobMetachars()` (the glob-metachar test that lets path existence checks skip patterns).
- `build-index.ts` — `buildIndex({ parsed, readFields, isFileInstalled, totalFilesMode })` and `buildHumanIndex(index, { title, generateCmd })`. Catalog behavior is injected via the `readFields` (per-field discriminated result) and `isFileInstalled` callbacks. Emits byte-identical JSON+MD across catalogs.
- `validate.ts` — `runCatalogValidation({ schema, globs, extraChecks })` (AJV frontmatter, unique IDs, rule metadata, line-anchored `extractSection`, `validateImplementaPaths`). Returns the exit code. `extraChecks` injects catalog-specific validators.
- `check-core.ts` — `runCheck({ indexPath, generateCmd, ruleIdRegex, messages })` plus the git plumbing (`workingTreeFiles` with porcelain `-z` rename handling, `defaultBaseBranch`, `gitDiffFiles`, `prFiles`) and `loadIndex` (guarded `JSON.parse`).
- `cli.ts` — `runCatalogMain(fn, label)` (one top-level guard for sync+async leaf scripts).
- `index.ts` — barrel re-exporting the public runtime symbols.

The shared frontmatter schema definitions live in `docs/_catalog-schema-base.json`
(`$defs` referenced via `$ref` from each catalog's `_schema.json`); AJV loads the
base via `addSchema` before compiling so the cross-file `$ref` resolves.

What does NOT belong here:

- Catalog-specific globs, frontmatter schemas, scope filters, rule-id regexes, or message wording — those are passed in as config from each catalog's own CLI.
- Unrelated utilities. This directory is for catalog runtime only; do not turn it into a generic `scripts/_shared/`.
