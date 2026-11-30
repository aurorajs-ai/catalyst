/**
 * Defect F (harden-generator-emission-contract, design.md D12): a relation
 * column whose resolved `displayField` is NOT text-shaped must be emitted
 * WITHOUT `searchable`/`filterable` — the search box and filter UI build a
 * bare `iLike`, which Postgres rejects against a non-text column (`42883`).
 * `access-token.columns.ts`'s `refreshToken.id` column (a `uuid` FK-owner
 * relation) was hand-fixed with exactly this shape; this suite pins the
 * generator to emit it, across all three relation branches (FK owner,
 * HasOne navigation, many-to-many) — one shared predicate, not three copies.
 *
 * Fixture: `iam/relation-search-eligibility` — declares an FK, a HasOne nav,
 * and an m2m relation to BOTH a non-text target (`iam/section-id-display`,
 * `displayField: id`) and a text target (`iam/tag`, `displayField: name`,
 * `varchar`) so every assertion has its complementary case in the SAME
 * fixture. The text target used to be `iam/section-table`, a `table`-i18n
 * target: a relation into it is display-only (no
 * sortable/searchable/filterable) regardless of its display field's own
 * text-shapedness, which no longer fits the complementary pairing this suite
 * tests — that differently-gated case is covered separately in
 * `i18n-relation-columns.test.ts`.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { PROPERTY_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const TEMPLATES_DIR = getTemplatesDir();

const TEMPLATE_COLUMNS = `${TEMPLATES_DIR}/frontend/module/__module_name__/__module_name__.columns.ts.eta`;

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    schema,
  };
}

/**
 * Extracts a single top-level column object (by its `id:` value) from the
 * rendered array via brace-depth counting — a naive `indexOf('},')` would
 * stop at the FIRST nested closer (`relation: { association: ... }`).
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

describe('frontend codegen — relation column search/filter eligibility (Defect F)', () => {
  const schema = withFixturesCwd(() => loadSchema('iam', 'relation-search-eligibility'));
  const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

  describe('FK owner (many-to-one)', () => {
    it('(a) non-text target (uuid) — NOT searchable, but filterable by its FK; column still emitted/labelled/exportable', () => {
      const column = captureColumn(out, 'section.id');

      expect(column).to.not.include('searchable: true');
      expect(column).to.include('filterable: true');
      expect(column).to.include("filter: { type: 'relation', field: 'sectionId' }");
      expect(column).to.include('exportable: true');
      expect(column).to.include('sortable: true');
      expect(column).to.include("label: () => translator?.translate('iam.relation-search-eligibility.SectionIdDisplay')");
      expect(column).to.match(
        /\/\/ NOT searchable:.*section\.id.*uuid.*\n.*Postgres has no 'uuid ~~\* text' operator/,
      );
      // Judgment Day round 1 (confirmed warning, eta-templating Rule 4c):
      // the "NOT searchable/filterable" COMMENT must never emit a literal
      // backtick (the column's `cell: (info) => \`${...}\`` template literal
      // is unrelated code, not this comment, and is expected to have one).
      const commentLines = column
        .split('\n')
        .filter((line) => line.trim().startsWith('//'));
      expect(commentLines.join('\n')).to.not.include('`');
    });

    it('(b complementary) text target (varchar) — BOTH flags still present', () => {
      const column = captureColumn(out, 'sectionTable.name');

      expect(column).to.include('searchable: true');
      expect(column).to.include('filterable: true');
      expect(column).to.include("filter: { type: 'relation', field: 'sectionTableId' }");
      expect(column).to.include('exportable: true');
    });
  });

  describe('HasOne navigation', () => {
    it('(a) non-text target — NEITHER searchable NOR filterable', () => {
      const column = captureColumn(out, 'sectionDetail.id');

      expect(column).to.not.include('searchable: true');
      expect(column).to.not.include('filterable: true');
      expect(column).to.include('exportable: true');
    });

    it('(b complementary) text target — BOTH flags still present', () => {
      const column = captureColumn(out, 'sectionTableDetail.name');

      expect(column).to.include('searchable: true');
      expect(column).to.include('filterable: true');
    });
  });

  describe('many-to-many (task 10.4 — explicit third branch)', () => {
    it('(a) non-text target — NEITHER searchable NOR filterable', () => {
      const column = captureColumn(out, 'sections.id');

      expect(column).to.not.include('searchable: true');
      expect(column).to.not.include('filterable: true');
      expect(column).to.include('exportable: true');
    });

    it('(b complementary) text target — BOTH flags still present', () => {
      const column = captureColumn(out, 'sectionTables.name');

      expect(column).to.include('searchable: true');
      expect(column).to.include('filterable: true');
    });
  });
});
