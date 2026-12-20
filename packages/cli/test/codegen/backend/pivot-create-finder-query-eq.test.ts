/**
 * Pivot/compound-unique aggregates emit a `finderQueryStatement` in the
 * create service so the repository can re-read the just-created row (no
 * single auto-increment `id` to key off). Every `where` entry MUST wrap its
 * value in the Aurora Query DSL `eq` operator — `{ eq: <value> }` — not a
 * raw scalar, otherwise the generated file fails to compile (TS2322: a bare
 * value is not assignable to the DSL's per-field operator shape).
 *
 * Regression: the create-service template emitted
 *   `<field>: aggregate.<field>,`
 * instead of
 *   `<field>: { eq: aggregate.<field> },`
 * — caught downstream in aurora-catalyst's generated
 * production-planning-create-account-production-order-position.service.ts.
 */

import { expect } from 'chai';
import path from 'node:path';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const PIVOT_SCHEMA = {
  aggregateName: 'ProductionPlanningAccountProductionOrderPosition',
  aggregateProperties: [
    { name: 'accountId', nullable: false, primaryKey: true, type: 'id' },
    { name: 'productionOrderPositionId', nullable: false, primaryKey: true, type: 'id' },
  ],
  boundedContextName: 'productionPlanning',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'accountProductionOrderPosition',
  moduleNames: 'accountProductionOrderPositions',
};

describe('backend codegen — pivot create service finderQueryStatement.where wraps values in { eq }', () => {
  let out: string;

  before(() => {
    const tpl = templatePath(
      'backend',
      '@app',
      '__module_name__',
      'application',
      'create',
      '__bounded_context_name__-create-__module_name__.service.ts.eta',
    );
    out = render(tpl, { schema: PIVOT_SCHEMA });
  });

  it('emits finderQueryStatement for composite-primary-key aggregates', () => {
    expect(out).to.contain('finderQueryStatement');
  });

  it('wraps every where key value in the eq operator, not a raw scalar', () => {
    expect(out).to.contain('accountId: { eq: aggregate.accountId },');
    expect(out).to.contain('productionOrderPositionId: { eq: aggregate.productionOrderPositionId },');
  });

  it('never emits a bare `field: aggregate.field` assignment inside the where block', () => {
    expect(out).to.not.match(/\bwhere:\s*\{[^}]*\baccountId:\s*aggregate\.accountId,/);
    expect(out).to.not.match(/\bproductionOrderPositionId:\s*aggregate\.productionOrderPositionId,(?!\s*})/);
  });
});
