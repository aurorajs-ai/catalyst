/**
 * Backend codegen — @app module barrel (`index.ts.eta`) must export the
 * count/max/min/sum HANDLER classes, not only their services.
 *
 * Found while implementing the fixture bounded context for
 * complete-custom-fields-capability (T-163, group 4): `fixture/custom-field-parent`
 * keeps every default operation (no `excludedOperations`), which is the first
 * schema in this repo to actually compile with count/max/min/sum enabled.
 * `nest build` failed — the `@api` controllers/resolvers for these four
 * operations import `<Bc>Count<Module>Handler` / `<Bc>Max<Module>Handler` /
 * `<Bc>Min<Module>Handler` / `<Bc>Sum<Module>Handler` directly from the
 * module's `@app/<bc>/<module>/index.js` barrel (mirroring every other
 * operation), and the handler FILES exist
 * (`application/{count,max,min,sum}/*.handler.ts`), but the barrel template
 * only ever imported/exported/collected their SERVICES — never their
 * handlers, unlike every other operation (create, paginate, find, update,
 * upsert, delete, …), which all export both. This is a pre-existing generator
 * gap, unrelated to `hasCustomFields`: it affects ANY module that keeps
 * count/max/min/sum without `excludedOperations`. No existing `blueprint/`
 * module had hit it because every one so far excludes these four operations.
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const INDEX_TPL = templatePath('backend', '@app', '__module_name__', 'index.ts.eta');

const AGGREGATION_ENABLED_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'FixtureAggregationSample',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'fixture',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'aggregation-sample',
  moduleNames: 'aggregation-samples',
};

const AGGREGATION_EXCLUDED_SCHEMA: ModuleDefinitionSchema = {
  ...AGGREGATION_ENABLED_SCHEMA,
  excludedOperations: ['count', 'max', 'min', 'sum'],
};

describe('backend codegen — @app barrel exports the count/max/min/sum HANDLER classes', () => {
  it('imports each handler from its own application/<op> file', () => {
    const rendered = render(INDEX_TPL, { schema: AGGREGATION_ENABLED_SCHEMA });

    expect(rendered).to.contain(
      "import { FixtureCountAggregationSampleHandler } from './application/count/fixture-count-aggregation-sample.handler.js';",
    );
    expect(rendered).to.contain(
      "import { FixtureMaxAggregationSampleHandler } from './application/max/fixture-max-aggregation-sample.handler.js';",
    );
    expect(rendered).to.contain(
      "import { FixtureMinAggregationSampleHandler } from './application/min/fixture-min-aggregation-sample.handler.js';",
    );
    expect(rendered).to.contain(
      "import { FixtureSumAggregationSampleHandler } from './application/sum/fixture-sum-aggregation-sample.handler.js';",
    );
  });

  it('re-exports each handler class (named export block)', () => {
    const rendered = render(INDEX_TPL, { schema: AGGREGATION_ENABLED_SCHEMA });

    for (const handlerName of [
      'FixtureCountAggregationSampleHandler',
      'FixtureMaxAggregationSampleHandler',
      'FixtureMinAggregationSampleHandler',
      'FixtureSumAggregationSampleHandler',
    ]) {
      expect(rendered).to.match(new RegExp(`export \\{[^}]*\\b${handlerName}\\b`, 's'));
    }
  });

  it('includes each handler in the <Bc><Module>Handlers array, consumed by <bc>.module.ts', () => {
    const rendered = render(INDEX_TPL, { schema: AGGREGATION_ENABLED_SCHEMA });
    const handlersArrayMatch = rendered.match(
      /export const FixtureAggregationSampleHandlers = \[([\s\S]*?)\];/,
    );

    expect(handlersArrayMatch, 'FixtureAggregationSampleHandlers array not found').to.not.equal(null);
    const handlersArrayBody = handlersArrayMatch![1];

    expect(handlersArrayBody).to.contain('FixtureCountAggregationSampleHandler');
    expect(handlersArrayBody).to.contain('FixtureMaxAggregationSampleHandler');
    expect(handlersArrayBody).to.contain('FixtureMinAggregationSampleHandler');
    expect(handlersArrayBody).to.contain('FixtureSumAggregationSampleHandler');
  });

  it('emits none of the four handlers when count/max/min/sum are excluded', () => {
    const rendered = render(INDEX_TPL, { schema: AGGREGATION_EXCLUDED_SCHEMA });

    expect(rendered).to.not.contain('CountAggregationSampleHandler');
    expect(rendered).to.not.contain('MaxAggregationSampleHandler');
    expect(rendered).to.not.contain('MinAggregationSampleHandler');
    expect(rendered).to.not.contain('SumAggregationSampleHandler');
  });
});
