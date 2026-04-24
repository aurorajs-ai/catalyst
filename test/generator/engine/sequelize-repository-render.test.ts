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
  'sequelize',
  '__bounded_context_name__-sequelize-__module_name__.repository.ts.eta',
);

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
        singularName: 'role',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
    {
      name: 'tenants',
      nullable: true,
      relationship: {
        aggregateName: 'IamTenant',
        avoidConstraint: false,
        field: '',
        modulePath: 'iam/tenant',
        singularName: 'tenant',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'iam',
  moduleName: 'account',
};

describe('sequelize-repository .eta render', () => {
  it('createdAggregateHook guards each many-to-many with Array.isArray && length > 0', () => {
    const output = render(TEMPLATE, { schema: M2M_AGGREGATE });

    expect(output).to.include(
      'Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0',
    );
    expect(output).to.include(
      'Array.isArray(aggregate?.tenantIds) && aggregate.tenantIds.length > 0',
    );
  });

  it('createdAggregateHook does NOT use the buggy pattern (aggregate?.<prop>.length without Array.isArray)', () => {
    const output = render(TEMPLATE, { schema: M2M_AGGREGATE });

    // Anti-pattern: the optional-chained .length access without Array.isArray
    // MUST NOT appear as a standalone condition (without being preceded by Array.isArray)
    expect(output).to.not.match(
      /if \(aggregate\?\.\w+\.length > 0\)/,
    );
  });

  it('updatedByIdAggregateHook keeps its existing Array.isArray guard (no regression)', () => {
    const output = render(TEMPLATE, { schema: M2M_AGGREGATE });

    expect(output).to.include('if (Array.isArray(aggregate?.roleIds))');
    expect(output).to.include('if (Array.isArray(aggregate?.tenantIds))');
    // The update hook intentionally omits the `&& length > 0` clause because
    // $set([]) has meaningful semantics (remove all associations). Do not
    // regress by "symmetrizing" both hooks incorrectly.
    expect(output).to.not.include(
      'if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0))',
    );
  });

  it('aggregate without many-to-many emits neither hook', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamTag',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            maxLength: 64,
            name: 'name',
            nullable: false,
            type: 'varchar',
          },
        ],
        boundedContextName: 'iam',
        moduleName: 'tag',
      },
    });

    expect(output).to.not.include('createdAggregateHook');
    expect(output).to.not.include('updatedByIdAggregateHook');
  });

  it('aggregate with a single many-to-many emits both hooks with exactly one Array.isArray block each', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'KitchenSinkMyModule',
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
              singularName: 'role',
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'kitchen-sink',
        moduleName: 'my-module',
      },
    });

    expect(output).to.include('createdAggregateHook');
    expect(output).to.include('updatedByIdAggregateHook');
    const createMatches =
      output.match(
        /Array\.isArray\(aggregate\?\.roleIds\) && aggregate\.roleIds\.length > 0/g,
      ) ?? [];
    expect(createMatches).to.have.lengthOf(1);
    const updateMatches =
      output.match(/if \(Array\.isArray\(aggregate\?\.roleIds\)\)/g) ?? [];
    expect(updateMatches).to.have.lengthOf(1);
  });
});
