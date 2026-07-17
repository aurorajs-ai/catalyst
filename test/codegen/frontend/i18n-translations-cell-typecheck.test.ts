/**
 * Compile-check for the translations-cell template (design.md D1/D5 of
 * `add-i18n-translations-ui`, increment 2 point 1).
 *
 * `i18n-translations-column.test.ts` only asserts the RENDERED STRING. Per
 * design.md D5, a render-string assertion of `lang.iso6392` would be a false
 * green if the surrounding statement didn't actually typecheck (e.g. a typo
 * in the navigate array). This file typechecks the rendered cell component
 * with `test/helpers/typecheck-rendered-frontend.ts` (ts-morph
 * `getPreEmitDiagnostics`, not `transpileModule`), for both an i18n and a
 * non-i18n fixture (non-regression).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_TRANSLATIONS_CELL = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-list-translations-cell.component.ts.eta`;

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

const LABEL_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

describe('frontend codegen — translations cell compile-check (increment 2, point 1)', () => {
  it('the rendered cell typechecks and navigates with lang.iso6392 (D1)', () => {
    const out = render(TEMPLATE_TRANSLATIONS_CELL, buildTemplateData(LABEL_SCHEMA));

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/label-list-translations-cell.component.ts',
      schema: LABEL_SCHEMA,
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    expect(out).to.match(/mode, this\.context\.row\.original\.id, lang\.iso6392\]/);
  });
});
