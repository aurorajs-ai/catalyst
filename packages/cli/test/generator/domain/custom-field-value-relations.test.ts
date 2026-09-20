/**
 * `hasCustomFields: true` extension of the per-BC relations builder
 * (add-custom-fields change, group 1, tasks 1.3/1.4/1.7).
 *
 * `buildBcRelationsModuleEntry` must append a `customFieldValues` many
 * relation (explicit from/to, mirroring the existing one-to-many idiom) to
 * the PARENT module's entry, and a new `buildCustomFieldValueRelationsModuleEntry`
 * builds the value table's OWN module entry (its inverse `r.one` back to the
 * parent) — together these are the "per-BC relation whitelist" the Aurora
 * Query DSL's default-deny `with:`/`relations:` validator reads (design.md
 * D2, point 3): both `iamCustomFieldsSample` and
 * `iamCustomFieldsSampleCustomFieldValue` must be present as keys in the
 * schema map for `r.iamCustomFieldsSampleCustomFieldValue` to resolve.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  buildBcRelationsModuleEntry,
  buildCustomFieldValueRelationsModuleEntry,
} from '../../../src/generator/domain/relations-builder.js';

const CUSTOM_FIELDS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamCustomFieldsSample',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'custom-fields-sample',
  moduleNames: 'custom-fields-samples',
};

const TAG_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

describe('add-custom-fields — per-BC relations builder extension', () => {
  describe('buildBcRelationsModuleEntry — hasCustomFields extension', () => {
    it('appends a customFieldValues many relation with explicit from/to when hasCustomFields is true', () => {
      const entry = buildBcRelationsModuleEntry(CUSTOM_FIELDS_SCHEMA);
      const customFieldValues = entry.relations.find((r) => r.label === 'customFieldValues');

      expect(customFieldValues).to.exist;
      expect(customFieldValues!.expression).to.match(
        /^r\.many\.iamCustomFieldsSampleCustomFieldValue\(\{\s*\n\s*from:\s*r\.iamCustomFieldsSample\.id,\s*\n\s*to:\s*r\.iamCustomFieldsSampleCustomFieldValue\.customFieldsSampleId,/,
      );
    });

    it('does NOT append a customFieldValues relation when hasCustomFields is absent', () => {
      const entry = buildBcRelationsModuleEntry(TAG_SCHEMA);
      expect(entry.relations.find((r) => r.label === 'customFieldValues')).to.be.undefined;
    });

    it('does NOT append a customFieldValues relation when hasCustomFields is explicitly false', () => {
      const entry = buildBcRelationsModuleEntry({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false });
      expect(entry.relations.find((r) => r.label === 'customFieldValues')).to.be.undefined;
    });
  });

  describe('buildCustomFieldValueRelationsModuleEntry', () => {
    it('returns null when hasCustomFields is absent or false', () => {
      expect(buildCustomFieldValueRelationsModuleEntry(TAG_SCHEMA)).to.be.null;
      expect(buildCustomFieldValueRelationsModuleEntry({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false })).to.be.null;
    });

    it('builds the value table module entry with its own schema-map key and table symbol', () => {
      const entry = buildCustomFieldValueRelationsModuleEntry(CUSTOM_FIELDS_SCHEMA);

      expect(entry).to.not.be.null;
      expect(entry!.key).to.equal('iamCustomFieldsSampleCustomFieldValue');
      expect(entry!.tableSymbol).to.equal('iamCustomFieldsSampleCustomFieldValueTable');
    });

    it('imports the value table symbol from the SAME barrel as the parent module (satellite, no own module)', () => {
      const entry = buildCustomFieldValueRelationsModuleEntry(CUSTOM_FIELDS_SCHEMA);
      expect(entry!.importPath).to.equal('@app/iam/custom-fields-sample/index.js');
    });

    it('emits the inverse r.one relation back to the parent', () => {
      const entry = buildCustomFieldValueRelationsModuleEntry(CUSTOM_FIELDS_SCHEMA);

      expect(entry!.relations).to.have.lengthOf(1);
      expect(entry!.relations[0].expression).to.equal('r.one.iamCustomFieldsSample()');
      expect(entry!.relations[0].label).to.equal('customFieldsSample');
    });
  });
});
