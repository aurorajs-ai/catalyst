/**
 * Frontend twin of `test/codegen/backend/custom-fields-non-breaking-regression.test.ts`
 * (complete-custom-fields-capability change, group 2, task 2.5).
 *
 * Every frontend template touched by group 2 (tasks 2.1-2.4) MUST render
 * BYTE-IDENTICAL output for a module that does not declare `hasCustomFields`
 * (absent) and one that declares it `false`, compared against the
 * PRE-CHANGE template content read straight from git HEAD (the last real
 * commit before this group's edits — every edit in this group is an
 * additive `<% if (it.schema.hasCustomFields) %>` guard, so HEAD's own copy
 * of these files IS the pre-change baseline).
 */

import { expect } from 'chai';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, renderString } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, '..', '..', '..');
const TEMPLATES_DIR = getTemplatesDir();

/** Reads a template's content as it existed at git HEAD (pre-change baseline). */
function readTemplateAtHead(relativeToTemplatesDir: string): string {
  const gitPath = path
    .relative(REPO_ROOT, path.join(TEMPLATES_DIR, relativeToTemplatesDir))
    .split(path.sep)
    .join('/');

  return execFileSync('git', ['show', `HEAD:./${gitPath}`], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

const TAG_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'tag',
  moduleNames: 'tags',
};

/** form-embed throws at render time without a many-to-one relationship (SPEC-15). */
const TAG_POSITION_SCHEMA: ModuleDefinitionSchema = {
  ...TAG_SCHEMA,
  aggregateName: 'IamTagPosition',
  aggregateProperties: [
    ...TAG_SCHEMA.aggregateProperties,
    {
      name: 'parentId',
      nullable: false,
      relationship: { aggregateName: 'IamTagParent', avoidConstraint: false, field: 'parent', modulePath: 'iam/tag-parent', type: 'many-to-one' },
      type: 'id',
    },
  ],
  moduleName: 'tag-position',
  moduleNames: 'tag-positions',
};

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const TOUCHED_TEMPLATES: Array<{ path: string; schema: ModuleDefinitionSchema }> = [
  { path: path.join('frontend', 'module', '__module_name__', 'data-access', '__module_name__.graphql.ts.eta'), schema: TAG_SCHEMA },
  { path: path.join('frontend', 'module', '__module_name__', 'data-access', '__module_name__.resolvers.ts.eta'), schema: TAG_SCHEMA },
  { path: path.join('frontend', 'module', '__module_name__', 'features', '__module_name__-form.component.ts.eta'), schema: TAG_SCHEMA },
  { path: path.join('frontend', 'module', '__module_name__', 'features', '__module_name__-form-embed.component.ts.eta'), schema: TAG_POSITION_SCHEMA },
  { path: path.join('frontend', 'module', '__module_name__', 'features', '__module_name__-list.component.ts.eta'), schema: TAG_SCHEMA },
  { path: path.join('partials', 'form', 'view-frame.eta'), schema: TAG_SCHEMA },
  { path: path.join('partials', 'form', 'dialog-frame.eta'), schema: TAG_SCHEMA },
];

describe('complete-custom-fields-capability (group 2) — frontend non-breaking regression: flag-absent/false render is byte-identical to pre-change HEAD', () => {
  for (const { path: relativePath, schema } of TOUCHED_TEMPLATES) {
    describe(relativePath, () => {
      const headContent = readTemplateAtHead(relativePath);
      const currentAbsolutePath = path.join(TEMPLATES_DIR, relativePath);

      it('renders byte-identical output for hasCustomFields ABSENT (current template vs. HEAD template)', () => {
        const before = renderString(headContent, buildTemplateData(schema));
        const after = renderString(
          fs.readFileSync(currentAbsolutePath, 'utf8'),
          buildTemplateData(schema),
        );

        expect(after).to.equal(before);
      });

      it('renders byte-identical output for hasCustomFields explicitly FALSE (current template vs. HEAD template)', () => {
        const schemaWithFalseFlag = { ...schema, hasCustomFields: false };
        const before = renderString(headContent, buildTemplateData(schemaWithFalseFlag));
        const after = renderString(
          fs.readFileSync(currentAbsolutePath, 'utf8'),
          buildTemplateData(schemaWithFalseFlag),
        );

        expect(after).to.equal(before);
      });
    });
  }
});
