import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  getDisplayFieldRef,
  getTemplateDisplayFieldExpr,
} from '../../../src/generator/domain/display-field.js';

function makeSchema(
  front: ModuleDefinitionSchema['front'] = {},
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamTest',
    aggregateProperties: [],
    boundedContextName: 'iam',
    front,
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'test',
    moduleNames: 'tests',
  };
}

describe('getDisplayFieldRef', () => {
  it('returns "name" when no front.displayField is declared', () => {
    expect(getDisplayFieldRef(makeSchema())).to.equal('name');
  });

  it('returns "name" when front is undefined', () => {
    const schema = makeSchema();
    delete schema.front;
    expect(getDisplayFieldRef(schema)).to.equal('name');
  });

  it('returns the explicit displayField when declared', () => {
    expect(getDisplayFieldRef(makeSchema({ displayField: 'email' }))).to.equal(
      'email',
    );
  });

  it('returns the explicit displayField even when templateDisplayField is also set', () => {
    expect(
      getDisplayFieldRef(
        makeSchema({ displayField: 'email', templateDisplayField: '{code} - {name}' }),
      ),
    ).to.equal('email');
  });
});

describe('getTemplateDisplayFieldExpr', () => {
  it('renders single displayField when no template is declared', () => {
    expect(getTemplateDisplayFieldExpr(makeSchema(), 'row')).to.equal('${row.name}');
  });

  it('renders explicit displayField when no template is declared', () => {
    expect(
      getTemplateDisplayFieldExpr(makeSchema({ displayField: 'email' }), 'row'),
    ).to.equal('${row.email}');
  });

  it('substitutes single placeholder in template', () => {
    expect(
      getTemplateDisplayFieldExpr(makeSchema({ templateDisplayField: '{code}' }), 'row'),
    ).to.equal('${row.code}');
  });

  it('substitutes multi-field template with literal text between placeholders', () => {
    expect(
      getTemplateDisplayFieldExpr(
        makeSchema({ templateDisplayField: '{code} - {name}' }),
        'row',
      ),
    ).to.equal('${row.code} - ${row.name}');
  });

  it('preserves literal text around a single placeholder', () => {
    expect(
      getTemplateDisplayFieldExpr(
        makeSchema({ templateDisplayField: 'Plan: {planId}' }),
        'row',
      ),
    ).to.equal('Plan: ${row.planId}');
  });

  it('emits literal text when template has no placeholders', () => {
    expect(
      getTemplateDisplayFieldExpr(
        makeSchema({ templateDisplayField: 'literal text' }),
        'row',
      ),
    ).to.equal('literal text');
  });

  it('treats braces with non-identifier content as literal', () => {
    expect(
      getTemplateDisplayFieldExpr(
        makeSchema({ templateDisplayField: '{not.a.field}' }),
        'row',
      ),
    ).to.equal('{not.a.field}');
  });

  it('treats empty braces as literal', () => {
    expect(
      getTemplateDisplayFieldExpr(makeSchema({ templateDisplayField: '{}' }), 'row'),
    ).to.equal('{}');
  });

  it('treats braces with leading-digit identifier as literal', () => {
    expect(
      getTemplateDisplayFieldExpr(
        makeSchema({ templateDisplayField: '{123invalid}' }),
        'row',
      ),
    ).to.equal('{123invalid}');
  });

  it('honors a custom rowExpr argument', () => {
    expect(
      getTemplateDisplayFieldExpr(
        makeSchema({ templateDisplayField: '{code} - {name}' }),
        'this.userToDelete()',
      ),
    ).to.equal('${this.userToDelete().code} - ${this.userToDelete().name}');
  });

  it('handles a template with multiple references to the same field', () => {
    expect(
      getTemplateDisplayFieldExpr(
        makeSchema({ templateDisplayField: '{name} ({name})' }),
        'row',
      ),
    ).to.equal('${row.name} (${row.name})');
  });
});
