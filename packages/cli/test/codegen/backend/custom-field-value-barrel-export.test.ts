/**
 * Backend codegen — @app module barrel re-exports the custom-field-value
 * satellite table symbol (add-custom-fields change, group 1, tasks 1.4/1.7),
 * AND wires the value repository + value service into the module barrel
 * (complete-custom-fields-capability, group 5 — bug found while writing the
 * fixture e2e, T-163).
 *
 * The per-BC relations file imports `<bc><Module>CustomFieldValueTable` from
 * the SAME barrel as the parent (`@app/<bc>/<mod>`, design.md D2: "satellite
 * of the parent module, no separate .module.yaml aggregate") —
 * `relations-builder.ts::buildCustomFieldValueRelationsModuleEntry` already
 * assumes this. Without this barrel export, that import does not resolve.
 *
 * The value SERVICE (`<Bc><Module>CustomFieldValueService`, injected by the
 * generated create/update-by-id handlers per design.md D1) and the value
 * REPOSITORY (`<Bc>Drizzle<Module>CustomFieldValueRepository`, injected by the
 * service itself) were emitted as standalone files but never wired into this
 * barrel — so `<Bc><Module>Services` never carried the service, and NestJS's
 * DI container had no provider for either class. `AppModule` failed to boot
 * for EVERY `hasCustomFields` module (measured: `FixtureCreateCustomFieldParentHandler`
 * — "Nest can't resolve dependencies ... FixtureCustomFieldParentCustomFieldValueService
 * at index [5] is available in the FixtureModule module").
 */

import { expect } from 'chai';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();

function templatePath(...segments: string[]): string {
  return path.join(TEMPLATES_DIR, ...segments);
}

const INDEX_TPL = templatePath('backend', '@app', '__module_name__', 'index.ts.eta');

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

describe('backend codegen — @app barrel wiring for hasCustomFields', () => {
  describe('exports the custom-field-value table (hasCustomFields: true)', () => {
    it('exports the value table symbol from the sibling schema file', () => {
      const rendered = render(INDEX_TPL, { schema: CUSTOM_FIELDS_SCHEMA });
      expect(rendered).to.match(
        /export \{ iamCustomFieldsSampleCustomFieldValueTable \} from '\.\/infrastructure\/drizzle\/iam-drizzle-custom-fields-sample-custom-field-value\.schema\.js'/,
      );
    });

    it('does NOT export a value table symbol when hasCustomFields is absent', () => {
      const rendered = render(INDEX_TPL, { schema: TAG_SCHEMA });
      expect(rendered).to.not.contain('CustomFieldValueTable');
    });

    it('does NOT export a value table symbol when hasCustomFields is explicitly false', () => {
      const rendered = render(INDEX_TPL, { schema: { ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false } });
      expect(rendered).to.not.contain('CustomFieldValueTable');
    });
  });

  describe('wires the custom-field-value repository and service (hasCustomFields: true)', () => {
    it('exports the value repository class from the sibling infrastructure file', () => {
      const rendered = render(INDEX_TPL, { schema: CUSTOM_FIELDS_SCHEMA });
      expect(rendered).to.match(
        /export \{ IamDrizzleCustomFieldsSampleCustomFieldValueRepository \} from '\.\/infrastructure\/drizzle\/iam-drizzle-custom-fields-sample-custom-field-value\.repository\.js'/,
      );
    });

    it('imports and exports the value service class', () => {
      const rendered = render(INDEX_TPL, { schema: CUSTOM_FIELDS_SCHEMA });
      expect(rendered).to.match(
        /import \{ IamCustomFieldsSampleCustomFieldValueService \} from '\.\/application\/custom-field-value\/iam-custom-fields-sample-custom-field-value\.service\.js'/,
      );
      // re-exported through the barrel's "5 - export services" block, like every other service
      expect(rendered).to.match(/export\s*\{[^}]*IamCustomFieldsSampleCustomFieldValueService[^}]*\}/s);
    });

    it('includes the value service in the module Services array — the array every provider list spreads', () => {
      const rendered = render(INDEX_TPL, { schema: CUSTOM_FIELDS_SCHEMA });
      expect(rendered).to.match(
        /IamCustomFieldsSampleServices = \[[^\]]*IamCustomFieldsSampleCustomFieldValueService/s,
      );
    });

    it('does NOT export a value repository or service when hasCustomFields is absent', () => {
      const rendered = render(INDEX_TPL, { schema: TAG_SCHEMA });
      expect(rendered).to.not.contain('CustomFieldValueRepository');
      expect(rendered).to.not.contain('CustomFieldValueService');
    });

    it('does NOT export a value repository or service when hasCustomFields is explicitly false', () => {
      const rendered = render(INDEX_TPL, { schema: { ...CUSTOM_FIELDS_SCHEMA, hasCustomFields: false } });
      expect(rendered).to.not.contain('CustomFieldValueRepository');
      expect(rendered).to.not.contain('CustomFieldValueService');
    });
  });
});
