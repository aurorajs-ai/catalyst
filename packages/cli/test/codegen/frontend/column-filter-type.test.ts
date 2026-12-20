/**
 * Typed table filters (add-typed-table-filters, design D12): every filterable column declares its
 * filter type as plain data, derived from the YAML type. A foreign-key relation column is filterable
 * as `relation` over its FK field whatever its display field is; `searchable` keeps its text gate.
 *
 * Fixture: `iam/typed-filters`, one property per YAML type plus every relation branch against a text
 * target (`iam/tag`) and a uuid-labelled target (`iam/section-id-display`).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ts } from 'ts-morph';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { PROPERTY_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const TEMPLATE_COLUMNS = `${getTemplatesDir()}/frontend/module/__module_name__/__module_name__.columns.ts.eta`;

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

/** Extracts one top-level column object by its `id:` value, counting braces. */
function captureColumn(rendered: string, id: string): string {
  const idIndex = rendered.indexOf(`id: '${id}',`);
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

function syntaxErrors(source: string): ts.Diagnostic[] {
  const { diagnostics } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: 'typed-filters.columns.ts',
    reportDiagnostics: true,
  });
  return diagnostics ?? [];
}

describe('frontend codegen — column filter type', () => {
  const schema = withFixturesCwd(() => loadSchema('iam', 'typed-filters'));
  const out = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(schema)));

  it('the render parses', () => {
    expect(syntaxErrors(out).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'))).to.deep.equal([]);
  });

  describe('scalar types', () => {
    const scalar: Array<[string, string]> = [
      ['note', 'text'],
      ['body', 'text'],
      ['quantity', 'number'],
      ['price', 'number'],
      ['startsOn', 'date'],
      ['publishedAt', 'dateTime'],
      ['active', 'boolean'],
      ['keywords', 'textArray'],
    ];

    for (const [id, type] of scalar) {
      it(`${id} declares filter type ${type}`, () => {
        const column = captureColumn(out, id);
        expect(column).to.include('filterable: true');
        expect(column).to.include(`filter: { type: '${type}' }`);
      });
    }

    it('an embedded-i18n field filters as text on its search-text column', () => {
      const column = captureColumn(out, 'titleI18nSearchText');
      expect(column).to.include('filterable: true');
      expect(column).to.include("filter: { type: 'text' }");
    });
  });

  describe('options types', () => {
    it('enum declares its options and the EnumCell i18n prefix', () => {
      const column = captureColumn(out, 'status');
      expect(column).to.include(
        "filter: { type: 'enum', options: ['DRAFT', 'PUBLISHED'], i18nPrefix: 'iam.typed-filters.Status' }",
      );
    });

    it('array of enum declares its options and the i18n prefix', () => {
      const column = captureColumn(out, 'channels');
      expect(column).to.include('filterable: true');
      expect(column).to.include(
        "filter: { type: 'enumArray', options: ['EMAIL', 'SMS'], i18nPrefix: 'iam.typed-filters.Channels' }",
      );
    });
  });

  describe('foreign-key relation columns', () => {
    const fk: Array<[string, string, string, boolean]> = [
      ['many-to-one over a uuid display field', 'section.id', 'sectionId', false],
      ['many-to-one over a text display field', 'tag.name', 'tagId', true],
      ['one-to-one with field', 'primaryTag.name', 'primaryTagId', true],
    ];

    for (const [label, id, field, searchable] of fk) {
      it(`${label} is filterable by its FK field ${field}`, () => {
        const column = captureColumn(out, id);
        expect(column).to.include('filterable: true');
        expect(column).to.include(`filter: { type: 'relation', field: '${field}' }`);
        if (searchable) expect(column).to.include('searchable: true');
        else expect(column).to.not.include('searchable: true');
      });
    }

    it('columns.ts imports nothing from a relation target', () => {
      expect(out).to.not.match(/from '[^']*(tag|section-id-display)[^']*'/);
    });
  });

  describe('hasOne and many-to-many with a text display field', () => {
    for (const id of ['tagDetail.name', 'tags.name']) {
      it(`${id} filters as text`, () => {
        const column = captureColumn(out, id);
        expect(column).to.include('filterable: true');
        expect(column).to.include("filter: { type: 'text' }");
      });
    }
  });

  describe('non-filterable types', () => {
    for (const id of ['payload', 'relatedIds', 'lastSeen']) {
      it(`${id} declares neither filterable nor filter`, () => {
        const column = captureColumn(out, id);
        expect(column).to.not.include('filterable: true');
        expect(column).to.not.include('filter:');
      });
    }
  });

  describe('non-text display targets on hasOne and many-to-many', () => {
    const fixtureSchema = withFixturesCwd(() => loadSchema('iam', 'relation-search-eligibility'));
    const eligibility = withFixturesCwd(() => render(TEMPLATE_COLUMNS, buildTemplateData(fixtureSchema)));

    for (const id of ['sectionDetail.id', 'sections.id']) {
      it(`${id} stays unfilterable`, () => {
        const column = captureColumn(eligibility, id);
        expect(column).to.not.include('filterable: true');
        expect(column).to.not.include('filter:');
      });
    }
  });
});
