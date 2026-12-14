import { expect } from 'chai';

import type { ModuleDefinitionSchema, Property } from '../../../src/generator/domain/model.js';

import {
  getDisplayField,
  getDisplayFieldExpr,
  displayFieldRelationsLiteral,
  getDisplayFieldFirstIdentifier,
  getDisplayFieldRelations,
  getDisplayFieldTemplate,
  parseDisplayFieldPlaceholders,
  templateToAngularInterpolation,
} from '../../../src/generator/domain/display-field.js';

const NAME_PROPERTY: Property = { name: 'name', type: 'varchar' };

/**
 * Build a schema that has a 'name' property by default — the common case.
 * Pass `aggregateProperties: []` explicitly to simulate a log-aggregate without 'name'.
 */
function makeSchema(
  front: ModuleDefinitionSchema['front'] = {},
  aggregateProperties: Property[] = [NAME_PROPERTY],
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamTest',
    aggregateProperties,
    boundedContextName: 'iam',
    front,
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'test',
    moduleNames: 'tests',
  };
}

describe("display-field helpers", () => {
  describe('getDisplayField', () => {
    it('returns identifier-shape "name" when no front.displayField is declared and the aggregate has a "name" property', () => {
      expect(getDisplayField(makeSchema({}, [NAME_PROPERTY]))).to.deep.equal({
        field: 'name',
        kind: 'identifier',
      });
    });

    it('returns identifier-shape "name" when front is undefined and the aggregate has a "name" property', () => {
      const schema = makeSchema({}, [NAME_PROPERTY]);
      delete schema.front;
      expect(getDisplayField(schema)).to.deep.equal({
        field: 'name',
        kind: 'identifier',
      });
    });

    it('falls back to "id" when no displayField is declared and aggregate has no "name" property', () => {
      // Log-aggregate or technical aggregate without a 'name' field.
      const schema = makeSchema({}, [{ name: 'code', type: 'varchar' }, { name: 'value', type: 'int' }]);
      expect(getDisplayField(schema)).to.deep.equal({
        field: 'id',
        kind: 'identifier',
      });
    });

    it('returns "name" when aggregate has a "name" property and no displayField is declared (retrocompat)', () => {
      const schema = makeSchema({}, [{ name: 'id', type: 'id' }, { name: 'name', type: 'varchar' }]);
      expect(getDisplayField(schema)).to.deep.equal({
        field: 'name',
        kind: 'identifier',
      });
    });

    it('returns identifier-shape with the explicit field when bare identifier', () => {
      expect(getDisplayField(makeSchema({ displayField: 'email' }))).to.deep.equal({
        field: 'email',
        kind: 'identifier',
      });
    });

    it('returns template-shape when value contains placeholders', () => {
      expect(
        getDisplayField(makeSchema({ displayField: '{code} - {name}' })),
      ).to.deep.equal({ kind: 'template', template: '{code} - {name}' });
    });

    it('returns template-shape for values containing braces but no valid placeholder', () => {
      expect(
        getDisplayField(makeSchema({ displayField: '{not.a.field}' })),
      ).to.deep.equal({ kind: 'template', template: '{not.a.field}' });
    });

    it('returns template-shape for values containing literal characters that violate identifier grammar', () => {
      expect(
        getDisplayField(makeSchema({ displayField: 'literal text' })),
      ).to.deep.equal({ kind: 'template', template: 'literal text' });
    });
  });

  describe('getDisplayFieldExpr', () => {
    it('renders default "name" identifier when no displayField is declared', () => {
      expect(getDisplayFieldExpr(makeSchema(), 'row')).to.equal(`\${row.name}`);
    });

    it('renders explicit identifier-shape displayField', () => {
      expect(
        getDisplayFieldExpr(makeSchema({ displayField: 'email' }), 'row'),
      ).to.equal(`\${row.email}`);
    });

    it('substitutes single placeholder in template', () => {
      expect(
        getDisplayFieldExpr(makeSchema({ displayField: '{code}' }), 'row'),
      ).to.equal(`\${row.code}`);
    });

    it('substitutes multi-field template with literal text between placeholders', () => {
      expect(
        getDisplayFieldExpr(
          makeSchema({ displayField: '{code} - {name}' }),
          'row',
        ),
      ).to.equal(`\${row.code} - \${row.name}`);
    });

    it('preserves literal text around a single placeholder', () => {
      expect(
        getDisplayFieldExpr(makeSchema({ displayField: 'Plan: {planId}' }), 'row'),
      ).to.equal(`Plan: \${row.planId}`);
    });

    it('emits literal text when value has braces but no valid placeholder', () => {
      expect(
        getDisplayFieldExpr(makeSchema({ displayField: '{not.a.field}' }), 'row'),
      ).to.equal('{not.a.field}');
    });

    it('treats empty braces as literal', () => {
      expect(
        getDisplayFieldExpr(makeSchema({ displayField: '{}' }), 'row'),
      ).to.equal('{}');
    });

    it('treats braces with leading-digit identifier as literal', () => {
      expect(
        getDisplayFieldExpr(makeSchema({ displayField: '{123invalid}' }), 'row'),
      ).to.equal('{123invalid}');
    });

    it('honors a custom rowExpr argument', () => {
      expect(
        getDisplayFieldExpr(
          makeSchema({ displayField: '{code} - {name}' }),
          'this.userToDelete()',
        ),
      ).to.equal(`\${this.userToDelete().code} - \${this.userToDelete().name}`);
    });

    it('handles a template with multiple references to the same field', () => {
      expect(
        getDisplayFieldExpr(
          makeSchema({ displayField: '{name} ({name})' }),
          'row',
        ),
      ).to.equal(`\${row.name} (\${row.name})`);
    });
  });

  describe('getDisplayFieldFirstIdentifier', () => {
    it('returns "name" when no displayField is declared', () => {
      expect(getDisplayFieldFirstIdentifier(makeSchema())).to.equal('name');
    });

    it('returns the bare identifier when declared as identifier shape', () => {
      expect(
        getDisplayFieldFirstIdentifier(makeSchema({ displayField: 'email' })),
      ).to.equal('email');
    });

    it('returns the first placeholder identifier from a template', () => {
      expect(
        getDisplayFieldFirstIdentifier(
          makeSchema({ displayField: '{code} - {name}' }),
        ),
      ).to.equal('code');
    });

    it('returns the placeholder identifier when literal text precedes it', () => {
      expect(
        getDisplayFieldFirstIdentifier(
          makeSchema({ displayField: 'Plan: {planId}' }),
        ),
      ).to.equal('planId');
    });

    it('falls back to "name" when template has no valid placeholder', () => {
      expect(
        getDisplayFieldFirstIdentifier(
          makeSchema({ displayField: '{not.a.field}' }),
        ),
      ).to.equal('name');
    });

    it('falls back to "name" for fully literal template values', () => {
      expect(
        getDisplayFieldFirstIdentifier(
          makeSchema({ displayField: 'literal text' }),
        ),
      ).to.equal('name');
    });
  });

  describe('getDisplayFieldTemplate', () => {
    it('returns "{name}" when no displayField is declared', () => {
      expect(getDisplayFieldTemplate(makeSchema())).to.equal('{name}');
    });

    it('wraps a bare identifier in braces', () => {
      expect(getDisplayFieldTemplate(makeSchema({ displayField: 'email' }))).to.equal(
        '{email}',
      );
    });

    it('returns a template-shape value verbatim', () => {
      expect(
        getDisplayFieldTemplate(makeSchema({ displayField: '{code} - {name}' })),
      ).to.equal('{code} - {name}');
    });

    it('returns a literal-with-placeholder template verbatim', () => {
      expect(
        getDisplayFieldTemplate(makeSchema({ displayField: 'Plan: {planId}' })),
      ).to.equal('Plan: {planId}');
    });

    it('returns a literal-only template verbatim (no placeholder substitution)', () => {
      expect(
        getDisplayFieldTemplate(makeSchema({ displayField: 'literal text' })),
      ).to.equal('literal text');
    });
  });

  describe('templateToAngularInterpolation', () => {
    it('renders a single placeholder as a static Angular interpolation', () => {
      expect(templateToAngularInterpolation('{name}', 'option')).to.equal(
        '{{ option.name }}',
      );
    });

    it('substitutes multi-field template with literal text between placeholders', () => {
      expect(
        templateToAngularInterpolation('{code} - {name}', 'option'),
      ).to.equal('{{ option.code }} - {{ option.name }}');
    });

    it('preserves literal text surrounding a placeholder, including on both sides', () => {
      expect(
        templateToAngularInterpolation('{name} ({reference})', 'option'),
      ).to.equal('{{ option.name }} ({{ option.reference }})');
    });

    it('honors a custom rowExpr argument', () => {
      expect(
        templateToAngularInterpolation('{code} - {name}', 'row'),
      ).to.equal('{{ row.code }} - {{ row.name }}');
    });

    it('handles a template with multiple references to the same field', () => {
      expect(
        templateToAngularInterpolation('{name} ({name})', 'option'),
      ).to.equal('{{ option.name }} ({{ option.name }})');
    });

    it('throws when a literal segment outside a placeholder contains a stray "{"', () => {
      expect(() =>
        templateToAngularInterpolation('{name} { extra', 'option'),
      ).to.throw(/front\.displayField template/);
    });

    it('throws when a literal segment outside a placeholder contains a stray "}"', () => {
      expect(() =>
        templateToAngularInterpolation('{name} } extra', 'option'),
      ).to.throw(/front\.displayField template/);
    });

    it('throws when a literal segment outside a placeholder contains "@"', () => {
      expect(() =>
        templateToAngularInterpolation('{name} @extra', 'option'),
      ).to.throw(/front\.displayField template/);
    });

    it('throws when the whole template is unsafe literal text with no placeholder', () => {
      expect(() =>
        templateToAngularInterpolation('@literal', 'option'),
      ).to.throw(/front\.displayField template/);
    });
  });

  describe('relation path placeholders', () => {
    describe('parseDisplayFieldPlaceholders', () => {
      it('returns flat and relation path placeholders in template order', () => {
        expect(parseDisplayFieldPlaceholders('{tenant.name} ({tin}) {code}')).to.deep.equal([
          { field: 'name', kind: 'relation', relation: 'tenant' },
          { field: 'tin', kind: 'flat' },
          { field: 'code', kind: 'flat' },
        ]);
      });

      it('ignores paths of more than two segments and non-identifier braces', () => {
        expect(parseDisplayFieldPlaceholders('{a.b.c} {} {123x} {1a.b} {tin}')).to.deep.equal([
          { field: 'tin', kind: 'flat' },
        ]);
      });
    });

    describe('getDisplayFieldRelations', () => {
      it('returns the distinct relation names in first-appearance order', () => {
        expect(
          getDisplayFieldRelations(
            makeSchema({ displayField: '{product.code} {product.name} ({code}) {unit.name}' }),
          ),
        ).to.deep.equal(['product', 'unit']);
      });

      it('returns [] for flat-only templates, identifier shape and the default', () => {
        expect(getDisplayFieldRelations(makeSchema({ displayField: '{code} - {name}' }))).to.deep.equal([]);
        expect(getDisplayFieldRelations(makeSchema({ displayField: 'email' }))).to.deep.equal([]);
        expect(getDisplayFieldRelations(makeSchema())).to.deep.equal([]);
      });
    });

    describe('displayFieldRelationsLiteral', () => {
      it('emits a DSL relations literal with one true entry per relation', () => {
        expect(displayFieldRelationsLiteral(['tenant'])).to.equal('{ tenant: true }');
        expect(displayFieldRelationsLiteral(['product', 'unit'])).to.equal('{ product: true, unit: true }');
      });
    });

    describe('single-field consumers use the first flat placeholder', () => {
      it('getDisplayFieldFirstIdentifier skips relation path placeholders', () => {
        expect(
          getDisplayFieldFirstIdentifier(makeSchema({ displayField: '{tenant.name} ({tin})' })),
        ).to.equal('tin');
      });

      it('getDisplayFieldExpr falls back to the first flat placeholder only', () => {
        expect(
          getDisplayFieldExpr(makeSchema({ displayField: '{tenant.name} ({tin})' }), 'row'),
        ).to.equal(`\${row.tin}`);
      });

      it('getDisplayFieldTemplate returns the template verbatim', () => {
        expect(
          getDisplayFieldTemplate(makeSchema({ displayField: '{tenant.name} ({tin})' })),
        ).to.equal('{tenant.name} ({tin})');
      });
    });

    describe('templateToAngularInterpolation', () => {
      it('renders a relation path as an optional-chained interpolation', () => {
        expect(templateToAngularInterpolation('{tenant.name} ({tin})', 'option')).to.equal(
          '{{ option.tenant?.name }} ({{ option.tin }})',
        );
      });

      it('still throws on a stray brace next to a relation path', () => {
        expect(() => templateToAngularInterpolation('{tenant.name} { extra', 'option')).to.throw(
          /front\.displayField template/,
        );
      });

      it('still throws on a path of more than two segments (literal braces)', () => {
        expect(() => templateToAngularInterpolation('{a.b.c} ({tin})', 'option')).to.throw(
          /front\.displayField template/,
        );
      });
    });
  });
});
