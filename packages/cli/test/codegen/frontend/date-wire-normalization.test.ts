/**
 * Date fields are seeded into the form model through `toWireDate` /
 * `toWireDateTime` instead of straight from `initial()`.
 *
 * The server applies no formatting to a date field, so a read yields the raw
 * Postgres timestamptz text (`2026-08-01 00:00:00+00`) while the write side
 * demands the canonical shape (`YYYY-MM-DD` for `date`, UTC ISO for
 * `dateTime`). Seeding the model raw made an UNTOUCHED field fail validation on
 * the next save, because `@ApplySchema` validates the whole incoming payload
 * before the handler's `Obj.diffAtomic` ever runs.
 *
 * `timestamp` is deliberately NOT normalized: its runtime value is an epoch
 * number, not a date string.
 *
 * Fixtures: `__fixtures__/cliter/iam/date-columns.aurora.yaml` (one property of
 * each of the three types) and `iam/tag` (no date-like property at all).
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

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function renderForm(boundedContext: string, module: string): string {
  return withFixturesCwd(() => {
    const schema = loadSchema(boundedContext, module);
    return render(TEMPLATE_FORM, buildTemplateData(schema));
  });
}

describe('frontend codegen — date wire normalization in the form model', () => {
  it('seeds a `date` field through toWireDate', () => {
    expect(renderForm('iam', 'date-columns')).to.include(
      'startDate: toWireDate(init?.startDate),',
    );
  });

  it('seeds a `dateTime` field through toWireDateTime', () => {
    expect(renderForm('iam', 'date-columns')).to.include(
      'issuedAt: toWireDateTime(init?.issuedAt),',
    );
  });

  it('leaves a `timestamp` field seeded raw — its value is an epoch number', () => {
    const out = renderForm('iam', 'date-columns');

    expect(out).to.include('epochMillis: init?.epochMillis ??');
    expect(out).to.not.include('toWireDate(init?.epochMillis');
    expect(out).to.not.include('toWireDateTime(init?.epochMillis');
  });

  it('imports both normalizers from @aurora', () => {
    const out = renderForm('iam', 'date-columns');

    expect(out).to.match(/import\s*\{[^}]*\btoWireDate\b[^}]*\}\s*from\s*'@aurora'/s);
    expect(out).to.match(/import\s*\{[^}]*\btoWireDateTime\b[^}]*\}\s*from\s*'@aurora'/s);
  });

  it('imports neither normalizer for an aggregate with no date-like property', () => {
    const out = renderForm('iam', 'tag');

    expect(out).to.not.include('toWireDate');
    expect(out).to.not.include('toWireDateTime');
  });
});
