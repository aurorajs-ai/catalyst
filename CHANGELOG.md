# Changelog

All notable changes to `@aurorajs.dev/catalyst-cli` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- **[SECURITY / P0]** Generated `*.field-schema.ts` now emits `relation`
  entries derived from the `relationship` blocks declared in
  `*.aurora.yaml`. These entries activate the recursive pipeline introduced
  in `@aurorajs.dev/core-back@1.1.0` (`formatRecord` / `sanitizeRecord`),
  closing the P0 security hole where `include`-loaded relations with
  sensitive fields (e.g. `user.password`, `account.accessToken`) leaked raw
  values to the client because their schemas were never traversed.

  **Consumer action required after upgrading the CLI:**
  1. Ensure `@aurorajs.dev/core-back@>=1.1.0` is installed in the consumer
     project (older versions ignore `relation` entries silently — the fix
     stays inert).
  2. Run `catalyst generate` to regenerate all `*.field-schema.ts` files.
     Files marked as user-modified produce `.origin` files per the standard
     flow; review the merge manually.
  3. Redeploy the backend. The fix activates at request-time only — no
     migrations needed.

  See `openspec/changes/archive/<fecha>-emit-relation-field-schema-entries/`
  for the full design, audit of 63 real YAMLs, and the test matrix.

### Added

- New public helpers in `src/generator/domain/property-mappers.ts`:
  - `buildFieldSchemaEntries(properties): FieldSchemaEntry[]` — discriminates
    between shape 1 (FK scalar with `relationship`, dual emission) and
    shape 2 (`type: 'relationship'`, single emission). Validates YAML (throws
    on invalid cardinality combinations and alias collisions). Applies the
    `relationship.field` fallback to the property name minus `Id` suffix.
  - `buildFieldSchemaImports(entries): ImportStatement[]` — produces
    deduplicated `@app/<modulePath>` imports (closest-to-root convention)
    feeding `it.gen.importManager()`.

### Changed

- `src/templates/codegen/backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta`
  refactored to iterate over `buildFieldSchemaEntries()` instead of inline
  property filtering. Relation entries serialize as
  `{ name, type: 'relation', cardinality, target: () => <Target>FieldSchema }`
  with the thunk breaking import cycles at runtime.

### Compatibility notes

- The CLI itself does NOT depend on `@aurorajs.dev/core-back`; it only emits
  code that references the package. The version requirement above is a
  consumer-side runtime constraint.
- Regeneration produces diffs only in `*.field-schema.ts`. No other
  generated output is affected.
- Consumers that do not regenerate after the CLI upgrade continue working
  with the legacy (non-recursive) pipeline — they lose the fix but nothing
  breaks.
