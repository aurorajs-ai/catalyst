/**
 * Backend codegen — @app module barrel re-exports the custom-field-value
 * satellite table symbol (add-custom-fields change, group 1, tasks 1.4/1.7).
 *
 * The per-BC relations file imports `<bc><Module>CustomFieldValueTable` from
 * the SAME barrel as the parent (`@app/<bc>/<mod>`, design.md D2: "satellite
 * of the parent module, no separate .aurora.yaml aggregate") —
 * `relations-builder.ts::buildCustomFieldValueRelationsModuleEntry` already
 * assumes this. Without this barrel export, that import does not resolve.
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

describe('backend codegen — @app barrel exports the custom-field-value table (hasCustomFields: true)', () => {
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
