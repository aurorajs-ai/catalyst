/**
 * Generator domain — custom-field-value property list (add-encrypted-custom-field-type change,
 * group 2, task 2.1; design.md D1).
 *
 * `getCustomFieldValueProperties` is the ONE list every consumer (Drizzle schema, GraphQL SDL,
 * satellite FieldSchema, the upsert's writable columns) derives from — see
 * `custom-field-value.ts`'s own doc comment. Adding `valueEncrypted` there is the single source
 * of the whole ENCRYPTED write/read surface; this test locks in the entry's exact shape and its
 * propagation into the writable-columns list, and guards that it carries NO index (design D1:
 * "not indexed, like valueText").
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  buildCustomFieldValueIndexProperties,
  getCustomFieldValueProperties,
  getCustomFieldValueWritableColumnNames,
} from '../../../src/generator/domain/custom-field-value.js';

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

describe('getCustomFieldValueProperties — valueEncrypted entry (design.md D1)', () => {
  it('contains a nullable valueEncrypted property typed encrypted', () => {
    const properties = getCustomFieldValueProperties(CUSTOM_FIELDS_SCHEMA);
    const valueEncrypted = properties.find((prop) => prop.name === 'valueEncrypted');
    expect(valueEncrypted).to.deep.equal({ name: 'valueEncrypted', nullable: true, type: 'encrypted' });
  });

  it('places valueEncrypted after valueOptionIds (design.md D1 ordering)', () => {
    const properties = getCustomFieldValueProperties(CUSTOM_FIELDS_SCHEMA);
    const names = properties.map((prop) => prop.name);
    const optionIdsIndex = names.indexOf('valueOptionIds');
    const encryptedIndex = names.indexOf('valueEncrypted');
    expect(optionIdsIndex).to.be.greaterThan(-1);
    expect(encryptedIndex).to.equal(optionIdsIndex + 1);
  });

  it('getCustomFieldValueWritableColumnNames includes valueEncrypted (upsert conflictUpdateFields)', () => {
    const writable = getCustomFieldValueWritableColumnNames(CUSTOM_FIELDS_SCHEMA);
    expect(writable).to.include('valueEncrypted');
  });

  it('buildCustomFieldValueIndexProperties carries no entry for valueEncrypted — no index, like valueText', () => {
    const indexProperties = buildCustomFieldValueIndexProperties(CUSTOM_FIELDS_SCHEMA);
    expect(indexProperties.some((prop) => prop.name === 'valueEncrypted')).to.equal(false);
  });
});
