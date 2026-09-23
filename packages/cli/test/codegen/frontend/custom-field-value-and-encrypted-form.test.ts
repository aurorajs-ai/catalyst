/**
 * Regression guard for the branch composed at the merge that landed
 * complete-custom-fields-capability on top of the encrypted-field-form
 * change (T-163 merge audit, group 6): `__module_name__-form.component.ts.eta`
 * and `__module_name__-form-embed.component.ts.eta` both nest
 * `if (hasEncryptedFields) { … } else if (hasCustomFields) { … } else { … }`
 * at every `submit()` payload site. No existing test rendered a schema with
 * BOTH flags true, so a merge that dropped the NESTED `if (hasCustomFields)`
 * inside the `hasEncryptedFields` branch (leaving `customFieldValues` only
 * in the `else if` arm, which is unreachable once `hasEncryptedFields` is
 * true) would pass every pre-existing test — `custom-field-value-form.test.ts`
 * never sets an `encrypted` property, and `encrypted-field-form.test.ts`
 * never sets `hasCustomFields`.
 *
 * Both flags true selects the `hasEncryptedFields` arm of the composed
 * `if/else if`, so the `customFieldValues` capture there is NOT the plain
 * `else if (hasCustomFields)` object-literal shape covered elsewhere — it is
 * an `Object.assign(payload, { customFieldValues: … })` (form) / a
 * `payload.customFieldValues = …` statement (form-embed) inserted INSIDE the
 * `hasEncryptedFields` arm. That shape is exactly what this test locks in.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATES_DIR = getTemplatesDir();
const FEATURES = `${TEMPLATES_DIR}/frontend/module/__module_name__/features`;
const FORM_TEMPLATE = `${FEATURES}/__module_name__-form.component.ts.eta`;
const FORM_EMBED_TEMPLATE = `${FEATURES}/__module_name__-form-embed.component.ts.eta`;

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

const CUSTOM_FIELDS_ENCRYPTED_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamCustomFieldsEncryptedSample',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    { maxLength: 255, name: 'apiToken', nullable: false, type: 'encrypted' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'custom-fields-encrypted-sample',
  moduleNames: 'custom-fields-encrypted-samples',
};

// form-embed requires a many-to-one relationship (the parent FK) or the
// template throws at render time (SPEC-15) — same requirement as
// custom-field-value-form.test.ts's CUSTOM_FIELDS_EMBED_SCHEMA.
const CUSTOM_FIELDS_ENCRYPTED_EMBED_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_ENCRYPTED_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_ENCRYPTED_SCHEMA.aggregateProperties,
    {
      name: 'parentId',
      nullable: false,
      relationship: {
        aggregateName: 'IamCustomFieldsEncryptedParent',
        avoidConstraint: false,
        field: 'parent',
        modulePath: 'iam/custom-fields-encrypted-parent',
        type: 'many-to-one',
      },
      type: 'id',
    },
  ],
};

describe('frontend codegen — hasCustomFields + encrypted composed together (T-163 merge finding)', () => {
  for (const [label, template, schema] of [
    ['form', FORM_TEMPLATE, CUSTOM_FIELDS_ENCRYPTED_SCHEMA],
    ['form-embed', FORM_EMBED_TEMPLATE, CUSTOM_FIELDS_ENCRYPTED_EMBED_SCHEMA],
  ] as const) {
    describe(label, () => {
      const rendered = render(template, buildTemplateData(schema));

      it('still emits the encrypted write-only control (write-only handling is not dropped by the hasCustomFields composition)', () => {
        expect(rendered).to.contain('<aurora-password-input');
        expect(rendered).to.contain('[formField]="signalForm.apiToken"');
        expect(rendered).to.contain('[showGenerate]="false"');
      });

      it("submit() carries BOTH the encrypted delete-on-empty guard AND customFieldValues, in the SAME payload, for every this.save.emit(...) call", () => {
        const submitIndex = rendered.indexOf('submit(): void');
        expect(submitIndex, 'expected a submit() method').to.be.greaterThan(-1);
        const submitBody = rendered.slice(submitIndex);

        // D8: customFieldValues is destructured out of the model FIRST.
        expect(submitBody).to.match(/const \{ customFieldValues, \.\.\.modelRest \} = this\.model\(\);/);

        // customFieldValues is captured via `Object.assign(payload, { customFieldValues: … })`
        // (form) or `payload.customFieldValues = …` (form-embed) INSIDE the
        // hasEncryptedFields arm — never the plain object-literal shape used
        // when hasEncryptedFields is false (that shape is covered by
        // custom-field-value-form.test.ts and is a DIFFERENT arm of the
        // composed if/else if).
        const customFieldValuesCapture =
          /(?:Object\.assign\(payload,\s*\{\s*customFieldValues:|payload\.customFieldValues\s*=)\s*buildCustomFieldSubmission\(this\.customFieldDefinitions\(\), customFieldValues, this\.customFieldSeed\(\)\)/;
        expect(submitBody).to.match(customFieldValuesCapture);

        const deleteOnEmptyGuard =
          /if \(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit' && !payload\['apiToken'\]\) \{\s*delete payload\['apiToken'\];\s*\}/;
        expect(submitBody).to.match(deleteOnEmptyGuard);

        // both must land BEFORE the emit, on the SAME payload object — not
        // stranded in an unreachable branch.
        const captureIndex = submitBody.search(customFieldValuesCapture);
        const guardIndex = submitBody.search(deleteOnEmptyGuard);
        const emitIndex = submitBody.indexOf('this.save.emit(');
        expect(emitIndex, 'expected a this.save.emit(...) call').to.be.greaterThan(-1);
        expect(captureIndex).to.be.lessThan(emitIndex);
        expect(guardIndex).to.be.lessThan(emitIndex);

        // exactly one save.emit call for this schema (no createOnly, no
        // embedded-i18n fields — a single quadrant of the composed if/else
        // renders), and it is the SAME call both pieces feed into.
        const emitCalls = submitBody.match(/this\.save\.emit\(/g) ?? [];
        expect(emitCalls.length).to.equal(1);
      });
    });
  }
});
