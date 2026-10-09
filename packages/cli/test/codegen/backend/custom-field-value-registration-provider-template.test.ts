/**
 * Backend codegen — per-module boot registration provider template
 * (complete-custom-fields-capability change, group 1, task 1.8; design.md
 * D6, spec `custom-fields`).
 *
 * A per-module `OnApplicationBootstrap` provider registers the module's
 * `aggregateName` in `tools`' custom-field entity registry through
 * `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`. It is exported through the module's
 * generated provider list (`<Bc><Module>Services`), so it reaches
 * `<bc>.module.ts` via the SAME spread every other generated service already
 * goes through — no hand-edit of `<bc>.seeder.ts`.
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const REGISTRATION_PROVIDER_TEMPLATE = templatePath(
  'backend',
  '@app',
  '__module_name__',
  'application',
  'custom-field-entity-registration',
  '__bounded_context_name__-__module_name__-custom-field-entity-registration.provider.ts.eta',
);

const BARREL_TEMPLATE = templatePath('backend', '@app', '__module_name__', 'index.ts.eta');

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

describe('backend codegen — custom-field-entity registration provider template (hasCustomFields: true)', () => {
  it('implements OnApplicationBootstrap and calls register(aggregateName, label)', () => {
    const rendered = render(REGISTRATION_PROVIDER_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.match(
      /export class IamCustomFieldsSampleCustomFieldEntityRegistrationProvider implements OnApplicationBootstrap/,
    );
    expect(rendered).to.match(/@Inject\(TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR\)/);
    expect(rendered).to.contain('IToolsCustomFieldEntityRegistrar');
    expect(rendered).to.match(/async onApplicationBootstrap\(/);
    expect(rendered).to.match(
      /\.register\(\s*'IamCustomFieldsSample',\s*'Custom Fields Sample',\s*this\.valueRepository,?\s*\)/,
    );
  });

  it('hands the module value repository to tools, so the value store can reach this entity rows', () => {
    const rendered = render(REGISTRATION_PROVIDER_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.contain(
      'private readonly valueRepository: IamDrizzleCustomFieldsSampleCustomFieldValueRepository',
    );
    expect(rendered).to.match(
      /import \{ IamDrizzleCustomFieldsSampleCustomFieldValueRepository \} from '\.\.\/\.\.\/infrastructure\/drizzle\/iam-drizzle-custom-fields-sample-custom-field-value\.repository\.js'/,
    );
  });

  it('imports the port from the @bridges/tools/custom-field-entity consumption barrel', () => {
    const rendered = render(REGISTRATION_PROVIDER_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
    expect(rendered).to.contain("from '@bridges/tools/custom-field-entity/index.js'");
    expect(rendered).to.not.contain('/adapters/');
  });

  it('renders empty when hasCustomFields is absent', () => {
    const rendered = render(REGISTRATION_PROVIDER_TEMPLATE, buildTemplateData(TAG_SCHEMA));
    expect(rendered.trim()).to.equal('');
  });

  it('renders empty when hasCustomFields is explicitly false', () => {
    const rendered = render(
      REGISTRATION_PROVIDER_TEMPLATE,
      buildTemplateData({ ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false }),
    );
    expect(rendered.trim()).to.equal('');
  });

  describe('module barrel wiring (@app/__module_name__/index.ts.eta)', () => {
    it('exports and spreads the registration provider through <Bc><Module>Services', () => {
      const rendered = render(BARREL_TEMPLATE, { schema: CUSTOM_FIELDS_SCHEMA });
      expect(rendered).to.match(
        /import \{ IamCustomFieldsSampleCustomFieldEntityRegistrationProvider \} from '\.\/application\/custom-field-entity-registration\/iam-custom-fields-sample-custom-field-entity-registration\.provider\.js';/,
      );
      const servicesArrayMatch = rendered.match(
        /export const IamCustomFieldsSampleServices = \[([\s\S]*?)\];/,
      );
      expect(servicesArrayMatch).to.not.equal(null);
      expect(servicesArrayMatch![1]).to.contain('IamCustomFieldsSampleCustomFieldEntityRegistrationProvider');
    });

    it('does NOT export or spread it, and leaves the seeder untouched, for a module without hasCustomFields', () => {
      const rendered = render(BARREL_TEMPLATE, { schema: TAG_SCHEMA });
      expect(rendered).to.not.contain('CustomFieldEntityRegistrationProvider');
    });
  });
});
