/**
 * Measured defect (T-183, i18n-table-search-and-sort): `UNACCENT_MAP.json`
 * was `true`, so `isUnaccentProperty` made `__module_name__.columns.ts.eta`
 * emit `searchable: true` on every plain `type: json` scalar column. The
 * list search box then sends `{ <jsonField>: { iLike: '%v%' } }`, and
 * Postgres rejects it — 42883 "No operator matches the given name and
 * argument types" — because `iLike` has no `json` overload. Reproduced on
 * `common/country.administrativeAreas` (`blueprint/common/country.module.yaml`).
 *
 * Measured defect (T-208): `UNACCENT_MAP.jsonb` was left `true` — out of
 * T-183's approved scope — and the same class of error hit `jsonb` columns:
 * `operator does not exist: jsonb ~~* unknown` (error 42883), reproduced on
 * `iam/tenant.logo` (`blueprint/iam/tenant.module.yaml`). Both `json` and
 * `jsonb` are corrected here.
 *
 * Fixture: `__fixtures__/blueprint/iam/json-column-search-eligibility.module.yaml`
 * — one `varchar` control (must stay searchable), one `json` control and one
 * `jsonb` control (neither may be searchable).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { PROPERTY_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_COLUMNS = 'frontend/module/__module_name__/__module_name__.columns.ts.eta';

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    schema,
  };
}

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
 * Extracts a single top-level column object by its `id:` value, using
 * brace-depth counting — a naive `indexOf('},')` would stop at a nested `}`.
 */
function captureColumn(rendered: string, id: string): string {
  const marker = `id: '${id}',`;
  const idIndex = rendered.indexOf(marker);
  expect(idIndex, `column with id '${id}' must be present`).to.be.greaterThan(-1);
  const start = rendered.lastIndexOf('{', idIndex);

  let depth = 0;
  let end = start;
  for (let i = start; i < rendered.length; i++) {
    if (rendered[i] === '{') depth++;
    if (rendered[i] === '}') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }

  return rendered.slice(start, end);
}

describe('frontend codegen — json/jsonb scalar column search eligibility (T-183, T-208)', () => {
  const out = withFixturesCwd(() => {
    const schema = loadSchema('iam', 'json-column-search-eligibility');
    return render(TEMPLATE_COLUMNS, buildTemplateData(schema));
  });

  it('a type: json scalar column is NOT emitted searchable', () => {
    const column = captureColumn(out, 'administrativeAreas');

    expect(column).to.not.include('searchable: true');
  });

  it('a type: jsonb scalar column is NOT emitted searchable', () => {
    const column = captureColumn(out, 'logoMeta');

    expect(column).to.not.include('searchable: true');
  });

  it('a varchar scalar column still is emitted searchable', () => {
    const column = captureColumn(out, 'name');

    expect(column).to.include('searchable: true');
  });
});
