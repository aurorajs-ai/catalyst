/**
 * Backend codegen — the audit declaration of the generated repositories
 * (add-transactional-data-auditing, tasks 3.1 and 3.2).
 *
 * Only a module (or companion) whose YAML declares `auditing.isActive: true` injects `AuditingWriter`
 * and declares `{ writer, excludedFields, maskedFields }`; a parent of an audited pivot records the
 * pivot links it writes and declares `hasAuditedPivots`, audited itself or not.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__');
const DRIZZLE_DIR = 'backend/@app/__module_name__/infrastructure/drizzle/';
const REPOSITORY = `${DRIZZLE_DIR}__bounded_context_name__-drizzle-__module_name__.repository.ts.eta`;
const I18N_REPOSITORY = `${DRIZZLE_DIR}__bounded_context_name__-drizzle-__module_name__-i18n.repository.ts.eta`;
const CFV_REPOSITORY = `${DRIZZLE_DIR}__bounded_context_name__-drizzle-__module_name__-custom-field-value.repository.ts.eta`;

type Auditing = NonNullable<ModuleDefinitionSchema['auditing']>;

const audited = (overrides: Partial<Auditing> = {}): Auditing => ({
  excludedFields: [],
  isActive: true,
  maskedFields: [],
  ...overrides,
});

function showcase(declared: { module?: Auditing; pivot?: Auditing } = {}): ModuleDefinitionSchema {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    const schema = structuredClone(loadSchema('iam', 'drizzle-showcase'));
    schema.auditing = declared.module;
    const roles = schema.aggregateProperties.find((p) => p.name === 'roles')!;
    roles.relationship!.pivot!.auditing = declared.pivot;

    return schema;
  } finally {
    process.chdir(previous);
  }
}

function renderWith(template: string, schema: ModuleDefinitionSchema): string {
  return render(template, {
    gender: GENDER,
    genderKey: 'M',
    i18nStrategy: schema.i18nStrategy,
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  });
}

describe('backend codegen — audit declaration of the generated repositories', () => {
  describe('audited module (3.1)', () => {
    let out: string;

    before(() => {
      out = renderWith(
        REPOSITORY,
        showcase({ module: audited({ excludedFields: ['settings'], maskedFields: ['code'] }) }),
      );
    });

    it('injects AuditingWriter from core-back and no AuditingRunner', () => {
      expect(out).to.match(/import\s*\{[^}]*\bAuditingWriter\b[^}]*\}\s*from\s*'@aurorajs\.dev\/core-back'/);
      expect(out).to.match(/private readonly auditingWriter: AuditingWriter/);
      expect(out).to.not.contain('AuditingRunner');
    });

    it('declares the writer and the effective lists', () => {
      expect(out).to.match(/this\.auditing = \{/);
      expect(out).to.match(/writer: this\.auditingWriter/);
      expect(out).to.match(/excludedFields: \['settings'\]/);
      expect(out).to.match(/maskedFields: \['code'\]/);
    });

    it('does not declare hasAuditedPivots when no pivot is audited', () => {
      expect(out).to.not.contain('hasAuditedPivots');
    });
  });

  describe('non-audited module (3.1)', () => {
    it('references neither AuditingWriter nor AuditingRunner without a block', () => {
      const out = renderWith(REPOSITORY, showcase());

      expect(out).to.not.contain('AuditingWriter');
      expect(out).to.not.contain('AuditingRunner');
      expect(out).to.not.contain('this.auditing');
    });

    it('is byte-identical for isActive false and for an absent block', () => {
      const absent = renderWith(REPOSITORY, showcase());
      const inactive = renderWith(
        REPOSITORY,
        showcase({ module: { excludedFields: ['code'], isActive: false, maskedFields: [] } }),
      );

      expect(inactive).to.equal(absent);
    });
  });

  describe('masked lists (3.1)', () => {
    it('merges typed masked properties into the declared list and drops excluded ones', () => {
      const schema = showcase({ module: audited({ excludedFields: ['token'], maskedFields: ['code'] }) });
      schema.aggregateProperties.push(
        { name: 'secretKey', nullable: true, type: 'secret' },
        { name: 'token', nullable: true, type: 'encrypted' },
      );
      const out = renderWith(REPOSITORY, schema);

      expect(out).to.match(/excludedFields: \['token'\]/);
      expect(out).to.match(/maskedFields: \['code', 'secretKey'\]/);
    });
  });

  describe('i18n companion repository (3.1)', () => {
    const i18nSchema = (auditing?: Auditing): ModuleDefinitionSchema => ({
      aggregateName: 'CommonCountry',
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
        { maxLength: 2, name: 'iso3166Alpha2', nullable: false, type: 'varchar' },
      ],
      auditing,
      boundedContextName: 'common',
      hasOAuth: false,
      hasTenant: false,
      i18nStrategy: 'table',
      moduleName: 'country',
      moduleNames: 'countries',
    });

    it('injects the writer and declares the lists for an audited module', () => {
      const out = renderWith(I18N_REPOSITORY, i18nSchema(audited({ maskedFields: ['name'] })));

      expect(out).to.match(/private readonly auditingWriter: AuditingWriter/);
      expect(out).to.match(/maskedFields: \['name'\]/);
      expect(out).to.not.contain('AuditingRunner');
    });

    it('records the translation under the companion model name, not the parent one', () => {
      const out = renderWith(I18N_REPOSITORY, i18nSchema(audited()));

      expect(out).to.contain("this.aggregateName = 'CommonCountryI18n';");
      expect(out).to.not.contain("this.aggregateName = 'CommonCountry';");
    });

    it('references no auditing for a non-audited module', () => {
      const out = renderWith(I18N_REPOSITORY, i18nSchema());

      expect(out).to.not.contain('AuditingWriter');
      expect(out).to.not.contain('AuditingRunner');
      expect(out).to.contain('class CommonDrizzleCountryI18nRepository');
    });
  });

  describe('custom-field-value repository (3.1)', () => {
    const cfvSchema = (auditing?: Auditing): ModuleDefinitionSchema => ({
      aggregateName: 'IamSample',
      aggregateProperties: [
        { name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
      ],
      auditing,
      boundedContextName: 'iam',
      hasCustomFields: true,
      hasOAuth: false,
      hasTenant: false,
      moduleName: 'sample',
      moduleNames: 'samples',
    });

    it('injects the writer and always masks the encrypted value column', () => {
      const out = renderWith(CFV_REPOSITORY, cfvSchema(audited()));

      expect(out).to.match(/private readonly auditingWriter: AuditingWriter/);
      expect(out).to.match(/maskedFields: \['valueEncrypted'\]/);
      expect(out).to.not.contain('AuditingRunner');
    });

    it('records the upserted value on the write transaction of an audited module', () => {
      const out = renderWith(CFV_REPOSITORY, cfvSchema(audited()));
      const upsertBody = out.slice(out.indexOf('async upsert('), out.indexOf('async deleteByDefinitionId('));

      expect(upsertBody).to.match(/this\.runAuditedWrite\(repositoryOptions, async \(options, audit\) =>/);
      expect(upsertBody).to.match(/\.\.\.options,/);
      expect(upsertBody).to.match(/await audit\(AuditingSideEffectEvent\.UPSERTED, rows\)/);
      expect(out).to.match(/import\s*\{[^}]*\bAuditingSideEffectEvent\b[^}]*\}\s*from\s*'@aurorajs\.dev\/core-back'/);
    });

    it('records the deleted values of an audited module', () => {
      const out = renderWith(CFV_REPOSITORY, cfvSchema(audited()));
      const deleteBody = out.slice(out.indexOf('async deleteByDefinitionId('));

      expect(deleteBody).to.match(/this\.runAuditedWrite\(repositoryOptions, async \(options, audit\) =>/);
      expect(deleteBody).to.match(/this\.executeDelete\(this\.compileWhereSql\(translation\), options\)/);
      expect(deleteBody).to.match(/await audit\(AuditingSideEffectEvent\.BULK_DELETED, rows\)/);
    });

    it('references no auditing for a non-audited module', () => {
      const out = renderWith(CFV_REPOSITORY, cfvSchema());

      expect(out).to.not.contain('AuditingWriter');
      expect(out).to.not.contain('AuditingRunner');
      expect(out).to.not.contain('runAuditedWrite');
      expect(out).to.not.contain('AuditingSideEffectEvent');
    });

    it('records the values that a delete of the audited parent cascades, under the value model', () => {
      const out = renderWith(REPOSITORY, cfvSchema(audited()));
      const hookBody = out.slice(out.indexOf('async deletingAggregateHook('));

      expect(hookBody).to.match(/const ids = \(await readModels\(\)\)\.map\(\(model\) => model\.id\);/);
      expect(hookBody).to.match(
        /const customFieldValues = await connection\.query\.iamSampleCustomFieldValue\.findMany\(\{\s*where: \{ sampleId: \{ in: ids \} \},/,
      );
      expect(hookBody).to.match(
        /this\.recordPivotLinks\(this\.customFieldValueAudit\(\), AuditingSideEffectEvent\.BULK_DELETED, customFieldValues, deleteOptions\)/,
      );
      expect(out).to.match(/aggregateName: 'IamSampleCustomFieldValue'/);
      expect(out).to.match(/columns: Object\.keys\(getColumns\(iamSampleCustomFieldValueTable\)\)/);
      expect(out).to.match(/maskedFields: \['valueEncrypted'\]/);
      expect(out).to.match(
        /import\s*\{[^}]*\biamSampleCustomFieldValueTable\b[^}]*\}\s*from\s*'@app\/iam\/sample\/infrastructure\/drizzle\/iam-drizzle-sample-custom-field-value\.schema\.js'/,
      );
    });

    it('emits no deletingAggregateHook for a non-audited parent with custom fields', () => {
      const out = renderWith(REPOSITORY, cfvSchema());

      expect(out).to.not.contain('deletingAggregateHook');
      expect(out).to.not.contain('customFieldValueAudit');
    });

    it('emits no custom-field recording for an audited parent without custom fields', () => {
      const out = renderWith(REPOSITORY, { ...cfvSchema(audited()), hasCustomFields: false });

      expect(out).to.not.contain('deletingAggregateHook');
      expect(out).to.not.contain('customFieldValueAudit');
    });

    it('records pivot links and custom-field values from one hook on a parent declaring both', () => {
      const schema = showcase({ module: audited(), pivot: audited() });
      schema.hasCustomFields = true;
      const out = renderWith(REPOSITORY, schema);

      expect(out.match(/async deletingAggregateHook\(/g)).to.have.lengthOf(1);
      const hookBody = out.slice(out.indexOf('async deletingAggregateHook('));
      expect(hookBody).to.match(/this\.recordPivotLinks\(this\.roleIdsPivotAudit\(\), AuditingSideEffectEvent\.BULK_DELETED/);
      expect(hookBody).to.match(/this\.recordPivotLinks\(this\.customFieldValueAudit\(\), AuditingSideEffectEvent\.BULK_DELETED/);
    });
  });

  describe('parent of an audited pivot (3.2)', () => {
    it('records link inserts and deletes of the audited pivot only', () => {
      const out = renderWith(REPOSITORY, showcase({ module: audited(), pivot: audited({ maskedFields: ['roleId'] }) }));

      expect(out).to.match(/this\.recordPivotLinks\(/);
      expect(out).to.match(/AuditingSideEffectEvent\.BULK_CREATED/);
      expect(out).to.match(/AuditingSideEffectEvent\.BULK_DELETED/);
      expect(out).to.match(/aggregateName: 'IamRoleDrizzleShowcase'/);
      expect(out).to.match(/columns: Object\.keys\(getColumns\(iamRoleDrizzleShowcaseTable\)\)/);
      expect(out).to.match(/maskedFields: \['roleId'\]/);
      expect(out).to.not.contain("aggregateName: 'IamPermissionDrizzleShowcase'");
    });

    it('records the removed links with the rows that were read, not the ids', () => {
      const out = renderWith(REPOSITORY, showcase({ pivot: audited() }));

      expect(out).to.match(/linksToRemove/);
    });

    it('sets hasAuditedPivots on a non-audited parent and injects the writer without declaring auditing', () => {
      const out = renderWith(REPOSITORY, showcase({ pivot: audited() }));

      expect(out).to.match(/this\.hasAuditedPivots = true/);
      expect(out).to.match(/private readonly auditingWriter: AuditingWriter/);
      expect(out).to.not.contain('this.auditing =');
    });

    it('sets hasAuditedPivots on an audited parent too', () => {
      const out = renderWith(REPOSITORY, showcase({ module: audited(), pivot: audited() }));

      expect(out).to.match(/this\.hasAuditedPivots = true/);
      expect(out).to.match(/this\.auditing = \{/);
    });

    it('records the links of the audited pivot that a delete of the parent cascades', () => {
      const out = renderWith(REPOSITORY, showcase({ pivot: audited() }));
      const hookBody = out.slice(out.indexOf('async deletingAggregateHook('));

      expect(hookBody).to.match(/readModels: \(\) => Promise<\(typeof iamDrizzleShowcaseTable\.\$inferSelect\)\[\]>/);
      expect(hookBody).to.match(/const ids = \(await readModels\(\)\)\.map\(\(model\) => model\.id\);/);
      expect(hookBody).to.match(/connection\.query\.iamRoleDrizzleShowcase\.findMany\(\{\s*where: \{ drizzleShowcaseId: \{ in: ids \} \},/);
      expect(hookBody).to.match(
        /this\.recordPivotLinks\(this\.roleIdsPivotAudit\(\), AuditingSideEffectEvent\.BULK_DELETED, roleIdsLinks, deleteOptions\)/,
      );
    });

    it('emits no deletingAggregateHook when no pivot is audited', () => {
      expect(renderWith(REPOSITORY, showcase({ module: audited() }))).to.not.contain('deletingAggregateHook');
    });

    it('records nothing and does not set hasAuditedPivots when no pivot is audited', () => {
      const out = renderWith(REPOSITORY, showcase({ module: audited() }));

      expect(out).to.not.contain('recordPivotLinks');
      expect(out).to.not.contain('hasAuditedPivots');
      expect(out).to.not.contain('getColumns');
    });
  });
});
