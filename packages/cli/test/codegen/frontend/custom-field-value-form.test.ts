/**
 * Frontend codegen — custom-field capture wiring in the generated form and
 * form-embed components (migrate-custom-field-capture-to-signal-forms
 * change, group 5; design.md D1-D4, D8; spec `custom-field-value-frontend`).
 *
 * For a `hasCustomFields: true` module, both the standalone form and the
 * form-embed (used by `grid-elements-manager`) inject the framework
 * `CustomFieldCatalogService` port (never a `tools`-domain import — HR-
 * PORTS-001), render `<au-custom-field-capture-form [fields]=… [groups]=…>`
 * as a sibling section after the static field grid, apply ONE `applyEach`
 * schema to the host's own `customFieldValues` record (D1), and add
 * `customFieldValues` to the emitted save payload via
 * `buildCustomFieldSubmission` (D3). The host is the ONLY validity/dirty
 * source — there is no second `#customFields` viewChild any more.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.js';
import { formatDiagnostics, typecheckRenderedFrontend } from '../../helpers/typecheck-rendered-frontend.js';

const TEMPLATES_DIR = getTemplatesDir();
const FEATURES = `${TEMPLATES_DIR}/frontend/module/__module_name__/features`;
const FORM_TEMPLATE = `${FEATURES}/__module_name__-form.component.ts.eta`;
const FORM_EMBED_TEMPLATE = `${FEATURES}/__module_name__-form-embed.component.ts.eta`;
const VIEW_FRAME_TEMPLATE = `${TEMPLATES_DIR}/partials/form/view-frame.eta`;
const VIEW_FRAME_TABBED_TEMPLATE = `${TEMPLATES_DIR}/partials/form/view-frame-tabbed.eta`;
const DIALOG_FRAME_TEMPLATE = `${TEMPLATES_DIR}/partials/form/dialog-frame.eta`;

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

const CUSTOM_FIELDS_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamCustomFieldsSample',
  aggregateProperties: [
    { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'custom-fields-sample',
  moduleNames: 'custom-fields-samples',
};

// form-embed requires a many-to-one relationship (the parent FK) or the
// template throws at render time (SPEC-15).
const CUSTOM_FIELDS_EMBED_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_SCHEMA.aggregateProperties,
    {
      name: 'parentId',
      nullable: false,
      relationship: { aggregateName: 'IamCustomFieldsParent', avoidConstraint: false, field: 'parent', modulePath: 'iam/custom-fields-parent', type: 'many-to-one' },
      type: 'id',
    },
  ],
};

// isI18n + hasCustomFields together (table-strategy add-translation scenario,
// T-163 finding 2): disableNotI18nFields()/true must disable the capture
// form (via the schema's disabled() rule, D2) and drop customFieldValues
// from the save payload — a translator touching only the translated field
// must never overwrite untranslatable custom-field data.
const CUSTOM_FIELDS_I18N_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_SCHEMA.aggregateProperties,
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
  ],
  i18nStrategy: 'table',
};

// isI18n + hasCustomFields, EMBEDDED strategy (AC#7 gap): unlike the table
// strategy above, embedded i18n adds `editLang` to the linkedSignal's own
// `source`/merge guard (D4) — a code path the table-strategy fixture never
// exercises, since it reads `this.editLang()` inline instead of through
// `source`.
const CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_SCHEMA.aggregateProperties,
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
  ],
  i18nStrategy: 'embedded',
};

const CUSTOM_FIELDS_EMBEDDED_I18N_EMBED_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA.aggregateProperties,
    {
      name: 'parentId',
      nullable: false,
      relationship: { aggregateName: 'IamCustomFieldsParent', avoidConstraint: false, field: 'parent', modulePath: 'iam/custom-fields-parent', type: 'many-to-one' },
      type: 'id',
    },
  ],
};

// createOnly + hasCustomFields (AC#7 gap): D8 destructures the raw
// `customFieldValues` record out of the model before `rest`/`createOnlyRest`
// are ever computed — this schema exercises the `hasCreateOnlyFields &&
// hasCustomFields` branch specifically, which none of the schemas above (no
// createOnly property) or `create-only-field-form.test.ts` (no
// hasCustomFields) cover together.
const CUSTOM_FIELDS_CREATE_ONLY_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_SCHEMA.aggregateProperties,
    { createOnly: true, maxLength: 64, name: 'externalRef', nullable: false, type: 'varchar' },
  ],
};

const CUSTOM_FIELDS_CREATE_ONLY_EMBED_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_CREATE_ONLY_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_CREATE_ONLY_SCHEMA.aggregateProperties,
    {
      name: 'parentId',
      nullable: false,
      relationship: { aggregateName: 'IamCustomFieldsParent', avoidConstraint: false, field: 'parent', modulePath: 'iam/custom-fields-parent', type: 'many-to-one' },
      type: 'id',
    },
  ],
};

const PLAIN_SCHEMA: ModuleDefinitionSchema = {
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

describe('frontend codegen — custom-field capture wiring (hasCustomFields: true)', () => {
  for (const [label, template, schema] of [
    ['form', FORM_TEMPLATE, CUSTOM_FIELDS_SCHEMA],
    ['form-embed', FORM_EMBED_TEMPLATE, CUSTOM_FIELDS_EMBED_SCHEMA],
  ] as const) {
    describe(label, () => {
      const rendered = render(template, buildTemplateData(schema));

      it('injects CustomFieldCatalogService and CustomFieldCaptureForm from @aurora (never the tools domain)', () => {
        expect(rendered).to.contain('CustomFieldCatalogService');
        expect(rendered).to.contain('CustomFieldCaptureForm');
        expect(rendered).to.not.match(/from ['"].*tools.*['"]/);
      });

      it('imports the pure lib/ functions from @aurora (D1/D3/D4)', () => {
        expect(rendered).to.contain('customFieldCaptureEntrySchema');
        expect(rendered).to.contain('buildCustomFieldCaptureModel');
        expect(rendered).to.contain('buildCustomFieldSubmission');
        expect(rendered).to.contain('mergeCustomFieldCaptureModel');
      });

      it("fetches the catalog scoped to the module's aggregateName", () => {
        expect(rendered).to.match(/customFieldCatalogService\.fetch\(\s*'IamCustomFieldsSample'\s*\)/);
      });

      // add-custom-field-layout (design D2/D3): the standalone view-mode
      // form (CUSTOM_FIELDS_SCHEMA — view mode, no YAML tabs) now qualifies
      // for runtime group-tabs (it.filters.hasCustomFieldGroupTabs), so its
      // capture form moves INSIDE <form>, fed customFieldSectionGroups()
      // (form-body.eta owns the emission — design D3). The form-embed NEVER
      // qualifies (design D2), so it keeps the pre-existing sibling
      // placement fed every ordered group.
      if (label === 'form') {
        it('renders <au-custom-field-capture-form [fields]=… [groups]="customFieldSectionGroups()"> INSIDE <form> (design D3), without #customFields or [values]', () => {
          expect(rendered).to.contain('[fields]="signalForm.customFieldValues"');
          expect(rendered).to.contain('[groups]="customFieldSectionGroups()"');
          expect(rendered).to.not.match(/#customFields/);
          expect(rendered).to.not.match(/\[values\]="customFieldValuesInitial\(\)"/);
          const formCloseIndex = rendered.lastIndexOf('</form>');
          const captureIndex = rendered.indexOf('[groups]="customFieldSectionGroups()"');
          expect(formCloseIndex).to.be.greaterThan(-1);
          expect(captureIndex).to.be.lessThan(formCloseIndex);
        });
      } else {
        it('renders <au-custom-field-capture-form [fields]=… [groups]=…> after the static grid, without #customFields or [values]', () => {
          expect(rendered).to.contain('[fields]="signalForm.customFieldValues"');
          expect(rendered).to.contain('[groups]="customFieldGroups()"');
          expect(rendered).to.not.match(/#customFields/);
          expect(rendered).to.not.match(/\[values\]="customFieldValuesInitial\(\)"/);
          // sibling section, not nested inside the static <form>: the capture
          // form tag must appear AFTER the static form's closing </form>.
          const formCloseIndex = rendered.indexOf('</form>');
          const captureIndex = rendered.indexOf('<au-custom-field-capture-form');
          expect(formCloseIndex).to.be.greaterThan(-1);
          expect(captureIndex).to.be.greaterThan(formCloseIndex);
        });
      }

      it('declares customFieldValues on the model and applies ONE applyEach schema to it (D1) — no key enumerated', () => {
        expect(rendered).to.match(/customFieldValues:\s*Record<string,\s*CustomFieldCaptureValue>/);
        expect(rendered).to.match(
          /applyEach\(path\.customFieldValues,\s*customFieldCaptureEntrySchema\(this\.customFieldDefinitionsById,\s*this\.customFieldPersistedDefinitionIds\)\)/,
        );
      });

      // add-encrypted-custom-field-type, design.md D6: the persisted-ids computed feeds the
      // entry schema's second argument so a required ENCRYPTED definition with a stored value
      // does not block Save on edit.
      it('declares customFieldPersistedDefinitionIds computed from customFieldValuesInitial() (design.md D6)', () => {
        expect(rendered).to.match(
          /customFieldPersistedDefinitionIds\s*=\s*computed\(\s*\(\)\s*=>\s*new Set\(this\.customFieldValuesInitial\(\)\.map\(\(value\)\s*=>\s*value\.definitionId\)\),?\s*\);/,
        );
      });

      it('seeds the model with linkedSignal({ source, computation }) that merges on a definitions-only change (D4)', () => {
        expect(rendered).to.match(/linkedSignal<\s*\{/);
        expect(rendered).to.contain('source: () => ({');
        expect(rendered).to.contain('computation: (source, previous) => {');
        expect(rendered).to.match(/mergeCustomFieldCaptureModel\(previous\.value\.customFieldValues,\s*source\.customFieldSeed\)/);
      });

      it('no viewChild(CustomFieldCaptureForm), no customFieldsValid/customFieldsDirty', () => {
        expect(rendered).to.not.match(/viewChild\(CustomFieldCaptureForm\)/);
        expect(rendered).to.not.match(/customFieldsValid/);
        expect(rendered).to.not.match(/customFieldsDirty/);
      });

      // Found implementing the fixture bounded context (T-163, group 4): `ng
      // build` failed with "TS2322: Type 'Maybe<X>[]' is not assignable to
      // type 'readonly CustomFieldValueRow[]'" — the GraphQL-codegen'd read
      // type for a nullable list (`[<Aggregate>CustomFieldValue]`, design.md
      // D5) is `Maybe<T>[]` (individual elements may ALSO be null, not just
      // the list itself), which `buildCustomFieldCaptureModel`'s `values`
      // parameter requires non-null elements for. `initial()?.customFieldValues
      // ?? []` handles a null/undefined LIST but not a null ELEMENT inside it.
      it('filters null elements out of customFieldValues before it feeds buildCustomFieldCaptureModel (Maybe<T>[] read type)', () => {
        expect(rendered).to.match(/customFieldValuesInitial\s*=\s*computed\(/);
        expect(rendered).to.match(/\.filter\(\s*\([^)]*\)\s*(?::[^=]*=>|=>)\s*[^)]*!=\s*null\s*\)/);
      });

      it('every save.emit(...) payload carries customFieldValues: buildCustomFieldSubmission(...)', () => {
        expect(rendered).to.match(
          /customFieldValues:\s*buildCustomFieldSubmission\(this\.customFieldDefinitions\(\),\s*customFieldValues,\s*this\.customFieldSeed\(\)\)/,
        );
        // every save.emit(...) call must carry it — not just one branch
        const emitCalls = rendered.match(/this\.save\.emit\(/g) ?? [];
        const customFieldEmits = rendered.match(
          /customFieldValues:\s*buildCustomFieldSubmission\(this\.customFieldDefinitions\(\), customFieldValues, this\.customFieldSeed\(\)\)/g,
        ) ?? [];
        expect(customFieldEmits.length).to.equal(emitCalls.length);
      });

      it('no save.emit(...) payload spreads a value that still contains the raw customFieldValues record (D8)', () => {
        // The record is destructured out FIRST — every spread source is
        // `modelRest` or `rest`/`createOnlyRest` derived from it, never
        // `this.model()` itself once hasCustomFields is true.
        expect(rendered).to.match(/const \{ customFieldValues, \.\.\.modelRest \} = this\.model\(\);/);
        expect(rendered).to.not.match(/this\.save\.emit\(\s*\{?\s*\.\.\.this\.model\(\)/);
        expect(rendered).to.not.match(/\.\.\.this\.model\(\),/);
      });
    });
  }

  describe('translation mode (isI18n + hasCustomFields, table strategy)', () => {
    const rendered = render(FORM_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_I18N_SCHEMA));

    it("adds disabled(path.customFieldValues, { when: () => this.disableNotI18nFields() }) to the schema (D2)", () => {
      expect(rendered).to.match(
        /disabled\(path\.customFieldValues,\s*\{\s*when:\s*\(\)\s*=>\s*this\.disableNotI18nFields\(\)\s*\}\)/,
      );
    });

    it('does not wrap the capture section in a redundant <fieldset [disabled]> (disabled() on path.customFieldValues already disables every control)', () => {
      expect(rendered).to.not.include('<fieldset [disabled]="disableNotI18nFields()">');
      expect(rendered).to.not.include('</fieldset>');
      expect(rendered).to.include('<au-custom-field-capture-form');
    });

    it('omits customFieldValues from the save payload while disableNotI18nFields() is true', () => {
      const emitCalls = rendered.match(/this\.save\.emit\(/g) ?? [];
      const guardedEmits = rendered.match(
        /\.\.\.\(this\.disableNotI18nFields\(\) \? \{\} : \{ customFieldValues: buildCustomFieldSubmission\(this\.customFieldDefinitions\(\), customFieldValues, this\.customFieldSeed\(\)\) \}\)/g,
      ) ?? [];
      expect(emitCalls.length).to.be.greaterThan(0);
      expect(guardedEmits.length).to.equal(emitCalls.length);
      // never the unconditional form (that would still send it while disabled)
      expect(rendered).to.not.match(/\n\s*customFieldValues: buildCustomFieldSubmission\([^)]*\),\n/);
    });
  });

  describe('embedded i18n + hasCustomFields (isI18n: true, i18nStrategy: embedded)', () => {
    for (const [label, template, schema] of [
      ['form', FORM_TEMPLATE, CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA],
      ['form-embed', FORM_EMBED_TEMPLATE, CUSTOM_FIELDS_EMBEDDED_I18N_EMBED_SCHEMA],
    ] as const) {
      describe(label, () => {
        const rendered = render(template, buildTemplateData(schema));

        it('declares editLang in the linkedSignal source AND the merge guard (D4)', () => {
          expect(rendered).to.match(/editLang:\s*string;/);
          expect(rendered).to.match(/editLang:\s*this\.editLang\(\),/);
          expect(rendered).to.match(/previous\.source\.editLang === source\.editLang/);
        });

        it('destructures customFieldValues out of the model BEFORE rest (D8) — no payload spreads the raw record', () => {
          expect(rendered).to.match(/const \{ customFieldValues, \.\.\.modelRest \} = this\.model\(\);/);
          expect(rendered).to.match(/const \{ label, \.\.\.rest \} = modelRest;/);
          expect(rendered).to.not.match(/this\.save\.emit\(\s*\{?\s*\.\.\.this\.model\(\)/);
          expect(rendered).to.not.match(/\.\.\.this\.model\(\),/);
        });
      });
    }
  });

  describe('createOnly + hasCustomFields', () => {
    for (const [label, template, schema] of [
      ['form', FORM_TEMPLATE, CUSTOM_FIELDS_CREATE_ONLY_SCHEMA],
      ['form-embed', FORM_EMBED_TEMPLATE, CUSTOM_FIELDS_CREATE_ONLY_EMBED_SCHEMA],
    ] as const) {
      describe(label, () => {
        const rendered = render(template, buildTemplateData(schema));

        it('destructures customFieldValues out of the model BEFORE createOnlyRest (D8) — no payload spreads the raw record', () => {
          expect(rendered).to.match(/const \{ customFieldValues, \.\.\.modelRest \} = this\.model\(\);/);
          expect(rendered).to.match(/const \{ externalRef, \.\.\.createOnlyRest \} = modelRest;/);
          expect(rendered).to.not.match(/this\.save\.emit\(\s*\{?\s*\.\.\.this\.model\(\)/);
          expect(rendered).to.not.match(/\.\.\.this\.model\(\),/);
        });

        it('locks externalRef in edit mode and every save.emit(...) still carries customFieldValues', () => {
          // T-188: guarded on the effect-synced createOnlyEditTransport
          // signal, never a direct read of the required mode/optional
          // transportMode inputs — see create-only-field-form.test.ts for
          // the full NG0950 rationale.
          expect(rendered).to.match(
            /disabled\(path\.externalRef,\s*\{\s*when:\s*\(\)\s*=>\s*this\.createOnlyEditTransport\(\)\s*\}\)/,
          );
          expect(rendered).to.match(
            /createOnlyEditTransport\.set\(\(this\.transportMode\(\) \?\? this\.mode\(\)\) === 'edit'\)/,
          );
          const emitCalls = rendered.match(/this\.save\.emit\(/g) ?? [];
          const customFieldEmits = rendered.match(
            /customFieldValues:\s*buildCustomFieldSubmission\(this\.customFieldDefinitions\(\), customFieldValues, this\.customFieldSeed\(\)\)/g,
          ) ?? [];
          expect(emitCalls.length).to.be.greaterThan(0);
          expect(customFieldEmits.length).to.equal(emitCalls.length);
        });
      });
    }
  });

  describe('a module without hasCustomFields', () => {
    it('does not touch the form template', () => {
      const rendered = render(FORM_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('CustomFieldCatalogService');
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('au-custom-field-capture-form');
      expect(rendered).to.not.contain('applyEach');
      expect(rendered).to.not.contain('customFieldPersistedDefinitionIds');
    });

    it('does not touch the form-embed template', () => {
      const embedPlain: ModuleDefinitionSchema = {
        ...PLAIN_SCHEMA,
        aggregateProperties: [
          ...PLAIN_SCHEMA.aggregateProperties,
          {
            name: 'parentId',
            nullable: false,
            relationship: { aggregateName: 'IamTagParent', avoidConstraint: false, field: 'parent', modulePath: 'iam/tag-parent', type: 'many-to-one' },
            type: 'id',
          },
        ],
      };
      const rendered = render(FORM_EMBED_TEMPLATE, buildTemplateData(embedPlain));
      expect(rendered).to.not.contain('CustomFieldCatalogService');
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('au-custom-field-capture-form');
      expect(rendered).to.not.contain('applyEach');
    });
  });

  describe('typecheck (real ts.Program, not regex)', () => {
    it('form: the rendered component typechecks with zero diagnostics', () => {
      const rendered = render(FORM_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/custom-fields-sample-form.component.ts',
        schema: {
          aggregateName: CUSTOM_FIELDS_SCHEMA.aggregateName,
          aggregateProperties: CUSTOM_FIELDS_SCHEMA.aggregateProperties,
          boundedContextName: CUSTOM_FIELDS_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: CUSTOM_FIELDS_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('form-embed: the rendered component typechecks with zero diagnostics', () => {
      const rendered = render(FORM_EMBED_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_EMBED_SCHEMA));
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/custom-fields-sample-form-embed.component.ts',
        schema: {
          aggregateName: CUSTOM_FIELDS_EMBED_SCHEMA.aggregateName,
          aggregateProperties: CUSTOM_FIELDS_EMBED_SCHEMA.aggregateProperties,
          boundedContextName: CUSTOM_FIELDS_EMBED_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: CUSTOM_FIELDS_EMBED_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('form (isI18n + hasCustomFields): the disableNotI18nFields-gated save payload typechecks with zero diagnostics', () => {
      const rendered = render(FORM_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_I18N_SCHEMA));
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/custom-fields-sample-form.component.ts',
        schema: {
          aggregateName: CUSTOM_FIELDS_I18N_SCHEMA.aggregateName,
          aggregateProperties: CUSTOM_FIELDS_I18N_SCHEMA.aggregateProperties,
          boundedContextName: CUSTOM_FIELDS_I18N_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'table',
          moduleName: CUSTOM_FIELDS_I18N_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('form (embedded i18n + hasCustomFields): the editLang-gated model typechecks with zero diagnostics', () => {
      const rendered = render(FORM_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA));
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/custom-fields-sample-form.component.ts',
        schema: {
          aggregateName: CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA.aggregateName,
          aggregateProperties: CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA.aggregateProperties,
          boundedContextName: CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: CUSTOM_FIELDS_EMBEDDED_I18N_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('form-embed (embedded i18n + hasCustomFields): the editLang-gated model typechecks with zero diagnostics', () => {
      const rendered = render(FORM_EMBED_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_EMBEDDED_I18N_EMBED_SCHEMA));
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/custom-fields-sample-form-embed.component.ts',
        schema: {
          aggregateName: CUSTOM_FIELDS_EMBEDDED_I18N_EMBED_SCHEMA.aggregateName,
          aggregateProperties: CUSTOM_FIELDS_EMBEDDED_I18N_EMBED_SCHEMA.aggregateProperties,
          boundedContextName: CUSTOM_FIELDS_EMBEDDED_I18N_EMBED_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: CUSTOM_FIELDS_EMBEDDED_I18N_EMBED_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('form (createOnly + hasCustomFields): the createOnlyRest-gated save payload typechecks with zero diagnostics', () => {
      const rendered = render(FORM_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_CREATE_ONLY_SCHEMA));
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/custom-fields-sample-form.component.ts',
        schema: {
          aggregateName: CUSTOM_FIELDS_CREATE_ONLY_SCHEMA.aggregateName,
          aggregateProperties: CUSTOM_FIELDS_CREATE_ONLY_SCHEMA.aggregateProperties,
          boundedContextName: CUSTOM_FIELDS_CREATE_ONLY_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: CUSTOM_FIELDS_CREATE_ONLY_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('form-embed (createOnly + hasCustomFields): the createOnlyRest-gated save payload typechecks with zero diagnostics', () => {
      const rendered = render(FORM_EMBED_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_CREATE_ONLY_EMBED_SCHEMA));
      const diagnostics = typecheckRenderedFrontend({
        fileName: '/features/custom-fields-sample-form-embed.component.ts',
        schema: {
          aggregateName: CUSTOM_FIELDS_CREATE_ONLY_EMBED_SCHEMA.aggregateName,
          aggregateProperties: CUSTOM_FIELDS_CREATE_ONLY_EMBED_SCHEMA.aggregateProperties,
          boundedContextName: CUSTOM_FIELDS_CREATE_ONLY_EMBED_SCHEMA.boundedContextName,
          hasCustomFields: true,
          i18nStrategy: 'embedded',
          moduleName: CUSTOM_FIELDS_CREATE_ONLY_EMBED_SCHEMA.moduleName,
        },
        source: rendered,
      });
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  describe('Save gating (view-frame.eta / view-frame-tabbed.eta / dialog-frame.eta partials)', () => {
    const UNIFORM_GATE =
      '[disabled]="form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()"';

    for (const [label, template] of [
      ['view-frame', VIEW_FRAME_TEMPLATE],
      ['view-frame-tabbed', VIEW_FRAME_TABBED_TEMPLATE],
      ['dialog-frame', DIALOG_FRAME_TEMPLATE],
    ] as const) {
      it(`${label}: the Save gate of a hasCustomFields module equals the non-custom-field gate`, () => {
        const withCustomFields = render(template, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
        const withoutCustomFields = render(template, buildTemplateData(PLAIN_SCHEMA));
        expect(withCustomFields).to.contain(UNIFORM_GATE);
        expect(withoutCustomFields).to.contain(UNIFORM_GATE);
        expect(withCustomFields).to.not.match(/customFieldsValid|customFieldsDirty/);
      });

      it(`${label}: the Save gate of a hasCustomFields + isI18n module is ALSO the uniform gate (no disableNotI18nFields branch)`, () => {
        const rendered = render(template, buildTemplateData(CUSTOM_FIELDS_I18N_SCHEMA));
        expect(rendered).to.contain(UNIFORM_GATE);
        expect(rendered).to.not.match(/form\.disableNotI18nFields\(\)/);
      });
    }

    it('dialog-frame: the embed-mode button and the standalone-form button both use the uniform gate', () => {
      const embedSchema: ModuleDefinitionSchema = {
        ...CUSTOM_FIELDS_I18N_SCHEMA,
        front: { embedSupport: true },
      };
      const rendered = render(DIALOG_FRAME_TEMPLATE, buildTemplateData(embedSchema));
      const uniformGateCount = (rendered.match(
        /\[disabled\]="form\.signalForm\(\)\.invalid\(\) \|\| !form\.signalForm\(\)\.dirty\(\) \|\| shell\.loading\(\)"/g,
      ) ?? []).length;
      // one Save button in the embed-mode branch, one in the standalone-form branch.
      expect(uniformGateCount).to.equal(2);
      const embedFormIndex = rendered.indexOf('-form-embed');
      expect(embedFormIndex).to.be.greaterThan(-1);
    });
  });
});
