import { expect } from 'chai';
import path from 'node:path';

import { getTemplatesDir, render } from '../../src/generator/engine/template-engine.js';

const schema = {
  aggregateName: 'IamTag',
  aggregateProperties: [],
  boundedContextName: 'iam',
  moduleName: 'tag',
};

describe('generated files name the blueprint source', () => {
  it('a backend template emits "@source blueprint/<bc>/<module>.module.yaml"', () => {
    const output = render(
      path.join(
        getTemplatesDir(),
        'backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta',
      ),
      { schema },
    );

    expect(output).to.include('@source blueprint/iam/tag.module.yaml');
  });

  it('a frontend template emits "@source blueprint/<bc>"', () => {
    const output = render(
      path.join(getTemplatesDir(), 'frontend/module/__bounded_context_name__.navigation.ts.eta'),
      { schema },
    );

    expect(output).to.include('@source blueprint/iam\n');
  });
});
