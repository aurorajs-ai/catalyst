import { expect } from 'chai';

import type { AuroraProperty, AuroraSchema } from '../../../src/sheets/domain/types.js';

import {
  diffSchemas,
  formatDiff,
  formatDiffSummary,
  hashProperty,
} from '../../../src/sheets/sync/diff-engine.js';

function makeSchema(overrides?: Partial<AuroraSchema>): AuroraSchema {
  return {
    aggregateName: 'User',
    aggregateProperties: [
      { name: 'id', primaryKey: true, type: 'id' },
      { name: 'name', type: 'varchar' },
    ],
    boundedContextName: 'iam',
    moduleName: 'user',
    moduleNames: 'users',
    version: '0.0.1',
    ...overrides,
  };
}

describe('diff-engine', () => {
  describe('hashProperty', () => {
    it('returns same hash for same property', () => {
      const prop: AuroraProperty = { name: 'id', primaryKey: true, type: 'id' };
      expect(hashProperty(prop)).to.equal(hashProperty(prop));
    });

    it('returns same hash for equivalent properties', () => {
      const prop1: AuroraProperty = { name: 'id', primaryKey: true, type: 'id' };
      const prop2: AuroraProperty = { name: 'id', primaryKey: true, type: 'id' };
      expect(hashProperty(prop1)).to.equal(hashProperty(prop2));
    });

    it('returns different hash for different properties', () => {
      const prop1: AuroraProperty = { name: 'id', type: 'id' };
      const prop2: AuroraProperty = { name: 'name', type: 'varchar' };
      expect(hashProperty(prop1)).to.not.equal(hashProperty(prop2));
    });

    // These keys have no column and no alias in the spreadsheet, so a sheet can
    // never carry them. Comparing them would report a difference on every
    // primaryKey (76), avoidConstraint (85) and widget (69) in the repo, forever,
    // and a diff that always fires tells you nothing.
    // `JSON.stringify(obj, keys)` treats its second argument as an allowlist at
    // EVERY level, so passing the top-level keys silently dropped every nested
    // key that did not happen to share a name with a top-level one. The diff
    // never saw a changed `aggregateName` or `modulePath`.
    it('sees a nested change the key allowlist used to hide', () => {
      const base: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Role',
          modulePath: 'iam/role',
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      const changed: AuroraProperty = {
        ...base,
        relationship: {
          aggregateName: 'Permission',
          modulePath: 'iam/permission',
          type: 'many-to-one',
        },
      };
      expect(hashProperty(base)).to.not.equal(hashProperty(changed));
    });

    it('ignores keys the sheet cannot express', () => {
      // `widget` used to sit here too. It no longer does: the sheet has a column
      // for `widget.type`, so a difference there is real — see the widget tests
      // below.
      const fromYaml: AuroraProperty = {
        name: 'id',
        primaryKey: true,
        type: 'id',
      };
      const fromSheet: AuroraProperty = { name: 'id', type: 'id' };
      expect(hashProperty(fromYaml)).to.equal(hashProperty(fromSheet));
    });

    it('ignores avoidConstraint inside the relationship', () => {
      const fromYaml: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Role',
          avoidConstraint: true,
          modulePath: 'iam/role',
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      const fromSheet: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Role',
          modulePath: 'iam/role',
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      expect(hashProperty(fromYaml)).to.equal(hashProperty(fromSheet));
    });

    it('ignores traversableInTenantScope inside the relationship', () => {
      const fromYaml: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Role',
          modulePath: 'iam/role',
          traversableInTenantScope: true,
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      const fromSheet: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Role',
          modulePath: 'iam/role',
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      expect(hashProperty(fromYaml)).to.equal(hashProperty(fromSheet));
    });

    it('ignores onDelete and onUpdate inside the relationship', () => {
      const fromYaml: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Role',
          modulePath: 'iam/role',
          onDelete: 'cascade',
          onUpdate: 'cascade',
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      const fromSheet: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Role',
          modulePath: 'iam/role',
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      expect(hashProperty(fromYaml)).to.equal(hashProperty(fromSheet));
    });

    // A pivot lives in its own sheet section, never inside the relationship cell,
    // so a sheet-derived relationship can never carry `pivot`.
    // The sheet has a column for the widget TYPE now, so a difference there is
    // real. Everything else inside the widget stays invisible to it.
    it('sees a changed widget type', () => {
      const fromYaml: AuroraProperty = {
        name: 'status',
        type: 'enum',
        widget: { type: 'select' },
      };
      const fromSheet: AuroraProperty = {
        name: 'status',
        type: 'enum',
        widget: { type: 'search-select' },
      };
      expect(hashProperty(fromYaml)).to.not.equal(hashProperty(fromSheet));
    });

    it('ignores the widget keys the sheet cannot state', () => {
      const fromYaml: AuroraProperty = {
        name: 'status',
        type: 'enum',
        widget: { isDetailHidden: true, span: 4, type: 'select' },
      };
      const fromSheet: AuroraProperty = {
        name: 'status',
        type: 'enum',
        widget: { type: 'select' },
      };
      expect(hashProperty(fromYaml)).to.equal(hashProperty(fromSheet));
    });

    it('ignores the pivot block inside the relationship', () => {
      const fromYaml: AuroraProperty = {
        name: 'permissions',
        relationship: {
          aggregateName: 'IamPermission',
          modulePath: 'iam/permission',
          pivot: {
            aggregateName: 'IamPermissionRole',
            aggregateProperties: [],
            boundedContextName: 'iam',
            moduleName: 'permission-role',
            moduleNames: 'permissions-roles',
          },
          type: 'many-to-many',
        },
        type: 'relationship',
      };
      const fromSheet: AuroraProperty = {
        name: 'permissions',
        relationship: {
          aggregateName: 'IamPermission',
          modulePath: 'iam/permission',
          type: 'many-to-many',
        },
        type: 'relationship',
      };
      expect(hashProperty(fromYaml)).to.equal(hashProperty(fromSheet));
    });

    it('still sees a real change on a relationship', () => {
      const fromYaml: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Role',
          avoidConstraint: true,
          modulePath: 'iam/role',
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      const fromSheet: AuroraProperty = {
        name: 'roleId',
        relationship: {
          aggregateName: 'Permission',
          modulePath: 'iam/permission',
          type: 'many-to-one',
        },
        type: 'relationship',
      };
      expect(hashProperty(fromYaml)).to.not.equal(hashProperty(fromSheet));
    });

    it('ignores undefined/null/empty values', () => {
      const prop1: AuroraProperty = { name: 'id', type: 'id' };
      const prop2: AuroraProperty = {
        description: undefined,
        name: 'id',
        nullable: undefined,
        type: 'id',
      };
      expect(hashProperty(prop1)).to.equal(hashProperty(prop2));
    });
  });

  describe('diffSchemas', () => {
    it('reports no change when the only difference is a sheet-blind key', () => {
      const yamlSchema = makeSchema({
        aggregateProperties: [{ name: 'id', primaryKey: true, type: 'id' }],
      });
      const sheetSchema = makeSchema({
        aggregateProperties: [{ name: 'id', type: 'id' }],
      });
      const diff = diffSchemas(yamlSchema, sheetSchema);
      expect(diff.hasChanges).to.equal(false);
      expect(diff.propertiesModified).to.have.length(0);
    });

    it('ignores the auditing lists, which the sheet cannot carry', () => {
      const yamlSchema = makeSchema({
        auditing: { excludedFields: ['name'], isActive: true, maskedFields: [] },
      });
      const sheetSchema = makeSchema({
        auditing: { excludedFields: [], isActive: true, maskedFields: [] },
      });

      expect(diffSchemas(yamlSchema, sheetSchema).hasChanges).to.equal(false);
    });

    it('reports a difference of auditing.isActive', () => {
      const yamlSchema = makeSchema({
        auditing: { excludedFields: [], isActive: true, maskedFields: [] },
      });
      const diff = diffSchemas(yamlSchema, makeSchema());

      expect(diff.hasChanges).to.equal(true);
      expect(Object.keys(diff.metadataChanges)).to.deep.equal(['auditing.isActive']);
    });

    it('returns hasChanges: false when schemas are identical', () => {
      const schema = makeSchema();
      const diff = diffSchemas(schema, schema);
      expect(diff.hasChanges).to.equal(false);
      expect(diff.propertiesAdded).to.have.length(0);
      expect(diff.propertiesRemoved).to.have.length(0);
      expect(diff.propertiesModified).to.have.length(0);
    });

    it('detects added property', () => {
      const yaml = makeSchema();
      const sheet = makeSchema({
        aggregateProperties: [
          ...yaml.aggregateProperties,
          { name: 'email', type: 'varchar' },
        ],
      });
      const diff = diffSchemas(yaml, sheet);
      expect(diff.hasChanges).to.equal(true);
      expect(diff.propertiesAdded).to.have.length(1);
      expect(diff.propertiesAdded[0].name).to.equal('email');
    });

    it('detects removed property', () => {
      const yaml = makeSchema();
      const sheet = makeSchema({
        aggregateProperties: [{ name: 'id', primaryKey: true, type: 'id' }],
      });
      const diff = diffSchemas(yaml, sheet);
      expect(diff.hasChanges).to.equal(true);
      expect(diff.propertiesRemoved).to.have.length(1);
      expect(diff.propertiesRemoved[0].name).to.equal('name');
    });

    it('detects modified property', () => {
      const yaml = makeSchema();
      const sheet = makeSchema({
        aggregateProperties: [
          { name: 'id', primaryKey: true, type: 'id' },
          { maxLength: 100, name: 'name', type: 'varchar' },
        ],
      });
      const diff = diffSchemas(yaml, sheet);
      expect(diff.hasChanges).to.equal(true);
      expect(diff.propertiesModified).to.have.length(1);
      expect(diff.propertiesModified[0].name).to.equal('name');
    });

    it('detects metadata change', () => {
      const yaml = makeSchema({ version: '0.0.1' });
      const sheet = makeSchema({ version: '0.0.2' });
      const diff = diffSchemas(yaml, sheet);
      expect(diff.hasChanges).to.equal(true);
      expect(diff.metadataChanges).to.have.property('version');
      expect(diff.metadataChanges.version.yaml).to.equal('0.0.1');
      expect(diff.metadataChanges.version.sheet).to.equal('0.0.2');
    });

    it('preserves moduleName in diff', () => {
      const diff = diffSchemas(makeSchema(), makeSchema());
      expect(diff.moduleName).to.equal('user');
    });
  });

  describe('formatDiff', () => {
    it('shows no changes message', () => {
      const diff = diffSchemas(makeSchema(), makeSchema());
      const output = formatDiff(diff);
      expect(output).to.contain('No changes detected');
    });

    it('formats added properties', () => {
      const yaml = makeSchema();
      const sheet = makeSchema({
        aggregateProperties: [
          ...yaml.aggregateProperties,
          { name: 'email', type: 'varchar' },
        ],
      });
      const output = formatDiff(diffSchemas(yaml, sheet));
      expect(output).to.contain('Added Properties');
      expect(output).to.contain('email');
    });

    it('formats removed properties', () => {
      const yaml = makeSchema();
      const sheet = makeSchema({
        aggregateProperties: [{ name: 'id', primaryKey: true, type: 'id' }],
      });
      const output = formatDiff(diffSchemas(yaml, sheet));
      expect(output).to.contain('Removed Properties');
      expect(output).to.contain('name');
    });

    it('formats modified properties', () => {
      const yaml = makeSchema();
      const sheet = makeSchema({
        aggregateProperties: [
          { name: 'id', primaryKey: true, type: 'id' },
          { maxLength: 100, name: 'name', type: 'varchar' },
        ],
      });
      const output = formatDiff(diffSchemas(yaml, sheet));
      expect(output).to.contain('Modified Properties');
      expect(output).to.contain('name');
    });
  });

  describe('formatDiffSummary', () => {
    it('shows correct counts', () => {
      const yaml1 = makeSchema();
      const sheet1 = makeSchema({
        aggregateProperties: [
          ...yaml1.aggregateProperties,
          { name: 'email', type: 'varchar' },
        ],
      });

      const diffs = [
        diffSchemas(makeSchema(), makeSchema()),
        diffSchemas(yaml1, sheet1),
      ];

      const output = formatDiffSummary(diffs);
      expect(output).to.contain('Total modules: 2');
      expect(output).to.contain('Changed: 1');
      expect(output).to.contain('Unchanged: 1');
    });

    it('shows module names with change counts', () => {
      const yaml = makeSchema();
      const sheet = makeSchema({
        aggregateProperties: [
          ...yaml.aggregateProperties,
          { name: 'email', type: 'varchar' },
        ],
      });
      const output = formatDiffSummary([diffSchemas(yaml, sheet)]);
      expect(output).to.contain('user');
      expect(output).to.contain('+1');
    });

    it('handles empty diffs array', () => {
      const output = formatDiffSummary([]);
      expect(output).to.contain('Total modules: 0');
    });
  });
});
