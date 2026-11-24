/**
 * complete-m2m-dialog-mode-emission — group 2 (D2): many-to-many list column.
 *
 * `columns.ts.eta` used to exclude every many-to-many property
 * (`isAllowProperty(..., { allowManyToManyRelationShip: false })`), so the
 * relation never showed up in the standalone list. This suite pins the new
 * behavior: one column per m2m relationship — regardless of `detailMode` and
 * regardless of the property's `widget.type` (GSME included) — with a
 * null-guarded, joined `accessorFn`, a stable dot-path `id`, a `relation`
 * hint, `searchable`/`filterable`/`exportable: true`, NO `sortable` (the
 * backend rejects ordering by a to-many relation), and an explicit `header`
 * (non-sortable columns get no synthesized header from `applySortHeaders`).
 *
 * Fixture: `test/codegen/frontend/__fixtures__/blueprint/iam/role-with-gsme.module.yaml`
 * — already declares TWO m2m relations: `permissions` (GSME widget) and
 * `tags` (multiple-select widget), which is exactly the "regardless of
 * widget.type" scenario the spec requires.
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

const TEMPLATE_COLUMNS =
  'frontend/module/__module_name__/__module_name__.columns.ts.eta';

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
 * Extracts a single top-level column object (by its `id:` value) from the
 * rendered array, using brace-depth counting — a naive `indexOf('},')` would
 * stop at the FIRST nested closer (e.g. the `relation: { association: ... }`
 * object embeds its own `},`), truncating the capture before `searchable`/
 * `header`/etc.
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

describe('frontend codegen — many-to-many list column (D2)', () => {
  describe('multiple-select m2m (tags → iam/tag, displayField: name)', () => {
    it('emits a column with the joined accessorFn, stable id, and relation hint', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_COLUMNS, buildTemplateData(schema));
        const column = captureColumn(out, 'tags.name');

        expect(column).to.include(
          "(row.tags ?? []).map((tag) => tag?.name).filter(Boolean).join(', ')",
        );
        expect(column).to.include("relation: { association: 'tags' }");
      });
    });

    it('sets searchable/filterable/exportable but NOT sortable, and declares an explicit header', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_COLUMNS, buildTemplateData(schema));
        const column = captureColumn(out, 'tags.name');

        expect(column).to.include('searchable: true');
        expect(column).to.include('filterable: true');
        expect(column).to.include('exportable: true');
        expect(column).to.not.include('sortable');
        expect(column).to.match(/header:\s*\(\)\s*=>/);
      });
    });
  });

  describe('GSME-widget m2m (permissions → iam/permission, displayField: {code} - {name})', () => {
    it('ALSO emits a column — the rule is widget-agnostic (regardless of widget.type)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'role-with-gsme');
        const out = render(TEMPLATE_COLUMNS, buildTemplateData(schema));
        // getDisplayFieldFirstIdentifier('{code} - {name}') resolves to 'code'.
        const column = captureColumn(out, 'permissions.code');

        expect(column).to.include("relation: { association: 'permissions' }");
        expect(column).to.include(
          "(row.permissions ?? []).map((permission) => permission?.code).filter(Boolean).join(', ')",
        );
        expect(column).to.not.include('sortable');
      });
    });
  });

  describe('no-regression (task 2.3)', () => {
    it('an aggregate without any m2m relation gains no new columns (single relation column, the FK)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_COLUMNS, buildTemplateData(schema));

        const relationColumns = out.match(/relation: \{ association:/g) ?? [];
        expect(relationColumns).to.have.lengthOf(1);
      });
    });

    it('FK many-to-one columns are unaffected (account.clientId keeps its FK-label shape)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'account');
        const out = render(TEMPLATE_COLUMNS, buildTemplateData(schema));

        expect(out).to.include("id: 'client.");
      });
    });
  });
});
