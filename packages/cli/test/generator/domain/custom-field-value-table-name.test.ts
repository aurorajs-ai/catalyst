/**
 * The satellite table name must leave room for the identifiers Postgres and drizzle-kit derive
 * from it: `<table>_row_id_seq` (identity sequence) and `<table>_pkey`. Postgres truncates any
 * identifier to 63 chars, and tables and sequences share one relation namespace, so a table name
 * whose `_row_id_seq` is cut back to the table's own truncated name makes CREATE TABLE fail with
 * `42P07 relation already exists`.
 */
import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { getCustomFieldValueTableName } from '../../../src/generator/domain/custom-field-value.js';

const schemaOf = (boundedContextName: string, moduleName: string): ModuleDefinitionSchema => ({
  aggregateName: 'Any',
  aggregateProperties: [{ name: 'id', nullable: false, primaryKey: true, type: 'id' }],
  boundedContextName,
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  moduleName,
  moduleNames: `${moduleName}s`,
});

describe('getCustomFieldValueTableName — Postgres identifier limit', () => {
  it('keeps a name that fits exactly as <bc>_<module>_custom_field_value', () => {
    expect(getCustomFieldValueTableName(schemaOf('iam', 'tag'))).to.equal('iam_tag_custom_field_value');
    expect(getCustomFieldValueTableName(schemaOf('fixture', 'custom-field-parent'))).to.equal(
      'fixture_custom_field_parent_custom_field_value',
    );
  });

  it('shortens a name over the limit, leaving room for _row_id_seq and _pkey', () => {
    const name = getCustomFieldValueTableName(schemaOf('business-partner-portal', 'purchase-invoice-header'));

    expect(name).to.not.equal('business_partner_portal_purchase_invoice_header_custom_field_value');
    expect(`${name}_row_id_seq`.length).to.be.at.most(63);
    expect(`${name}_pkey`.length).to.be.at.most(63);
    expect(name).to.match(/^business_partner_portal_purchase_invoice_[a-z0-9_]+$/);
  });

  it('is deterministic and keeps two long modules distinct', () => {
    const header = getCustomFieldValueTableName(schemaOf('business-partner-portal', 'purchase-invoice-header'));
    const position = getCustomFieldValueTableName(schemaOf('business-partner-portal', 'purchase-invoice-position'));

    expect(getCustomFieldValueTableName(schemaOf('business-partner-portal', 'purchase-invoice-header'))).to.equal(header);
    expect(header).to.not.equal(position);
    expect(`${position}_row_id_seq`.length).to.be.at.most(63);
  });

  it('keeps a name of exactly 52 chars (63 - len("_row_id_seq")) and shortens one of 53', () => {
    const suffix = '_custom_field_value'.length;
    const named = (moduleLength: number) =>
      getCustomFieldValueTableName(schemaOf('a'.repeat(10), 'm'.repeat(moduleLength)));

    expect(named(52 - 10 - 1 - suffix)).to.equal(`${'a'.repeat(10)}_${'m'.repeat(52 - 10 - 1 - suffix)}_custom_field_value`);
    expect(named(53 - 10 - 1 - suffix).length).to.be.at.most(52);
    expect(named(53 - 10 - 1 - suffix)).to.not.contain('_custom_field_value');
  });
});
