/**
 * `hasMcp` in the field-schema template: a flagged module emits property descriptions and the MCP module
 * entry; an unflagged module's output must not change by a byte, whatever descriptions its YAML carries.
 */

import { expect } from 'chai';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { toSingleQuotedLiteral } from '../../../src/generator/utils/string-utils.js';

const TEMPLATE = path.join(
  getTemplatesDir(),
  'backend',
  '@app',
  '__module_name__',
  'domain',
  '__bounded_context_name__-__module_name__.field-schema.ts.eta',
);

const TRICKY_DESCRIPTION = "Owner's \"code\".\nSecond line with a back\\slash.\n";

type TestSchema = Record<string, unknown> & { aggregateProperties: Array<Record<string, unknown>> };

function makeSchema(overrides: Record<string, unknown> = {}): TestSchema {
  return {
    aggregateName: 'FixtureItem',
    aggregateProperties: [
      { description: 'Primary key.\n', name: 'id', nullable: false, type: 'id' },
      { description: TRICKY_DESCRIPTION, maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
      { enumOptions: ['A', 'B'], name: 'kind', nullable: true, type: 'enum' },
      {
        description: 'Owning parent.\n',
        name: 'parentId',
        nullable: true,
        relationship: {
          aggregateName: 'FixtureParent',
          field: 'parent',
          key: 'id',
          modulePath: 'fixture/parent',
          type: 'many-to-one',
        },
        type: 'id',
      },
    ],
    boundedContextName: 'fixture',
    description: "Fixture item's module.\nSecond line.\n",
    moduleName: 'item',
    moduleNames: 'items',
    ...overrides,
  };
}

/** Transpiles the rendered file and returns its runtime exports (imports are type-only, so none run). */
function evaluate(output: string): Record<string, unknown> {
  const { outputText } = ts.transpileModule(output, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const module = { exports: {} as Record<string, unknown> };
  vm.runInNewContext(outputText, { exports: module.exports, module, require: () => ({}) });

  return module.exports;
}

describe('toSingleQuotedLiteral', () => {
  it('round-trips quotes, backslashes, line breaks and the Unicode line separators', () => {
    const tricky = `it's \\ "x"\r\n${String.fromCodePoint(0x20_28)}${String.fromCodePoint(0x20_29)}end`;

    expect(vm.runInNewContext(toSingleQuotedLiteral(tricky))).to.equal(tricky);
  });
});

describe('field-schema .eta render with hasMcp', () => {
  describe('descriptions', () => {
    it('emits the YAML description of each own scalar entry of a flagged module, escaped', () => {
      const output = render(TEMPLATE, { schema: makeSchema({ hasMcp: true }) });
      const fieldSchema = evaluate(output).FixtureItemFieldSchema as Array<Record<string, unknown>>;
      const byName = (name: string) => fieldSchema.find((entry) => entry.name === name)!;

      expect(byName('code').description).to.equal(TRICKY_DESCRIPTION);
      expect(byName('id').description).to.equal('Primary key.\n');
      expect(byName('parentId').description).to.equal('Owning parent.\n');
    });

    it('omits the key for a property without a description', () => {
      const fieldSchema = evaluate(render(TEMPLATE, { schema: makeSchema({ hasMcp: true }) }))
        .FixtureItemFieldSchema as Array<Record<string, unknown>>;

      expect(fieldSchema.find((entry) => entry.name === 'kind')).to.not.have.property('description');
    });

    it('never puts a description on a relation entry', () => {
      const fieldSchema = evaluate(render(TEMPLATE, { schema: makeSchema({ hasMcp: true }) }))
        .FixtureItemFieldSchema as Array<Record<string, unknown>>;
      const relation = fieldSchema.find((entry) => entry.type === 'relation')!;

      expect(relation).to.not.have.property('description');
    });

    it('leaves an unflagged module byte-identical to a module whose YAML carries no descriptions', () => {
      const stripped = makeSchema();
      stripped.aggregateProperties = stripped.aggregateProperties.map(
        ({ description: _description, ...rest }) => rest,
      );
      delete (stripped as Record<string, unknown>).description;

      expect(render(TEMPLATE, { schema: makeSchema() })).to.equal(render(TEMPLATE, { schema: stripped }));
      expect(render(TEMPLATE, { schema: makeSchema() })).to.not.include('description');
    });

    it('does not describe the entries of the i18n companion or of the custom-field value schema', () => {
      const output = render(TEMPLATE, {
        i18nStrategy: 'table',
        schema: makeSchema({
          aggregateProperties: [
            { description: 'Primary key.\n', name: 'id', nullable: false, type: 'id' },
            { description: 'Label.\n', isI18n: true, maxLength: 64, name: 'label', nullable: false, type: 'varchar' },
          ],
          hasCustomFields: true,
          hasMcp: true,
          i18nStrategy: 'table',
        }),
      });
      const exports = evaluate(output);

      for (const symbol of ['FixtureItemI18nFieldSchema', 'FixtureItemCustomFieldValueFieldSchema']) {
        const entries = exports[symbol] as Array<Record<string, unknown>> | undefined;
        expect(entries, symbol).to.be.an('array');
        for (const entry of entries!) {
          expect(entry, `${symbol}.${String(entry.name)}`).to.not.have.property('description');
        }
      }
    });
  });

  describe('module entry', () => {
    it('exports the entry of a flagged module with identifier, description, aggregate, permission and paginate operation', () => {
      const entry = evaluate(render(TEMPLATE, { schema: makeSchema({ hasMcp: true }) })).FixtureItemMcpModule;

      expect(entry).to.deep.equal({
        aggregateName: 'FixtureItem',
        description: "Fixture item's module.\nSecond line.\n",
        id: 'fixture/item',
        paginateOperation: 'fixturePaginateItems',
        permission: 'fixture.item.get',
      });
    });

    it('camel-cases a composite bounded context and module in the permission and operation', () => {
      const entry = evaluate(
        render(TEMPLATE, {
          schema: makeSchema({
            aggregateName: 'OAuthAccessToken',
            boundedContextName: 'o-auth',
            hasMcp: true,
            moduleName: 'access-token',
            moduleNames: 'access-tokens',
          }),
        }),
      ).OAuthAccessTokenMcpModule as Record<string, string>;

      expect(entry.id).to.equal('o-auth/access-token');
      expect(entry.permission).to.equal('oAuth.accessToken.get');
      expect(entry.paginateOperation).to.equal('oAuthPaginateAccessTokens');
    });

    it('emits no entry for an unflagged module', () => {
      expect(render(TEMPLATE, { schema: makeSchema() })).to.not.include('McpModule');
      expect(render(TEMPLATE, { schema: makeSchema({ hasMcp: false }) })).to.not.include('McpModule');
    });
  });
});
