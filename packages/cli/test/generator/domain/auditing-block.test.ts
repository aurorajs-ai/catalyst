import { expect } from 'chai';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import YAML from 'yaml';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { buildPivotSchema } from '../../../src/generator/domain/model.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';

const baseSchema = {
  aggregateName: 'IamUser',
  aggregateProperties: [
    { maxLength: 64, name: 'name', nullable: false, type: 'varchar' },
    { maxLength: 64, name: 'notes', nullable: true, type: 'varchar' },
    { maxLength: 64, name: 'cardNumber', nullable: true, type: 'varchar' },
    {
      name: 'roles',
      relationship: {
        aggregateName: 'IamRole',
        modulePath: 'iam/role',
        pivot: {
          aggregateName: 'IamRoleUser',
          aggregateProperties: [
            { name: 'roleId', nullable: false, primaryKey: true, type: 'id' },
            { name: 'userId', nullable: false, primaryKey: true, type: 'id' },
          ],
          boundedContextName: 'iam',
          moduleName: 'role-user',
          moduleNames: 'roles-users',
        },
        type: 'many-to-many',
      },
      type: 'relationship',
    },
  ],
  boundedContextName: 'iam',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'user',
  moduleNames: 'users',
};

describe('auditing block (loader)', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = join(tmpdir(), `aurora-auditing-${Date.now()}-${Math.random()}`);
    mkdirSync(tempDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
  });

  function load(
    moduleExtra: Record<string, unknown>,
    pivotExtra: Record<string, unknown> = {},
  ): ModuleDefinitionSchema {
    const schema = structuredClone(baseSchema) as Record<string, unknown> & { aggregateProperties: { relationship: { pivot: Record<string, unknown> } }[] };
    Object.assign(schema, moduleExtra);
    Object.assign(schema.aggregateProperties[3].relationship.pivot, pivotExtra);

    const dir = join(tempDir, 'blueprint', 'iam');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'user.module.yaml'), YAML.stringify(schema), 'utf8');

    return loadSchema('iam', 'user', tempDir);
  }

  function messageOf(fn: () => unknown): string {
    try {
      fn();
    } catch (error) {
      return (error as Error).message;
    }

    return '';
  }

  describe('parsing', () => {
    it('parses the block on a module with defaulted lists', () => {
      const schema = load({ auditing: { isActive: true } });

      expect(schema.auditing).to.deep.equal({ excludedFields: [], isActive: true, maskedFields: [] });
    });

    it('keeps the declared lists in order', () => {
      const schema = load({
        auditing: { excludedFields: ['notes'], isActive: true, maskedFields: ['cardNumber', 'name'] },
      });

      expect(schema.auditing?.excludedFields).to.deep.equal(['notes']);
      expect(schema.auditing?.maskedFields).to.deep.equal(['cardNumber', 'name']);
    });

    it('parses the block on a pivot and buildPivotSchema copies it', () => {
      const schema = load({}, { auditing: { isActive: true } });
      const pivot = schema.aggregateProperties.find((p) => p.name === 'roles')!.relationship!.pivot!;

      expect(pivot.auditing).to.deep.equal({ excludedFields: [], isActive: true, maskedFields: [] });
      expect(buildPivotSchema(pivot).auditing).to.deep.equal(pivot.auditing);
    });

    it('treats an absent block as not audited', () => {
      const schema = load({});

      expect(schema.auditing).to.equal(undefined);
      expect(buildPivotSchema(schema.aggregateProperties[3].relationship!.pivot!).auditing).to.equal(undefined);
    });

    it('keeps isActive false as a declared, inactive block', () => {
      expect(load({ auditing: { isActive: false } }).auditing?.isActive).to.equal(false);
    });
  });

  describe('legacy hasAuditing', () => {
    it('rejects it on a module naming file, module and the new shape', () => {
      const message = messageOf(() => load({ hasAuditing: true }));

      expect(message).to.include('user.module.yaml');
      expect(message).to.include('iam/user');
      expect(message).to.include('hasAuditing');
      expect(message).to.include('auditing: { isActive: true }');
    });

    it('rejects hasAuditing false too', () => {
      expect(messageOf(() => load({ hasAuditing: false }))).to.include('auditing: { isActive: false }');
    });

    it('rejects it on a pivot naming the pivot and the new shape', () => {
      const message = messageOf(() => load({}, { hasAuditing: false }));

      expect(message).to.include('user.module.yaml');
      expect(message).to.include('iam/role-user');
      expect(message).to.include('auditing: { isActive: false }');
    });
  });

  describe('block validation', () => {
    it('rejects a non-boolean isActive naming the key and type', () => {
      const message = messageOf(() => load({ auditing: { isActive: 'yes' } }));

      expect(message).to.include('isActive');
      expect(message).to.include('boolean');
    });

    it('rejects a block without isActive', () => {
      expect(messageOf(() => load({ auditing: { maskedFields: ['name'] } }))).to.include('isActive');
    });

    it('rejects a non-list maskedFields', () => {
      const message = messageOf(() => load({ auditing: { isActive: true, maskedFields: 'name' } }));

      expect(message).to.include('maskedFields');
      expect(message).to.include('list');
    });

    it('rejects a non-string entry', () => {
      expect(messageOf(() => load({ auditing: { excludedFields: [1], isActive: true } }))).to.include(
        'excludedFields',
      );
    });

    it('rejects a block that is not a map', () => {
      expect(messageOf(() => load({ auditing: true }))).to.include('auditing');
    });

    it('rejects an unknown key of the block', () => {
      expect(messageOf(() => load({ auditing: { isActive: true, maskedField: ['name'] } }))).to.include(
        'maskedField',
      );
    });

    it('rejects an unknown field naming the list and the entry', () => {
      const message = messageOf(() => load({ auditing: { isActive: true, maskedFields: ['cardNumbr'] } }));

      expect(message).to.include('maskedFields');
      expect(message).to.include('cardNumbr');
      expect(message).to.include('iam/user');
    });

    it('rejects a relationship navigation property stating it has no column', () => {
      const message = messageOf(() => load({ auditing: { excludedFields: ['roles'], isActive: true } }));

      expect(message).to.include('roles');
      expect(message).to.include('no column');
    });

    it('rejects a name in both lists naming both', () => {
      const message = messageOf(() =>
        load({ auditing: { excludedFields: ['notes'], isActive: true, maskedFields: ['notes'] } }),
      );

      expect(message).to.include('notes');
      expect(message).to.include('excludedFields');
      expect(message).to.include('maskedFields');
    });

    it('validates the lists of a pivot against the pivot properties', () => {
      const message = messageOf(() =>
        load({}, { auditing: { isActive: true, maskedFields: ['name'] } }),
      );

      expect(message).to.include('iam/role-user');
      expect(message).to.include('name');
    });

    it('accepts a pivot list naming a pivot column', () => {
      const schema = load({}, { auditing: { excludedFields: ['roleId'], isActive: true } });

      expect(schema.aggregateProperties[3].relationship!.pivot!.auditing!.excludedFields).to.deep.equal(['roleId']);
    });
  });
});
