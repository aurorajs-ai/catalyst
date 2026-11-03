/**
 * Backend codegen — FieldSchema template and the i18n `table` companion
 * (reject-relations-undeclared-in-field-schema, group 3; design D6).
 *
 * The repository rejects any relation the aggregate's FieldSchema does not declare, so the
 * parent -> i18n companion relation that the read handlers add server-side must be declared
 * there, and its target emitted in the same file. Nothing else is declared: the companion's
 * back-relation and the custom-field value's back-relation have no consumer.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { render } from '../../../src/generator/engine/template-engine.js';
import { EMBEDDED_SCHEMA, PLAIN_SCHEMA } from './__fixtures__/field-schema-unchanged.fixture.js';

const TEMPLATE_FIELD_SCHEMA =
  'backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta';

function buildCountrySchema(overrides: Partial<ModuleDefinitionSchema> = {}): ModuleDefinitionSchema {
  return {
    aggregateName: 'CommonCountry',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      { isI18n: true, maxLength: 160, name: 'slug', nullable: true, type: 'varchar' },
      { maxLength: 2, name: 'iso2', nullable: false, type: 'char' },
    ],
    boundedContextName: 'common',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'table',
    moduleName: 'country',
    moduleNames: 'countries',
    ...overrides,
  };
}

function renderFieldSchema(schema: ModuleDefinitionSchema): string {
  return render(TEMPLATE_FIELD_SCHEMA, {
    i18nStrategy: schema.i18nStrategy,
    schema,
  });
}

/** The text of one `export const <symbol>: FieldSchema[] = [ ... ];` block. */
function extractExport(output: string, symbol: string): string {
  const match = output.match(
    new RegExp(`export const ${symbol}: FieldSchema\\[\\] = \\[[\\s\\S]*?\\n\\];`),
  );
  if (!match) throw new Error(`Export "${symbol}" not found in rendered output`);

  return match[0];
}

/** Slices exactly one entry by name, from its opening brace to its closing `},`. */
function extractEntry(block: string, name: string): string {
  const match = block.match(new RegExp(`\\{\\n\\s*name: '${name}',[\\s\\S]*?\\n\\s*\\},`));
  if (!match) throw new Error(`Entry "${name}" not found`);

  return match[0];
}

function entryNames(block: string): string[] {
  return [...block.matchAll(/\n {2}\{\n\s*name: '([^']+)'/g)].map((match) => match[1]);
}

const SNAPSHOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__', 'snapshots');

const snapshot = (name: string): string =>
  readFileSync(path.join(SNAPSHOTS, `field-schema-unchanged-${name}.txt`), 'utf8');

describe("backend codegen — FieldSchema declares the i18n 'table' companion relation", () => {
  describe("i18nStrategy: 'table' with isI18n properties (common/country)", () => {
    let rendered: string;

    before(() => {
      rendered = renderFieldSchema(buildCountrySchema());
    });

    it('declares the companion relation in the parent FieldSchema, with the same-file target', () => {
      const parent = extractExport(rendered, 'CommonCountryFieldSchema');

      expect(extractEntry(parent, 'countryI18n')).to.equal(
        [
          '{',
          "    name: 'countryI18n',",
          "    type: 'relation',",
          "    cardinality: 'many',",
          '    target: () => CommonCountryI18nFieldSchema,',
          '  },',
        ].join('\n'),
      );
    });

    it('declares the relation exactly once and imports nothing for the same-file target', () => {
      expect(rendered.match(/name: 'countryI18n'/g)).to.have.length(1);
      expect(rendered).to.not.match(/import[^;]*CommonCountryI18nFieldSchema/);
    });

    it('exports the companion target with one scalar entry per companion column', () => {
      const companion = extractExport(rendered, 'CommonCountryI18nFieldSchema');

      expect(entryNames(companion)).to.deep.equal([
        'id',
        'rowId',
        'countryId',
        'langId',
        'name',
        'slug',
        'createdAt',
        'updatedAt',
        'deletedAt',
      ]);
    });

    it('keeps the declared type and constraints of a translated property', () => {
      const companion = extractExport(rendered, 'CommonCountryI18nFieldSchema');

      expect(extractEntry(companion, 'name')).to.equal(
        [
          '{',
          "    name: 'name',",
          "    type: 'varchar',",
          '    nullable: false,',
          '    maxLength: 128,',
          '    rules: { minLength: 1 },',
          '  },',
        ].join('\n'),
      );
      expect(extractEntry(companion, 'slug')).to.include('nullable: true');
    });

    it('declares no relation in the companion target (no back-relation to the parent)', () => {
      const companion = extractExport(rendered, 'CommonCountryI18nFieldSchema');

      expect(companion).to.not.include("type: 'relation'");
      expect(companion).to.not.include("name: 'country',");
    });

    it('renders a file that parses', () => {
      const result = ts.transpileModule(rendered, {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
        reportDiagnostics: true,
      });

      expect(result.diagnostics ?? []).to.have.length(0);
    });
  });

  describe('aggregates that do not opt into the companion render as before', () => {
    it("emits no companion for i18nStrategy: 'embedded'", () => {
      const output = renderFieldSchema(buildCountrySchema({ i18nStrategy: 'embedded' }));

      expect(output).to.not.include('countryI18n');
      expect(output).to.not.include('I18nFieldSchema');
    });

    it("emits no companion for a 'table' aggregate without isI18n properties", () => {
      const output = renderFieldSchema(
        buildCountrySchema({
          aggregateProperties: [
            { name: 'id', nullable: false, primaryKey: true, type: 'id' },
            { maxLength: 2, name: 'iso2', nullable: false, type: 'char' },
          ],
        }),
      );

      expect(output).to.not.include('countryI18n');
      expect(output).to.not.include('I18nFieldSchema');
    });
  });

  describe('aggregates without the companion are byte-identical to the template before this change', () => {
    // The snapshots were rendered by the template as it was BEFORE the companion relation and the
    // scalar-entry partial existed, so a whitespace or branch regression in the partial fails here.
    it('a plain aggregate with every scalar branch, both relation kinds and custom fields', () => {
      expect(renderFieldSchema(PLAIN_SCHEMA)).to.equal(snapshot('plain'));
    });

    it("an i18nStrategy: 'embedded' aggregate", () => {
      expect(renderFieldSchema(EMBEDDED_SCHEMA)).to.equal(snapshot('embedded'));
    });
  });

  describe('hasCustomFields: true', () => {
    it('keeps the custom-field value target free of relation entries', () => {
      const output = renderFieldSchema(
        buildCountrySchema({
          aggregateProperties: [
            { name: 'id', nullable: false, primaryKey: true, type: 'id' },
            { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
          ],
          hasCustomFields: true,
          i18nStrategy: undefined,
        }),
      );

      const valueTarget = extractExport(output, 'CommonCountryCustomFieldValueFieldSchema');

      expect(valueTarget).to.not.include("type: 'relation'");
      expect(extractExport(output, 'CommonCountryFieldSchema')).to.include(
        'target: () => CommonCountryCustomFieldValueFieldSchema',
      );
    });
  });
});
