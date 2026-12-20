/**
 * Drizzle repository .eta render — many-to-many hook guard regression test.
 *
 * Migrated (retarget-cli-codegen-to-drizzle §6) from the Sequelize repository
 * template (`model.$add`/`model.$set`, association-name only, no pivot table
 * details needed at the repository layer — Sequelize resolves the join table
 * via the model's own decorator metadata) to its Drizzle successor, which
 * persists m2m links via EXPLICIT pivot-table writes and therefore needs
 * `relationship.pivot` metadata (bounded context, module, aggregate) to know
 * which physical pivot `pgTable` to write to. This is an inherent
 * consequence of the ORM swap — Drizzle has no ORM-level association magic to
 * lean on, so every many-to-many relationship targeted at Drizzle MUST
 * declare an explicit pivot (design.md D1: "pivots m2m: pgTable pivote
 * propio").
 */

import { expect } from 'chai';
import path from 'node:path';

import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.ts';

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
    {
      name: 'tenants',
      nullable: true,
      relationship: {
        aggregateName: 'IamTenant',
        avoidConstraint: false,
        field: '',
        modulePath: 'iam/tenant',
        pivot: pivotFor('iam', 'account', 'tenant', 'IamTenant'),
        singularName: 'tenant',
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'iam',
  moduleName: 'account',
};

describe('drizzle-repository .eta render — many-to-many pivot writes', () => {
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

  it('updatedByIdAggregateHook keeps its Array.isArray-only guard (no length > 0 — empty array clears all links)', () => {
    const output = render(TEMPLATE, { schema: M2M_AGGREGATE });

    // The bare guard (`))` right after the prop — no `&& …` clause) matches
    // ONLY the update hook; the create hook's guard continues with `) && …`.
    expect(output).to.include('if (Array.isArray(aggregate?.roleIds))');
    expect(output).to.include('if (Array.isArray(aggregate?.tenantIds))');
    // The update hook intentionally omits the `&& length > 0` clause: an
    // empty array must still reconcile (remove every existing pivot link),
    // matching the old model.$set([]) semantics. Do not regress by
    // "symmetrizing" both hooks incorrectly. Asserted by COUNT: the guarded
    // pattern must appear exactly once per property (the create hook), so a
    // second occurrence (the update hook regressing to the same guard) fails.
    for (const propName of ['roleIds', 'tenantIds']) {
      const guardWithLength = new RegExp(
        `Array\\.isArray\\(aggregate\\?\\.${propName}\\) && aggregate\\.${propName}\\.length > 0`,
        'g',
      );
      expect(
        output.match(guardWithLength) ?? [],
        `the "Array.isArray && length > 0" guard for ${propName} must appear exactly once (create hook only)`,
      ).to.have.lengthOf(1);
    }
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
        moduleNames: 'tags',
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
              pivot: pivotFor('kitchen-sink', 'my-module', 'role', 'IamRole'),
              singularName: 'role',
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'kitchen-sink',
        moduleName: 'my-module',
        moduleNames: 'my-modules',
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
