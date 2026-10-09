/**
 * Backend codegen — per-module custom-field-value repository template
 * (complete-custom-fields-capability change, group 1, task 1.4; design.md
 * D2 point "A value repository").
 *
 * Emitted only when `hasCustomFields` is set. Thin wrapper over
 * `DrizzleRepositoryBase`'s protected write/read primitives: upsert on
 * conflict `(parentId, definitionId)`, delete by `(parentId, definitionId)`,
 * find every persisted row by parent id.
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const REPOSITORY_TEMPLATE = templatePath(
  'backend',
  '@app',
  '__module_name__',
  'infrastructure',
  'drizzle',
  '__bounded_context_name__-drizzle-__module_name__-custom-field-value.repository.ts.eta',
);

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

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return { schema };
}

describe('backend codegen — custom-field-value repository template (hasCustomFields: true)', () => {
  it('extends DrizzleRepositoryBase and wires DI (DRIZZLE_CONNECTION, DrizzleCriteria, AuditingRunner)', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(
      /export class IamDrizzleCustomFieldsSampleCustomFieldValueRepository extends DrizzleRepositoryBase/,
    );
    expect(rendered).to.match(/@Inject\(DRIZZLE_CONNECTION\)/);
    expect(rendered).to.contain('public readonly criteria: DrizzleCriteria');
    expect(rendered).to.contain('public readonly auditingRunner: AuditingRunner');
  });

  it('assigns table/queryKey/aggregateName in the constructor', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.contain('this.table = iamCustomFieldsSampleCustomFieldValueTable;');
    expect(rendered).to.contain("this.queryKey = 'iamCustomFieldsSampleCustomFieldValue';");
    expect(rendered).to.contain("this.aggregateName = 'IamCustomFieldsSampleCustomFieldValue';");
  });

  it('implements the neutral tools value-repository contract', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(
      /export class IamDrizzleCustomFieldsSampleCustomFieldValueRepository\s+extends DrizzleRepositoryBase\s+implements IToolsCustomFieldValueRepository/,
    );
    expect(rendered).to.match(
      /import \{[^}]*IToolsCustomFieldValueRepository[^}]*\} from '@bridges\/tools\/custom-field\/index\.js'/,
    );
  });

  it('finds the rows of an item by mapping itemId to the parent FK column', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/async findByItemId\(/);
    expect(rendered).to.contain('customFieldsSampleId: { eq: itemId }');
    expect(rendered).to.contain('this.executeFindMany(');
  });

  it('upserts a neutral row under the item FK, on the (parent FK, definitionId) conflict target', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/async upsert\(\s*itemId: string,\s*row: ToolsCustomFieldValueRow,/);
    expect(rendered).to.match(/\{\s*\.\.\.row,\s*customFieldsSampleId: itemId\s*\}/);
    expect(rendered).to.contain('this.executeUpsert(');
    expect(rendered).to.match(
      /conflictTarget:\s*\[iamCustomFieldsSampleCustomFieldValueTable\.customFieldsSampleId,\s*iamCustomFieldsSampleCustomFieldValueTable\.definitionId\]/,
    );
    expect(rendered).to.contain('conflictUpdateFields:');
    expect(rendered).to.contain("'valueText'");
    expect(rendered).to.contain("'valueOptionIds'");
  });

  it('deletes a single value row by (itemId, definitionId)', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/async deleteByDefinitionId\(/);
    expect(rendered).to.contain('customFieldsSampleId: { eq: itemId }');
    expect(rendered).to.contain('this.executeDelete(');
  });

  it('imports the value table symbol from the sibling schema file', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(
      /import \{ iamCustomFieldsSampleCustomFieldValueTable \} from '\.\/iam-drizzle-custom-fields-sample-custom-field-value\.schema\.js'/,
    );
  });

  it('renders empty when hasCustomFields is absent', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData(TAG_SCHEMA));
    expect(rendered.trim()).to.equal('');
  });

  it('renders empty when hasCustomFields is explicitly false', () => {
    const rendered = render(REPOSITORY_TEMPLATE, buildTemplateData({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false }));
    expect(rendered.trim()).to.equal('');
  });
});
