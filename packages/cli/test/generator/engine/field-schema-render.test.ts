import { expect } from 'chai';
import path from 'node:path';

import { buildFieldSchemaEntries } from '../../../src/generator/domain/property-mappers.ts';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.ts';

const TEMPLATE = path.join(
  getTemplatesDir(),
  'backend',
  '@app',
  '__module_name__',
  'domain',
  '__bounded_context_name__-__module_name__.field-schema.ts.eta',
);

/**
 * Slices exactly ONE field-schema entry by name, from its opening `{` to its
 * closing `},` — never `[\s\S]*?` against the WHOLE rendered file, which
 * crosses entry boundaries and only "passes" because the fixture happens to
 * put the property under test last (a real defect that dropped the flag on
 * every entry BUT the last one would slip through undetected).
 */
function extractFieldSchemaEntry(output: string, name: string): string {
  const match = output.match(new RegExp(`\\{\\n\\s*name: '${name}',[\\s\\S]*?\\n\\s*\\},`));
  if (!match) {
    throw new Error(`Field schema entry "${name}" not found in rendered output`);
  }

  return match[0];
}

describe('field-schema .eta render', () => {
  it('emits scalar-only output for an aggregate without relationships', () => {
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

    expect(output).to.include(
      "import { FieldSchema } from '@aurorajs.dev/core-back';",
    );
    expect(output).to.include(
      'export const IamTagFieldSchema: FieldSchema[] = [',
    );
    expect(output).to.include("name: 'id'");
    expect(output).to.include("name: 'name'");
    expect(output).to.not.include("type: 'relation'");
  });

  it('emits readOnly: true in the entry of a property declaring the flag (non-editable-field-codegen, canonical spelling since add-create-only-property-semantics)', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'ProductionPlanningProductionOrderHeader',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            enumOptions: ['PENDING', 'DONE'],
            name: 'status',
            nullable: false,
            readOnly: true,
            type: 'enum',
          },
        ],
        boundedContextName: 'production-planning',
        moduleName: 'production-order-header',
      },
    });

    expect(output).to.match(/name: 'status',[\s\S]*?readOnly: true,/);
    expect(output).to.not.include('readonly:');
  });

  it('does not emit a readOnly key for a property without the flag', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamTag',
        aggregateProperties: [
          { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
        ],
        boundedContextName: 'iam',
        moduleName: 'tag',
      },
    });

    expect(output).to.not.include('readOnly:');
    expect(output).to.not.include('readonly:');
  });

  it('emits createOnly: true in the entry of a property declaring the flag (add-create-only-property-semantics)', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'ProductionPlanningProductionOrderHeader',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          { createOnly: true, length: 36, name: 'code', nullable: false, type: 'varchar' },
        ],
        boundedContextName: 'production-planning',
        moduleName: 'production-order-header',
      },
    });

    const codeEntry = extractFieldSchemaEntry(output, 'code');
    expect(codeEntry).to.include('createOnly: true,');
  });

  it('does not emit a createOnly key for a property without the flag', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamTag',
        aggregateProperties: [
          { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
        ],
        boundedContextName: 'iam',
        moduleName: 'tag',
      },
    });

    expect(output).to.not.include('createOnly:');
  });

  it('emits createOnly: true on the scalar FK entry (shape 1) but never on its sibling relation entry', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'OAuthAccessToken',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            createOnly: true,
            name: 'clientId',
            nullable: false,
            relationship: {
              aggregateName: 'OAuthClient',
              avoidConstraint: true,
              field: 'client',
              modulePath: 'o-auth/client',
              type: 'many-to-one',
            },
            type: 'id',
          },
        ],
        boundedContextName: 'o-auth',
        moduleName: 'access-token',
      },
    });

    const clientIdEntry = extractFieldSchemaEntry(output, 'clientId');
    expect(clientIdEntry).to.include('createOnly: true,');
    const relationEntryMatch = output.match(/name: 'client',[\s\S]*?\},/);
    expect(relationEntryMatch, 'relation entry must be present').to.not.be.null;
    expect(relationEntryMatch![0]).to.not.include('createOnly');
    expect(relationEntryMatch![0]).to.not.include('readOnly');
  });

  it('emits dual entries for shape 1 many-to-one with the target module domain sub-barrel import', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'OAuthAccessToken',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            name: 'clientId',
            nullable: false,
            relationship: {
              aggregateName: 'OAuthClient',
              avoidConstraint: true,
              field: 'client',
              modulePath: 'o-auth/client',
              type: 'many-to-one',
            },
            type: 'id',
          },
        ],
        boundedContextName: 'o-auth',
        moduleName: 'access-token',
      },
    });

    expect(output).to.include(
      "import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';",
    );
    expect(output).to.not.include("from '@app/o-auth/client/index.js';");
    expect(output).to.include("name: 'clientId'");
    expect(output).to.include("name: 'client'");
    expect(output).to.include("type: 'relation'");
    expect(output).to.include("cardinality: 'one'");
    expect(output).to.include('target: () => OAuthClientFieldSchema');
  });

  it('emits dual entries for shape 1 one-to-one owning side (hybrid case)', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamUser',
        aggregateProperties: [
          {
            name: 'accountId',
            nullable: false,
            relationship: {
              aggregateName: 'IamAccount',
              avoidConstraint: false,
              field: 'account',
              modulePath: 'iam/account',
              type: 'one-to-one',
            },
            type: 'id',
          },
        ],
        boundedContextName: 'iam',
        moduleName: 'user',
      },
    });

    expect(output).to.include(
      "import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';",
    );
    expect(output).to.include("name: 'accountId'");
    expect(output).to.include("name: 'account'");
    expect(output).to.include("cardinality: 'one'");
    expect(output).to.include('target: () => IamAccountFieldSchema');
  });

  it('emits single relation entries for shape 2 many-to-many and one-to-many, ignoring pivot', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamAccount',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            name: 'roles',
            relationship: {
              aggregateName: 'IamRole',
              avoidConstraint: false,
              field: '',
              modulePath: 'iam/role',
              pivot: {
                aggregateName: 'IamRoleAccount',
                aggregateProperties: [],
                boundedContextName: 'iam',
                moduleName: 'role-account',
                moduleNames: 'role-accounts',
              },
              singularName: 'role',
              type: 'many-to-many',
            },
            type: 'relationship',
          },
          {
            name: 'tenants',
            relationship: {
              aggregateName: 'IamTenant',
              avoidConstraint: false,
              field: '',
              modulePath: 'iam/tenant',
              singularName: 'tenant',
              type: 'one-to-many',
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'iam',
        moduleName: 'account',
      },
    });

    expect(output).to.include(
      "import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';",
    );
    expect(output).to.include(
      "import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';",
    );
    expect(output).to.not.include('IamRoleAccountFieldSchema');
    expect(output).to.include("name: 'roles'");
    expect(output).to.include("cardinality: 'many'");
    expect(output).to.include('target: () => IamRoleFieldSchema');
    expect(output).to.include("name: 'tenants'");
    expect(output).to.include('target: () => IamTenantFieldSchema');
  });

  it('emits autoIncrement properties as readOnly entries and preserves enum/decimal/rules enrichment', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'KitchenSinkMyModule',
        aggregateProperties: [
          {
            autoIncrement: true,
            name: 'rowId',
            nullable: false,
            type: 'bigint',
          },
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            enumOptions: ['ACTIVE', 'INACTIVE'],
            name: 'status',
            nullable: false,
            type: 'enum',
          },
          {
            decimals: [10, 2],
            name: 'price',
            nullable: true,
            type: 'decimal',
          },
          {
            maxLength: 128,
            name: 'title',
            nullable: false,
            type: 'varchar',
          },
        ],
        boundedContextName: 'kitchen-sink',
        moduleName: 'my-module',
      },
    });

    expect(output).to.match(/name: 'rowId',[^}]*readOnly: true/);
    expect(output).to.include("enumOptions: ['ACTIVE', 'INACTIVE']");
    expect(output).to.include('decimals: [10, 2]');
    expect(output).to.include('rules: { minLength: 1 }');
  });

  it('preserves the header comment block with @aurora-catalyst-generated and @source', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamTag',
        aggregateProperties: [],
        boundedContextName: 'iam',
        moduleName: 'tag',
      },
    });

    expect(output).to.match(/^\/\*\*/);
    expect(output).to.include('@aurora-catalyst-generated');
    expect(output).to.include('@source blueprint/iam/tag.module.yaml');
  });

  it('dedupes imports when multiple relation entries point to the same target', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'Foo',
        aggregateProperties: [
          {
            name: 'ownerId',
            relationship: {
              aggregateName: 'IamAccount',
              avoidConstraint: false,
              field: 'owner',
              modulePath: 'iam/account',
              type: 'many-to-one',
            },
            type: 'id',
          },
          {
            name: 'assigneeId',
            relationship: {
              aggregateName: 'IamAccount',
              avoidConstraint: false,
              field: 'assignee',
              modulePath: 'iam/account',
              type: 'many-to-one',
            },
            type: 'id',
          },
        ],
        boundedContextName: 'demo',
        moduleName: 'foo',
      },
    });

    const imports = output.match(/import \{ IamAccountFieldSchema \}/g) ?? [];
    expect(imports).to.have.lengthOf(1);
    expect(output).to.include('target: () => IamAccountFieldSchema');
  });

  // ── enforce-required-many-to-many-relationships — sibling <singular>Ids entry ──

  it('emits the relation entry PLUS a sibling <singular>Ids array entry for required (nullable: false) many-to-many', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamUser',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            name: 'roles',
            nullable: false,
            relationship: {
              aggregateName: 'IamRole',
              avoidConstraint: false,
              field: '',
              modulePath: 'iam/role',
              pivot: {
                aggregateName: 'IamRoleUser',
                aggregateProperties: [],
                boundedContextName: 'iam',
                moduleName: 'role-user',
                moduleNames: 'role-users',
              },
              singularName: 'role',
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'iam',
        moduleName: 'user',
      },
    });

    // Relation entry is preserved (dual emission — design.md D2).
    expect(output).to.include("name: 'roles'");
    expect(output).to.include("cardinality: 'many'");
    expect(output).to.include('target: () => IamRoleFieldSchema');

    // Sibling write-key entry. F3 (Judgment Day round 1, user-approved): the translationKey's
    // module segment is `moduleName` in camelCase ('user'), NOT `aggregateName` ('IamUser') —
    // matches the hand-written production precedent and avoids duplicating the bounded context.
    expect(output).to.include("name: 'roleIds'");
    expect(output).to.include("type: 'array'");
    expect(output).to.include('nullable: false');
    // F2/F4c: minLength and translationKey MUST render inside the SAME `rules: { ... }` object,
    // not as two separately-matched substrings that could tolerate a broken split.
    expect(output).to.include(
      "rules: { minLength: 1, translationKey: 'iam.error.userRolesRequired' }",
    );
  });

  it('emits ONLY the relation entry for optional (nullable: true) many-to-many — no sibling entry', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamUser',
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
              pivot: {
                aggregateName: 'IamRoleUser',
                aggregateProperties: [],
                boundedContextName: 'iam',
                moduleName: 'role-user',
                moduleNames: 'role-users',
              },
              singularName: 'role',
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'iam',
        moduleName: 'user',
      },
    });

    expect(output).to.include("name: 'roles'");
    expect(output).to.not.include("name: 'roleIds'");
  });

  it('F4c: hyphenated bounded context kebab-cases correctly in the translationKey (production-planning.error.equipmentProcessesRequired)', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'ProductionPlanningEquipment',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            name: 'processes',
            nullable: false,
            relationship: {
              aggregateName: 'ProductionPlanningProcess',
              avoidConstraint: false,
              field: '',
              modulePath: 'production-planning/process',
              pivot: {
                aggregateName: 'ProductionPlanningEquipmentProcess',
                aggregateProperties: [],
                boundedContextName: 'production-planning',
                moduleName: 'equipment-process',
                moduleNames: 'equipment-processes',
              },
              singularName: 'process',
              type: 'many-to-many',
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'production-planning',
        moduleName: 'equipment',
      },
    });

    expect(output).to.include(
      "rules: { minLength: 1, translationKey: 'production-planning.error.equipmentProcessesRequired' }",
    );
  });

  it('F4a: throws a clear error instead of deriving a malformed key when owner context is missing', () => {
    // buildFieldSchemaEntries is exercised directly here (not through the template's `it.schema`
    // path, which always supplies owner) to prove the hardening fires for a bare/misused caller.
    expect(() =>
      buildFieldSchemaEntries([
        {
          name: 'roles',
          nullable: false,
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
      ]),
    ).to.throw(/roles/);
  });

  it('does NOT emit a sibling entry for required one-to-many (sibling is m2m-only)', () => {
    const output = render(TEMPLATE, {
      schema: {
        aggregateName: 'IamAccount',
        aggregateProperties: [
          { maxLength: 36, name: 'id', nullable: false, type: 'id' },
          {
            name: 'tenants',
            nullable: false,
            relationship: {
              aggregateName: 'IamTenant',
              avoidConstraint: false,
              field: '',
              modulePath: 'iam/tenant',
              singularName: 'tenant',
              type: 'one-to-many',
            },
            type: 'relationship',
          },
        ],
        boundedContextName: 'iam',
        moduleName: 'account',
      },
    });

    expect(output).to.include("name: 'tenants'");
    expect(output).to.not.include("name: 'tenantIds'");
  });
});
