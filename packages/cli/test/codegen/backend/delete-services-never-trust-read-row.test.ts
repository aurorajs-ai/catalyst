/**
 * Regression guard (T-513) — the delete services never act on values read from a row the caller
 * could shape.
 *
 * The read of a delete-by-id carries the caller's constraint. A client `aggregation` replaces its
 * SELECT list, so the row it returns can carry attacker-chosen values (`max(firstName) AS id`).
 * The service must therefore delete the REQUESTED key, and the i18n delete-many must collect the
 * ids of its companion cascade from a read that carries only `where`.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const DELETE = `${getTemplatesDir()}/backend/@app/__module_name__/application/delete`;
const BY_ID = `${DELETE}/__bounded_context_name__-delete-__module_name__-by-id.service.ts.eta`;
const MANY = `${DELETE}/__bounded_context_name__-delete-__module_names__.service.ts.eta`;

function templateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const SINGLE_KEY: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tag',
  moduleNames: 'tags',
};

const COMPOSITE_KEY: ModuleDefinitionSchema = {
  aggregateName: 'FiscalTaxPosition',
  aggregateProperties: [
    { name: 'taxId', nullable: false, primaryKey: true, type: 'id' },
    { name: 'positionId', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'fiscal',
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'tax-position',
  moduleNames: 'tax-positions',
};

const I18N_TABLE: ModuleDefinitionSchema = {
  aggregateName: 'CommonCountry',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    { maxLength: 2, name: 'iso3166Alpha2', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'common',
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'table',
  moduleName: 'country',
  moduleNames: 'countries',
};

describe('backend codegen — delete services never trust the row they read', () => {
  describe('delete-by-id', () => {
    it('single key: deletes the requested id, never the id of the row read', () => {
      const out = render(BY_ID, templateData(SINGLE_KEY));

      expect(out).to.match(/deleteById\(\s*id,/);
      expect(out).to.not.match(/deleteById\(\s*tag\.id/);
    });

    it('single key: an out-of-scope row (read returns null) answers not found and deletes nothing', () => {
      const out = render(BY_ID, templateData(SINGLE_KEY));

      expect(out).to.match(/if \(!tag\) throw new NotFoundException\(/);
      expect(out.indexOf('NotFoundException(')).to.be.lessThan(out.indexOf('deleteById('));
    });

    it('composite key: deletes by the requested key fields, never by the row read', () => {
      const out = render(BY_ID, templateData(COMPOSITE_KEY));
      const deleteCall = out.slice(out.indexOf('deleteById('));

      expect(deleteCall).to.match(/taxId: taxId,/);
      expect(deleteCall).to.match(/positionId: positionId,/);
      expect(out).to.not.match(/taxPosition\.(taxId|positionId)/);
    });
  });

  describe('delete-many with an i18n companion table', () => {
    it('collects the cascade ids from a read that carries only where', () => {
      const out = render(MANY, templateData(I18N_TABLE));

      expect(out).to.match(/queryStatement: \{ where: queryStatement\?\.where \}/);
      expect(out).to.match(/constraint: \{ where: constraint\?\.where \}/);
      expect(out).to.not.match(/get\(\{\s*queryStatement,\s*constraint,/);
    });

    it('keeps the plain read for an aggregate without an i18n table', () => {
      const out = render(MANY, templateData(SINGLE_KEY));

      expect(out).to.match(/get\(\{\s*queryStatement,\s*constraint,/);
    });
  });
});
