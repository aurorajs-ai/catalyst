/**
 * Frontend codegen — custom-field capture wiring in the generated form and
 * form-embed components (complete-custom-fields-capability change, group 2,
 * tasks 2.2/2.3; design.md D7, spec `custom-field-value-frontend`).
 *
 * For a `hasCustomFields: true` module, both the standalone form and the
 * form-embed (used by `grid-elements-manager`) inject the framework
 * `CustomFieldCatalogService` port (never a `tools`-domain import — HR-
 * PORTS-001), render `<au-custom-field-capture-form #customFields>` as a
 * sibling section after the static field grid, gate Save on both the
 * static form AND the custom-field section being valid, and add
 * `customFieldValues` to the emitted save payload.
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
// form and drop customFieldValues from the save payload — a translator
// touching only the translated field must never overwrite untranslatable
// custom-field data.
const CUSTOM_FIELDS_I18N_SCHEMA: ModuleDefinitionSchema = {
  ...CUSTOM_FIELDS_SCHEMA,
  aggregateProperties: [
    ...CUSTOM_FIELDS_SCHEMA.aggregateProperties,
    { isI18n: true, maxLength: 128, name: 'label', nullable: false, type: 'varchar' },
  ],
  i18nStrategy: 'table',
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

      it("fetches the catalog scoped to the module's aggregateName", () => {
        expect(rendered).to.match(/customFieldCatalogService\.fetch\(\s*'IamCustomFieldsSample'\s*\)/);
      });

      it('renders <au-custom-field-capture-form #customFields> after the static grid', () => {
        expect(rendered).to.match(/<au-custom-field-capture-form[\s\S]*#customFields/);
        expect(rendered).to.contain('[groups]="customFieldGroups()"');
        expect(rendered).to.contain('[values]="customFieldValuesInitial()"');
        // sibling section, not nested inside the static <form>: the capture
        // form tag must appear AFTER the static form's closing </form>.
        const formCloseIndex = rendered.indexOf('</form>');
        const captureIndex = rendered.indexOf('<au-custom-field-capture-form');
        expect(formCloseIndex).to.be.greaterThan(-1);
        expect(captureIndex).to.be.greaterThan(formCloseIndex);
      });

      it('exposes customFieldsValid/customFieldsDirty computed from the capture-form viewChild', () => {
        expect(rendered).to.match(/viewChild\(CustomFieldCaptureForm\)/);
        expect(rendered).to.match(/customFieldsValid\s*=\s*computed\(/);
        expect(rendered).to.match(/customFieldsDirty\s*=\s*computed\(/);
      });

      // Found implementing the fixture bounded context (T-163, group 4): `ng
      // build` failed with "TS2322: Type 'Maybe<X>[]' is not assignable to
      // type 'readonly CustomFieldValueRow[]'" — the GraphQL-codegen'd read
      // type for a nullable list (`[<Aggregate>CustomFieldValue]`, design.md
      // D5) is `Maybe<T>[]` (individual elements may ALSO be null, not just
      // the list itself), but the `<au-custom-field-capture-form>`'s `values`
      // input requires non-null elements. `initial()?.customFieldValues ??
      // []` handled a null/undefined LIST but not a null ELEMENT inside it.
      // Plain `tsc --noEmit` never catches this: Angular template bindings
      // (inside the `template:` backtick string) are invisible to it — only
      // `ng build`'s AOT compiler parses and type-checks them.
      it('filters null elements out of customFieldValues before binding [values] (Maybe<T>[] read type)', () => {
        expect(rendered).to.match(/customFieldValuesInitial\s*=\s*computed\(/);
        expect(rendered).to.match(/\.filter\(\s*\([^)]*\)\s*(?::[^=]*=>|=>)\s*[^)]*!=\s*null\s*\)/);
      });

      // Found implementing the fixture bounded context (T-163, group 4): `ng
      // build` (real Angular AOT template type-checking, which plain `tsc
      // --noEmit` does NOT perform for template bindings) failed with
      // "TS2445: Property 'customFieldsValid' is protected" — the generated
      // detail/list shells (view-frame.eta / dialog-frame.eta) read
      // `form.customFieldsValid()` / `form.customFieldsDirty()` through an
      // EXTERNAL `#form` viewChild reference (confirmed above by the "Save
      // gating" describe block below), so both members must be public. No
      // isolated single-file typecheck (below) catches this, because nothing
      // in that check accesses the property from outside the class.
      it('customFieldsValid/customFieldsDirty are PUBLIC — view-frame/dialog-frame read them through an external #form viewChild', () => {
        expect(rendered).to.not.match(/protected readonly customFieldsValid/);
        expect(rendered).to.not.match(/protected readonly customFieldsDirty/);
        expect(rendered).to.match(/(?<!protected )\breadonly customFieldsValid = computed\(/);
        expect(rendered).to.match(/(?<!protected )\breadonly customFieldsDirty = computed\(/);
      });

      it('includes customFieldValues in the emitted save payload', () => {
        expect(rendered).to.match(/customFieldValues:\s*this\.customFields\(\)\?\.submissionValues\(\)\s*\?\?\s*\[\]/);
        // every save.emit(...) call must carry it — not just one branch
        const emitCalls = rendered.match(/this\.save\.emit\(/g) ?? [];
        const customFieldEmits = rendered.match(/customFieldValues: this\.customFields\(\)\?\.submissionValues\(\) \?\? \[\]/g) ?? [];
        expect(customFieldEmits.length).to.equal(emitCalls.length);
      });
    });
  }

  describe('translator disabled state (isI18n + hasCustomFields, T-163 finding 2)', () => {
    const rendered = render(FORM_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_I18N_SCHEMA));

    it('wraps <au-custom-field-capture-form> in a native <fieldset [disabled]="disableNotI18nFields()">', () => {
      const fieldsetIndex = rendered.indexOf('<fieldset [disabled]="disableNotI18nFields()">');
      const captureIndex = rendered.indexOf('<au-custom-field-capture-form');
      const fieldsetCloseIndex = rendered.indexOf('</fieldset>');
      expect(fieldsetIndex, 'expected a disabled fieldset wrapper').to.be.greaterThan(-1);
      expect(captureIndex).to.be.greaterThan(fieldsetIndex);
      expect(fieldsetCloseIndex).to.be.greaterThan(captureIndex);
    });

    it('omits customFieldValues from the save payload while disableNotI18nFields() is true', () => {
      const emitCalls = rendered.match(/this\.save\.emit\(/g) ?? [];
      const guardedEmits = rendered.match(
        /\.\.\.\(this\.disableNotI18nFields\(\) \? \{\} : \{ customFieldValues: this\.customFields\(\)\?\.submissionValues\(\) \?\? \[\] \}\)/g,
      ) ?? [];
      expect(emitCalls.length).to.be.greaterThan(0);
      expect(guardedEmits.length).to.equal(emitCalls.length);
      // never the unconditional form (that would still send it while disabled)
      expect(rendered).to.not.match(/\n\s*customFieldValues: this\.customFields\(\)\?\.submissionValues\(\) \?\? \[\],\n/);
    });
  });

  describe('a module without hasCustomFields', () => {
    it('does not touch the form template', () => {
      const rendered = render(FORM_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
      expect(rendered).to.not.contain('CustomFieldCatalogService');
      expect(rendered).to.not.contain('customFieldValues');
      expect(rendered).to.not.contain('au-custom-field-capture-form');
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
  });

  describe('Save gating (view-frame.eta / dialog-frame.eta partials)', () => {
    it('view-frame adds !form.customFieldsValid() to the Save [disabled] gate only when hasCustomFields', () => {
      const withCustomFields = render(VIEW_FRAME_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      const withoutCustomFields = render(VIEW_FRAME_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
      expect(withCustomFields).to.contain('form.customFieldsValid()');
      expect(withoutCustomFields).to.not.contain('customFieldsValid');
    });

    it('dialog-frame adds !form.customFieldsValid() to the Save [disabled] gate only when hasCustomFields', () => {
      const withCustomFields = render(DIALOG_FRAME_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      const withoutCustomFields = render(DIALOG_FRAME_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
      expect(withCustomFields).to.contain('form.customFieldsValid()');
      expect(withoutCustomFields).to.not.contain('customFieldsValid');
    });

    // view-frame-tabbed.eta is the tabbed variant of view-frame.eta (used
    // when any property declares widget.tab) and must gate Save the same
    // way — otherwise a tabbed hasCustomFields form lets Save go through
    // while the custom-field section is still invalid/dirty.
    it('view-frame-tabbed adds the same hasCustomFields gate as view-frame.eta (invalid or dirty custom-field section)', () => {
      const withCustomFields = render(VIEW_FRAME_TABBED_TEMPLATE, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
      const withoutCustomFields = render(VIEW_FRAME_TABBED_TEMPLATE, buildTemplateData(PLAIN_SCHEMA));
      expect(withCustomFields).to.contain(
        "[disabled]=\"form.signalForm().invalid() || !form.customFieldsValid() || (!form.signalForm().dirty() && !form.customFieldsDirty()) || shell.loading()\"",
      );
      expect(withoutCustomFields).to.not.contain('customFieldsValid');
      expect(withoutCustomFields).to.contain(
        "[disabled]=\"form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()\"",
      );
    });

    // T-163 round-2 finding 6 (translation lock-out): round-1's <fieldset
    // [disabled]="disableNotI18nFields()"> disables the capture controls
    // while a translator edits a non-base locale, but if a required
    // definition has no persisted value, customFieldsValid() stays false
    // forever for that screen — Save can never be pressed. The gate must
    // ignore customFieldsValid()/customFieldsDirty() while the capture
    // section itself is disabled, and stay byte-identical to the round-1
    // gate everywhere else (non-i18n hasCustomFields, and the
    // hasCustomFields:false case already covered above).
    const GATED_DISABLED_EXPR =
      '[disabled]="form.disableNotI18nFields() ? (form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()) : (form.signalForm().invalid() || !form.customFieldsValid() || (!form.signalForm().dirty() && !form.customFieldsDirty()) || shell.loading())"';
    const UNGATED_DISABLED_EXPR =
      '[disabled]="form.signalForm().invalid() || !form.customFieldsValid() || (!form.signalForm().dirty() && !form.customFieldsDirty()) || shell.loading()"';

    for (const [label, template] of [
      ['view-frame', VIEW_FRAME_TEMPLATE],
      ['view-frame-tabbed', VIEW_FRAME_TABBED_TEMPLATE],
      ['dialog-frame', DIALOG_FRAME_TEMPLATE],
    ] as const) {
      it(`${label} ignores customFieldsValid()/customFieldsDirty() while disableNotI18nFields() is true (isI18n + hasCustomFields)`, () => {
        const rendered = render(template, buildTemplateData(CUSTOM_FIELDS_I18N_SCHEMA));
        expect(rendered).to.contain(GATED_DISABLED_EXPR);
      });

      it(`${label} keeps the round-1 gate unchanged for hasCustomFields without isI18n`, () => {
        const rendered = render(template, buildTemplateData(CUSTOM_FIELDS_SCHEMA));
        expect(rendered).to.contain(UNGATED_DISABLED_EXPR);
        expect(rendered).to.not.contain('form.disableNotI18nFields()');
      });
    }

    // dialog-frame's embed-mode Save button binds #form to
    // <au-mod-form-embed>, which exposes no disableNotI18nFields input (it
    // only ever renders isEmbeddedI18n handling — see
    // __module_name__-form-embed.component.ts.eta). It must keep the
    // round-1 gate even for an isI18n + hasCustomFields module that also
    // supports embed, while the module's OWN standalone dialog form (bound
    // to the regular <au-mod-form>, same file) gets the gated expression.
    it('dialog-frame keeps the embed-mode button ungated (no disableNotI18nFields on form-embed) while gating the standalone-form button', () => {
      const embedSchema: ModuleDefinitionSchema = {
        ...CUSTOM_FIELDS_I18N_SCHEMA,
        front: { embedSupport: true },
      };
      const rendered = render(DIALOG_FRAME_TEMPLATE, buildTemplateData(embedSchema));
      const gatedCount = (rendered.match(/form\.disableNotI18nFields\(\)/g) ?? []).length;
      const ungatedCount = (rendered.match(
        /\[disabled\]="form\.signalForm\(\)\.invalid\(\) \|\| !form\.customFieldsValid\(\) \|\| \(!form\.signalForm\(\)\.dirty\(\) && !form\.customFieldsDirty\(\)\) \|\| shell\.loading\(\)"/g,
      ) ?? []).length;
      // exactly one gated Save button (the standalone-form branch) and
      // exactly one ungated Save button (the embed-mode branch).
      expect(gatedCount).to.equal(1);
      expect(ungatedCount).to.equal(1);
      const embedFormIndex = rendered.indexOf('-form-embed');
      const embedButtonIndex = rendered.indexOf(
        '[disabled]="form.signalForm().invalid() || !form.customFieldsValid() || (!form.signalForm().dirty() && !form.customFieldsDirty()) || shell.loading()"',
      );
      const gatedButtonIndex = rendered.indexOf('form.disableNotI18nFields()');
      expect(embedFormIndex).to.be.greaterThan(-1);
      expect(embedButtonIndex).to.be.greaterThan(embedFormIndex);
      expect(gatedButtonIndex).to.be.greaterThan(embedButtonIndex);
    });
  });
});
