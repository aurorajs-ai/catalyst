/**
 * The `dateTime` form field is seeded through `toWireDateTime`; `date` is
 * seeded directly, with no wrapper.
 *
 * `GraphQLISODateTime` is a passthrough in this backend (declared in SDL with
 * no `@Scalar()` implementation, so graphql-js serializes it with
 * `identityFunc`): the Postgres driver's raw text reaches the browser
 * unchanged. For a `date` column that raw text (`2026-08-01`) already IS the
 * shape the write side validates, so no normalizer is needed. For a `dateTime`
 * column it is not (`2026-08-30 22:00:00+00` — space, `+00`), so
 * `toWireDateTime` converts it to UTC ISO for the form model.
 *
 * `timestamp` is deliberately NOT normalized: its runtime value is an epoch
 * number, not a date string.
 *
 * Fixtures:
 * - `__fixtures__/cliter/iam/date-columns.aurora.yaml` (one property of each
 *   of the three types, no relationship) for the standalone form template.
 * - `__fixtures__/cliter/iam/date-columns-embed.aurora.yaml` — the same three
 *   date-like properties plus a many-to-one relationship, because
 *   `__module_name__-form-embed.component.ts.eta` requires a parent FK to
 *   inject programmatically (SPEC-15) and `date-columns` carries none.
 * - `__fixtures__/cliter/iam/date-only.aurora.yaml` (a `date` property and no
 *   `dateTime`) to pin the import gate: the picker is imported, the normalizer
 *   is not.
 * - `__fixtures__/cliter/iam/date-only-embed.aurora.yaml` — the same
 *   date-only shape plus the many-to-one SPEC-15 requires, to pin that same
 *   import gate on the embed template.
 * - `iam/tag` (no date-like property at all) for the negative-import case.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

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

const TEMPLATE_FORM = 'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta';
const TEMPLATE_FORM_EMBED = 'frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function renderTemplate(template: string, boundedContext: string, module: string): string {
  return withFixturesCwd(() => {
    const schema = loadSchema(boundedContext, module);
    return render(template, buildTemplateData(schema));
  });
}

function renderForm(boundedContext: string, module: string): string {
  return renderTemplate(TEMPLATE_FORM, boundedContext, module);
}

function renderFormEmbed(boundedContext: string, module: string): string {
  return renderTemplate(TEMPLATE_FORM_EMBED, boundedContext, module);
}

describe('frontend codegen — date wire normalization in the form model', () => {
  describe('__module_name__-form.component.ts.eta', () => {
    it('seeds a `date` field directly, with no wrapper', () => {
      expect(renderForm('iam', 'date-columns')).to.include(
        'startDate: init?.startDate ?? null,',
      );
    });

    it('emits no toWireDate symbol at all', () => {
      expect(renderForm('iam', 'date-columns')).to.not.match(/\btoWireDate\b/);
    });

    it('seeds a `dateTime` field through toWireDateTime', () => {
      expect(renderForm('iam', 'date-columns')).to.include(
        'issuedAt: toWireDateTime(init?.issuedAt),',
      );
    });

    it('leaves a `timestamp` field seeded raw — its value is an epoch number', () => {
      const out = renderForm('iam', 'date-columns');

      expect(out).to.include('epochMillis: init?.epochMillis ?? null,');
      expect(out).to.not.include('toWireDateTime(init?.epochMillis');
    });

    it('imports toWireDateTime but never toWireDate from @aurora', () => {
      const out = renderForm('iam', 'date-columns');

      expect(out).to.match(/import\s*\{[^}]*\btoWireDateTime\b[^}]*\}\s*from\s*'@aurora'/s);
      expect(out).to.not.match(/import\s*\{[^}]*\btoWireDate\b[^}]*\}\s*from\s*'@aurora'/s);
    });

    it('imports neither normalizer for an aggregate with no date-like property', () => {
      const out = renderForm('iam', 'tag');

      expect(out).to.not.include('toWireDate');
      expect(out).to.not.include('toWireDateTime');
    });

    it('imports the date picker but no normalizer when `date` is the only date-like type', () => {
      const out = renderForm('iam', 'date-only');

      expect(out).to.match(/import\s*\{[^}]*\bDatePicker\b[^}]*\}\s*from\s*'@aurora'/s);
      expect(out).to.not.match(/\btoWireDate\b/);
      expect(out).to.not.include('toWireDateTime');
    });
  });

  describe('__module_name__-form-embed.component.ts.eta', () => {
    it('seeds a `date` field directly, with no wrapper', () => {
      expect(renderFormEmbed('iam', 'date-columns-embed')).to.include(
        'startDate: init?.startDate ?? null,',
      );
    });

    it('emits no toWireDate symbol at all', () => {
      expect(renderFormEmbed('iam', 'date-columns-embed')).to.not.match(/\btoWireDate\b/);
    });

    it('seeds a `dateTime` field through toWireDateTime', () => {
      expect(renderFormEmbed('iam', 'date-columns-embed')).to.include(
        'issuedAt: toWireDateTime(init?.issuedAt),',
      );
    });

    it('leaves a `timestamp` field seeded raw — its value is an epoch number', () => {
      const out = renderFormEmbed('iam', 'date-columns-embed');

      expect(out).to.include('epochMillis: init?.epochMillis ?? null,');
      expect(out).to.not.include('toWireDateTime(init?.epochMillis');
    });

    it('imports toWireDateTime but never toWireDate from @aurora', () => {
      const out = renderFormEmbed('iam', 'date-columns-embed');

      expect(out).to.match(/import\s*\{[^}]*\btoWireDateTime\b[^}]*\}\s*from\s*'@aurora'/s);
      expect(out).to.not.match(/import\s*\{[^}]*\btoWireDate\b[^}]*\}\s*from\s*'@aurora'/s);
    });

    it('imports the date picker but no normalizer when `date` is the only date-like type', () => {
      const out = renderFormEmbed('iam', 'date-only-embed');

      expect(out).to.match(/import\s*\{[^}]*\bDatePicker\b[^}]*\}\s*from\s*'@aurora'/s);
      expect(out).to.not.match(/\btoWireDate\b/);
      expect(out).to.not.include('toWireDateTime');
    });
  });
});
