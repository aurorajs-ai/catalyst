/**
 * Frontend codegen — one-to-one relationship handling regression tests.
 *
 * Covers two YAML shapes for one-to-one relations and verifies the three
 * affected templates emit the correct output:
 *   - `<module>.graphql.ts` `fields` constant — subfield block emission.
 *   - `<module>.columns.ts` — null-safe `accessorFn` for both HasOne nav
 *     and BelongsTo (a non-null FK does not guarantee the relation object
 *     is hydrated on the row).
 *   - `<module>-form.component.ts` — FormGroup excludes HasOne nav,
 *     keeps BelongsTo FK.
 *
 * Fixtures shipped under `__fixtures__/blueprint/o-auth/`:
 *   - `access-token.module.yaml` (HasOne navigation `refreshToken`).
 *   - `refresh-token.module.yaml` (BelongsTo `accessTokenId` with `field`).
 *
 * The cross-schema resolver (`it.crossSchema.getTargetDisplayField`) loads
 * sibling schemas from `process.cwd()/blueprint/`, so the test temporarily
 * `chdir`s to the fixtures directory.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

/** Mirror of the runtime `templateData` bag in `handler-utils.ts::buildOptions`. */
function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const TEMPLATE_GRAPHQL =
  'frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta';
const TEMPLATE_COLUMNS =
  'frontend/module/__module_name__/__module_name__.columns.ts.eta';
const TEMPLATE_FORM =
  'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

/**
 * `static-graphql-documents`: `export const fields = \`...\`` was replaced by a
 * real GraphQL fragment — `export const <camelAggregate>Fields:
 * TypedDocumentNode<<Aggregate>FieldsFragment, unknown> = gql\`fragment
 * <Aggregate>Fields on <Aggregate> { ... }\`;`. The captured body still
 * includes the `fragment ... on ... {` header and closing `}` (unlike the old
 * bare string), but every assertion below matches on substrings/lines that
 * are unaffected by that wrapper.
 */
function captureFieldsBlock(rendered: string): string {
  const match = rendered.match(
    /export const \w+Fields: TypedDocumentNode<\w+, unknown> = gql`([\s\S]*?)`;/,
  );
  expect(match, 'fragment constant must be present').to.not.equal(null);
  return match![1];
}

function captureSignalForm(rendered: string): string {
  // Signal Forms (Angular 22): the model is declared as a `linkedSignal<{...}>()`
  // whose computation derives from `initial()`. Capture the type block and
  // computation body so presence/absence checks work against the captured text.
  // The declaration closes on its own `});` at 2-space indent.
  const match = rendered.match(
    /model = linkedSignal<([\s\S]*?)\n {2}\}\);?/,
  );
  expect(match, 'linkedSignal model must be present').to.not.equal(null);
  return match![1];
}

describe('frontend codegen — one-to-one relationships', () => {
  describe('HasOne navigation (type: relationship + one-to-one + no field)', () => {
    it('graphql.ts emits a subfield block for the navigation alias and no scalar leaf', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'access-token');
        const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));

        // The `fields` constant must contain a `refreshToken { ... }` block
        // with at least the `id`, `rowId`, and `token` scalars from the target.
        expect(out).to.match(
          /refreshToken\s*\{[^}]*\bid\b[^}]*\browId\b[^}]*\btoken\b[^}]*\}/,
        );

        // Regression: a bare `refreshToken` scalar leaf (the old broken
        // output) must not appear inside the `fields` constant.
        const fields = captureFieldsBlock(out);
        expect(fields).to.not.match(/^\s*refreshToken\s*$/m);
      });
    });

    it('columns.ts emits a null-safe accessorFn column with a relation hint', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'access-token');
        const out = render(TEMPLATE_COLUMNS, buildTemplateData(schema));

        // accessorFn with optional chaining against the navigation alias.
        expect(out).to.match(
          /accessorFn:\s*\(row\)\s*=>\s*row\.refreshToken\?\.token\s*\?\?\s*''/,
        );

        // Stable column id and association hint for `getRelationsNode`.
        expect(out).to.include("id: 'refreshToken.token'");
        expect(out).to.include("relation: { association: 'refreshToken' }");

        // No accessorKey for this column — null intermediates would crash
        // TanStack's dot-path accessor. File-level negative: a revert to
        // `accessorKey: 'refreshToken.token'` would re-match, whereas a scoped
        // capture cannot cross the nested `relation: { association: 'refreshToken' }`
        // brace and is vacuous.
        expect(out).to.not.match(/accessorKey:\s*['"]refreshToken\.[^'"]+['"]/);
      });
    });

    it('form.component.ts FormGroup does not include a refreshToken control', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'access-token');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The `signalForm` group declaration must not bind a `refreshToken`
        // FormControl — HasOne nav has no FK column to bind to.
        const formGroup = captureSignalForm(out);
        expect(formGroup).to.not.match(/refreshToken\s*:/);
      });
    });

    it('form.component.ts uses linkedSignal — no effect() or constructor()', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'access-token');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        // The constructor + effect are removed: the model is now a linkedSignal
        // whose computation replaces the effect body.
        expect(out).to.not.include('effect(');
        expect(out).to.not.include('constructor()');
      });
    });

    it('form.component.ts (no tabs) @angular/core import: linkedSignal present, effect absent, signal absent', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'access-token');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const coreImportMatch = out.match(/import\s*\{([^}]*)\}\s*from\s*'@angular\/core'/);
        expect(coreImportMatch, '@angular/core import must be present').to.not.equal(null);
        const importedNames = coreImportMatch![1];

        expect(importedNames).to.include('linkedSignal');
        expect(importedNames).to.not.include('effect');
        // No tabs fixture — `signal` must NOT be imported (only needed for activeTab in tabs mode)
        expect(importedNames).to.not.include('signal');
      });
    });
  });

  describe('BelongsTo (type: id + one-to-one + field)', () => {
    it('graphql.ts emits both the FK scalar and the navigation subfield block', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'refresh-token');
        const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));

        const fields = captureFieldsBlock(out);

        // FK scalar leaf for the property name (`accessTokenId`).
        expect(fields).to.match(/^\s*accessTokenId\s*$/m);

        // Navigation block under `relationship.field` (`accessToken`) with at
        // least `id`, `rowId`, and `token` from the target aggregate.
        expect(fields).to.match(
          /accessToken\s*\{[^}]*\bid\b[^}]*\browId\b[^}]*\btoken\b[^}]*\}/,
        );
      });
    });

    it('columns.ts emits a null-safe accessorFn for the BelongsTo column (same as HasOne)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'refresh-token');
        const out = render(TEMPLATE_COLUMNS, buildTemplateData(schema));

        // Both BelongsTo and HasOne now use a null-safe `accessorFn` because a
        // non-null FK does not guarantee the nested relation object is hydrated
        // on the row — the FK scalar being non-null only means the join exists,
        // not that the ORM included the object in the current query result.
        expect(out).to.match(
          /accessorFn:\s*\(row\)\s*=>\s*row\.accessToken\?\.token\s*\?\?\s*''/,
        );

        // The dot-path `id` is kept unchanged so the Aurora Query DSL
        // sort/filter/search builders (`buildSortOrder`/`buildSearchWhere`/
        // `buildFilterWhere`) still resolve it as a relation column.
        expect(out).to.include("id: 'accessToken.token'");
        expect(out).to.include("relation: { association: 'accessToken' }");

        // No accessorKey for BelongsTo — a non-null FK does not guarantee the
        // related object is hydrated, so dot-path accessorKey must not be emitted.
        // File-level negative: a revert to `accessorKey: 'accessToken.token'`
        // would re-match this, whereas a scoped capture cannot cross the nested
        // `relation: { association: 'accessToken' }` brace and is vacuous.
        expect(out).to.not.match(/accessorKey:\s*['"]accessToken\.[^'"]+['"]/);
      });
    });

    it('form.component.ts FormGroup includes the accessTokenId FK control', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'refresh-token');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const formGroup = captureSignalForm(out);
        // BelongsTo FK is a regular form control, identical to many-to-one's
        // existing emission.
        expect(formGroup).to.match(/accessTokenId\s*:/);
      });
    });
  });

  describe('cross-schema resolver — display-field lookup', () => {
    it('getTargetDisplayField returns the target aggregate displayField for one-to-one nav', async () => {
      const { getTargetDisplayField } = await import(
        '../../../src/generator/domain/cross-schema-resolver.ts'
      );
      const result = withFixturesCwd(() =>
        getTargetDisplayField('o-auth/refresh-token'),
      );
      expect(result).to.equal('token');
    });
  });

  describe('import gates after linkedSignal migration', () => {
    it('form.component.ts (tabs mode) @angular/core import: linkedSignal + computed + signal present, effect absent', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'scope-tabs');
        const out = render(TEMPLATE_FORM, buildTemplateData(schema));

        const coreImportMatch = out.match(/import\s*\{([^}]*)\}\s*from\s*'@angular\/core'/);
        expect(coreImportMatch, '@angular/core import must be present').to.not.equal(null);
        const importedNames = coreImportMatch![1];

        // Tabs mode: signal is needed for activeTab, computed for tab error states.
        expect(importedNames).to.include('linkedSignal');
        expect(importedNames).to.include('computed');
        expect(importedNames).to.include('signal');
        // effect must never appear — the constructor effect is gone.
        expect(importedNames).to.not.include('effect');
      });
    });
  });
});
