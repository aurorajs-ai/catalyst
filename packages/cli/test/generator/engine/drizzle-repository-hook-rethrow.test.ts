/**
 * complete-m2m-dialog-mode-emission — group 4 (D3): m2m pivot repository
 * hooks let a pivot failure propagate (no try/catch, no log-and-rethrow).
 *
 * Both many-to-many hooks in the generated parent repository
 * (`createdAggregateHook` / `updatedByIdAggregateHook`) used to swallow a
 * pivot write failure — `console.error` only, then silent success. A failed
 * pivot insert/delete must now propagate as a failed create/update mutation.
 * This is error-propagation ONLY (no transactional atomicity — that is an
 * explicit out-of-scope follow-up, design.md D4, because it requires a
 * core-back base-repository change affecting every aggregate).
 */

import { expect } from 'chai';
import path from 'node:path';

import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';

const TEMPLATE = path.join(
  getTemplatesDir(),
  'backend',
  '@app',
  '__module_name__',
  'infrastructure',
  'drizzle',
  '__bounded_context_name__-drizzle-__module_name__.repository.ts.eta',
);

function pivotFor(bc: string, ownMod: string, targetSingular: string, targetAggregate: string) {
  return {
    aggregateName: `${targetAggregate}${ownMod}`,
    aggregateProperties: [],
    boundedContextName: bc,
    moduleName: `${targetSingular}-${ownMod}`,
    moduleNames: `${targetSingular}s-${ownMod}`,
  };
}

const M2M_AGGREGATE = {
  aggregateName: 'IamAccount',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, type: 'id' },
    {
      name: 'roles',
      nullable: true,
      relationship: {
        aggregateName: 'IamRole',
        avoidConstraint: false,
        field: '',
        modulePath: 'iam/role',
        pivot: pivotFor('iam', 'account', 'role', 'IamRole'),
        singularName: 'role',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'iam',
  moduleName: 'account',
};

describe('drizzle-repository .eta render — m2m pivot hooks do not catch', () => {
  it('createdAggregateHook has no try/catch around the pivot insert (the error propagates untouched)', () => {
    const output = render(TEMPLATE, { schema: M2M_AGGREGATE });

    const hookBody = output.slice(
      output.indexOf('async createdAggregateHook'),
      output.indexOf('async updatedByIdAggregateHook'),
    );

    expect(hookBody).to.not.match(/\bcatch\b|console\.error/);
  });

  it('updatedByIdAggregateHook has no try/catch around the pivot reconciliation (the error propagates untouched)', () => {
    const output = render(TEMPLATE, { schema: M2M_AGGREGATE });

    const hookBody = output.slice(
      output.indexOf('async updatedByIdAggregateHook'),
    );

    expect(hookBody).to.not.match(/\bcatch\b|console\.error/);
  });

  it('no-regression: an aggregate without m2m still emits neither hook (D3 does not add hooks unconditionally)', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamTag',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
        ],
        boundedContextName: 'iam',
        moduleName: 'tag',
        moduleNames: 'tags',
      },
    });

    expect(output).to.not.include('createdAggregateHook');
    expect(output).to.not.include('updatedByIdAggregateHook');
  });
});
