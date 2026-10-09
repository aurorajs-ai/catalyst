/**
 * Backend codegen — per-module custom-field-value service template.
 *
 * The generated service holds NO validation: it only binds the module's `aggregateName` as
 * `entityType` and hands the submission to `tools`' `IToolsCustomFieldValueStore`, where the single
 * custom-field value validator lives (T-164). These string assertions prove the template stays a
 * delegator — a validation step re-inlined here would fork the rules from the programmatic path.
 * Behavior is proven by the `tools` adapter/validator unit tests and the fixture e2e.
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const SERVICE_TEMPLATE = templatePath(
  'backend',
  '@app',
  '__module_name__',
  'application',
  'custom-field-value',
  '__bounded_context_name__-__module_name__-custom-field-value.service.ts.eta',
);

const VALUE_DTO_TEMPLATE = templatePath(
  'backend',
  '@api',
  '__module_name__',
  'dto',
  '__bounded_context_name__-__module_name__-custom-field-value.dto.ts.eta',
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

describe('backend codegen — custom-field-value service template (hasCustomFields: true)', () => {
  it('injects the tools value store port by its token, from the custom-field consumption barrel', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/@Inject\(TOOLS_CUSTOM_FIELD_VALUE_STORE\)/);
    expect(rendered).to.contain('IToolsCustomFieldValueStore');
    expect(rendered).to.match(
      /import \{[^}]*TOOLS_CUSTOM_FIELD_VALUE_STORE[^}]*\} from '@bridges\/tools\/custom-field\/index\.js'/,
    );
  });

  it('delegates save to saveByDefinitionId, scoped to the module aggregateName as entityType, passing the caller options through', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(/async save\(/);
    expect(rendered).to.match(
      /this\.valueStore\.saveByDefinitionId\(\s*'IamCustomFieldsSample',\s*itemId,\s*submissions,\s*mode,\s*repositoryOptions,?\s*\)/,
    );
  });

  it('accepts the GraphQL input list (value optional) and the caller RepositoryOptions', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(
      /submissions: readonly ToolsCustomFieldValueSubmission\[\] \| null \| undefined/,
    );
    expect(rendered).to.contain('mode: ToolsCustomFieldValueSaveMode');
    expect(rendered).to.contain('repositoryOptions: RepositoryOptions');
  });

  it('carries no validation or persistence of its own — one validator, in tools', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    for (const forbidden of [
      'BadRequestException',
      'Crypt',
      'resolveDefinition',
      'listRequiredDefinitions',
      'listActiveOptionIds',
      'ToolsCustomFieldDefinitionTypeEnum',
      'buildWritePlan',
      '.upsert(',
      'CustomFieldValueRepository',
    ]) {
      expect(rendered, forbidden).to.not.contain(forbidden);
    }
  });

  it('renders empty when hasCustomFields is absent', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData(TAG_SCHEMA));
    expect(rendered.trim()).to.equal('');
  });

  it('renders empty when hasCustomFields is explicitly false', () => {
    const rendered = render(SERVICE_TEMPLATE, buildTemplateData({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false }));
    expect(rendered.trim()).to.equal('');
  });

  describe('custom-field-value input DTO description', () => {
    it('the Swagger description of the value field lists ENCRYPTED alongside the other types', () => {
      const rendered = render(VALUE_DTO_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      expect(rendered).to.match(/TEXT\/NUMBER\/DATE\/BOOLEAN\/SELECT\/MULTISELECT\/ENCRYPTED/);
    });
  });
});
