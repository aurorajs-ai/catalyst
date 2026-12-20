/**
 * Date list columns: `date` and `dateTime` properties route to `DateCell`
 * instead of falling through to the generic raw-string passthrough
 * (`cell: (info) => \`${info.getValue<string>() ?? ''}\``), which showed the
 * wire value (`2026-08-18`) while the form's `au-date-picker` showed
 * `18-08-2026` for the same field.
 *
 * `timestamp` is deliberately NOT routed: its runtime value is an epoch
 * number, not an ISO string, so `DateCell` could not parse it.
 *
 * Fixture: `__fixtures__/blueprint/iam/date-columns.module.yaml` — carries one
 * property of each of the three types. The negative import assertion uses
 * `iam/tag`, which has no date-like property at all.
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

const TEMPLATE_COLUMNS = 'frontend/module/__module_name__/__module_name__.columns.ts.eta';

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
 * brace-depth counting — a naive `indexOf('},')` would stop at the first
 * NESTED closer (the `inputs: { withTime: true }` object embeds its own `}`).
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

function renderDateColumnsFixture(): string {
  return withFixturesCwd(() => {
    const schema = loadSchema('iam', 'date-columns');
    return render(TEMPLATE_COLUMNS, buildTemplateData(schema));
  });
}

describe('frontend codegen — date list columns (DateCell dispatch)', () => {
  describe('type: date', () => {
    it('routes to DateCell with no inputs — kind defaults to the non-converting date frame', () => {
      const column = captureColumn(renderDateColumnsFixture(), 'startDate');

      expect(column).to.include('cell: () => auroraRenderComponent(DateCell, { inputs: {} })');
      expect(column).to.not.include('kind');
    });

    it('keeps size 140 and stays sortable/filterable/exportable', () => {
      const column = captureColumn(renderDateColumnsFixture(), 'startDate');

      expect(column).to.include('size: 140');
      expect(column).to.include('sortable: true');
      expect(column).to.include('filterable: true');
      expect(column).to.include('exportable: true');
    });

    it('no longer emits the generic raw-string passthrough cell', () => {
      const column = captureColumn(renderDateColumnsFixture(), 'startDate');

      expect(column).to.not.include('info.getValue<string>()');
    });
  });

  describe('type: dateTime', () => {
    it("routes to DateCell with kind: 'dateTime' — an instant shown in the viewer timezone", () => {
      const column = captureColumn(renderDateColumnsFixture(), 'issuedAt');

      expect(column).to.include(
        "cell: () => auroraRenderComponent(DateCell, { inputs: { kind: 'dateTime' } })",
      );
    });

    it('widens to size 165 to fit the appended HH:mm', () => {
      const column = captureColumn(renderDateColumnsFixture(), 'issuedAt');

      expect(column).to.include('size: 165');
    });
  });

  describe('type: timestamp — NOT a DateCell', () => {
    it('keeps the raw passthrough cell (its value is an epoch number, not ISO)', () => {
      const column = captureColumn(renderDateColumnsFixture(), 'epochMillis');

      expect(column).to.include("info.getValue<string>() ?? ''");
      expect(column).to.not.include('DateCell');
    });
  });

  describe('imports', () => {
    it('imports DateCell and auroraRenderComponent from @aurora, and nothing from TanStack', () => {
      const out = renderDateColumnsFixture();

      expect(out).to.match(/import\s*\{[^}]*\bDateCell\b[^}]*\}\s*from\s*'@aurora'/s);
      expect(out).to.match(/import\s*\{[^}]*\bauroraRenderComponent\b[^}]*\}\s*from\s*'@aurora'/s);
      expect(out).to.not.include('@tanstack/angular-table');
    });

    /**
     * The discriminating case for the `allowedProperties` gate. Audit fields are
     * `dateTime` and EVERY audited aggregate declares them (228 such properties
     * across the real blueprint/ schemas), but `getGridFieldsProperties` strips
     * them, so no column ever uses them. A gate reading the raw
     * `aggregateProperties` — the way the sibling boolean/enum gates do — would
     * import DateCell unused in essentially every module.
     */
    it('does NOT import DateCell when the only date properties are audit fields the grid strips', () => {
      const out = withFixturesCwd(() => {
        const schema = loadSchema('iam', 'audit-only-dates');
        return render(TEMPLATE_COLUMNS, buildTemplateData(schema));
      });

      expect(out).to.not.include('DateCell');
      expect(out).to.not.include('createdAt');
    });

    it('does NOT import DateCell for an aggregate with no date-like property', () => {
      const out = withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tag');
        return render(TEMPLATE_COLUMNS, buildTemplateData(schema));
      });

      expect(out).to.not.include('DateCell');
    });
  });
});
