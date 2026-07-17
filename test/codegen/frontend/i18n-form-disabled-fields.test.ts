/**
 * Increment 2, point 2 of the i18n translations UI (design.md D3): the
 * generated `<mod>-form.component.ts` blocks non-translatable fields when
 * editing a translation whose language is not the base one.
 *
 * Contract (design.md D3 + spec.md "Bloqueo de campos no traducibles..."):
 *   - i18n aggregate → the form gains a `disableNotI18nFields` input
 *     (default `false`, so base-lang / plain edits are unaffected) and the
 *     Signal Forms schema calls `disabled(path.<field>, { when: () =>
 *     this.disableNotI18nFields() })` for every field returned by
 *     `getNotI18nProperties` (existing helper — design.md D3 forbids
 *     inventing a new one) — NEVER for a field returned by
 *     `getI18nProperties`.
 *   - non-i18n aggregate → the form is byte-for-byte unchanged (no
 *     `disableNotI18nFields` input, no `disabled` import).
 *
 * Both compile-check AND render-string per design.md D5.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const TEMPLATE_FORM = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`;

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

/** id (non-i18n) + code (non-i18n) + name (i18n) — exercises the split precisely. */
const I18N_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamLabel',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'label',
  moduleNames: 'labels',
};

const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamPermission',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'permission',
  moduleNames: 'permissions',
};

describe('frontend codegen — form disables non-i18n fields (increment 2, point 2)', () => {
  it('i18n module: disables code (getNotI18nProperties) but NOT name (getI18nProperties)', () => {
    const out = render(TEMPLATE_FORM, buildTemplateData(I18N_SCHEMA));

    expect(out).to.include("readonly disableNotI18nFields = input<boolean>(false);");
    expect(out).to.include("disabled(path.code, { when: () => this.disableNotI18nFields() });");
    expect(out).to.include("disabled(path.id, { when: () => this.disableNotI18nFields() });");
    expect(out).to.not.include('disabled(path.name,');
    expect(out).to.include("import { disabled, form, FormField, maxLength, required, submit } from '@angular/forms/signals';");

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/label-form.component.ts',
      schema: I18N_SCHEMA,
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });

  it('non-i18n module: no disableNotI18nFields input, no disabled import (no-regression)', () => {
    const out = render(TEMPLATE_FORM, buildTemplateData(PLAIN_SCHEMA));

    expect(out).to.not.include('disableNotI18nFields');
    expect(out).to.not.include("disabled,");

    const diagnostics = typecheckRenderedFrontend({
      fileName: '/features/permission-form.component.ts',
      schema: PLAIN_SCHEMA,
      source: out,
    });

    expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
  });
});
